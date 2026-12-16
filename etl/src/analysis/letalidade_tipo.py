"""
Letalidade por tipo de acidente na BR-116/BA, e participação de cada tipo na
pista duplicada e na simples.

Precisa de:
  data/processed/prf_br116_ba.parquet               (prf.py)
  data/processed/prf_br116_ba_classificado.parquet  (classificar.py; opcional, para a tabela 2)

Gera em data/processed/:
  letalidade_por_tipo.csv         acidentes, mortos e mortos por 100 acidentes, por tipo
  tipo_por_grupo.csv              % de cada tipo na duplicada e na simples, com a letalidade

Uso:  docker-compose run --rm etl python src/analysis/letalidade_tipo.py
"""
from __future__ import annotations

import os
import sys
import unicodedata
from pathlib import Path

import pandas as pd

DATA = Path(os.environ.get("DATA_DIR", Path(__file__).resolve().parents[3] / "data"))
DIR_OUT = DATA / "processed"
PERIODO = (2018, 2025)
MIN_ACIDENTES = 30   # tipos com menos casos ficam no CSV, mas fora da tabela impressa


def sem_acento(s) -> str:
    return unicodedata.normalize("NFKD", str(s)).encode("ascii", "ignore").decode().lower().strip()


def letalidade(d: pd.DataFrame) -> pd.DataFrame:
    t = d.groupby("tipo_acidente").agg(acidentes=("id", "count"), mortos=("mortos", "sum"))
    t["pct_acidentes"] = (t["acidentes"] / t["acidentes"].sum() * 100).round(1)
    t["pct_mortes"] = (t["mortos"] / t["mortos"].sum() * 100).round(1)
    t["mortos_por_100_acidentes"] = (t["mortos"] / t["acidentes"] * 100).round(1)
    return t.sort_values("mortos_por_100_acidentes", ascending=False)


def main() -> None:
    arq = DIR_OUT / "prf_br116_ba.parquet"
    if not arq.exists():
        sys.exit(f"Rode antes: python src/extract/prf.py (não achei {arq})")
    pd.set_option("display.width", 200)

    # ---- 1. letalidade por tipo, BR-116/BA inteira
    d = pd.read_parquet(arq)
    d = d[d["ano"].between(*PERIODO)]
    t = letalidade(d)
    t.to_csv(DIR_OUT / "letalidade_por_tipo.csv", sep=";")
    print(f"=== Letalidade por tipo de acidente, BR-116/BA, {PERIODO[0]}–{PERIODO[1]} "
          f"(tipos com pelo menos {MIN_ACIDENTES} acidentes) ===")
    print(t[t["acidentes"] >= MIN_ACIDENTES].to_string())

    oposto = t.index.map(sem_acento).isin(["colisao frontal", "colisao lateral sentido oposto"])
    print(f"\nColisões entre veículos em sentido oposto (frontal + lateral sentido oposto): "
          f"{t.loc[oposto, 'pct_acidentes'].sum():.1f}% dos acidentes e {t.loc[oposto, 'pct_mortes'].sum():.1f}% das mortes")

    # ---- 2. participação de cada tipo na duplicada e na simples
    arq_cl = DIR_OUT / "prf_br116_ba_classificado.parquet"
    if not arq_cl.exists():
        print(f"\n(Tabela 2 pulada: rode classificar.py para gerar {arq_cl.name})")
        return
    cl = pd.read_parquet(arq_cl)
    cl = cl[cl["ano"].between(*PERIODO) & cl["grupo_oficial"].isin(["duplicada", "simples"])]
    pct = pd.crosstab(cl["tipo_acidente"], cl["grupo_oficial"], normalize="columns") * 100
    g = pct.round(1).rename(columns={"duplicada": "pct_na_duplicada", "simples": "pct_na_simples"})
    g["mortos_por_100_acidentes"] = t["mortos_por_100_acidentes"]
    g["acidentes_total"] = t["acidentes"]
    g = g.sort_values("mortos_por_100_acidentes", ascending=False)
    g.to_csv(DIR_OUT / "tipo_por_grupo.csv", sep=";")
    print(f"\n=== Participação de cada tipo na duplicada e na simples, {PERIODO[0]}–{PERIODO[1]} "
          f"(sem trechos urbanos), ordenado pela letalidade ===")
    print(g[g["acidentes_total"] >= MIN_ACIDENTES].drop(columns="acidentes_total").to_string())

    print(f"\nSalvo em {DIR_OUT}: letalidade_por_tipo.csv e tipo_por_grupo.csv")


if __name__ == "__main__":
    main()
