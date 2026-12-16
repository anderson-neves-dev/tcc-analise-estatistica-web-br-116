import type { Grupo } from "../tipos/api";

// Uma cor por grupo de pista, a mesma em todo o site (validada para daltonismo).
export const CORES_DOS_GRUPOS: Record<Grupo, string> = {
  duplicada: "#2a78d6",
  simples: "#eb6834",
  urbano: "#1baf7a",
};

export const ROTULOS_DOS_GRUPOS: Record<Grupo, string> = {
  duplicada: "Pista duplicada",
  simples: "Pista simples",
  urbano: "Travessia urbana",
};

export const DESCRICOES_DOS_GRUPOS: Record<Grupo, string> = {
  duplicada: "Duas pistas separadas por canteiro, uma para cada sentido.",
  simples: "Uma pista só, com os dois sentidos lado a lado.",
  urbano: "Trechos dentro de Feira de Santana e Vitória da Conquista, fora da comparação.",
};

export const ORDEM_DOS_GRUPOS: Grupo[] = ["simples", "duplicada", "urbano"];

/** Período padrão das comparações do trabalho. */
export const PERIODO_DO_ESTUDO = { anoInicial: 2018, anoFinal: 2025 } as const;

/** Anos disponíveis na base (2026 incompleto). */
export const PRIMEIRO_ANO_DA_BASE = 2007;
export const ULTIMO_ANO_COMPLETO = 2025;
export const PRIMEIRO_ANO_COM_COORDENADAS = 2017;
