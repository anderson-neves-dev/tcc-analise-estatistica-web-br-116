import type { Geometry } from "geojson";

// Formato das respostas da API (api/src/rotas.ts).

export type Grupo = "simples" | "duplicada" | "urbano";

export interface Periodo {
  anoInicial: number;
  anoFinal: number;
}

export interface IndicadorAnual {
  ano: number;
  grupo: Grupo;
  acidentes: number;
  mortos: number;
  feridos_graves: number;
  mortos_por_100_acidentes: number;
  pct_acidentes_fatais: number;
  pct_colisao_frontal: number;
}

export interface TipoDeAcidente {
  tipo: string;
  acidentes: number;
  mortos: number;
  mortos_por_100_acidentes: number;
  pct_na_duplicada: number | null;
  pct_na_simples: number | null;
}

export interface KmCritico {
  km: number;
  acidentes: number;
  mortos: number;
  grupo: Grupo;
  municipio: string;
}

export interface RespostaComDados<T> {
  filtros: Record<string, unknown>;
  dados: T[];
}

export interface ResumoDaBase {
  inicio: string;
  fim: string;
  acidentes: number;
  mortos: number;
  registros_excluidos: number;
  recorte: string;
  fontes: string[];
}

export interface MotivoDeExclusao {
  motivo: string;
  registros: number;
  ano_min: number;
  ano_max: number;
  registros_2018_2025: number;
}

export interface Exclusoes {
  lidos: number;
  carregados: number;
  ids_reaproveitados: number;
  motivos: MotivoDeExclusao[];
  periodo_2018_2025: { grupo: Grupo; acidentes: number }[];
}

/** [latitude, longitude, mortos, grupo, id, ano] */
export type PontoDoMapa = [number, number, number, Grupo, number, number];

export interface PontosDoMapa {
  total: number;
  pontos: PontoDoMapa[];
}

export interface DetalheDoAcidente {
  id: number;
  data: string;
  horario: string | null;
  km: number;
  municipio: string;
  grupo: Grupo;
  id_trecho: string;
  tipo: string;
  causa: string;
  fase_dia: string;
  condicao_meteorologica: string;
  mortos: number;
  feridos_graves: number | null;
  feridos_leves: number | null;
  veiculos: number | null;
}

export interface ColecaoGeoJson {
  type: "FeatureCollection";
  features: {
    type: "Feature";
    geometry: Geometry;
    properties: { km_ini: number; km_fim: number; superficie_snv: string; grupo: Grupo | null };
  }[];
}

// ---- Resultados das análises estatísticas (tabela dw.resultado_analise)

export interface CenarioDeRobustez {
  cenario: string;
  acidentes_duplicada: number;
  acidentes_simples: number;
  pct_frontal_duplicada: number;
  pct_frontal_simples: number;
  p_valor_frontal: number;
  mortos_100_duplicada: number;
  mortos_100_simples: number;
  razao_mortos_por_acidente: number;
  ic95_inf: number;
  ic95_sup: number;
}

export interface TesteEntreGrupos {
  indicador: string;
  pct_duplicada: number;
  pct_simples: number;
  razao_dup_simples: string | number | null;
  p_valor: number | null;
}

export interface DiferencaEmDiferencas {
  trecho: string;
  duplicado_em: string;
  controle: string;
  medida: "acidentes" | "mortos";
  trecho_antes_ano: number;
  trecho_depois_ano: number;
  controle_antes_ano: number;
  controle_depois_ano: number;
  razao_did: number | null;
  ic95_inf: number | null;
  ic95_sup: number | null;
}

export interface TaxaPorZona {
  n: number;
  praca: string;
  km: number;
  z_ini: number;
  z_fim: number;
  grupo: "simples" | "duplicada";
  km_medio: number;
  vmd_medio: number;
  acidentes: number;
  mortos: number;
  acid_por_milhao_vkm: number;
  mortos_por_100milhoes_vkm: number;
}

export interface RazaoDoTrafego {
  medida: string;
  razao: number;
  ic95_inf: number;
  ic95_sup: number;
  significativo: boolean;
}

interface Resultado<T> {
  arquivo: string;
  atualizado_em: string;
  linhas: T[];
}

export interface ResultadosDasAnalises {
  robustez?: Resultado<CenarioDeRobustez>;
  teste_grupos?: Resultado<TesteEntreGrupos>;
  diferenca_em_diferencas?: Resultado<DiferencaEmDiferencas>;
  trafego_zona?: Resultado<TaxaPorZona>;
  trafego_razao?: Resultado<RazaoDoTrafego>;
}
