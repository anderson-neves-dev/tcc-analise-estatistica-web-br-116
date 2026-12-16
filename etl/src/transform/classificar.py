"""
Classifica cada acidente da PRF na BR-116/BA pelo tipo de pista oficial do trecho
naquela data, e calcula os primeiros indicadores comparativos.

Precisa de:
  data/processed/prf_br116_ba.parquet   (gerado por prf.py)
  data/ref/dim_trecho_periodo.csv       (tabela de trechos, mantida à mão)

Uso:  docker-compose run --rm etl python src/transform/classificar.py
"""
from __future__ import annotations

import os
import sys
import unicodedata
from pathlib import Path

import pandas as pd

DATA = Path(os.environ.get("DATA_DIR", Path(__file__).resolve().parents[3] / "data"))
DIR_OUT = DATA / "processed"
ARQ_DIM = DATA / "ref" / "dim_trecho_periodo.csv"

PERIODO = (2018, 2025)   # foco do TCC
COMPARAR = ["simples", "duplicada"]
# Distância máxima (km) entre o km do acidente e o km típico (mediana) do seu município.
LIMITE_KM_MUNICIPIO = 100


def sem_acento(s) -> str:
    return unicodedata.normalize("NFKD", str(s)).encode("ascii", "ignore").decode().lower().strip()


def ler_dim() -> pd.DataFrame:
    dim = pd.read_csv(ARQ_DIM, sep=";")
    dim["valido_de"] = pd.to_datetime(dim["valido_de"])
    dim["valido_ate"] = pd.to_datetime(dim["valido_ate"])
    return dim


def validar_dim(dim: pd.DataFrame) -> None:
    """Em qualquer data, os trechos precisam cobrir a rodovia sem buraco e sem sobreposição."""
    problemas = []
    datas = sorted(set(dim["valido_de"]) | set(dim["valido_ate"] + pd.Timedelta(days=1)))
    for d in datas:
        v = dim[(dim["valido_de"] <= d) & (dim["valido_ate"] >= d)].sort_values("km_ini")
        if v.empty:
            continue
        if v["km_ini"].iloc[0] > 0:
            problemas.append(f"{d:%Y-%m-%d}: começa no km {v['km_ini'].iloc[0]}")
        for (_, a), (_, b) in zip(v.iterrows(), v.iloc[1:].iterrows()):
            if b["km_ini"] > a["km_fim"]:
                problemas.append(f"{d:%Y-%m-%d}: buraco entre {a['id_trecho']} e {b['id_trecho']}")
            if b["km_ini"] < a["km_fim"]:
                problemas.append(f"{d:%Y-%m-%d}: sobreposição entre {a['id_trecho']} e {b['id_trecho']}")
    if problemas:
        print("Problemas na tabela de trechos:\n  " + "\n  ".join(sorted(set(problemas))))
        sys.exit(1)
    print(f"Tabela de trechos OK: {len(dim)} linhas, sem buracos nem sobreposições.")


def classificar(prf: pd.DataFrame, dim: pd.DataFrame) -> pd.DataFrame:
    """Join por intervalo: km_ini <= km < km_fim e valido_de <= data <= valido_ate."""
    prf = prf.reset_index(drop=True)
    prf["_linha"] = prf.index
    pares = prf[["_linha", "km", "data"]].merge(dim, how="cross")
    ok = (pares["km"] >= pares["km_ini"]) & (pares["km"] < pares["km_fim"]) & \
         (pares["data"] >= pares["valido_de"]) & (pares["data"] <= pares["valido_ate"])
    achados = pares.loc[ok, ["_linha", "id_trecho", "grupo", "data_aproximada"]]
    dup = achados["_linha"].duplicated(keep=False).sum()
    if dup:
        sys.exit(f"{dup} acidentes caíram em mais de um trecho: revise a tabela.")
    out = prf.merge(achados, on="_linha", how="left").drop(columns="_linha")
    out = out.rename(columns={"grupo": "grupo_oficial"})
    out["grupo_oficial"] = out["grupo_oficial"].fillna("sem_trecho")
    return out


def marcar_km_incompativel(cl: pd.DataFrame) -> pd.DataFrame:
    """Marca grupo_oficial = 'km_incompativel' quando o km fica a mais de LIMITE_KM_MUNICIPIO
    do km típico (mediana) dos acidentes do mesmo município. Caso principal: Vitória da
    Conquista, onde o anel viário e a travessia urbana aparecem com km local (0 a 20),
    enquanto o município fica por volta do km 820 a 830. O km não é corrigido: o acidente
    sai das comparações e vira exceção na carga do banco."""
    cl = cl.copy()
    ok = cl["grupo_oficial"].ne("sem_trecho")
    chave = cl["municipio"].map(sem_acento)
    mediana = cl.loc[ok].groupby(chave[ok])["km"].transform("median").reindex(cl.index)
    longe = ok & ((cl["km"] - mediana).abs() > LIMITE_KM_MUNICIPIO)
    cl["km_tipico_municipio"] = mediana.round(0)
    cl.loc[longe, "grupo_oficial"] = "km_incompativel"
    return cl


def km_ano(dim: pd.DataFrame, anos: range) -> pd.DataFrame:
    """Extensão exposta de cada grupo em cada ano (km x fração do ano em que valeu)."""
    linhas = []
    for ano in anos:
        ini, fim = pd.Timestamp(ano, 1, 1), pd.Timestamp(ano, 12, 31)
        dias_ano = (fim - ini).days + 1
        for _, t in dim.iterrows():
            a, b = max(ini, t["valido_de"]), min(fim, t["valido_ate"])
            if a <= b:
                frac = ((b - a).days + 1) / dias_ano
                linhas.append({"ano": ano, "grupo": t["grupo"], "km": (t["km_fim"] - t["km_ini"]) * frac})
    return pd.DataFrame(linhas).groupby(["ano", "grupo"])["km"].sum().reset_index()


def indicadores(cl: pd.DataFrame, ext: pd.DataFrame) -> pd.DataFrame:
    cl = cl.copy()
    cl["fatal"] = cl["mortos"].fillna(0) > 0
    cl["frontal"] = cl["tipo_acidente"].map(sem_acento).str.contains("colisao frontal", na=False)
    g = cl.groupby(["ano", "grupo_oficial"]).agg(
        acidentes=("id", "count"), mortos=("mortos", "sum"),
        feridos_graves=("feridos_graves", "sum"), fatais=("fatal", "sum"), frontais=("frontal", "sum"),
    ).reset_index().rename(columns={"grupo_oficial": "grupo"})
    g = g.merge(ext, on=["ano", "grupo"], how="left")
    g["acidentes_por_km"] = (g["acidentes"] / g["km"]).round(3)
    g["mortos_por_100km"] = (g["mortos"] / g["km"] * 100).round(1)
    g["mortos_por_100_acidentes"] = (g["mortos"] / g["acidentes"] * 100).round(1)
    g["pct_fatais"] = (g["fatais"] / g["acidentes"] * 100).round(1)
    g["pct_colisao_frontal"] = (g["frontais"] / g["acidentes"] * 100).round(1)
    g["km"] = g["km"].round(1)
    return g


def main() -> None:
    arq_prf = DIR_OUT / "prf_br116_ba.parquet"
    if not arq_prf.exists():
        sys.exit(f"Rode antes: python src/extract/prf.py (não achei {arq_prf})")
    if not ARQ_DIM.exists():
        sys.exit(f"Não achei a tabela de trechos em {ARQ_DIM}")

    dim = ler_dim()
    validar_dim(dim)
    prf = pd.read_parquet(arq_prf)
    prf["data"] = pd.to_datetime(prf["data"])
    cl = classificar(prf, dim)
    cl = marcar_km_incompativel(cl)
    cl.to_parquet(DIR_OUT / "prf_br116_ba_classificado.parquet", index=False)

    sem = (cl["grupo_oficial"] == "sem_trecho").sum()
    inc = cl["grupo_oficial"] == "km_incompativel"
    print(f"Acidentes classificados: {len(cl) - sem - inc.sum()} de {len(cl)} "
          f"({sem} sem trecho; {inc.sum()} com km incompatível com o município, "
          f"{(inc & cl['ano'].between(*PERIODO)).sum()} deles em {PERIODO[0]}–{PERIODO[1]})")
    cl.loc[inc, ["id", "ano", "data", "municipio", "km", "km_tipico_municipio", "latitude", "longitude"]] \
        .to_csv(DIR_OUT / "excecoes_km_incompativel.csv", index=False, sep=";")

    anos = range(cl["ano"].min(), cl["ano"].max() + 1)
    ind = indicadores(cl, km_ano(dim, anos))
    ind.to_csv(DIR_OUT / "indicadores_grupo_ano.csv", index=False, sep=";")

    foco = cl[cl["ano"].between(*PERIODO)]
    print(f"\n=== Acidentes por grupo e ano, {PERIODO[0]}–{PERIODO[1]} ===")
    print(foco.pivot_table(index="ano", columns="grupo_oficial", values="id", aggfunc="count", fill_value=0).to_string())

    p = ind[ind["ano"].between(*PERIODO) & ind["grupo"].isin(COMPARAR)]
    tot = p.groupby("grupo").agg(km_medio=("km", "mean"), acidentes=("acidentes", "sum"), mortos=("mortos", "sum"),
                                 km_ano=("km", "sum"), fatais=("fatais", "sum"), frontais=("frontais", "sum"))
    tot["acidentes_por_km_ano"] = (tot["acidentes"] / tot["km_ano"]).round(3)
    tot["mortos_por_100km_ano"] = (tot["mortos"] / tot["km_ano"] * 100).round(1)
    tot["mortos_por_100_acidentes"] = (tot["mortos"] / tot["acidentes"] * 100).round(1)
    tot["pct_fatais"] = (tot["fatais"] / tot["acidentes"] * 100).round(1)
    tot["pct_colisao_frontal"] = (tot["frontais"] / tot["acidentes"] * 100).round(1)
    print(f"\n=== Primeiros indicadores: simples x duplicada, {PERIODO[0]}–{PERIODO[1]} (sem trechos urbanos) ===")
    print(tot.drop(columns=["km_ano", "fatais", "frontais"]).round({"km_medio": 1}).T.to_string())

    c = foco[foco["grupo_oficial"].isin(COMPARAR)].copy()
    c["prf"] = c["tipo_pista"].map(sem_acento).map({"simples": "simples", "dupla": "duplicada", "multipla": "duplicada"})
    c = c[c["prf"].notna()]
    conc = (c["prf"] == c["grupo_oficial"]).mean() * 100
    print(f"\n=== Concordância tipo_pista (PRF) x classificação oficial, {PERIODO[0]}–{PERIODO[1]}: {conc:.1f}% ===")
    print(pd.crosstab(c["grupo_oficial"], c["prf"], rownames=["oficial"], colnames=["PRF"]).to_string())

    print(f"\n=== Antes e depois: trechos que mudaram de pista simples para duplicada dentro de {PERIODO[0]}–{PERIODO[1]} ===")
    mudaram = dim[(dim["grupo"] == "duplicada") & dim["valido_de"].dt.year.between(PERIODO[0] + 1, PERIODO[1])]
    for _, t in mudaram.iterrows():
        no_trecho = cl[(cl["km"] >= t["km_ini"]) & (cl["km"] < t["km_fim"]) & cl["ano"].between(*PERIODO)
                       & cl["grupo_oficial"].ne("km_incompativel")]
        corte = t["valido_de"]
        ini, fim = pd.Timestamp(PERIODO[0], 1, 1), pd.Timestamp(PERIODO[1], 12, 31)
        anos_antes, anos_depois = (corte - ini).days / 365.25, (fim - corte).days / 365.25 + 1 / 365.25
        antes, depois = no_trecho[no_trecho["data"] < corte], no_trecho[no_trecho["data"] >= corte]
        print(f"  km {t['km_ini']}–{t['km_fim']} (duplicado em {corte:%d/%m/%Y}):")
        print(f"    antes : {len(antes):4d} acidentes, {int(antes['mortos'].sum()):3d} mortos em {anos_antes:.1f} anos "
              f"-> {len(antes) / anos_antes:.1f} acidentes/ano, {antes['mortos'].sum() / anos_antes:.1f} mortos/ano")
        print(f"    depois: {len(depois):4d} acidentes, {int(depois['mortos'].sum()):3d} mortos em {anos_depois:.1f} anos "
              f"-> {len(depois) / anos_depois:.1f} acidentes/ano, {depois['mortos'].sum() / anos_depois:.1f} mortos/ano")

    print(f"\nSalvo em {DIR_OUT}: prf_br116_ba_classificado.parquet e indicadores_grupo_ano.csv")


if __name__ == "__main__":
    main()
