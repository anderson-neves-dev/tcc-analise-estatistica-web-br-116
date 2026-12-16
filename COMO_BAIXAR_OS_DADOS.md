# Como baixar e ler o SNV (DNIT) e o volume de tráfego (ANTT)

Os dois scripts ficam em `etl/src/extract/`. Eles baixam os arquivos para `data/raw/`
e salvam o resultado filtrado em `data/processed/` (formato Parquet).

## 1. Preparar o ambiente (uma vez)

Com Docker (recomendado, segue o roteiro). Rode tudo **de dentro da pasta `tcc-br116`**,
onde está o `docker-compose.yml`:

```bash
cd tcc-br116
cp .env.example .env              # Windows (PowerShell): copy .env.example .env
docker compose build etl
docker compose run --rm etl python src/extract/snv.py
docker compose run --rm etl python src/extract/antt.py
```

Se o seu Docker é antigo e só aceita `docker-compose` (com hífen), troque
`docker compose` por `docker-compose` nos comandos acima.

Sem Docker, direto na sua máquina (Python 3.11 ou mais novo):

```bash
cd etl
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

## 2. SNV — classificação e geometria dos trechos

```bash
python src/extract/snv.py
```

- Lista as versões do SNV no acervo do DNIT e baixa a última de cada ano (2018 a 2025).
- Filtra a BR-116 na Bahia e mostra quantos km são pista simples, duplicada e em obras.
- Gera `data/processed/snv_br116_ba.parquet`, com a coluna `arquivo_versao` dizendo de qual versão veio cada segmento.

Se a listagem automática falhar, abra o acervo no navegador:
https://servicos.dnit.gov.br/dnitcloud/index.php/s/oTpPRmYs5AAdiNr
Entre na pasta **SNV Bases Geométricas (2013-Atual) (SHP)**, anote os nomes
(ex.: `202507A`) e rode:

```bash
python src/extract/snv.py --versoes 201812A 201912A 202012A
```

Ou baixe os zips pelo navegador, coloque em `data/raw/snv/` e rode com `--somente-ler`.

**Confira no resumo impresso:** a coluna `ds_sup_fed` traz o código da superfície.
O script assume `PAV` = pista simples, `DUP` = duplicada e `EOD` = em obras de
duplicação. Se aparecer outro código relevante, ajuste o dicionário `GRUPO_PISTA`
no topo do `snv.py`. O significado oficial de cada código está no guia
[Terminologias Rodoviárias do DNIT](https://www.gov.br/dnit/pt-br/rodovias/rodovias-federais/terminologias-rodoviarias/terminologias-rodoviarias-versao-11.1.pdf).

## 3. ANTT — volume nas praças de pedágio

```bash
python src/extract/antt.py
```

- Baixa os CSVs de 2018 a 2025 (os anuais têm centenas de MB; o download demora).
- Lê em blocos e guarda só as linhas da ViaBahia.
- Gera `data/processed/antt_viabahia.parquet` (dado mensal por praça, sentido e categoria)
  e `antt_viabahia_vmd_mensal.parquet` (VMD = volume do mês ÷ dias do mês, por praça).
- Cria `data/raw/pracas_viabahia.csv` com a lista de praças: **preencha à mão a BR e o km
  de cada uma.** A ViaBahia tinha praças na BR-116 e na BR-324; só as da BR-116 entram no
  seu trabalho. É esse km que liga o volume aos segmentos do SNV e aos acidentes da PRF.

## 4. O que conferir depois de rodar

- [ ] A extensão total da BR-116/BA faz sentido: só o trecho Feira de Santana–divisa MG tem cerca de 554 km, então o total precisa ser bem maior que isso.
- [ ] Os km duplicados aparecem perto de Feira de Santana e crescem nas versões mais novas.
- [ ] A ANTT tem dados mensais da ViaBahia de jan/2018 até abr ou mai/2025.
- [ ] Todas as praças da BR-116 têm km preenchido em `pracas_viabahia.csv`.
