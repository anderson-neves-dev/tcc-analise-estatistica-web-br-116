"""
Robustez de simples × duplicada (2018–2025) em quatro cenários:
original, sem 2020 (pandemia), sem o km 465–494 (duplicação sem data oficial) e sem os dois.
Colisão frontal: teste qui-quadrado. Mortos por acidente: razão com IC 95% por bootstrap
(10.000 reamostras de acidentes inteiros, semente fixa).

Precisa de: data/processed/prf_br116_ba_classificado.parquet (classificar.py)
Gera:       data/processed/robustez_cenarios.csv
Uso:  docker-compose run --rm etl python src/analysis/robustez.py
"""
import os
import unicodedata
from pathlib import Path

import numpy as np
import pandas as pd
from scipy.stats import chi2_contingency

DIR_OUT = Path(os.environ.get("DATA_DIR", "/app/data")) / "processed"
REAMOSTRAS = 10_000
SEMENTE = 42


def sem_acento(texto) -> str:
    return unicodedata.normalize("NFKD", str(texto)).encode("ascii", "ignore").decode().lower()


def main() -> None:
    cl = pd.read_parquet(DIR_OUT / "prf_br116_ba_classificado.parquet")
    cl = cl[cl["ano"].between(2018, 2025) & cl["grupo_oficial"].isin(["simples", "duplicada"])].copy()
    cl["frontal"] = cl["tipo_acidente"].map(sem_acento).str.contains("colisao frontal")
    cl["mortos"] = cl["mortos"].fillna(0)
    sem_data_oficial = cl["km"].between(465, 494, inclusive="left")

    cenarios = {
        "Original, 2018–2025": cl,
        "Sem 2020 (pandemia)": cl[cl["ano"] != 2020],
        "Sem o km 465–494": cl[~sem_data_oficial],
        "Sem 2020 e sem o km 465–494": cl[(cl["ano"] != 2020) & ~sem_data_oficial],
    }

    linhas = []
    print(f"{'cenário':30} {'frontal dup × simp':>20} {'p':>8} {'mortos/100 dup × simp':>22}  razão (IC 95% bootstrap)")
    for nome, d in cenarios.items():
        dup, sim = d[d.grupo_oficial == "duplicada"], d[d.grupo_oficial == "simples"]
        p_frontal = chi2_contingency(pd.crosstab(d["grupo_oficial"], d["frontal"]))[1]
        rng = np.random.default_rng(SEMENTE)
        mortos_dup, mortos_sim = dup["mortos"].to_numpy(), sim["mortos"].to_numpy()
        razoes = np.array([rng.choice(mortos_dup, mortos_dup.size).mean() / rng.choice(mortos_sim, mortos_sim.size).mean()
                           for _ in range(REAMOSTRAS)])
        ic_inf, ic_sup = np.percentile(razoes, [2.5, 97.5])
        razao = mortos_dup.mean() / mortos_sim.mean()
        linhas.append({
            "cenario": nome, "acidentes_duplicada": len(dup), "acidentes_simples": len(sim),
            "pct_frontal_duplicada": round(100 * dup.frontal.mean(), 1),
            "pct_frontal_simples": round(100 * sim.frontal.mean(), 1), "p_valor_frontal": p_frontal,
            "mortos_100_duplicada": round(100 * mortos_dup.mean(), 1),
            "mortos_100_simples": round(100 * mortos_sim.mean(), 1),
            "razao_mortos_por_acidente": round(razao, 3), "ic95_inf": round(ic_inf, 3), "ic95_sup": round(ic_sup, 3),
        })
        p_texto = "< 0,001" if p_frontal < 0.001 else f"{p_frontal:.3f}"
        print(f"{nome:30} {100*dup.frontal.mean():8.1f}% × {100*sim.frontal.mean():5.1f}% {p_texto:>8} "
              f"{100*mortos_dup.mean():12.1f} × {100*mortos_sim.mean():5.1f}   {razao:.2f} ({ic_inf:.2f}–{ic_sup:.2f})"
              f"  [{len(dup)} e {len(sim)} acidentes]")

    pd.DataFrame(linhas).to_csv(DIR_OUT / "robustez_cenarios.csv", index=False, sep=";")
    print(f"\nSalvo em {DIR_OUT}: robustez_cenarios.csv")


if __name__ == "__main__":
    main()
