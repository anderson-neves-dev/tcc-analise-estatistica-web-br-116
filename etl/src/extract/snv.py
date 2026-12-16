"""
Baixa e lê o SNV (Sistema Nacional de Viação) do DNIT — bases geométricas (shapefile).

O que faz:
  1. Lista as versões disponíveis no acervo do DNIT (DNIT Cloud).
  2. Escolhe a última versão de cada ano (2018 a 2025, por padrão) e baixa os zips.
  3. Lê cada shapefile, filtra BR-116 na Bahia e salva em data/processed.
  4. Mostra um resumo: colunas, tipos de superfície e extensão por tipo.

Uso (de dentro da pasta etl/):
  python src/extract/snv.py                     # versões 2018–2025
  python src/extract/snv.py --anos 2020 2024    # só esses anos
  python src/extract/snv.py --versoes 202507A   # versões exatas (se a listagem falhar)
  python src/extract/snv.py --somente-ler       # não baixa, só lê o que já está em data/raw/snv
"""
from __future__ import annotations

import argparse
import os
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path
from urllib.parse import quote, unquote

import geopandas as gpd
import pandas as pd
import requests

TOKEN = "oTpPRmYs5AAdiNr"
BASE = "https://servicos.dnit.gov.br/dnitcloud"
PASTA = "/SNV Bases Geométricas (2013-Atual) (SHP)"
PAGINA_ACERVO = f"{BASE}/index.php/s/{TOKEN}"

# Pasta data/: no Docker vem de DATA_DIR (/app/data); fora dele, tcc-br116/data
DATA = Path(os.environ.get("DATA_DIR", Path(__file__).resolve().parents[3] / "data"))
DIR_RAW = DATA / "raw" / "snv"
DIR_OUT = DATA / "processed"

# Códigos de superfície do SNV (coluna ds_sup_fed). Confira no guia
# "Terminologias Rodoviárias" do DNIT e no resumo que este script imprime.
# Use ds_sup_fed, não ds_superfi: nas versões de 2022 em diante ds_superfi
# continua "PAV" em trechos que ds_sup_fed já marca como "DUP".
GRUPO_PISTA = {
    "DUP": "duplicada",
    "EOD": "em_obras_duplicacao",
    "PAV": "simples",
    "PLA": "excluir_planejada",        # trecho planejado, ainda não existe
    "IMP": "excluir_nao_pavimentada",  # implantado, sem pavimento
}

PADRAO_VERSAO = re.compile(r"^(\d{4})(\d{2})([A-Z]?)\.zip$", re.IGNORECASE)


def listar_versoes() -> list[str]:
    """Lista os zips da pasta do SNV via WebDAV público do Nextcloud."""
    pasta_url = quote(PASTA)
    tentativas = [
        (f"{BASE}/public.php/dav/files/{TOKEN}{pasta_url}/", None),
        (f"{BASE}/public.php/webdav{pasta_url}/", (TOKEN, "")),
    ]
    for url, auth in tentativas:
        try:
            r = requests.request("PROPFIND", url, auth=auth, headers={"Depth": "1"}, timeout=60)
        except requests.RequestException as erro:
            print(f"  listagem falhou em {url}: {erro}")
            continue
        if r.status_code not in (200, 207):
            print(f"  listagem respondeu {r.status_code} em {url}")
            continue
        nomes = []
        for href in ET.fromstring(r.content).iter("{DAV:}href"):
            nome = unquote(href.text.rstrip("/").split("/")[-1])
            if PADRAO_VERSAO.match(nome):
                nomes.append(nome)
        if nomes:
            return sorted(set(nomes))
    return []


def escolher_por_ano(nomes: list[str], anos: list[int]) -> list[str]:
    """Para cada ano pedido, pega a última versão publicada naquele ano."""
    por_ano: dict[int, str] = {}
    for nome in nomes:
        m = PADRAO_VERSAO.match(nome)
        ano = int(m.group(1))
        if ano in anos and (ano not in por_ano or nome > por_ano[ano]):
            por_ano[ano] = nome
    faltando = sorted(set(anos) - set(por_ano))
    if faltando:
        print(f"  aviso: nenhuma versão encontrada para {faltando}")
    return [por_ano[a] for a in sorted(por_ano)]


def baixar(nome: str) -> Path:
    destino = DIR_RAW / nome
    if destino.exists() and destino.stat().st_size > 0:
        print(f"  já existe: {destino.name}")
        return destino
    url = f"{BASE}/index.php/s/{TOKEN}/download?path={quote(PASTA)}&files={quote(nome)}"
    print(f"  baixando {nome} ...")
    with requests.get(url, stream=True, timeout=300) as r:
        r.raise_for_status()
        tmp = destino.with_suffix(".part")
        with open(tmp, "wb") as f:
            for bloco in r.iter_content(chunk_size=1 << 20):
                f.write(bloco)
        tmp.rename(destino)
    return destino


def ler_br116_ba(zip_path: Path) -> gpd.GeoDataFrame:
    gdf = gpd.read_file(f"zip://{zip_path}")
    gdf.columns = [c.lower() for c in gdf.columns]
    br = pd.to_numeric(gdf["vl_br"], errors="coerce")
    gdf = gdf[(br == 116) & (gdf["sg_uf"].str.upper() == "BA")].copy()

    for col in ("vl_km_inic", "vl_km_fina", "vl_extensa"):
        if col in gdf.columns:
            gdf[col] = pd.to_numeric(gdf[col].astype(str).str.replace(",", "."), errors="coerce")

    sup = gdf.get("ds_sup_fed", pd.Series(index=gdf.index, dtype=object)).astype(str).str.strip().str.upper()
    gdf["grupo_pista"] = sup.map(GRUPO_PISTA).fillna("outro")
    gdf["arquivo_versao"] = zip_path.stem
    gdf["eixo_principal"] = gdf["sg_tipo_tr"].astype(str).str.upper().eq("B") if "sg_tipo_tr" in gdf.columns else True
    gdf = gdf.to_crs(4674) if gdf.crs is not None else gdf.set_crs(4674)
    return gdf


def resumir(gdf: gpd.GeoDataFrame) -> None:
    versao = gdf["arquivo_versao"].iloc[0] if len(gdf) else "?"
    print(f"\n=== SNV {versao}: {len(gdf)} segmentos da BR-116/BA ===")
    if gdf.empty:
        return
    print("Colunas:", ", ".join(gdf.columns))
    print(f"km {gdf['vl_km_inic'].min():.1f} a {gdf['vl_km_fina'].max():.1f}")
    for col in ("ds_sup_fed", "ds_superfi", "sg_tipo_tr"):
        if col in gdf.columns:
            print(f"\nValores de {col}:")
            print(gdf[col].value_counts(dropna=False).to_string())
    # Só o eixo principal (B): contornos, anéis e acessos repetem faixas de km
    eixo = gdf[gdf["sg_tipo_tr"].astype(str).str.upper() == "B"] if "sg_tipo_tr" in gdf.columns else gdf
    print("\nExtensão (km) por grupo de pista — só eixo principal (sg_tipo_tr = B):")
    print(eixo.groupby("grupo_pista")["vl_extensa"].sum().round(1).to_string())
    dup = eixo[eixo["grupo_pista"].isin(["duplicada", "em_obras_duplicacao"])]
    if len(dup):
        print("\nSegmentos duplicados ou em obras:")
        cols = [c for c in ("vl_km_inic", "vl_km_fina", "vl_extensa", "ds_sup_fed", "ds_local_i", "ds_local_f") if c in dup.columns]
        print(dup.sort_values("vl_km_inic")[cols].to_string(index=False))
    outros = gdf.loc[gdf["grupo_pista"] == "outro", "ds_sup_fed"].unique()
    if len(outros):
        print(f"\nAtenção: códigos de superfície sem grupo definido: {list(outros)}. "
              "Ajuste GRUPO_PISTA se algum for pista simples ou duplicada.")


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--anos", type=int, nargs="+", default=list(range(2018, 2026)))
    p.add_argument("--versoes", nargs="+", help="nomes exatos, ex.: 202507A")
    p.add_argument("--somente-ler", action="store_true")
    args = p.parse_args()

    DIR_RAW.mkdir(parents=True, exist_ok=True)
    DIR_OUT.mkdir(parents=True, exist_ok=True)

    if args.somente_ler:
        zips = sorted(DIR_RAW.glob("*.zip"))
    else:
        if args.versoes:
            nomes = [v if v.lower().endswith(".zip") else f"{v}.zip" for v in args.versoes]
        else:
            print("Listando versões do SNV no acervo do DNIT ...")
            todas = listar_versoes()
            if not todas:
                sys.exit(
                    "Não consegui listar as versões. Abra o acervo no navegador:\n"
                    f"  {PAGINA_ACERVO}\n"
                    f"entre na pasta '{PASTA.strip('/')}', anote os nomes (ex.: 202507A) e rode:\n"
                    "  python src/extract/snv.py --versoes 201812A 201912A ..."
                )
            print(f"  {len(todas)} versões encontradas ({todas[0]} a {todas[-1]})")
            nomes = escolher_por_ano(todas, args.anos)
        zips = [baixar(n) for n in nomes]

    if not zips:
        sys.exit(f"Nenhum zip em {DIR_RAW}")

    partes = []
    for z in zips:
        gdf = ler_br116_ba(z)
        resumir(gdf)
        partes.append(gdf)

    tudo = pd.concat(partes, ignore_index=True)
    tudo = gpd.GeoDataFrame(tudo, geometry="geometry", crs=4674)
    saida = DIR_OUT / "snv_br116_ba.parquet"
    tudo.to_parquet(saida)
    print(f"\nSalvo: {saida} ({len(tudo)} linhas, {tudo['arquivo_versao'].nunique()} versões)")


if __name__ == "__main__":
    main()
