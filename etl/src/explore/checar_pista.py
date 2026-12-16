"""
Checagem de pista dupla na BR-116/BA inteira (km 0 a 945), ano a ano.

Para cada faixa de 10 km e cada ano, conta quantos acidentes a PRF registrou e
quantos foram marcados como pista Dupla ou Múltipla. Compara com o SNV.

Precisa de:  data/processed/prf_br116_ba.parquet   (gerado por prf.py)
Opcional:    data/processed/snv_br116_ba.parquet   (gerado por snv.py)

Gera em data/processed/:
  checagem_pista_km_ano.csv       faixa_km, ano, acidentes, dupla, pct_dupla
  checagem_pista_mapa_calor.png   mapa de calor km x ano, com o SNV sobreposto
e imprime os trechos que parecem duplicados e o ano em que mudaram.

Uso:  docker-compose run --rm etl python src/explore/checar_pista.py
"""
from __future__ import annotations

import os
import sys
import unicodedata
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.colors import LinearSegmentedColormap
from matplotlib.patches import Patch, Rectangle
import numpy as np
import pandas as pd

DATA = Path(os.environ.get("DATA_DIR", Path(__file__).resolve().parents[3] / "data"))
DIR_OUT = DATA / "processed"

FAIXA = 10          # km por faixa
MIN_ACIDENTES = 5   # abaixo disso a porcentagem não é confiável
ANO_PARCIAL = 2026  # ano incompleto: aparece no mapa, fica fora da detecção

# Rampa sequencial azul (um tom, claro -> escuro) e cores neutras
AZUL = ["#cde2fb", "#9ec5f4", "#6da7ec", "#3987e5", "#256abf", "#184f95", "#0d366b"]
POUCOS = "#e8e7e3"
TINTA, TINTA_SUAVE, SNV_COR = "#1f1f1d", "#6b6a66", "#e8590c"

CIDADES = {"EUCLIDES DA CUNHA": "Euclides da Cunha", "TUCANO": "Tucano", "ARACI": "Araci",
           "SERRINHA": "Serrinha", "SANTA BARBARA": "Santa Bárbara", "FEIRA DE SANTANA": "Feira de Santana",
           "SANTO ESTEVAO": "Santo Estêvão", "JEQUIE": "Jequié", "POCOES": "Poções",
           "VITORIA DA CONQUISTA": "Vitória da Conquista", "CANDIDO SALES": "Cândido Sales"}


def sem_acento(s) -> str:
    return unicodedata.normalize("NFKD", str(s)).encode("ascii", "ignore").decode().upper().strip()


def tabela(prf: pd.DataFrame) -> pd.DataFrame:
    prf = prf[prf["km"].notna()].copy()
    prf["faixa_km"] = (prf["km"] // FAIXA * FAIXA).astype(int)
    prf["dupla"] = prf["tipo_pista"].map(sem_acento).isin(["DUPLA", "MULTIPLA"])
    t = prf.groupby(["faixa_km", "ano"]).agg(acidentes=("id", "count"), dupla=("dupla", "sum")).reset_index()
    t["pct_dupla"] = (t["dupla"] / t["acidentes"] * 100).round(1)
    return t


def detectar(t: pd.DataFrame) -> pd.DataFrame:
    """Faixa 'virou dupla' no 1º ano com >=60% em que todos os anos seguintes (com dados suficientes) ficam >=40%."""
    t = t[(t["acidentes"] >= MIN_ACIDENTES) & (t["ano"] < ANO_PARCIAL)]
    linhas = []
    for faixa, g in t.groupby("faixa_km"):
        g = g.sort_values("ano")
        for ano in g.loc[g["pct_dupla"] >= 60, "ano"]:
            depois = g[g["ano"] >= ano]
            if (depois["pct_dupla"] >= 40).all():
                antes = g[g["ano"] < ano]
                linhas.append({"faixa_km": faixa, "dupla_desde": int(ano),
                               "pct_antes": round(antes["pct_dupla"].mean(), 0) if len(antes) else np.nan,
                               "pct_depois": round(depois["pct_dupla"].mean(), 0),
                               "acidentes_por_ano": round(g["acidentes"].mean(), 0)})
                break
    return pd.DataFrame(linhas)


def agrupar(det: pd.DataFrame) -> pd.DataFrame:
    """Junta faixas vizinhas que mudaram em anos próximos num mesmo trecho."""
    if det.empty:
        return det
    det = det.sort_values("faixa_km")
    grupo = ((det["faixa_km"].diff() != FAIXA) | (det["dupla_desde"].diff().abs() > 2)).cumsum()
    return det.groupby(grupo).agg(km_ini=("faixa_km", "min"), km_fim=("faixa_km", lambda s: s.max() + FAIXA),
                                  dupla_desde_min=("dupla_desde", "min"), dupla_desde_max=("dupla_desde", "max"),
                                  pct_antes=("pct_antes", "mean"), pct_depois=("pct_depois", "mean")).round(0)


def referencias(prf: pd.DataFrame) -> dict[str, float]:
    mun = prf["municipio"].map(sem_acento)
    return {nome: prf.loc[mun == c, "km"].median() for c, nome in CIDADES.items() if (mun == c).sum() >= 20}


def snv_duplicado(snv: pd.DataFrame | None) -> list[tuple[int, float, float]]:
    """(ano da versão, km_ini, km_fim) dos segmentos DUP do eixo principal."""
    if snv is None:
        return []
    s = snv[(snv["grupo_pista"] == "duplicada") & snv.get("eixo_principal", True)]
    return [(int(str(v)[:4]), a, b) for v, a, b in zip(s["arquivo_versao"], s["vl_km_inic"], s["vl_km_fina"])]


def desenhar(t: pd.DataFrame, refs: dict, snv: list, saida: Path) -> None:
    anos = sorted(t["ano"].unique())
    faixas = np.arange(0, int(t["faixa_km"].max()) + FAIXA, FAIXA)
    pct = t.pivot(index="faixa_km", columns="ano", values="pct_dupla").reindex(index=faixas, columns=anos)
    n = t.pivot(index="faixa_km", columns="ano", values="acidentes").reindex(index=faixas, columns=anos).fillna(0)
    pct_ok = pct.where(n >= MIN_ACIDENTES)

    fig, ax = plt.subplots(figsize=(10, 15), dpi=150)
    fig.patch.set_facecolor("white")
    ax.add_patch(Rectangle((-0.5, -0.5), len(anos), len(faixas), color=POUCOS, zorder=0))
    cmap = LinearSegmentedColormap.from_list("azul", AZUL)
    img = ax.imshow(np.ma.masked_invalid(pct_ok.values), cmap=cmap, vmin=0, vmax=100,
                    aspect="auto", interpolation="nearest", zorder=1)
    # 2px de respiro entre células (cor da superfície)
    ax.set_xticks(np.arange(-0.5, len(anos)), minor=True)
    ax.set_yticks(np.arange(-0.5, len(faixas)), minor=True)
    ax.grid(which="minor", color="white", linewidth=1.2)
    ax.tick_params(which="minor", length=0)

    # SNV: contorno laranja nas células que o SNV daquele ano marca como duplicadas
    col = {a: i for i, a in enumerate(anos)}
    for ano, a, b in snv:
        if ano in col:
            y0, y1 = a / FAIXA - 0.5, b / FAIXA - 0.5
            ax.add_patch(Rectangle((col[ano] - 0.42, y0), 0.84, y1 - y0, fill=False,
                                   edgecolor=SNV_COR, linewidth=2, zorder=3))

    ax.set_xticks(range(len(anos)))
    ax.set_xticklabels([f"{a}*" if a == ANO_PARCIAL else str(a) for a in anos], rotation=90, fontsize=8, color=TINTA_SUAVE)
    ax.set_yticks(range(0, len(faixas), 5))
    ax.set_yticklabels([f"km {f}" for f in faixas[::5]], fontsize=8, color=TINTA_SUAVE)
    ax.axvline(anos.index(2017) - 0.5, color=TINTA, linewidth=1, linestyle=(0, (3, 3)), zorder=4) if 2017 in anos else None
    for s in ax.spines.values():
        s.set_visible(False)

    ax2 = ax.twinx()
    ax2.set_ylim(ax.get_ylim())
    ax2.set_yticks([km / FAIXA - 0.5 for km in refs.values()])
    ax2.set_yticklabels(list(refs.keys()), fontsize=8, color=TINTA)
    for s in ax2.spines.values():
        s.set_visible(False)
    ax2.tick_params(length=0)

    ax.set_title("Onde e desde quando a PRF registra pista dupla na BR-116/BA",
                 loc="left", fontsize=13, color=TINTA, pad=28)
    ax.text(0, 1.012, f"% de acidentes com tipo_pista Dupla ou Múltipla, por faixa de {FAIXA} km e ano. "
            "Linha tracejada: troca de sistema da PRF (2017). * ano parcial.",
            transform=ax.transAxes, fontsize=8.5, color=TINTA_SUAVE)
    cb = fig.colorbar(img, ax=ax, orientation="horizontal", fraction=0.025, pad=0.04, aspect=40)
    cb.set_label("% de acidentes registrados como pista dupla", fontsize=8.5, color=TINTA_SUAVE)
    cb.outline.set_visible(False)
    cb.ax.tick_params(labelsize=8, colors=TINTA_SUAVE)
    ax.legend(handles=[Patch(facecolor=POUCOS, label=f"menos de {MIN_ACIDENTES} acidentes no ano"),
                       Patch(facecolor="none", edgecolor=SNV_COR, linewidth=2, label="duplicada no SNV daquele ano")],
              loc="upper center", bbox_to_anchor=(0.5, -0.115), ncol=2, frameon=False, fontsize=8.5)
    fig.savefig(saida, bbox_inches="tight")
    plt.close(fig)


def main() -> None:
    arq_prf = DIR_OUT / "prf_br116_ba.parquet"
    if not arq_prf.exists():
        sys.exit(f"Rode antes: python src/extract/prf.py (não achei {arq_prf})")
    prf = pd.read_parquet(arq_prf)
    arq_snv = DIR_OUT / "snv_br116_ba.parquet"
    snv = pd.read_parquet(arq_snv, columns=["arquivo_versao", "vl_km_inic", "vl_km_fina", "grupo_pista", "eixo_principal"]) \
        if arq_snv.exists() else None

    t = tabela(prf)
    t.to_csv(DIR_OUT / "checagem_pista_km_ano.csv", index=False, sep=";")
    refs = referencias(prf)
    desenhar(t, refs, snv_duplicado(snv), DIR_OUT / "checagem_pista_mapa_calor.png")

    print("=== Referências de localização (km mediano dos acidentes no município) ===")
    for c, km in sorted(refs.items(), key=lambda x: x[1]):
        print(f"  km {km:6.1f}  {c}")

    det = detectar(t)
    print(f"\n=== Faixas que viraram pista dupla segundo a PRF (>=60% e sem cair abaixo de 40% depois; mínimo {MIN_ACIDENTES} acidentes/ano) ===")
    print(det.to_string(index=False) if len(det) else "  nenhuma")
    print("\n=== Mesmas faixas agrupadas em trechos ===")
    print(agrupar(det).to_string(index=False) if len(det) else "  nenhum")

    alto = t[(t["acidentes"] >= MIN_ACIDENTES) & (t["pct_dupla"] >= 30) & (t["ano"] >= 2018) & (t["ano"] < ANO_PARCIAL)]
    fora = alto[~alto["faixa_km"].between(380, 470)]
    print("\n=== Fora do trecho de Feira (km 380–470): faixas com >=30% de pista dupla em 2018–2025 ===")
    print(fora.pivot(index="faixa_km", columns="ano", values="pct_dupla").fillna("").to_string() if len(fora) else "  nenhuma")

    print(f"\nSalvo: {DIR_OUT / 'checagem_pista_km_ano.csv'} e checagem_pista_mapa_calor.png")


if __name__ == "__main__":
    main()
