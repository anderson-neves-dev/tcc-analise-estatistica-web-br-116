// As três bases usadas, como os arquivos chegam e onde baixar.

export type IdentificadorDaFonte = "prf" | "snv" | "antt";

export interface FonteDeDados {
  id: IdentificadorDaFonte;
  sigla: string;
  nome: string;
  orgao: string;
  paraQueServe: string;
  formato: string[];
  periodo: string;
  cabecalhoBruto: string;
  legendaDoCabecalho: string;
  links: { rotulo: string; endereco: string }[];
}

export const FONTES_DE_DADOS: FonteDeDados[] = [
  {
    id: "prf",
    sigla: "PRF",
    nome: "Acidentes agrupados por ocorrência (datatran)",
    orgao: "Polícia Rodoviária Federal",
    paraQueServe: "A base principal: um registro por acidente nas rodovias federais, com data, local, tipo, causa e vítimas.",
    formato: [
      "Um CSV por ano (datatran2007.csv a datatran2026.csv), separado por ponto e vírgula, codificação latin-1.",
      "A data muda de formato: DD/MM/AAAA até 2011, AAAA-MM-DD de 2012 a 2015, DD/MM/AA em 2016 e AAAA-MM-DD depois.",
      "Número decimal com ponto até 2015 e com vírgula a partir de 2016.",
      "Em 2017 a PRF trocou de sistema: as listas de causa e tipo de acidente mudaram, e as coordenadas passaram a existir.",
    ],
    periodo: "2007 a 2026 (2026 incompleto)",
    cabecalhoBruto:
      '"id";"data_inversa";"dia_semana";"horario";"uf";"br";"km";"municipio";"causa_acidente";"tipo_acidente";"classificacao_acidente";"fase_dia";"sentido_via";"condicao_metereologica";"tipo_pista";"tracado_via";"uso_solo";"pessoas";"mortos";"feridos_leves";"feridos_graves";"ilesos";"ignorados";"feridos";"veiculos";"latitude";"longitude";"regional";"delegacia";"uop"',
    legendaDoCabecalho: "Primeira linha de um arquivo datatran, exatamente como vem.",
    links: [{ rotulo: "Dados abertos da PRF", endereco: "https://www.gov.br/prf/pt-br/acesso-a-informacao/dados-abertos/dados-abertos-da-prf" }],
  },
  {
    id: "snv",
    sigla: "DNIT",
    nome: "Sistema Nacional de Viação (SNV), bases geométricas",
    orgao: "Departamento Nacional de Infraestrutura de Transportes",
    paraQueServe: "Diz onde a rodovia é pista simples ou duplicada e traz o desenho da BR-116 para o mapa.",
    formato: [
      "Shapefile (.shp, .dbf, .prj) por versão do cadastro, por exemplo 202507A.",
      "Cada linha é um segmento da malha federal, com km inicial, km final e a situação da superfície.",
      "Foram usadas 8 versões, de 2018 a 2025, para ver quando cada trecho passou a constar como duplicado.",
      "O cadastro atrasa em relação à obra: o km 465 a 494 está duplicado, mas nunca apareceu assim no SNV.",
    ],
    periodo: "Versões de 2018 a 2025",
    cabecalhoBruto: "vl_br | sg_uf | vl_km_inic | vl_km_fina | vl_extensa | ds_sup_fed | ds_superfi | sg_tipo_tr | ds_local_i | ds_local_f | geometry",
    legendaDoCabecalho: "Colunas da tabela de atributos (.dbf) usadas no trabalho. O arquivo tem outras colunas, que não foram usadas.",
    links: [
      { rotulo: "Acervo do SNV no DNIT", endereco: "https://servicos.dnit.gov.br/dnitcloud/index.php/s/oTpPRmYs5AAdiNr" },
      {
        rotulo: "Terminologias rodoviárias (significado dos códigos)",
        endereco: "https://www.gov.br/dnit/pt-br/rodovias/rodovias-federais/terminologias-rodoviarias/terminologias-rodoviarias-versao-11.1.pdf",
      },
    ],
  },
  {
    id: "antt",
    sigla: "ANTT",
    nome: "Volume de tráfego por praça de pedágio",
    orgao: "Agência Nacional de Transportes Terrestres",
    paraQueServe:
      "Quantos veículos passaram em cada praça da ViaBahia por mês. Serve para comparar o risco por veículo, e não só por quilômetro.",
    formato: [
      "Um CSV por ano (2018 a 2024) e um mensal consolidado de 2025, com centenas de MB cada.",
      "Separador e codificação variam entre os anos; o script detecta sozinho.",
      "Algumas colunas mudam de nome: categoria virou categoria_eixo e volume virou volume_total.",
      "Só existe no trecho concedido à ViaBahia (Feira de Santana até a divisa com Minas), até maio de 2025.",
    ],
    periodo: "Janeiro de 2018 a abril de 2025",
    cabecalhoBruto: "concessionaria;mes_ano;sentido;praca;tipo_cobranca;categoria_eixo;tipo_de_veiculo;volume_total",
    legendaDoCabecalho: "Cabeçalho do arquivo de 2025. O km de cada praça não vem no arquivo: foi tirado da página da ANTT.",
    links: [
      { rotulo: "Volume de tráfego por praça (ANTT)", endereco: "https://dados.antt.gov.br/dataset/volume-trafego-praca-pedagio" },
      {
        rotulo: "Localização das praças da ViaBahia",
        endereco: "https://www.gov.br/antt/pt-br/assuntos/rodovias/concessionarias/lista-de-concessoes/via-bahia/localizacao-das-pracas-de-pedagio",
      },
    ],
  },
];
