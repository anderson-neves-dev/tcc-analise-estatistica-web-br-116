// Aparência comum dos gráficos: grade e eixos discretos, texto sempre nas cores de texto.
export const COR_DA_GRADE = "#e6e8e4";
export const COR_DO_EIXO = "#c3c7c1";
export const COR_DO_TEXTO_DO_EIXO = "#737a76";
export const COR_NEUTRA = "#a7aea9";
export const COR_DE_DESTAQUE = "#2d3337";

export const estiloDoTextoDoEixo = { fill: COR_DO_TEXTO_DO_EIXO, fontSize: 12 };

export const propriedadesDoEixo = {
  tick: estiloDoTextoDoEixo,
  stroke: COR_DO_EIXO,
  tickLine: false,
} as const;

export const MARGENS_DO_GRAFICO = { top: 8, right: 16, bottom: 4, left: 0 };
