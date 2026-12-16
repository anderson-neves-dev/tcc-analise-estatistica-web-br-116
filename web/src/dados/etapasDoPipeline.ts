// As etapas do caminho dos dados, da fonte até o site.

export interface Ferramenta {
  nome: string;
  papel: string;
}

export interface EtapaDoPipeline {
  id: string;
  titulo: string;
  resumo: string;
  detalhes: string[];
  arquivos: string[];
  ferramentas: Ferramenta[];
}

export const ETAPAS_DO_PIPELINE: EtapaDoPipeline[] = [
  {
    id: "fontes",
    titulo: "Fontes",
    resumo: "Três bases públicas: acidentes da PRF, cadastro da rodovia do DNIT e tráfego da ANTT.",
    detalhes: [
      "Os arquivos da PRF são baixados à mão no site da PRF (um por ano, de 2007 a 2026).",
      "SNV e ANTT são baixados pelos próprios scripts, direto dos portais oficiais.",
      "Duas tabelas foram montadas à mão: o km de cada praça de pedágio e a tabela de trechos com as datas de duplicação.",
    ],
    arquivos: ["data/raw/prf/datatranAAAA.csv", "data/raw/snv/", "data/raw/antt/", "data/raw/pracas_viabahia.csv"],
    ferramentas: [{ nome: "Python + requests", papel: "baixar os arquivos do DNIT e da ANTT" }],
  },
  {
    id: "extracao",
    titulo: "Extração",
    resumo: "Ler cada arquivo do jeito que ele veio, padronizar e guardar só a BR-116 na Bahia.",
    detalhes: [
      "prf.py lê os 20 arquivos, reconhece o formato de data e de decimal de cada ano e junta tudo com os mesmos nomes de coluna.",
      "snv.py lê os shapefiles, filtra a BR-116/BA e traduz o código de superfície (DUP, PAV, EOD...) para simples ou duplicada.",
      "antt.py lê os CSVs em blocos, porque são grandes, guarda só a ViaBahia e calcula os veículos por dia de cada mês.",
      "Tudo é salvo em Parquet, um formato compacto que guarda os tipos das colunas.",
    ],
    arquivos: ["etl/src/extract/prf.py", "etl/src/extract/snv.py", "etl/src/extract/antt.py"],
    ferramentas: [
      { nome: "pandas", papel: "ler e tratar as tabelas" },
      { nome: "geopandas, shapely, pyogrio", papel: "ler os shapefiles do SNV" },
      { nome: "PyArrow (Parquet)", papel: "salvar os dados tratados" },
    ],
  },
  {
    id: "classificacao",
    titulo: "Limpeza e classificação",
    resumo: "Dizer, para cada acidente, se aconteceu em pista simples, duplicada ou travessia urbana naquela data.",
    detalhes: [
      "A tabela de trechos diz o tipo de pista de cada faixa de km e desde quando. Foi montada com o SNV (onde), a PRF e notícias (quando), e conferida no mapa.",
      "Cada acidente é ligado ao trecho pelo km e pela data: um mesmo km pode ser simples em 2015 e duplicado em 2021.",
      "Registros com km impossível ou incompatível com o município são separados como exceção, sem corrigir nada.",
    ],
    arquivos: ["data/ref/dim_trecho_periodo.csv", "etl/src/transform/classificar.py"],
    ferramentas: [{ nome: "pandas", papel: "junção por intervalo de km e data" }],
  },
  {
    id: "analises",
    titulo: "Análises",
    resumo: "Comparar simples e duplicada com testes estatísticos e conferir se o resultado se sustenta.",
    detalhes: [
      "Teste qui-quadrado para as proporções (colisão frontal, acidentes com morte...).",
      "Razão de mortos por acidente com intervalo de confiança por bootstrap, sorteando acidentes inteiros 10.000 vezes.",
      "Normalização pelo tráfego: acidentes e mortes por veículo-km nas zonas de cada praça de pedágio.",
      "Diferença em diferenças para os trechos duplicados durante o período, e testes de robustez sem 2020 e sem o trecho de data incerta.",
    ],
    arquivos: [
      "etl/src/analysis/estatistica.py",
      "etl/src/analysis/normalizar_trafego.py",
      "etl/src/analysis/letalidade_tipo.py",
      "etl/src/analysis/robustez.py",
    ],
    ferramentas: [
      { nome: "SciPy", papel: "teste qui-quadrado" },
      { nome: "NumPy", papel: "bootstrap e intervalos de confiança" },
    ],
  },
  {
    id: "banco",
    titulo: "Banco de dados",
    resumo: "Guardar tudo num banco organizado em modelo estrela, pronto para consulta.",
    detalhes: [
      "A carga apaga e recria o schema dw dentro de uma única transação: se qualquer checagem falhar, nada é gravado.",
      "Antes de confirmar, o script confere se o total de acidentes e de mortos no banco bate com o dos arquivos.",
      "O ponto de cada acidente vira um dado geográfico (PostGIS), e o desenho da rodovia também.",
      "A API acessa o banco com um usuário que só pode ler.",
    ],
    arquivos: ["etl/src/load/carregar_postgres.py", "sql/usuario_leitura.sql"],
    ferramentas: [
      { nome: "PostgreSQL 16", papel: "banco de dados" },
      { nome: "PostGIS", papel: "dados geográficos" },
      { nome: "SQLAlchemy + psycopg2", papel: "conexão do Python com o banco" },
    ],
  },
  {
    id: "site",
    titulo: "API e site",
    resumo: "Uma API só de leitura entrega os números, e este site os mostra em gráficos e no mapa.",
    detalhes: [
      "A API valida cada parâmetro, usa consultas parametrizadas (sem risco de injeção de SQL), guarda respostas em cache e limita o número de consultas por pessoa.",
      "O site busca os dados na API e desenha gráficos e mapa no navegador.",
      "Tudo roda em contêineres Docker: banco, ETL, API e site sobem com um comando.",
    ],
    arquivos: ["api/src/rotas.ts", "web/src/"],
    ferramentas: [
      { nome: "Node.js + Fastify", papel: "API" },
      { nome: "zod", papel: "validação dos parâmetros" },
      { nome: "React + Vite + TypeScript", papel: "site" },
      { nome: "Tailwind CSS", papel: "estilo" },
      { nome: "Recharts", papel: "gráficos" },
      { nome: "Leaflet", papel: "mapa e mapa de calor" },
      { nome: "nginx", papel: "servir o site e repassar a API" },
      { nome: "Docker Compose", papel: "subir tudo junto" },
    ],
  },
];

/** Explicação, em linguagem simples, de cada motivo de exclusão gravado em dw.excecao. */
export const EXPLICACOES_DAS_EXCLUSOES: Record<string, string> = {
  "sem trecho":
    "O km informado passa do fim da BR-116 na Bahia (km 946), chegando a 6.070. É erro de digitação e não há como saber o km certo.",
  "km incompatível com o município":
    "O km fica a mais de 100 km de onde o município está na rodovia. Quase todos são de Vitória da Conquista, onde o anel viário e a travessia urbana são registrados com km local (0 a 20). Como o tipo de pista é decidido pelo km, eles cairiam no trecho errado.",
  "id duplicado": "O mesmo número de registro aparece duas vezes no mesmo ano. Fica o registro mais recente.",
  "data inválida": "A data não pôde ser lida.",
};

export interface TabelaDoModelo {
  nome: string;
  descricao: string;
  colunas: string;
}

export const TABELA_FATO: TabelaDoModelo = {
  nome: "fato_acidente",
  descricao: "Um registro por acidente: quantas vítimas e veículos, o km e o ponto no mapa.",
  colunas: "id_acidente + ano, km, mortos, feridos, veículos, geom",
};

export const DIMENSOES: TabelaDoModelo[] = [
  { nome: "dim_tempo", descricao: "Quando: data, ano, mês, dia da semana.", colunas: "data_key, data, ano, mes, dia_semana" },
  { nome: "dim_trecho", descricao: "Onde e que tipo de pista, com o período de validade.", colunas: "id_trecho, km_ini, km_fim, grupo, valido_de, valido_ate" },
  { nome: "dim_tipo_acidente", descricao: "O tipo do acidente.", colunas: "id_tipo, descricao" },
  { nome: "dim_causa", descricao: "A causa apontada pela PRF.", colunas: "id_causa, descricao" },
  { nome: "dim_local", descricao: "Município e estado.", colunas: "id_local, municipio, uf" },
  { nome: "dim_condicao", descricao: "Fase do dia, tempo, área urbana e sentido.", colunas: "id_condicao, fase_dia, condicao_meteorologica..." },
  { nome: "ponte_tracado", descricao: "Traçados da via (um acidente pode ter vários).", colunas: "id_acidente, ano, tracado" },
];

export const TABELAS_DE_APOIO: TabelaDoModelo[] = [
  { nome: "dim_praca + fato_trafego_mensal", descricao: "Praças de pedágio e veículos por dia em cada mês.", colunas: "id_praca, mes, volume_total, vmd" },
  { nome: "snv_segmento", descricao: "Desenho da rodovia em cada versão do SNV.", colunas: "versao_snv, km_ini, km_fim, ds_sup_fed, geom" },
  { nome: "excecao", descricao: "Registros que ficaram fora, com o motivo.", colunas: "id_acidente, ano, km, motivo, detalhe" },
  { nome: "resultado_analise", descricao: "Resultados das análises estatísticas que este site mostra.", colunas: "nome, arquivo, linhas (json)" },
];
