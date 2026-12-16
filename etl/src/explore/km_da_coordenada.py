"""
Descobre em que km da BR-116/BA fica uma coordenada (latitude, longitude).

Faz a conta de dois jeitos, para um conferir o outro:
  1. SNV: projeta o ponto sobre a linha do segmento mais próximo (versão mais
     recente, eixo principal) e interpola o km dentro do segmento.
  2. PRF: km mediano dos acidentes registrados a até 1 km do ponto.

Com --fim-duplicacao, grava o resultado na tabela de trechos: a duplicação ao sul
de Feira (trechos T08) termina nesse km, e daí até o km 500 vira pista simples.

Uso:
  python src/explore/km_da_coordenada.py -12.578774 -39.510451
  python src/explore/km_da_coordenada.py -12.578774 -39.510451 --fim-duplicacao
"""
from __future__ import annotations

import argparse
import os
import sys
from pathlib import Path

import geopandas as gpd
import pandas as pd
from shapely.geometry import Point
from shapely.ops import linemerge

DATA = Path(os.environ.get("DATA_DIR", Path(__file__).resolve().parents[3] / "data"))
DIR_OUT = DATA / "processed"
ARQ_DIM = DATA / "ref" / "dim_trecho_periodo.csv"
CRS_METROS = 31984  # SIRGAS 2000 / UTM 24S (cobre a BR-116 na Bahia)


def km_pelo_snv(lat: float, lon: float, km_referencia: float | None) -> tuple[float, float, str]:
    snv = gpd.read_parquet(DIR_OUT / "snv_br116_ba.parquet")
    snv = snv[snv["arquivo_versao"] == snv["arquivo_versao"].max()]
    if "eixo_principal" in snv.columns:
        snv = snv[snv["eixo_principal"]]
    snv = snv.to_crs(CRS_METROS)
    ponto = gpd.GeoSeries([Point(lon, lat)], crs=4674).to_crs(CRS_METROS).iloc[0]
    dist = snv.geometry.distance(ponto)
    seg = snv.loc[dist.idxmin()]
    linha = seg.geometry
    if linha.geom_type == "MultiLineString":
        linha = linemerge(linha)
    if linha.geom_type == "MultiLineString":  # partes soltas: usa a mais próxima
        print("  aviso: segmento do SNV em várias partes; km aproximado")
        linha = min(linha.geoms, key=lambda g: g.distance(ponto))
    frac = linha.project(ponto) / linha.length
    km_ini, km_fim = float(seg["vl_km_inic"]), float(seg["vl_km_fina"])
    a = km_ini + frac * (km_fim - km_ini)   # linha desenhada no sentido do km
    b = km_fim - frac * (km_fim - km_ini)   # linha desenhada no sentido contrário
    if km_referencia is not None:
        km = a if abs(a - km_referencia) <= abs(b - km_referencia) else b
    else:
        print("  aviso: sem acidentes por perto para conferir o sentido da linha; assumindo o sentido do km")
        km = a
    return round(km, 1), round(float(dist.min()), 0), f"{seg['arquivo_versao']} ({km_ini}–{km_fim})"


def km_pela_prf(lat: float, lon: float) -> tuple[float | None, int]:
    prf = pd.read_parquet(DIR_OUT / "prf_br116_ba.parquet", columns=["km", "latitude", "longitude"]).dropna()
    pts = gpd.GeoDataFrame(prf, geometry=gpd.points_from_xy(prf["longitude"], prf["latitude"]), crs=4674).to_crs(CRS_METROS)
    ponto = gpd.GeoSeries([Point(lon, lat)], crs=4674).to_crs(CRS_METROS).iloc[0]
    perto = pts[pts.geometry.distance(ponto) <= 1000]
    return (round(float(perto["km"].median()), 1) if len(perto) else None), len(perto)


def aplicar_fim_duplicacao(km: float) -> None:
    dim = pd.read_csv(ARQ_DIM, sep=";", dtype=str)
    if not 465 < km < 520:
        sys.exit(f"km {km} fora do esperado (465–520). Nada foi alterado.")
    t08 = dim["id_trecho"].str.startswith("T08")
    t09 = dim["id_trecho"] == "T09"
    t10 = dim["id_trecho"] == "T10"
    fim_t09 = float(dim.loc[t09, "km_fim"].iloc[0]) if t09.any() else 500.0
    dim.loc[t08, "km_fim"] = f"{km:.1f}"
    dim.loc[t08 & (dim["grupo"] == "duplicada"), "observacao"] = (
        "SNV marca PAV em todas as versoes; fim da duplicacao confirmado visualmente no Google Maps "
        "(-12.578774, -39.510451, Paraguassu, Rafael Jambeiro)")
    if km >= fim_t09:  # a duplicação engole o T09 inteiro
        dim = dim[~t09]
        dim.loc[t10, "km_ini"] = f"{km:.1f}"
    else:
        dim.loc[t09, ["km_ini", "grupo", "fonte", "observacao"]] = [
            f"{km:.1f}", "simples", "Verificacao visual Google Maps + SNV",
            "Ao sul do fim da duplicacao (Paraguassu)"]
    dim.to_csv(ARQ_DIM, sep=";", index=False)
    print(f"Tabela atualizada: duplicação ao sul de Feira termina no km {km:.1f}.")


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("lat", type=float)
    p.add_argument("lon", type=float)
    p.add_argument("--fim-duplicacao", action="store_true", help="grava o km na tabela de trechos")
    a = p.parse_args()

    km_prf, n = km_pela_prf(a.lat, a.lon)
    km_snv, dist, seg = km_pelo_snv(a.lat, a.lon, km_prf)
    print(f"Ponto ({a.lat}, {a.lon})")
    print(f"  SNV: km {km_snv}  (ponto a {dist:.0f} m da linha da rodovia; segmento {seg})")
    print(f"  PRF: km {km_prf}  (mediana de {n} acidentes a até 1 km do ponto)" if km_prf is not None
          else "  PRF: nenhum acidente a até 1 km do ponto")
    if dist > 500:
        print("  Atenção: o ponto está a mais de 500 m da rodovia. Confira a coordenada.")
    if km_prf is not None and abs(km_prf - km_snv) > 2:
        print("  Atenção: SNV e PRF diferem em mais de 2 km. Confira antes de aplicar.")

    if a.fim_duplicacao:
        aplicar_fim_duplicacao(km_snv)


if __name__ == "__main__":
    main()