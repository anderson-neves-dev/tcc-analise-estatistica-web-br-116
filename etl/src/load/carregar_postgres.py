"""
Carrega os dados tratados no PostgreSQL/PostGIS, no modelo dimensional (estrela).

Carga completa a cada execução: o schema "dw" é apagado e recriado, tudo dentro de
UMA transação. Se qualquer etapa ou checagem falhar, nada é gravado (rollback).

Lê de data/:
  processed/prf_br116_ba_classificado.parquet   (classificar.py)     obrigatório
  ref/dim_trecho_periodo.csv                    (tabela de trechos)  obrigatório
  raw/pracas_viabahia.csv + processed/antt_viabahia_vmd_mensal.parquet   opcional (tráfego)
  processed/snv_br116_ba.parquet                (snv.py)             opcional (geometria)
  processed/*.csv das análises                  (scripts de analysis/) opcional (resultados para o site)

Cria no schema dw:
  dim_tempo, dim_trecho, dim_tipo_acidente, dim_causa, dim_condicao, dim_local,
  fato_acidente (com ponto geográfico), ponte_tracado, excecao,
  dim_praca, fato_trafego_mensal, snv_segmento, resultado_analise,
  vw_indicadores_grupo_ano (view)

Uso (com o banco no ar: docker-compose up -d db):
  docker-compose run --rm etl python src/load/carregar_postgres.py
"""
from __future__ import annotations

import json
import os
import sys
from datetime import datetime, timezone
from pathlib import Path

import pandas as pd
from sqlalchemy import create_engine, text

DATA = Path(os.environ.get("DATA_DIR", Path(__file__).resolve().parents[3] / "data"))
URL = os.environ.get("DATABASE_URL", "").replace("postgresql://", "postgresql+psycopg2://", 1)

ARQ = {
    "acidentes": DATA / "processed" / "prf_br116_ba_classificado.parquet",
    "trechos": DATA / "ref" / "dim_trecho_periodo.csv",
    "pracas": DATA / "raw" / "pracas_viabahia.csv",
    "vmd": DATA / "processed" / "antt_viabahia_vmd_mensal.parquet",
    "snv": DATA / "processed" / "snv_br116_ba.parquet",
}

# Resultados das análises que o site mostra prontos (nome no banco: arquivo gerado pelo script).
RESULTADOS = {
    "teste_grupos": "teste_simples_duplicada.csv",           # estatistica.py
    "diferenca_em_diferencas": "diferenca_em_diferencas.csv",  # estatistica.py
    "trafego_zona": "taxas_trafego_zona.csv",                # normalizar_trafego.py
    "trafego_grupo": "taxas_trafego_grupo.csv",              # normalizar_trafego.py
    "trafego_razao": "taxas_trafego_razao.csv",              # normalizar_trafego.py
    "letalidade_tipo": "letalidade_por_tipo.csv",            # letalidade_tipo.py
    "tipo_por_grupo": "tipo_por_grupo.csv",                  # letalidade_tipo.py
    "robustez": "robustez_cenarios.csv",                     # robustez.py
}

DDL = """
CREATE EXTENSION IF NOT EXISTS postgis;
DROP SCHEMA IF EXISTS dw CASCADE;
CREATE SCHEMA dw;

CREATE TABLE dw.dim_tempo (
    data_key     integer PRIMARY KEY,          -- AAAAMMDD
    data         date NOT NULL UNIQUE,
    ano          smallint NOT NULL,
    mes          smallint NOT NULL,
    dia          smallint NOT NULL,
    trimestre    smallint NOT NULL,
    dia_semana   varchar(15) NOT NULL,
    fim_de_semana boolean NOT NULL
);

CREATE TABLE dw.dim_trecho (
    id_trecho       varchar(10) PRIMARY KEY,
    km_ini          numeric(6,1) NOT NULL,
    km_fim          numeric(6,1) NOT NULL,
    grupo           varchar(20) NOT NULL,      -- simples, duplicada, urbano
    valido_de       date NOT NULL,
    valido_ate      date NOT NULL,
    data_aproximada boolean NOT NULL,
    fonte           text,
    observacao      text,
    CHECK (km_fim > km_ini),
    CHECK (valido_ate >= valido_de)
);

CREATE TABLE dw.dim_tipo_acidente (id_tipo smallint PRIMARY KEY, descricao text NOT NULL UNIQUE);
CREATE TABLE dw.dim_causa         (id_causa smallint PRIMARY KEY, descricao text NOT NULL UNIQUE);
CREATE TABLE dw.dim_local         (id_local smallint PRIMARY KEY, municipio text NOT NULL, uf char(2) NOT NULL,
                                   UNIQUE (municipio, uf));
CREATE TABLE dw.dim_condicao (
    id_condicao            integer PRIMARY KEY,
    fase_dia               text NOT NULL,
    condicao_meteorologica text NOT NULL,
    uso_solo               text NOT NULL,
    sentido_via            text NOT NULL,
    UNIQUE (fase_dia, condicao_meteorologica, uso_solo, sentido_via)
);

CREATE TABLE dw.fato_acidente (
    id_acidente            bigint NOT NULL,      -- id da PRF (repete entre o sistema antigo e o novo)
    ano                    smallint NOT NULL,    -- por isso a chave é id + ano
    data_key               integer NOT NULL REFERENCES dw.dim_tempo,
    id_trecho              varchar(10) NOT NULL REFERENCES dw.dim_trecho,
    id_tipo                smallint NOT NULL REFERENCES dw.dim_tipo_acidente,
    id_causa               smallint NOT NULL REFERENCES dw.dim_causa,
    id_condicao            integer NOT NULL REFERENCES dw.dim_condicao,
    id_local               smallint NOT NULL REFERENCES dw.dim_local,
    horario                varchar(8),
    km                     numeric(6,1) NOT NULL,
    tipo_pista_prf         varchar(20),          -- registro do policial, guardado para comparar
    classificacao_acidente text,
    pessoas                smallint,
    mortos                 smallint NOT NULL,
    feridos_leves          smallint,
    feridos_graves         smallint,
    ilesos                 smallint,
    ignorados              smallint,
    veiculos               smallint,
    latitude               double precision,
    longitude              double precision,
    coord_valida           boolean NOT NULL,
    geom                   geometry(Point, 4674),
    arquivo_origem         text NOT NULL,
    PRIMARY KEY (id_acidente, ano)
);

CREATE TABLE dw.ponte_tracado (
    id_acidente bigint NOT NULL,
    ano         smallint NOT NULL,
    tracado     text NOT NULL,
    PRIMARY KEY (id_acidente, ano, tracado),
    FOREIGN KEY (id_acidente, ano) REFERENCES dw.fato_acidente
);

CREATE TABLE dw.excecao (
    id_acidente bigint,
    ano         smallint,
    km          numeric(8,1),
    motivo      text NOT NULL,
    detalhe     text
);

-- Resultados das análises estatísticas, guardados como estão nos CSVs (uma linha por arquivo).
CREATE TABLE dw.resultado_analise (
    nome          text PRIMARY KEY,
    arquivo       text NOT NULL,
    atualizado_em timestamptz NOT NULL,   -- data de modificação do CSV
    linhas        jsonb NOT NULL
);

CREATE TABLE dw.dim_praca (
    id_praca  smallint PRIMARY KEY,
    nome      text NOT NULL,
    br        smallint NOT NULL,
    km        numeric(7,3) NOT NULL,
    municipio text,
    latitude  double precision,
    longitude double precision,
    geom      geometry(Point, 4674)
);

CREATE TABLE dw.fato_trafego_mensal (
    id_praca      smallint NOT NULL REFERENCES dw.dim_praca,
    mes           date NOT NULL,
    volume_total  bigint,
    dias          smallint,
    vmd           numeric(10,1),
    PRIMARY KEY (id_praca, mes)
);

CREATE TABLE dw.snv_segmento (
    id_segmento    serial PRIMARY KEY,
    versao_snv     varchar(10) NOT NULL,
    km_ini         numeric(6,1),
    km_fim         numeric(6,1),
    ds_sup_fed     varchar(10),
    grupo_pista    varchar(30),
    eixo_principal boolean,
    local_inicio   text,
    local_fim      text,
    wkt            text,
    geom           geometry(MultiLineString, 4674)
);
"""

POS_CARGA = """
UPDATE dw.fato_acidente SET geom = ST_SetSRID(ST_MakePoint(longitude, latitude), 4674) WHERE coord_valida;
UPDATE dw.dim_praca     SET geom = ST_SetSRID(ST_MakePoint(longitude, latitude), 4674) WHERE latitude IS NOT NULL;
UPDATE dw.snv_segmento  SET geom = ST_Multi(ST_GeomFromText(wkt, 4674)) WHERE wkt IS NOT NULL;
ALTER TABLE dw.snv_segmento DROP COLUMN wkt;

CREATE INDEX ON dw.fato_acidente (data_key);
CREATE INDEX ON dw.fato_acidente (id_trecho);
CREATE INDEX ON dw.fato_acidente (id_tipo);
CREATE INDEX ON dw.fato_acidente USING gist (geom);
CREATE INDEX ON dw.snv_segmento USING gist (geom);

CREATE VIEW dw.vw_indicadores_grupo_ano AS
SELECT t.ano,
       tr.grupo,
       count(*)                                                        AS acidentes,
       sum(f.mortos)                                                   AS mortos,
       sum(f.feridos_graves)                                           AS feridos_graves,
       round(100.0 * sum(f.mortos) / count(*), 1)                      AS mortos_por_100_acidentes,
       round(100.0 * avg((f.mortos > 0)::int), 1)                      AS pct_acidentes_fatais,
       round(100.0 * avg((ta.descricao = 'Colisão frontal')::int), 1)  AS pct_colisao_frontal
FROM dw.fato_acidente f
JOIN dw.dim_tempo t          ON t.data_key = f.data_key
JOIN dw.dim_trecho tr        ON tr.id_trecho = f.id_trecho
JOIN dw.dim_tipo_acidente ta ON ta.id_tipo = f.id_tipo
GROUP BY t.ano, tr.grupo;
"""

NAO_INFORMADO = "Não informado"


def texto(s: pd.Series) -> pd.Series:
    s = s.astype("string").str.strip()
    return s.mask(s.isna() | (s == "") | (s.str.upper().isin(["NA", "NULL", "(NULL)"])), NAO_INFORMADO)


def dimensao(valores: pd.DataFrame, chave: str) -> pd.DataFrame:
    d = valores.drop_duplicates().sort_values(list(valores.columns)).reset_index(drop=True)
    d.insert(0, chave, range(1, len(d) + 1))
    return d


def inserir(conn, df: pd.DataFrame, tabela: str) -> None:
    df.to_sql(tabela, conn, schema="dw", if_exists="append", index=False, method="multi", chunksize=1000)


def ler_resultados() -> list[dict]:
    """Lê os CSVs das análises que existirem e devolve uma linha por arquivo, com o conteúdo em JSON."""
    lidos = []
    for nome, arquivo in RESULTADOS.items():
        caminho = DATA / "processed" / arquivo
        if not caminho.exists():
            continue
        tabela = pd.read_csv(caminho, sep=";")
        linhas = json.loads(tabela.to_json(orient="records", force_ascii=False))
        modificado = datetime.fromtimestamp(caminho.stat().st_mtime, tz=timezone.utc)
        lidos.append({"nome": nome, "arquivo": arquivo, "atualizado_em": modificado,
                      "linhas": json.dumps(linhas, ensure_ascii=False)})
    return lidos


def main() -> None:
    if not URL:
        sys.exit("DATABASE_URL não definida. Confira o arquivo .env.")
    for nome in ("acidentes", "trechos"):
        if not ARQ[nome].exists():
            sys.exit(f"Não achei {ARQ[nome]}. Rode antes os scripts anteriores.")

    # ---------------- preparar (em memória, antes de abrir a transação)
    ac = pd.read_parquet(ARQ["acidentes"])
    if "km_tipico_municipio" not in ac.columns:
        sys.exit("O arquivo classificado é antigo. Rode antes: python src/transform/classificar.py")
    lidos = len(ac)
    exc = []

    # O mesmo id aparece em anos diferentes para acidentes diferentes (sistemas antigo e novo
    # da PRF). Só é duplicata de verdade o mesmo id no mesmo ano.
    dup = ac.duplicated(["id", "ano"], keep="last")
    for _, r in ac[dup].iterrows():
        exc.append({"id_acidente": r["id"], "ano": r["ano"], "km": r["km"], "motivo": "id duplicado",
                    "detalhe": "mantido o registro mais recente"})
    ac = ac[~dup]

    sem = ac["grupo_oficial"].eq("sem_trecho") | ac["id_trecho"].isna()
    for _, r in ac[sem].iterrows():
        exc.append({"id_acidente": r["id"], "ano": r["ano"], "km": r["km"], "motivo": "sem trecho",
                    "detalhe": "km ou data fora da tabela de trechos"})
    ac = ac[~sem].copy()

    ac["data"] = pd.to_datetime(ac["data"])
    sem_data = ac["data"].isna()
    for _, r in ac[sem_data].iterrows():
        exc.append({"id_acidente": r["id"], "ano": r["ano"], "km": r["km"], "motivo": "data inválida", "detalhe": None})
    ac = ac[~sem_data].copy()

    for c in ["tipo_acidente", "causa_acidente", "municipio", "uf", "fase_dia",
              "condicao_meteorologica", "uso_solo", "sentido_via"]:
        ac[c] = texto(ac[c])

    # km incompatível com o município: marcado pelo classificar.py (a regra está explicada lá).
    # O km não é corrigido: o registro sai da análise e fica na tabela de exceções.
    inc = ac["grupo_oficial"].eq("km_incompativel")
    for _, r in ac[inc].iterrows():
        exc.append({"id_acidente": r["id"], "ano": r["ano"], "km": r["km"],
                    "motivo": "km incompatível com o município",
                    "detalhe": f"{r['municipio']}: km {r['km']:.1f}, km típico do município {r['km_tipico_municipio']:.0f}"})
    ac = ac[~inc].copy()

    tipos = dimensao(ac[["tipo_acidente"]].rename(columns={"tipo_acidente": "descricao"}), "id_tipo")
    causas = dimensao(ac[["causa_acidente"]].rename(columns={"causa_acidente": "descricao"}), "id_causa")
    locais = dimensao(ac[["municipio", "uf"]], "id_local")
    cond_cols = ["fase_dia", "condicao_meteorologica", "uso_solo", "sentido_via"]
    condicoes = dimensao(ac[cond_cols], "id_condicao")

    ac = (ac.merge(tipos, left_on="tipo_acidente", right_on="descricao").drop(columns="descricao")
            .merge(causas, left_on="causa_acidente", right_on="descricao").drop(columns="descricao")
            .merge(locais, on=["municipio", "uf"])
            .merge(condicoes, on=cond_cols))

    fato = pd.DataFrame({
        "id_acidente": pd.to_numeric(ac["id"]).astype("int64"),
        "ano": ac["ano"].astype(int),
        "data_key": ac["data"].dt.strftime("%Y%m%d").astype(int),
        "id_trecho": ac["id_trecho"],
        "id_tipo": ac["id_tipo"], "id_causa": ac["id_causa"],
        "id_condicao": ac["id_condicao"], "id_local": ac["id_local"],
        "horario": ac["horario"].astype("string").str.slice(0, 8),
        "km": ac["km"].round(1),
        "tipo_pista_prf": ac["tipo_pista"],
        "classificacao_acidente": ac["classificacao_acidente"],
        **{c: ac[c] for c in ["pessoas", "feridos_leves", "feridos_graves", "ilesos", "ignorados", "veiculos"]},
        "mortos": ac["mortos"].fillna(0).astype(int),
        "latitude": ac["latitude"], "longitude": ac["longitude"],
        "coord_valida": ac["coord_valida"].fillna(False).astype(bool),
        "arquivo_origem": ac["arquivo"],
    })

    ponte = ac[["id", "ano", "tracado_via"]].dropna()
    ponte = ponte.assign(tracado=ponte["tracado_via"].astype(str).str.split(";")).explode("tracado")
    ponte["tracado"] = ponte["tracado"].str.strip()
    ponte = ponte[ponte["tracado"] != ""]
    ponte = pd.DataFrame({"id_acidente": pd.to_numeric(ponte["id"]).astype("int64"),
                          "ano": ponte["ano"].astype(int),
                          "tracado": ponte["tracado"]}).drop_duplicates()

    tr = pd.read_csv(ARQ["trechos"], sep=";", parse_dates=["valido_de", "valido_ate"])
    tr["data_aproximada"] = tr["data_aproximada"].astype(str).str.lower().eq("sim")

    # ---------------- gravar (uma transação só)
    engine = create_engine(URL)
    with engine.begin() as conn:
        conn.exec_driver_sql(DDL)

        conn.execute(text("""
            INSERT INTO dw.dim_tempo
            SELECT to_char(d, 'YYYYMMDD')::int, d, extract(year FROM d), extract(month FROM d), extract(day FROM d),
                   extract(quarter FROM d),
                   (ARRAY['segunda-feira','terça-feira','quarta-feira','quinta-feira','sexta-feira','sábado','domingo'])
                       [extract(isodow FROM d)::int],
                   extract(isodow FROM d) >= 6
            FROM (SELECT g::date AS d   -- timestamp SEM fuso: evita perder dias com horário de verão
                  FROM generate_series(CAST(:ini AS timestamp), CAST(:fim AS timestamp), interval '1 day') AS g) s
        """), {"ini": str(ac["data"].min().date()), "fim": str(ac["data"].max().date())})

        inserir(conn, tr, "dim_trecho")
        inserir(conn, tipos, "dim_tipo_acidente")
        inserir(conn, causas, "dim_causa")
        inserir(conn, locais, "dim_local")
        inserir(conn, condicoes, "dim_condicao")
        inserir(conn, fato, "fato_acidente")
        inserir(conn, ponte, "ponte_tracado")
        if exc:
            inserir(conn, pd.DataFrame(exc), "excecao")

        resultados = ler_resultados()
        for r in resultados:
            conn.execute(text("""
                INSERT INTO dw.resultado_analise (nome, arquivo, atualizado_em, linhas)
                VALUES (:nome, :arquivo, :atualizado_em, CAST(:linhas AS jsonb))"""), r)

        n_pracas = n_trafego = n_snv = 0
        if ARQ["pracas"].exists() and ARQ["vmd"].exists():
            pr = pd.read_csv(ARQ["pracas"], sep=";")
            pr["id_praca"] = pr["praca"].str.extract(r"(\d+)").astype(int)
            pr = pr.rename(columns={"praca": "nome"})[["id_praca", "nome", "br", "km", "municipio", "latitude", "longitude"]]
            inserir(conn, pr, "dim_praca")
            vm = pd.read_parquet(ARQ["vmd"])
            vm["id_praca"] = vm["praca"].astype(str).str.extract(r"(\d+)")[0].astype(int)
            vm = vm[vm["id_praca"].isin(pr["id_praca"])]
            vm = pd.DataFrame({"id_praca": vm["id_praca"], "mes": pd.to_datetime(vm["mes"]).dt.date,
                               "volume_total": vm["volume_total"].round().astype("Int64"),
                               "dias": vm["dias"], "vmd": vm["vmd"]})
            inserir(conn, vm, "fato_trafego_mensal")
            n_pracas, n_trafego = len(pr), len(vm)

        if ARQ["snv"].exists():
            import geopandas as gpd
            s = gpd.read_parquet(ARQ["snv"])
            snv = pd.DataFrame({
                "versao_snv": s["arquivo_versao"], "km_ini": s["vl_km_inic"], "km_fim": s["vl_km_fina"],
                "ds_sup_fed": s.get("ds_sup_fed"), "grupo_pista": s.get("grupo_pista"),
                "eixo_principal": s.get("eixo_principal"),
                "local_inicio": s.get("ds_local_i"), "local_fim": s.get("ds_local_f"),
                "wkt": s.geometry.to_wkt(),
            })
            inserir(conn, snv, "snv_segmento")
            n_snv = len(snv)

        conn.exec_driver_sql(POS_CARGA)

        # ---------------- checagens: se falharem, a transação inteira é desfeita
        n_fato = conn.execute(text("SELECT count(*) FROM dw.fato_acidente")).scalar()
        m_fato = conn.execute(text("SELECT coalesce(sum(mortos), 0) FROM dw.fato_acidente")).scalar()
        n_geom = conn.execute(text("SELECT count(*) FROM dw.fato_acidente WHERE geom IS NOT NULL")).scalar()
        if n_fato != len(fato) or m_fato != fato["mortos"].sum():
            raise RuntimeError(f"Checagem falhou: esperado {len(fato)} acidentes e {fato['mortos'].sum()} mortos, "
                               f"banco tem {n_fato} e {m_fato}. Nada foi gravado.")
        if n_fato + len(exc) != lidos:
            raise RuntimeError(f"Checagem falhou: {lidos} lidos != {n_fato} carregados + {len(exc)} exceções.")

    print("Carga concluída (transação confirmada).")
    print(f"  acidentes lidos: {lidos} | carregados: {n_fato} | exceções: {len(exc)} | com ponto no mapa: {n_geom}")
    print(f"  dimensões: {len(tr)} trechos, {len(tipos)} tipos, {len(causas)} causas, "
          f"{len(locais)} municípios, {len(condicoes)} combinações de condição")
    print(f"  ponte de traçado: {len(ponte)} linhas")
    print(f"  tráfego: {n_pracas} praças, {n_trafego} meses-praça | SNV: {n_snv} segmentos")
    faltando = [a for n, a in RESULTADOS.items() if n not in {r["nome"] for r in resultados}]
    print(f"  resultados das análises: {len(resultados)} de {len(RESULTADOS)} arquivos"
          + (f" (faltando: {', '.join(faltando)})" if faltando else ""))
    print("\nIndicadores pela view dw.vw_indicadores_grupo_ano (2018–2025):")
    with engine.connect() as conn:
        v = pd.read_sql(text("""
            SELECT grupo, sum(acidentes) AS acidentes, sum(mortos) AS mortos,
                   round(100.0 * sum(mortos) / sum(acidentes), 1) AS mortos_por_100_acidentes
            FROM dw.vw_indicadores_grupo_ano WHERE ano BETWEEN 2018 AND 2025
            GROUP BY grupo ORDER BY grupo"""), conn)
    print(v.to_string(index=False))


if __name__ == "__main__":
    main()
