"""
Taxas de acidentes e mortos por volume de tráfego (veículos-km), simples x duplicada,
no trecho da BR-116/BA coberto pelas praças de pedágio da ViaBahia.

Cada praça representa a rodovia até o meio do caminho para a praça vizinha.
A exposição de cada mês = km do trecho x VMD da praça naquele mês x dias do mês.

Precisa de:
  data/processed/prf_br116_ba_classificado.parquet   (classificar.py)
  data/processed/antt_viabahia_vmd_mensal.parquet    (antt.py)
  data/raw/pracas_viabahia.csv                       (km de cada praça, da ANTT)
  data/ref/dim_trecho_periodo.csv

Gera em data/processed/:
  taxas_trafego_grupo.csv   taxas por grupo (simples x duplicada)
  taxas_trafego_zona.csv    taxas por zona de praça e grupo
  taxas_trafego_razao.csv   razão duplicada / simples com IC 95%

Uso:  docker-compose run --rm etl python src/analysis/normalizar_trafego.py
"""
from __future__ import annotations

import os
import re
import sys
from pathlib import Path

import numpy as np
import pandas as pd

DATA = Path(os.environ.get("DATA_DIR", Path(__file__).resolve().parents[3] / "data"))
DIR_OUT = DATA / "processed"
INICIO_KM = 430.0             # início da comparação: fim do perímetro urbano de Feira
FIM_KM = 950.0
PERIODO = ("2018-01-01", "2025-04-30")   # maio/2025 incompleto: concessão terminou em 15/05/2025
GRUPOS = ["duplicada", "simples"]
Z = 1.96


def num_praca(s) -> int | None:
    m = re.search(r"(\d+)", str(s))
    return int(m.group(1)) if m else None


def zonas(pracas: pd.DataFrame) -> pd.DataFrame:
    p = pracas[pracas["br"] == 116].sort_values("km").reset_index(drop=True)
    meios = ((p["km"].values[:-1] + p["km"].values[1:]) / 2).tolist()
    p["z_ini"] = [INICIO_KM] + meios
    p["z_fim"] = meios + [FIM_KM]
    return p


def razao_ic(a, ea, b, eb):
    r = (a / ea) / (b / eb)
    se = np.sqrt(1 / a + 1 / b)
    return r, r * np.exp(-Z * se), r * np.exp(Z * se)


def main() -> None:
    arqs = {"cl": DIR_OUT / "prf_br116_ba_classificado.parquet",
            "vmd": DIR_OUT / "antt_viabahia_vmd_mensal.parquet",
            "pracas": DATA / "raw" / "pracas_viabahia.csv",
            "dim": DATA / "ref" / "dim_trecho_periodo.csv"}
    faltando = [str(a) for a in arqs.values() if not a.exists()]
    if faltando:
        sys.exit("Não achei:\n  " + "\n  ".join(faltando))

    pracas = pd.read_csv(arqs["pracas"], sep=";")
    pracas["n"] = pracas["praca"].map(num_praca)
    z = zonas(pracas)
    vmd = pd.read_parquet(arqs["vmd"])
    vmd["n"] = vmd["praca"].map(num_praca)
    vmd["mes"] = pd.to_datetime(vmd["mes"]).dt.to_period("M")
    vmd = vmd.set_index(["n", "mes"])["vmd"]
    dim = pd.read_csv(arqs["dim"], sep=";", parse_dates=["valido_de", "valido_ate"])

    ini, fim = pd.Timestamp(PERIODO[0]), pd.Timestamp(PERIODO[1])
    meses = pd.period_range(ini, fim, freq="M")

    # ---- exposição: veículos-km por zona, grupo e mês
    exp, sem_vmd = [], set()
    for _, zz in z.iterrows():
        for m in meses:
            v = vmd.get((zz["n"], m), np.nan)
            if pd.isna(v):
                sem_vmd.add((zz["n"], m))
                continue
            m_ini, m_fim = m.start_time, m.end_time.normalize()
            for _, t in dim[dim["grupo"].isin(GRUPOS)].iterrows():
                km = min(t["km_fim"], zz["z_fim"]) - max(t["km_ini"], zz["z_ini"])
                a, b = max(m_ini, t["valido_de"]), min(m_fim, t["valido_ate"])
                if km > 0 and a <= b:
                    exp.append({"praca": zz["praca"], "n": zz["n"], "grupo": t["grupo"], "mes": m,
                                "km_dia": km * ((b - a).days + 1), "veic_km": km * v * ((b - a).days + 1), "vmd": v})
    exp = pd.DataFrame(exp)

    # ---- acidentes no mesmo recorte (mesmas zonas, grupos e meses com volume)
    cl = pd.read_parquet(arqs["cl"])
    cl["data"] = pd.to_datetime(cl["data"])
    cl = cl[cl["km"].between(INICIO_KM, FIM_KM, inclusive="left") & cl["data"].between(ini, fim)
            & cl["grupo_oficial"].isin(GRUPOS)].copy()
    cl["n"] = pd.cut(cl["km"], bins=[INICIO_KM] + z["z_fim"].tolist(), labels=z["n"].tolist(), right=False).astype(int)
    cl["mes"] = cl["data"].dt.to_period("M")
    descartados = cl[[(n, m) in sem_vmd for n, m in zip(cl["n"], cl["mes"])]]
    cl = cl.drop(descartados.index)
    cl = cl.rename(columns={"grupo_oficial": "grupo"})

    # ---- por zona e grupo
    e = exp.groupby(["n", "praca", "grupo"]).agg(veic_km=("veic_km", "sum"), km_dia=("km_dia", "sum"),
                                                 vmd_medio=("vmd", "mean")).reset_index()
    a = cl.groupby(["n", "grupo"]).agg(acidentes=("id", "count"), mortos=("mortos", "sum")).reset_index()
    zona = e.merge(a, on=["n", "grupo"], how="left").fillna({"acidentes": 0, "mortos": 0})
    zona["km_medio"] = (zona["km_dia"] / ((fim - ini).days + 1)).round(1)
    zona["acid_por_milhao_vkm"] = (zona["acidentes"] / zona["veic_km"] * 1e6).round(3)
    zona["mortos_por_100milhoes_vkm"] = (zona["mortos"] / zona["veic_km"] * 1e8).round(2)
    zona = zona.merge(z[["n", "km", "z_ini", "z_fim"]], on="n").sort_values(["n", "grupo"])
    zona.to_csv(DIR_OUT / "taxas_trafego_zona.csv", index=False, sep=";")

    # ---- por grupo
    g = zona.groupby("grupo").agg(km_medio=("km_medio", "sum"), veic_km=("veic_km", "sum"),
                                  acidentes=("acidentes", "sum"), mortos=("mortos", "sum"))
    g["vmd_ponderado"] = (g["veic_km"] / (g["km_medio"] * ((fim - ini).days + 1))).round(0)
    g["acid_por_milhao_vkm"] = (g["acidentes"] / g["veic_km"] * 1e6).round(3)
    g["mortos_por_100milhoes_vkm"] = (g["mortos"] / g["veic_km"] * 1e8).round(2)
    g.to_csv(DIR_OUT / "taxas_trafego_grupo.csv", sep=";")

    pd.set_option("display.width", 200)
    print(f"Recorte: km {INICIO_KM:.0f} a {FIM_KM:.0f} (trecho da ViaBahia), {ini:%m/%Y} a {fim:%m/%Y}")
    print("\n=== Zonas de cada praça ===")
    for _, zz in z.iterrows():
        print(f"  {zz['praca']} (km {zz['km']:.1f}) representa o km {zz['z_ini']:.0f} a {zz['z_fim']:.0f}")

    print("\n=== Taxas por zona e grupo ===")
    cols = ["praca", "grupo", "km_medio", "vmd_medio", "acidentes", "mortos", "acid_por_milhao_vkm", "mortos_por_100milhoes_vkm"]
    print(zona[cols].round({"vmd_medio": 0}).to_string(index=False))

    print("\n=== Simples x duplicada, normalizado pelo tráfego ===")
    print(g[["km_medio", "vmd_ponderado", "acidentes", "mortos", "acid_por_milhao_vkm", "mortos_por_100milhoes_vkm"]].T.to_string())

    if set(GRUPOS) <= set(g.index):
        d, s = g.loc["duplicada"], g.loc["simples"]
        print("\n=== Razão duplicada / simples (IC 95%) ===")
        razoes = []
        for rot, col in [("acidentes por veículo-km", "acidentes"), ("mortos por veículo-km", "mortos")]:
            if d[col] > 0 and s[col] > 0:
                r, lo, hi = razao_ic(d[col], d["veic_km"], s[col], s["veic_km"])
                sentido = f"{abs(r - 1) * 100:.0f}% {'menor' if r < 1 else 'maior'} na duplicada"
                sig = "significativo" if (hi < 1 or lo > 1) else "não significativo"
                print(f"  {rot:25s}: {r:.2f} (IC 95%: {lo:.2f}–{hi:.2f}) -> {sentido}, {sig}")
                razoes.append({"medida": rot, "razao": round(r, 3), "ic95_inf": round(lo, 3),
                               "ic95_sup": round(hi, 3), "significativo": hi < 1 or lo > 1})
        pd.DataFrame(razoes).to_csv(DIR_OUT / "taxas_trafego_razao.csv", index=False, sep=";")

    print(f"\nMeses sem volume (excluídos): {len(sem_vmd)} | acidentes descartados por isso: {len(descartados)}")
    print(f"Salvo em {DIR_OUT}: taxas_trafego_grupo.csv, taxas_trafego_zona.csv e taxas_trafego_razao.csv")


if __name__ == "__main__":
    main()
