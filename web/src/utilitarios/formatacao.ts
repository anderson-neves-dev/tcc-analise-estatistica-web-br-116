// Números no padrão brasileiro: vírgula decimal e ponto nos milhares.

const formatadores = new Map<number, Intl.NumberFormat>();

export function formatarNumero(valor: number | null | undefined, casasDecimais = 0): string {
  if (valor === null || valor === undefined || Number.isNaN(valor)) return "–";
  if (!formatadores.has(casasDecimais)) {
    formatadores.set(
      casasDecimais,
      new Intl.NumberFormat("pt-BR", { minimumFractionDigits: casasDecimais, maximumFractionDigits: casasDecimais }),
    );
  }
  return formatadores.get(casasDecimais)!.format(valor);
}

export const formatarPercentual = (valor: number | null | undefined, casasDecimais = 1) =>
  valor === null || valor === undefined ? "–" : `${formatarNumero(valor, casasDecimais)}%`;

/** Ex.: 0,69 (0,52–0,88) */
export const formatarRazaoComIntervalo = (razao: number, inferior: number, superior: number) =>
  `${formatarNumero(razao, 2)} (${formatarNumero(inferior, 2)}–${formatarNumero(superior, 2)})`;

export const formatarValorP = (valorP: number | null | undefined) => {
  if (valorP === null || valorP === undefined) return "–";
  return valorP < 0.001 ? "< 0,001" : formatarNumero(valorP, 3);
};

/** Diferença relativa de uma razão: 0,69 → "31% menos"; 1,21 → "21% mais". */
export function descreverRazao(razao: number): string {
  const diferenca = Math.round(Math.abs(1 - razao) * 100);
  return `${diferenca}% ${razao < 1 ? "menos" : "mais"}`;
}

/** "2024-07-04" → "04/07/2024", sem passar por Date (evita deslocamento de fuso). */
export function formatarData(dataIso: string): string {
  const [ano, mes, dia] = dataIso.slice(0, 10).split("-");
  return `${dia}/${mes}/${ano}`;
}

/** "VITORIA DA CONQUISTA" → "Vitoria da Conquista" */
export function nomeProprio(texto: string): string {
  const minusculas = new Set(["da", "de", "do", "das", "dos", "e"]);
  return texto
    .toLowerCase()
    .split(" ")
    .map((palavra, posicao) => (posicao > 0 && minusculas.has(palavra) ? palavra : palavra.charAt(0).toUpperCase() + palavra.slice(1)))
    .join(" ");
}
