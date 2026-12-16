// Mapa base: OpenStreetMap (gratuito, sem chave de acesso). O CSS (index.css) deixa o fundo
// em tons de cinza, para o calor e a rodovia ficarem em evidência.
export const CAMADA_BASE = {
  endereco: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
  atribuicao: '&copy; <a href="https://www.openstreetmap.org/copyright">colaboradores do OpenStreetMap</a>',
};

/** Centro aproximado da BR-116 na Bahia. */
export const CENTRO_INICIAL: [number, number] = [-12.3, -39.9];
export const ZOOM_INICIAL = 7;

/** Rampa do mapa de calor: um só tom (vermelho), do claro (poucos acidentes) ao escuro (muitos). */
export const RAMPA_DO_CALOR: Record<number, string> = {
  0.2: "#fcd5d0",
  0.4: "#f59a8f",
  0.6: "#e55a4b",
  0.8: "#b8281c",
  1: "#6e0f08",
};

export const COR_DA_RODOVIA_NEUTRA = "#5d6560";
