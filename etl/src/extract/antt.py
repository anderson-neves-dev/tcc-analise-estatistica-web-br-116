"""
Baixa e lê o volume de tráfego nas praças de pedágio (ANTT), filtrando a ViaBahia.

A ViaBahia administrou a BR-116/BA (Feira de Santana até a divisa com MG) e a
BR-324/BA até 15/05/2025. Os dados de pedágio só existem para esse trecho.

O que faz:
  1. Baixa os CSVs de 2018 a 2025 do portal de dados abertos da ANTT.
     (2018–2024: arquivo anual; 2025: arquivo mensal consolidado.)
  2. Lê em blocos (os arquivos têm centenas de MB) e guarda só a ViaBahia.
  3. Padroniza colunas e converte mes_ano ("jan-17") para data.
  4. Salva data/processed/antt_viabahia.parquet e um modelo de planilha para
     você preencher o km de cada praça (o nome da praça nem sempre traz o km).

Uso (de dentro da pasta etl/):
  python src/extract/antt.py                 # 2018–2025
  python src/extract/antt.py --anos 2022 2023
  python src/extract/antt.py --somente-ler   # não baixa, só lê data/raw/antt
"""
from __future__ import annotations

import argparse
import os
import re
import sys
import unicodedata
from pathlib import Path

import pandas as pd
import requests

DATASET = "https://dados.antt.gov.br/dataset/5bf70ec3-b24e-4f73-99a0-78b200f5e915/resource"
ARQUIVOS = {
    2018: ("2441ec53-bc7c-4142-8da3-79f025a6fd0a", "volume-trafego-praca-pedagio-2018.csv"),
    2019: ("e48ac27c-f02e-435f-a4e3-ac35f287a3c9", "volume-trafego-praca-pedagio-2019.csv"),
    2020: ("ec91ba23-5cc4-44e7-92a0-2f73b8095b4f", "volume-trafego-praca-pedagio-2020.csv"),
    2021: ("07e6461d-01f3-4f17-ac9e-f556aaf05d7a", "volume-trafego-praca-pedagio-2021.csv"),
    2022: ("c01c6e55-1bbb-457f-9e84-40fd2f18c80a", "volume-trafego-praca-pedagio-2022.csv"),
    2023: ("e37feed2-816d-4541-897a-8c89214f6a13", "volume-trafego-praca-pedagio-2023.csv"),
    2024: ("7f622637-a442-4f3c-8360-aebc41806ca3", "volume-trafego-praca-pedagio-2024.csv"),
    2025: ("819edd78-2918-46e1-aaee-10f46427f805", "volume-trafego-praca-pedagio-2025_mensal_consolidado.csv"),
}

# Pasta data/: no Docker vem de DATA_DIR (/app/data); fora dele, tcc-br116/data
DATA = Path(os.environ.get("DATA_DIR", Path(__file__).resolve().parents[3] / "data"))
DIR_RAW = DATA / "raw" / "antt"
DIR_OUT = DATA / "processed"

MESES = {"jan": 1, "fev": 2, "mar": 3, "abr": 4, "mai": 5, "jun": 6,
         "jul": 7, "ago": 8, "set": 9, "out": 10, "nov": 11, "dez": 12}

# Nomes de coluna que variam entre anos -> nome padrão
SINONIMOS = {
    "categoria_eixo": "categoria",
    "tipo_de_cobranca": "tipo_cobranca",
    "volume": "volume_total",
}


def sem_acento(texto: str) -> str:
    return unicodedata.normalize("NFKD", str(texto)).encode("ascii", "ignore").decode()


def nome_coluna(c: str) -> str:
    c = re.sub(r"[^a-z0-9]+", "_", sem_acento(c).strip().lower()).strip("_")
    return SINONIMOS.get(c, c)


def eh_viabahia(serie: pd.Series) -> pd.Series:
    limpo = serie.astype(str).map(sem_acento).str.upper().str.replace(r"[^A-Z]", "", regex=True)
    return limpo.str.contains("VIABAHIA", na=False)


def baixar(ano: int) -> Path:
    recurso, nome = ARQUIVOS[ano]
    destino = DIR_RAW / nome
    if destino.exists() and destino.stat().st_size > 0:
        print(f"  já existe: {nome}")
        return destino
    url = f"{DATASET}/{recurso}/download/{nome}"
    print(f"  baixando {nome} (pode levar alguns minutos) ...")
    with requests.get(url, stream=True, timeout=600) as r:
        r.raise_for_status()
        tmp = destino.with_suffix(".part")
        with open(tmp, "wb") as f:
            for bloco in r.iter_content(chunk_size=1 << 20):
                f.write(bloco)
        tmp.rename(destino)
    return destino


def detectar_formato(caminho: Path) -> tuple[str, str]:
    """Descobre encoding e separador olhando a primeira linha."""
    bruto = caminho.open("rb").read(64_000)
    for enc in ("utf-8-sig", "latin-1"):
        try:
            primeira = bruto.decode(enc).splitlines()[0]
            break
        except UnicodeDecodeError:
            continue
    sep = max([";", ",", "\t", "|"], key=primeira.count)
    return enc, sep


def converter_numero(valor) -> float:
    """'1.234' (milhar) -> 1234 · '1.234,5' -> 1234.5 · '14860.0' -> 14860 · '14860' -> 14860."""
    s = str(valor).strip()
    if re.fullmatch(r"\d{1,3}(\.\d{3})+", s):
        s = s.replace(".", "")
    elif "," in s:
        s = s.replace(".", "").replace(",", ".")
    try:
        return float(s)
    except ValueError:
        return float("nan")


def converter_mes_ano(valor) -> pd.Timestamp:
    """Aceita 'jan-17', 'jan/2017', '01/2017', '2017-01' ou datas completas."""
    s = sem_acento(str(valor)).strip().lower()
    m = re.match(r"^([a-z]{3})[-/ ]?(\d{2}|\d{4})$", s)
    if m and m.group(1) in MESES:
        ano = int(m.group(2))
        ano = ano + 2000 if ano < 100 else ano
        return pd.Timestamp(ano, MESES[m.group(1)], 1)
    m = re.match(r"^(\d{1,2})[-/](\d{4})$", s)
    if m:
        return pd.Timestamp(int(m.group(2)), int(m.group(1)), 1)
    data = pd.to_datetime(s, errors="coerce", dayfirst=True)
    return data.to_period("M").to_timestamp() if pd.notna(data) else pd.NaT


def ler_viabahia(caminho: Path) -> pd.DataFrame:
    enc, sep = detectar_formato(caminho)
    print(f"  lendo {caminho.name} (encoding={enc}, sep='{sep}')")
    partes = []
    for bloco in pd.read_csv(caminho, sep=sep, encoding=enc, dtype=str, chunksize=500_000):
        bloco.columns = [nome_coluna(c) for c in bloco.columns]
        if "concessionaria" not in bloco.columns:
            sys.exit(f"Coluna 'concessionaria' não encontrada em {caminho.name}: {list(bloco.columns)}")
        partes.append(bloco[eh_viabahia(bloco["concessionaria"])])
    df = pd.concat(partes, ignore_index=True)

    df["volume_total"] = df["volume_total"].map(converter_numero)
    # Arquivos diários/mensais consolidados podem trazer 'data' em vez de 'mes_ano'
    col_data = "mes_ano" if "mes_ano" in df.columns else next((c for c in df.columns if "data" in c), None)
    df["mes"] = df[col_data].map(converter_mes_ano) if col_data else pd.NaT
    df["arquivo_origem"] = caminho.name
    return df


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--anos", type=int, nargs="+", default=list(ARQUIVOS))
    p.add_argument("--somente-ler", action="store_true")
    args = p.parse_args()

    DIR_RAW.mkdir(parents=True, exist_ok=True)
    DIR_OUT.mkdir(parents=True, exist_ok=True)

    if args.somente_ler:
        arquivos = sorted(DIR_RAW.glob("*.csv"))
    else:
        arquivos = [baixar(a) for a in args.anos if a in ARQUIVOS]

    df = pd.concat([ler_viabahia(a) for a in arquivos], ignore_index=True)
    if df.empty:
        sys.exit("Nenhuma linha da ViaBahia encontrada. Confira os nomes em 'concessionaria'.")

    colunas = [c for c in ("mes", "praca", "sentido", "tipo_de_veiculo", "categoria", "volume_total") if c in df.columns]
    df = df[colunas + ["arquivo_origem"]]
    df.to_parquet(DIR_OUT / "antt_viabahia.parquet", index=False)

    mensal = (df.groupby(["praca", "mes"], dropna=False)["volume_total"].sum().reset_index())
    mensal["dias"] = mensal["mes"].dt.days_in_month
    mensal["vmd"] = (mensal["volume_total"] / mensal["dias"]).round(0)
    mensal.to_parquet(DIR_OUT / "antt_viabahia_vmd_mensal.parquet", index=False)

    print(f"\n=== ViaBahia: {len(df)} linhas, {df['mes'].min():%m/%Y} a {df['mes'].max():%m/%Y} ===")
    print("\nPraças encontradas:")
    print(df["praca"].value_counts().to_string())
    print("\nVMD médio por praça (todos os sentidos):")
    print(mensal.groupby("praca")["vmd"].mean().round(0).to_string())
    print("\nMeses sem dado por praça:", mensal["vmd"].isna().sum())

    modelo = DIR_OUT.parent / "raw" / "pracas_viabahia.csv"
    if not modelo.exists():
        pd.DataFrame({"praca": sorted(df["praca"].dropna().unique()), "br": "", "km": ""}).to_csv(
            modelo, index=False, sep=";"
        )
        print(f"\nPreencha br e km de cada praça em: {modelo}")
    print(f"Salvo: {DIR_OUT / 'antt_viabahia.parquet'} e antt_viabahia_vmd_mensal.parquet")


if __name__ == "__main__":
    main()
