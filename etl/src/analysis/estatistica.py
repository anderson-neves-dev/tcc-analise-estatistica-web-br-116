"""
Testes estatísticos da comparação simples x duplicada e do antes/depois.

Precisa de:
  data/processed/prf_br116_ba_classificado.parquet   (gerado por classificar.py)
  data/ref/dim_trecho_periodo.csv

Gera em data/processed/:
  teste_simples_duplicada.csv   proporções e valores de p, 2018–2025
  diferenca_em_diferencas.csv   antes/depois de cada trecho contra o controle
  excecoes_sem_trecho.csv       acidentes que não caíram em nenhum trecho

Uso:  docker-compose run --rm etl python src/analysis/estatistica.py
"""
from __future__ import annotations

import os
import sys
import unicodedata
from pathlib import Path

import numpy as np
import pandas as pd
from scipy.stats import chi2_contingency

DATA = Path(os.environ.get("DATA_DIR", Path(__file__).resolve().parents[3] / "data"))
DIR_OUT = DATA / "processed"
ARQ_DIM = DATA / "ref" / "dim_trecho_periodo.csv"
PERIODO = (2018, 2025)
Z = 1.96  # intervalo de confiança de 95%


def sem_acento(s) -> str:
    return unicodedata.normalize("NFKD", str(s)).encode("ascii", "ignore").decode().lower().strip()


def razao_com_ic(a: float, b: float, c: float, d: float) -> tuple[float, float, float]:
    """Razão (a/b)/(c/d) com IC 95% pelo log, tratando a e c como contagens Poisson."""
    if min(a, c) == 0:
        return np.nan, np.nan, np.nan
    r = (a / b) / (c / d)
    se = np.sqrt(1 / a + 1 / c)
    return r, r * np.exp(-Z * se), r * np.exp(Z * se)


# ---------------------------------------------------------------- 1. simples x duplicada
def testes_grupos(cl: pd.DataFrame) -> pd.DataFrame:
    d = cl[cl["ano"].between(*PERIODO) & cl["grupo_oficial"].isin(["simples", "duplicada"])].copy()
    tipo = d["tipo_acidente"].map(sem_acento)
    d["fatal"] = d["mortos"].fillna(0) > 0
    d["com_vitimas"] = (d["mortos"].fillna(0) + d["feridos_leves"].fillna(0) + d["feridos_graves"].fillna(0)) > 0
    d["grave_ou_fatal"] = (d["mortos"].fillna(0) + d["feridos_graves"].fillna(0)) > 0
    d["colisao_frontal"] = tipo.str.contains("colisao frontal", na=False)
    d["colisao_traseira"] = tipo.str.contains("colisao traseira", na=False)
    d["saida_de_pista"] = tipo.str.contains("saida de leito|saida de pista", na=False, regex=True)

    linhas = []
    for var, rotulo in [("fatal", "Acidentes com morte"), ("grave_ou_fatal", "Acidentes com morto ou ferido grave"),
                        ("com_vitimas", "Acidentes com vítimas"), ("colisao_frontal", "Colisão frontal"),
                        ("colisao_traseira", "Colisão traseira"), ("saida_de_pista", "Saída de pista")]:
        tab = pd.crosstab(d["grupo_oficial"], d[var]).reindex(columns=[False, True], fill_value=0)
        _, p, _, _ = chi2_contingency(tab.values)
        pct = (tab[True] / tab.sum(axis=1) * 100).round(1)
        linhas.append({"indicador": rotulo, "pct_duplicada": pct["duplicada"], "pct_simples": pct["simples"],
                       "razao_dup_simples": round(pct["duplicada"] / pct["simples"], 2) if pct["simples"] else np.nan,
                       "p_valor": p})

    m = d.groupby("grupo_oficial").agg(mortos=("mortos", "sum"), acidentes=("id", "count"))
    r, lo, hi = razao_com_ic(m.loc["duplicada", "mortos"], m.loc["duplicada", "acidentes"],
                             m.loc["simples", "mortos"], m.loc["simples", "acidentes"])
    linhas.append({"indicador": "Mortos por acidente (razão de taxas, IC 95%)",
                   "pct_duplicada": round(m.loc["duplicada", "mortos"] / m.loc["duplicada", "acidentes"] * 100, 1),
                   "pct_simples": round(m.loc["simples", "mortos"] / m.loc["simples", "acidentes"] * 100, 1),
                   "razao_dup_simples": f"{r:.2f} ({lo:.2f}–{hi:.2f})",
                   "p_valor": np.nan})
    return pd.DataFrame(linhas)


# ---------------------------------------------------------------- 2. diferença em diferenças
def sempre_simples(dim: pd.DataFrame) -> pd.DataFrame:
    """Trechos simples durante todo o período: o controle tem extensão constante."""
    ini, fim = pd.Timestamp(PERIODO[0], 1, 1), pd.Timestamp(PERIODO[1], 12, 31)
    return dim[(dim["grupo"] == "simples") & (dim["valido_de"] <= ini) & (dim["valido_ate"] >= fim)]


def no_conjunto(cl: pd.DataFrame, trechos: pd.DataFrame) -> pd.Series:
    m = pd.Series(False, index=cl.index)
    for _, t in trechos.iterrows():
        m |= (cl["km"] >= t["km_ini"]) & (cl["km"] < t["km_fim"])
    return m


def recortar(trechos: pd.DataFrame, km_a: float, km_b: float) -> pd.DataFrame:
    t = trechos.copy()
    t["km_ini"], t["km_fim"] = t["km_ini"].clip(km_a, km_b), t["km_fim"].clip(km_a, km_b)
    return t[t["km_fim"] > t["km_ini"]]


def dif_em_dif(cl: pd.DataFrame, dim: pd.DataFrame) -> pd.DataFrame:
    # o DiD separa os trechos pelo km, então tira antes os acidentes com km incompatível
    cl = cl[cl["ano"].between(*PERIODO) & cl["grupo_oficial"].ne("km_incompativel")]
    ini, fim = pd.Timestamp(PERIODO[0], 1, 1), pd.Timestamp(PERIODO[1], 12, 31) + pd.Timedelta(days=1)
    controle_total = sempre_simples(dim)
    mudaram = dim[(dim["grupo"] == "duplicada") & dim["valido_de"].between(ini + pd.Timedelta(days=1), fim)]
    linhas = []
    for _, t in mudaram.iterrows():
        corte = t["valido_de"]
        anos_antes, anos_depois = (corte - ini).days / 365.25, (fim - corte).days / 365.25
        trat = cl[(cl["km"] >= t["km_ini"]) & (cl["km"] < t["km_fim"])]
        controles = {
            "toda a pista simples": controle_total,
            "pista simples a até 100 km": recortar(controle_total, t["km_ini"] - 100, t["km_fim"] + 100),
        }
        for nome, ctrl in controles.items():
            ct = cl[no_conjunto(cl, ctrl)]
            for medida, col in [("acidentes", None), ("mortos", "mortos")]:
                def soma(df, antes):
                    df = df[df["data"] < corte] if antes else df[df["data"] >= corte]
                    return len(df) if col is None else df[col].fillna(0).sum()
                a0, a1 = soma(trat, True), soma(trat, False)
                c0, c1 = soma(ct, True), soma(ct, False)
                if min(a0, a1, c0, c1) == 0:
                    r = lo = hi = np.nan
                else:
                    r = (a1 / anos_depois) / (a0 / anos_antes) / ((c1 / anos_depois) / (c0 / anos_antes))
                    se = np.sqrt(1 / a0 + 1 / a1 + 1 / c0 + 1 / c1)
                    lo, hi = r * np.exp(-Z * se), r * np.exp(Z * se)
                linhas.append({"trecho": f"km {t['km_ini']}–{t['km_fim']}", "duplicado_em": f"{corte:%d/%m/%Y}",
                               "controle": nome, "medida": medida,
                               "trecho_antes_ano": round(a0 / anos_antes, 1), "trecho_depois_ano": round(a1 / anos_depois, 1),
                               "controle_antes_ano": round(c0 / anos_antes, 1), "controle_depois_ano": round(c1 / anos_depois, 1),
                               "razao_did": round(r, 2), "ic95_inf": round(lo, 2), "ic95_sup": round(hi, 2)})
    return pd.DataFrame(linhas)


def main() -> None:
    arq = DIR_OUT / "prf_br116_ba_classificado.parquet"
    if not arq.exists():
        sys.exit(f"Rode antes: python src/transform/classificar.py (não achei {arq})")
    cl = pd.read_parquet(arq)
    cl["data"] = pd.to_datetime(cl["data"])
    dim = pd.read_csv(ARQ_DIM, sep=";", parse_dates=["valido_de", "valido_ate"])

    pd.set_option("display.width", 200)

    tg = testes_grupos(cl)
    tg.to_csv(DIR_OUT / "teste_simples_duplicada.csv", index=False, sep=";")
    mostrar = tg.copy()
    mostrar["p_valor"] = mostrar["p_valor"].map(lambda p: "" if pd.isna(p) else ("< 0,001" if p < 0.001 else f"{p:.3f}"))
    print(f"=== Simples x duplicada, {PERIODO[0]}–{PERIODO[1]}: proporções e teste qui-quadrado ===")
    print(mostrar.to_string(index=False))
    print("  p < 0,05: diferença estatisticamente significativa. Razão < 1: menor na duplicada.")

    did = dif_em_dif(cl, dim)
    did.to_csv(DIR_OUT / "diferenca_em_diferencas.csv", index=False, sep=";")
    print("\n=== Diferença em diferenças: mudança no trecho dividida pela mudança no controle ===")
    print("  razão < 1: o trecho melhorou mais que o controle. Se o IC 95% inclui 1, não dá para afirmar mudança.\n")
    for (trecho, data), g in did.groupby(["trecho", "duplicado_em"], sort=False):
        print(f"  {trecho} (duplicado em {data})")
        for _, l in g.iterrows():
            ic = "sem dados suficientes" if pd.isna(l["razao_did"]) else f"{l['razao_did']:.2f} (IC 95%: {l['ic95_inf']:.2f}–{l['ic95_sup']:.2f})"
            print(f"    {l['medida']:9s} | controle: {l['controle']:27s} | trecho {l['trecho_antes_ano']:5.1f} -> {l['trecho_depois_ano']:5.1f}/ano"
                  f" | controle {l['controle_antes_ano']:6.1f} -> {l['controle_depois_ano']:6.1f}/ano | razão {ic}")

    sem = cl[cl["grupo_oficial"] == "sem_trecho"]
    cols = [c for c in ["id", "ano", "data", "km", "municipio", "latitude", "longitude", "tipo_pista"] if c in sem.columns]
    sem[cols].to_csv(DIR_OUT / "excecoes_sem_trecho.csv", index=False, sep=";")
    print(f"\n=== Exceções: {len(sem)} acidentes sem trecho ===")
    if len(sem):
        print(f"  km nulo: {sem['km'].isna().sum()} | km acima de 946: {(sem['km'] >= 946).sum()} | outros: "
              f"{len(sem) - sem['km'].isna().sum() - (sem['km'] >= 946).sum()}")
        print(f"  faixa de km: {sem['km'].min()} a {sem['km'].max()}")

    print(f"\nSalvo em {DIR_OUT}: teste_simples_duplicada.csv, diferenca_em_diferencas.csv, excecoes_sem_trecho.csv")


if __name__ == "__main__":
    main()
