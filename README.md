# Acidentes na BR-116 na Bahia: pista duplicada × pista simples (2018–2025)

Pipeline de dados e site público que comparam os acidentes nos trechos **duplicados** e de **pista simples** da BR-116 no estado da Bahia, de 2018 a 2025.

O projeto junta três bases públicas (PRF, DNIT e ANTT), classifica cada acidente pelo tipo de pista que existia **na data em que ele aconteceu**, calcula indicadores e testes estatísticos, grava tudo num banco PostgreSQL/PostGIS e mostra os resultados num site com painel de gráficos e mapa de calor.

Trabalho de Conclusão de Curso do Bacharelado em Sistemas de Informação do IFBA, campus Vitória da Conquista.

> **Aviso.** Os resultados mostram **associações** entre o tipo de pista e os acidentes, e não relações de causa e efeito: os trechos duplicados ficam no entorno de Feira de Santana, com mais tráfego e entorno diferente do restante da rodovia.

---

## Sumário

1. [Principais resultados](#principais-resultados)
2. [Como o projeto funciona](#como-o-projeto-funciona)
3. [Estrutura das pastas](#estrutura-das-pastas)
4. [Pré-requisitos](#pré-requisitos)
5. [Início rápido](#início-rápido)
6. [Passo a passo completo](#passo-a-passo-completo)
7. [O que cada script faz](#o-que-cada-script-faz)
8. [Tabelas mantidas à mão](#tabelas-mantidas-à-mão)
9. [Como conferir se deu certo](#como-conferir-se-deu-certo)
10. [API](#api)
11. [Site](#site)
12. [Problemas comuns](#problemas-comuns)
13. [Fontes dos dados](#fontes-dos-dados)
14. [Autor](#autor)

---

## Principais resultados

| Indicador (2018–2025)               | Pista simples | Pista duplicada |
| ----------------------------------- | ------------- | --------------- |
| Acidentes                           | 4.289         | 738             |
| Mortes                              | 778           | 92              |
| Mortes a cada 100 acidentes         | 18,1          | 12,5            |
| Colisões frontais (% dos acidentes) | 15,2%         | 2,7%            |

- Na pista duplicada, cada acidente matou cerca de **31% menos** (razão 0,69, IC 95% de 0,52 a 0,88, por bootstrap).
- A colisão frontal, o tipo de acidente mais letal, quase desaparece na pista duplicada.
- Descontado o volume de tráfego (km 430 a 950, jan/2018 a abr/2025), a **quantidade** de acidentes por veículo é parecida nos dois grupos, mas as **mortes** são **27% menores** na duplicada (razão 0,73, IC 95% de 0,57 a 0,94).
- A conclusão se mantém na maior parte dos testes de robustez (sem 2020, sem o trecho com data aproximada e sem os dois).

---

## Como o projeto funciona

São quatro serviços Docker que sobem juntos com o Docker Compose:

```mermaid
flowchart LR
    subgraph Fontes
        PRF[PRF<br/>acidentes por ano<br/>CSV]
        SNV[DNIT / SNV<br/>trechos da rodovia<br/>shapefile]
        ANTT[ANTT<br/>veículos por praça<br/>CSV]
        REF[Tabelas manuais<br/>trechos e praças]
    end

    subgraph etl [ETL em Python]
        EX[Extração] --> TR[Transformação<br/>classifica o trecho]
        TR --> AN[Análises<br/>testes estatísticos]
        AN --> CA[Carga]
    end

    PRF --> EX
    SNV --> EX
    ANTT --> EX
    REF --> TR

    CA --> DB[(PostgreSQL + PostGIS<br/>modelo estrela)]
    DB --> API[API Fastify<br/>só leitura]
    API --> WEB[Site React<br/>servido pelo nginx]
    WEB --> U((Navegador))
```

| Serviço | Tecnologia                                                  | Porta na sua máquina | Papel                                                               |
| ------- | ----------------------------------------------------------- | -------------------- | ------------------------------------------------------------------- |
| `db`    | PostgreSQL 16 + PostGIS 3.4                                 | 5432                 | Guarda os dados no modelo estrela (schema `dw`)                     |
| `etl`   | Python 3.12, pandas, geopandas, SciPy                       | —                    | Lê, limpa, classifica, analisa e carrega os dados                   |
| `api`   | Node.js, TypeScript, Fastify, zod                           | 3001                 | Entrega os dados ao site (só leitura, com cache e limite de acesso) |
| `web`   | React, Vite, TypeScript, Tailwind, Recharts, Leaflet, nginx | 8080                 | Painel, mapa de calor, método e dicionário de dados                 |

Os dados passam por três camadas:

1. **`data/raw/`**: os arquivos exatamente como foram baixados.
2. **`data/processed/`**: os dados lidos, padronizados e filtrados para a BR-116 na Bahia, em Parquet, e os CSVs com os resultados das análises.
3. **Banco de dados**: tudo organizado para consulta, recriado do zero a cada carga, dentro de uma única transação.

---

## Estrutura das pastas

```
tcc-br116/
├── docker-compose.yml        os quatro serviços
├── .env.example              modelo das variáveis de ambiente (copie para .env)
├── COMO_BAIXAR_OS_DADOS.md   detalhes do download do SNV e da ANTT
├── data/
│   ├── raw/                  arquivos baixados (não vão para o Git)
│   │   ├── prf/              datatran2007.csv ... datatran2026.csv
│   │   ├── snv/              zips do SNV (baixados pelo script)
│   │   └── pracas_viabahia.csv   km de cada praça de pedágio (tabela manual)
│   ├── processed/            Parquet e CSVs gerados pelo ETL (não vão para o Git)
│   └── ref/
│       └── dim_trecho_periodo.csv   tipo de pista de cada trecho e o período em que vale (tabela manual)
├── etl/
│   ├── Dockerfile
│   ├── requirements.txt
│   └── src/
│       ├── extract/          prf.py, snv.py, antt.py
│       ├── transform/        classificar.py
│       ├── analysis/         estatistica.py, letalidade_tipo.py, normalizar_trafego.py, robustez.py
│       ├── load/             carregar_postgres.py
│       └── explore/          checar_pista.py, km_da_coordenada.py (apoio, opcionais)
├── api/                      API em TypeScript (Fastify)
│   └── src/                  rotas.ts, db.ts ...
└── web/                      site em React
    ├── Dockerfile            build com Node e entrega com nginx
    ├── nginx.conf            repassa /api para o serviço api
    └── src/                  páginas, componentes, gráficos e mapa
```

---

## Pré-requisitos

- **Docker** e **Docker Compose**. É o único requisito para rodar tudo.
  - Linux: Docker Engine com o plugin Compose.
  - Windows e macOS: Docker Desktop.
- **Git**, para clonar o repositório.
- Cerca de **5 GB livres** em disco: os arquivos anuais da ANTT têm centenas de MB cada.
- Conexão com a internet para baixar os dados.

Opcional, só para desenvolver o site com recarga automática: **Node.js 20** ou mais novo.

> **`docker compose` ou `docker-compose`?** Este manual usa `docker compose` (com espaço), que é o comando das versões atuais. Se o seu Docker é mais antigo e só aceita `docker-compose` (com hífen), troque em todos os comandos.

---

## Início rápido

Para quem já tem os arquivos da PRF em `data/raw/prf/` (veja o [passo 3](#3-baixar-os-dados)):

```bash
git clone <URL-DO-REPOSITORIO> tcc-br116
cd tcc-br116
cp .env.example .env                     # e troque a senha dentro do .env

docker compose build                     # constrói etl, api e web
docker compose up -d db                  # sobe o banco

# pipeline completo
docker compose run --rm etl python src/extract/prf.py
docker compose run --rm etl python src/extract/snv.py
docker compose run --rm etl python src/extract/antt.py
docker compose run --rm etl python src/transform/classificar.py
docker compose run --rm etl python src/analysis/estatistica.py
docker compose run --rm etl python src/analysis/letalidade_tipo.py
docker compose run --rm etl python src/analysis/normalizar_trafego.py
docker compose run --rm etl python src/analysis/robustez.py
docker compose run --rm etl python src/load/carregar_postgres.py

docker compose up -d api web             # sobe a API e o site
```

Abra **http://localhost:8080**.

---

## Passo a passo completo

### 1. Clonar o repositório

```bash
git clone <URL-DO-REPOSITORIO> tcc-br116
cd tcc-br116
```

Todos os comandos a seguir são executados **de dentro da pasta `tcc-br116`**, onde está o `docker-compose.yml`.

### 2. Configurar as variáveis de ambiente

```bash
cp .env.example .env          # Windows (PowerShell): copy .env.example .env
```

Abra o `.env` e troque `troque_esta_senha` por uma senha sua, **nas duas linhas** em que ela aparece:

```env
POSTGRES_USER=tcc
POSTGRES_PASSWORD=troque_esta_senha
POSTGRES_DB=br116
DATABASE_URL=postgresql://tcc:troque_esta_senha@db:5432/br116
```

O `.env` não vai para o Git.

### 3. Baixar os dados

#### 3.1 PRF: download manual

A PRF não oferece um endereço fixo para download automático, então estes arquivos são baixados pelo navegador.

1. Acesse a página de [dados abertos da PRF](https://www.gov.br/prf/pt-br/acesso-a-informacao/dados-abertos/dados-abertos-da-prf).
2. Na seção de acidentes, baixe os arquivos **agrupados por ocorrência** de cada ano, de **2007 a 2026**.
3. Descompacte e coloque os CSVs em `data/raw/prf/`, com os nomes no formato `datatranAAAA.csv`:

```
data/raw/prf/datatran2007.csv
data/raw/prf/datatran2008.csv
...
data/raw/prf/datatran2026.csv
```

O script reconhece sozinho as mudanças de formato entre os anos (datas, decimais e nomes de colunas).

#### 3.2 SNV (DNIT) e ANTT: download automático

Estes dois são baixados pelos próprios scripts, no passo 5. O SNV vem do acervo do DNIT, com a última versão de cada ano de 2018 a 2025. Os volumes de tráfego vêm dos dados abertos da ANTT, de 2018 a 2025.

Se o download automático falhar, o arquivo [`COMO_BAIXAR_OS_DADOS.md`](COMO_BAIXAR_OS_DADOS.md) explica como baixar pelo navegador e rodar os scripts só para ler os arquivos.

### 4. Construir as imagens e subir o banco

```bash
docker compose build          # etl, api e web (a primeira vez demora alguns minutos)
docker compose up -d db       # sobe o PostgreSQL/PostGIS em segundo plano
```

Para conferir se o banco está no ar:

```bash
docker compose ps
```

O serviço `db` deve aparecer como `running` (ou `Up`).

### 5. Rodar o pipeline (ETL)

Cada etapa é um script, executado num contêiner temporário (`run --rm`). Rode **nesta ordem**, porque cada uma usa o que a anterior gerou.

**5.1 Extração**

```bash
docker compose run --rm etl python src/extract/prf.py     # lê os 20 CSVs da PRF e filtra a BR-116/BA
docker compose run --rm etl python src/extract/snv.py     # baixa e lê as versões do SNV
docker compose run --rm etl python src/extract/antt.py    # baixa e lê o tráfego da ViaBahia (demora)
```

**5.2 Transformação**

```bash
docker compose run --rm etl python src/transform/classificar.py
```

Classifica cada acidente como pista simples, duplicada ou travessia urbana, pelo quilômetro e pela data, e aplica as regras de limpeza (veja [Como conferir se deu certo](#como-conferir-se-deu-certo)).

**5.3 Análises**

```bash
docker compose run --rm etl python src/analysis/estatistica.py         # qui-quadrado, razões e diferença em diferenças
docker compose run --rm etl python src/analysis/letalidade_tipo.py     # letalidade e participação de cada tipo de acidente
docker compose run --rm etl python src/analysis/normalizar_trafego.py  # taxas por veículo-quilômetro
docker compose run --rm etl python src/analysis/robustez.py            # quatro cenários, com bootstrap (semente 42)
```

**5.4 Carga no banco**

```bash
docker compose run --rm etl python src/load/carregar_postgres.py
```

A carga apaga e recria o schema `dw` dentro de **uma única transação**. Antes de confirmar, ela confere se o total de acidentes e de mortes no banco bate com o dos arquivos. Se algo não bater, nada é gravado.

### 6. Subir a API e o site

```bash
docker compose up -d api web
```

### 7. Abrir

| O quê          | Endereço                     |
| -------------- | ---------------------------- |
| Site           | http://localhost:8080        |
| API (situação) | http://localhost:3001/health |

### Parar e retomar

```bash
docker compose stop           # para tudo, mantendo o banco
docker compose up -d db api web   # liga de novo
docker compose down           # remove os contêineres (o banco fica guardado no volume pgdata)
docker compose down -v        # remove também o banco (aí é preciso rodar a carga de novo)
```

Se você mudar código da API ou do site, reconstrua antes de subir:

```bash
docker compose up -d --build api web
```

Os scripts do ETL não precisam de rebuild: a pasta `etl/src` é montada direto no contêiner.

---

## O que cada script faz

| Etapa         | Script                           | Lê                                                   | Gera em `data/processed/`                                                                        |
| ------------- | -------------------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Extração      | `extract/prf.py`                 | `raw/prf/datatranAAAA.csv`                           | `prf_br116_ba.parquet`, `prf_esquema_por_ano.csv`, `prf_vocabulario.csv`                         |
| Extração      | `extract/snv.py`                 | acervo do DNIT (baixa sozinho)                       | `snv_br116_ba.parquet`                                                                           |
| Extração      | `extract/antt.py`                | dados abertos da ANTT (baixa sozinho)                | `antt_viabahia.parquet`, `antt_viabahia_vmd_mensal.parquet`                                      |
| Transformação | `transform/classificar.py`       | `prf_br116_ba.parquet`, `ref/dim_trecho_periodo.csv` | `prf_br116_ba_classificado.parquet`, `indicadores_grupo_ano.csv`, `excecoes_km_incompativel.csv` |
| Análise       | `analysis/estatistica.py`        | `prf_br116_ba_classificado.parquet`                  | `teste_simples_duplicada.csv`, `diferenca_em_diferencas.csv`                                     |
| Análise       | `analysis/letalidade_tipo.py`    | `prf_br116_ba_classificado.parquet`                  | `letalidade_por_tipo.csv`, `tipo_por_grupo.csv`                                                  |
| Análise       | `analysis/normalizar_trafego.py` | classificado + tráfego + `raw/pracas_viabahia.csv`   | `taxas_trafego_zona.csv`, `taxas_trafego_grupo.csv`, `taxas_trafego_razao.csv`                   |
| Análise       | `analysis/robustez.py`           | `prf_br116_ba_classificado.parquet`                  | `robustez_cenarios.csv`                                                                          |
| Carga         | `load/carregar_postgres.py`      | tudo acima                                           | schema `dw` no banco                                                                             |
| Apoio         | `explore/checar_pista.py`        | `prf_br116_ba.parquet`                               | mapa de calor km × ano da anotação "pista dupla"                                                 |
| Apoio         | `explore/km_da_coordenada.py`    | uma latitude e longitude                             | o km da BR-116 naquele ponto                                                                     |

### Modelo do banco (schema `dw`)

- **Fato:** `fato_acidente` (um acidente por linha, com vítimas, km e ponto geográfico).
- **Dimensões:** `dim_tempo`, `dim_trecho`, `dim_tipo_acidente`, `dim_causa`, `dim_condicao`, `dim_local`, `dim_praca`.
- **Apoio:** `fato_trafego_mensal`, `snv_segmento`, `ponte_tracado`, `resultado_analise`, `excecao` (registros excluídos e o motivo de cada exclusão).
- **View:** `vw_indicadores_grupo_ano`.

---

## Tabelas mantidas à mão

Duas tabelas não vêm de nenhuma base oficial e fazem parte do repositório.

### `data/ref/dim_trecho_periodo.csv`

O tipo de pista de cada trecho da BR-116 na Bahia e o período em que ele vale, na quilometragem da PRF. São 18 linhas, do km 0 ao 946. Foi montada a partir do SNV, de notícias sobre a entrega das obras e de imagens de satélite do Google Maps, porque o SNV atrasa em relação às obras: o trecho do km 465 ao 494 está duplicado, mas não aparece assim em nenhuma versão do cadastro.

Colunas: `id_trecho;km_ini;km_fim;grupo;valido_de;valido_ate;data_aproximada;fonte;observacao`

### `data/raw/pracas_viabahia.csv`

O quilômetro de cada praça de pedágio da ViaBahia na BR-116, tirado da página da ANTT. É ele que liga o volume de tráfego aos acidentes.

---

## Como conferir se deu certo

Se tudo rodou com os mesmos arquivos de origem, os números devem bater com estes:

| Etapa                                             | Valor esperado                 |
| ------------------------------------------------- | ------------------------------ |
| Acidentes da BR-116/BA lidos da PRF (2007–2026)   | 30.324                         |
| Excluídos por km fora da rodovia (2007–2013)      | 47                             |
| Excluídos por km incompatível com o município     | 2.079 (987 deles em 2018–2025) |
| Carregados no banco                               | 28.198                         |
| No período 2018–2025                              | 6.239                          |
| Na comparação simples × duplicada (2018–2025)     | 5.027                          |
| Concordância com o tipo de pista anotado pela PRF | 96,9%                          |

**Regras de limpeza aplicadas**

- **Identificador repetido:** o sistema antigo e o novo da PRF reaproveitaram números de acidente. Cada acidente é identificado pelo número junto com o ano.
- **Km fora da rodovia:** registros com quilômetro acima do fim da BR-116 na Bahia não são ligados a nenhum trecho.
- **Km incompatível com o município:** sai da análise o registro cujo quilômetro fica a mais de 100 km da mediana dos quilômetros dos acidentes do mesmo município. É o caso da numeração local usada pela PRF no anel viário e na travessia de Vitória da Conquista. Os registros excluídos ficam guardados na tabela `dw.excecao`, com o motivo.

O bootstrap usa semente fixa (42), então os intervalos de confiança saem iguais a cada execução.

---

## API

Todas as rotas são `GET` e só leem o banco. Os parâmetros são validados com zod e enviados ao banco de forma parametrizada. As respostas ficam em cache por dez minutos, e cada endereço IP pode fazer no máximo cem consultas por minuto.

| Rota                 | O que devolve                                            |
| -------------------- | -------------------------------------------------------- |
| `/health`            | Situação da API e do banco                               |
| `/indicadores`       | Indicadores por grupo de pista e ano                     |
| `/acidentes`         | Lista de acidentes, com filtros                          |
| `/acidente?id=&ano=` | Detalhe de um acidente                                   |
| `/rodovia`           | Desenho da rodovia, com o tipo de pista de cada segmento |
| `/trechos`           | Tabela de trechos                                        |
| `/ranking-km`        | Quilômetros com mais acidentes                           |
| `/tipos-acidente`    | Acidentes por tipo                                       |
| `/pontos-mapa`       | Coordenadas para o mapa de calor (formato compacto)      |
| `/resultados`        | Resultados das análises estatísticas                     |
| `/exclusoes`         | Registros excluídos e os motivos                         |
| `/sobre`             | Informações sobre os dados carregados                    |

Os parâmetros de período são `ano_ini` e `ano_fim` (padrão 2018 e 2025). Pelo site, as rotas ficam sob `/api` (por exemplo, `http://localhost:8080/api/indicadores`).

---

## Site

| Página                  | Conteúdo                                                                            |
| ----------------------- | ----------------------------------------------------------------------------------- |
| **Painel**              | Resultados em gráficos, que podem ser ampliados e vistos em forma de tabela         |
| **Mapa**                | Mapa de calor e pontos dos acidentes, com filtros e detalhe de cada ocorrência      |
| **Como foi feito**      | As etapas do pipeline, as fontes, os cabeçalhos dos arquivos e o funil de exclusões |
| **Dicionário de dados** | O significado de cada campo das bases originais, com links oficiais                 |
| **Sobre**               | Informações sobre o trabalho                                                        |

Os textos da página Sobre (autor, orientador, campus e contatos) ficam em `web/src/dados/informacoesDoProjeto.ts`.

### Desenvolver com recarga automática (opcional)

Com o banco e a API no ar (`docker compose up -d db api`):

```bash
cd web
npm install
npm run dev
```

O site abre em http://localhost:5173 e usa a API da porta 3001. Para apontar para outro endereço, defina `VITE_ENDERECO_DA_API`.

---

## Problemas comuns

| Sintoma                                           | Causa provável                    | O que fazer                                                                                        |
| ------------------------------------------------- | --------------------------------- | -------------------------------------------------------------------------------------------------- |
| `docker: 'compose' is not a docker command`       | Docker antigo                     | Use `docker-compose` (com hífen)                                                                   |
| `port is already allocated`                       | Porta 5432, 3001 ou 8080 ocupada  | Pare o programa que usa a porta ou troque o número da esquerda em `ports:` no `docker-compose.yml` |
| `Nenhum datatranAAAA.csv em ...`                  | CSVs da PRF fora do lugar         | Confira se estão em `data/raw/prf/` com o nome `datatranAAAA.csv`                                  |
| `Rode antes: python src/transform/classificar.py` | Etapa pulada                      | Rode os scripts na ordem do [passo 5](#5-rodar-o-pipeline-etl)                                     |
| `DATABASE_URL não definida`                       | Falta o `.env`                    | Faça o [passo 2](#2-configurar-as-variáveis-de-ambiente)                                           |
| A carga não conecta ao banco                      | Banco fora do ar                  | `docker compose up -d db` e espere alguns segundos                                                 |
| O site abre, mas sem dados                        | Carga não rodou ou API fora do ar | Rode a carga (passo 5.4) e confira http://localhost:3001/health                                    |
| `antt.py` lento ou interrompido                   | Arquivos anuais grandes           | Rode de novo; veja também o `COMO_BAIXAR_OS_DADOS.md`                                              |
| Mudei o site e nada mudou                         | Imagem antiga                     | `docker compose up -d --build web`                                                                 |

---

## Fontes dos dados

- **Polícia Rodoviária Federal (PRF).** Dados abertos de acidentes, agrupados por ocorrência. https://www.gov.br/prf/pt-br/acesso-a-informacao/dados-abertos/dados-abertos-da-prf
- **Departamento Nacional de Infraestrutura de Transportes (DNIT).** Sistema Nacional de Viação (SNV), bases geométricas, versões de 2018 a 2025.
- **Agência Nacional de Transportes Terrestres (ANTT).** Volume de tráfego por praça de pedágio, concessionária ViaBahia, de janeiro de 2018 a abril de 2025.

Todos os dados são públicos e não identificam as pessoas envolvidas nos acidentes.

---

## Autor

**Anderson Neves dos Santos**
Bacharelado em Sistemas de Informação, Instituto Federal da Bahia (IFBA), campus Vitória da Conquista.
Orientador: _[nome do orientador]_

Se usar este trabalho, cite:

> Santos, A. N. (2026) "Engenharia e análise de dados aplicada à segurança viária: desenvolvimento de um pipeline de dados para análise comparativa de acidentes entre trechos duplicados e de pista simples da BR-116 no estado da Bahia (2018–2025)", Trabalho de Conclusão de Curso (Bacharelado em Sistemas de Informação), IFBA, Vitória da Conquista.
