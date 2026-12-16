"""
Lê os CSVs de acidentes da PRF (datatran2007.csv ... datatran2026.csv), mede como
o formato muda de um ano para outro, filtra a BR-116 na Bahia e salva tudo num
esquema único.

Coloque os arquivos em:  data/raw/prf/datatranAAAA.csv

Gera em data/processed/:
  prf_esquema_por_ano.csv   formato de cada ano (colunas, datas, decimais, linhas)
  prf_vocabulario.csv       valores de cada coluna categórica, por ano
  prf_br116_ba.parquet      acidentes da BR-116/BA, 2007–2026, esquema único
e imprime o resumo e a checagem de tipo_pista no trecho de Feira de Santana.

Uso (de dentro da pasta etl/ ou com docker-compose run --rm etl ...):
  python src/extract/prf.py
"""
from __future__ import annotations

import os
import re
import sys
import unicodedata
from pathlib import Path

import pandas as pd

DATA = Path(os.environ.get("DATA_DIR", Path(__file__).resolve().parents[3] / "data"))
DIR_RAW = DATA / "raw" / "prf"
DIR_OUT = DATA / "processed"

RENOMEAR = {"condicao_metereologica": "condicao_meteorologica"}

CATEGORICAS = [
    "tipo_pista", "uso_solo", "classificacao_acidente", "fase_dia", "sentido_via",
    "condicao_meteorologica", "tracado_via", "tipo_acidente", "causa_acidente", "dia_semana",
]
MEDIDAS = ["pessoas", "mortos", "feridos_leves", "feridos_graves", "ilesos", "ignorados", "feridos", "veiculos"]

ESQUEMA = (
    ["id", "ano", "data", "horario", "dia_semana", "uf", "br", "km", "municipio",
     "causa_acidente", "tipo_acidente", "classificacao_acidente", "fase_dia", "sentido_via",
     "condicao_meteorologica", "tipo_pista", "tracado_via", "uso_solo"]
    + MEDIDAS
    + ["latitude", "longitude", "coord_valida", "regional", "delegacia", "uop", "arquivo"]
)

# A PRF trocou Urbano/Rural por Sim/Não (Sim = urbano). Confira no dicionário oficial.
USO_SOLO = {"sim": "Urbano", "urbano": "Urbano", "nao": "Rural", "rural": "Rural"}


def sem_acento(s) -> str:
    return unicodedata.normalize("NFKD", str(s)).encode("ascii", "ignore").decode()


def ler_csv(caminho: Path) -> tuple[pd.DataFrame, str, str]:
    bruto = caminho.read_bytes()
    try:
        bruto.decode("utf-8")
        enc = "utf-8"
    except UnicodeDecodeError:
        enc = "latin-1"
    cab = bruto[:5000].decode(enc, errors="replace").lstrip("﻿").splitlines()[0]
    sep = max([";", ","], key=cab.count)
    df = pd.read_csv(caminho, sep=sep, encoding=enc, quotechar='"', dtype=str, keep_default_na=False)
    df.columns = [RENOMEAR.get(c.strip().strip('"').lower(), c.strip().strip('"').lower()) for c in df.columns]
    df = df.apply(lambda s: s.str.strip())
    return df, enc, sep


def formato_data(v: str) -> str:
    if re.fullmatch(r"\d{4}-\d{2}-\d{2}", v):
        return "AAAA-MM-DD"
    if re.fullmatch(r"\d{2}/\d{2}/\d{4}", v):
        return "DD/MM/AAAA"
    if re.fullmatch(r"\d{2}/\d{2}/\d{2}", v):
        return "DD/MM/AA"
    return "outro" if v else "vazio"


def converter_data(v: str):
    f = formato_data(v)
    fmt = {"AAAA-MM-DD": "%Y-%m-%d", "DD/MM/AAAA": "%d/%m/%Y", "DD/MM/AA": "%d/%m/%y"}.get(f)
    return pd.to_datetime(v, format=fmt, errors="coerce") if fmt else pd.NaT


def numero(s: pd.Series) -> pd.Series:
    return pd.to_numeric(s.str.replace(",", ".", regex=False).replace("", None), errors="coerce")


def perfil(df: pd.DataFrame, ano: int, enc: str, sep: str) -> dict:
    km = df.get("km", pd.Series(dtype=str))
    datas = df.get("data_inversa", pd.Series(dtype=str)).map(formato_data).value_counts()
    return {
        "ano": ano, "linhas": len(df), "encoding": enc, "separador": sep,
        "formato_data": " | ".join(f"{k}:{v}" for k, v in datas.items()),
        "km_com_virgula": int(km.str.contains(",", regex=False).sum()),
        "km_com_ponto": int(km.str.contains(".", regex=False).sum()),
        "tem_coordenadas": "latitude" in df.columns,
        "colunas": ",".join(df.columns),
    }


def harmonizar(df: pd.DataFrame, ano: int, arquivo: str) -> pd.DataFrame:
    br = pd.to_numeric(df["br"].str.replace(",", "."), errors="coerce")
    df = df[(df["uf"].str.upper() == "BA") & (br == 116)].copy()
    out = pd.DataFrame(index=df.index)
    out["id"] = df["id"]
    out["ano"] = ano
    out["data"] = df["data_inversa"].map(converter_data)
    out["horario"] = df.get("horario", "")
    for c in ["dia_semana", "uf", "municipio", "causa_acidente", "tipo_acidente", "classificacao_acidente",
              "fase_dia", "sentido_via", "condicao_meteorologica", "tipo_pista", "tracado_via",
              "regional", "delegacia", "uop"]:
        out[c] = df[c] if c in df.columns else None
    out["br"] = 116
    out["km"] = numero(df["km"])
    out["uso_solo"] = df["uso_solo"].map(lambda v: USO_SOLO.get(sem_acento(v).lower(), v)) if "uso_solo" in df else None
    for c in MEDIDAS:
        out[c] = pd.to_numeric(df[c], errors="coerce").astype("Int64") if c in df.columns else pd.NA
    if "latitude" in df.columns:
        lat, lon = numero(df["latitude"]), numero(df["longitude"])
        # Bahia fica aprox. entre lat -18.4 e -8.5, lon -46.7 e -37.3. Fora disso: NULL (não adivinhar).
        ok = lat.between(-18.5, -8.4) & lon.between(-46.8, -37.2)
        out["latitude"], out["longitude"] = lat.where(ok), lon.where(ok)
        out["coord_valida"] = ok
    else:
        out["latitude"] = out["longitude"] = None
        out["coord_valida"] = False
    out["arquivo"] = arquivo
    return out[ESQUEMA]


def main() -> None:
    arquivos = sorted(DIR_RAW.glob("datatran*.csv"))
    if not arquivos:
        sys.exit(f"Nenhum datatranAAAA.csv em {DIR_RAW}")
    DIR_OUT.mkdir(parents=True, exist_ok=True)

    perfis, vocab, partes = [], [], []
    for arq in arquivos:
        m = re.search(r"(\d{4})", arq.stem)
        ano = int(m.group(1)) if m else 0
        df, enc, sep = ler_csv(arq)
        perfis.append(perfil(df, ano, enc, sep))
        for c in CATEGORICAS:
            if c in df.columns:
                for valor, n in df[c].value_counts().items():
                    vocab.append({"ano": ano, "coluna": c, "valor": valor, "n": n})
        partes.append(harmonizar(df, ano, arq.name))
        print(f"  {arq.name}: {len(df):>7} linhas, {len(partes[-1]):>5} na BR-116/BA ({enc}, sep '{sep}')")

    esquema = pd.DataFrame(perfis).sort_values("ano")
    esquema.to_csv(DIR_OUT / "prf_esquema_por_ano.csv", index=False, sep=";")
    pd.DataFrame(vocab).to_csv(DIR_OUT / "prf_vocabulario.csv", index=False, sep=";")
    prf = pd.concat(partes, ignore_index=True)
    prf.to_parquet(DIR_OUT / "prf_br116_ba.parquet", index=False)

    # --- Resumo: o que muda entre os anos
    todas = sorted({c for cols in esquema["colunas"] for c in cols.split(",")})
    presenca = pd.DataFrame({c: esquema["colunas"].str.split(",").map(lambda l, c=c: c in l) for c in todas})
    presenca.index = esquema["ano"]
    variam = [c for c in todas if not presenca[c].all()]
    print("\n=== Colunas que não existem em todos os anos ===")
    for c in variam:
        anos = presenca.index[presenca[c]].tolist()
        print(f"  {c:28s} presente em {min(anos)}–{max(anos)} ({len(anos)} anos)")
    print("\n=== Formato por ano ===")
    print(esquema[["ano", "linhas", "encoding", "separador", "formato_data", "km_com_virgula", "km_com_ponto"]].to_string(index=False))

    v = pd.DataFrame(vocab)
    print("\n=== Quantos valores diferentes cada coluna categórica tem, por ano ===")
    print(v.groupby(["ano", "coluna"])["valor"].nunique().unstack().fillna(0).astype(int).to_string())
    for c in ("tipo_pista", "uso_solo", "classificacao_acidente"):
        print(f"\n=== Valores de {c} por ano ===")
        print(v[v["coluna"] == c].pivot_table(index="valor", columns="ano", values="n", aggfunc="sum").fillna(0).astype(int).to_string())

    # --- BR-116/BA
    print("\n=== BR-116/BA ===")
    resumo = prf.groupby("ano").agg(acidentes=("id", "count"), mortos=("mortos", "sum"),
                                    data_max=("data", "max"), coord_valida=("coord_valida", "mean"),
                                    km_nulo=("km", lambda s: s.isna().sum()))
    resumo["coord_valida"] = (resumo["coord_valida"] * 100).round(1)
    print(resumo.to_string())

    # --- Checagem: o trecho de Feira já era registrado como pista dupla antes do SNV de 2022?
    trecho = prf[prf["km"].between(380, 470)].copy()
    trecho["faixa_km"] = (trecho["km"] // 10 * 10).astype(int)
    trecho["dupla"] = trecho["tipo_pista"].map(sem_acento).str.lower().isin(["dupla", "multipla"])
    print("\n=== % de acidentes registrados pela PRF como pista Dupla ou Múltipla, km 380–470 ===")
    print((trecho.pivot_table(index="faixa_km", columns="ano", values="dupla", aggfunc="mean") * 100).round(0).to_string())
    print(f"\nSalvo em {DIR_OUT}: prf_br116_ba.parquet, prf_esquema_por_ano.csv, prf_vocabulario.csv")


if __name__ == "__main__":
    main()
