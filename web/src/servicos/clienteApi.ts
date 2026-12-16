// Todas as chamadas à API ficam aqui, tipadas. As páginas nunca montam URLs sozinhas.
import type {
  ColecaoGeoJson,
  DetalheDoAcidente,
  Exclusoes,
  Grupo,
  IndicadorAnual,
  KmCritico,
  Periodo,
  PontosDoMapa,
  RespostaComDados,
  ResultadosDasAnalises,
  ResumoDaBase,
  TipoDeAcidente,
} from "../tipos/api";

const PREFIXO = "/api";

export class ErroDaApi extends Error {
  constructor(
    public readonly status: number,
    mensagem: string,
  ) {
    super(mensagem);
  }
}

async function buscar<T>(caminho: string, parametros: Record<string, string | number | boolean | undefined> = {}): Promise<T> {
  const consulta = new URLSearchParams();
  for (const [nome, valor] of Object.entries(parametros)) {
    if (valor !== undefined) consulta.set(nome, String(valor));
  }
  const endereco = `${PREFIXO}${caminho}${consulta.size ? `?${consulta}` : ""}`;
  const resposta = await fetch(endereco);
  if (!resposta.ok) {
    const corpo = await resposta.json().catch(() => ({}));
    const mensagem =
      resposta.status === 429
        ? "Muitas consultas em pouco tempo. Espere um minuto e recarregue a página."
        : (corpo.erro ?? corpo.message ?? `A API respondeu com erro ${resposta.status}.`);
    throw new ErroDaApi(resposta.status, mensagem);
  }
  return resposta.json() as Promise<T>;
}

const parametrosDoPeriodo = (periodo: Periodo) => ({ ano_ini: periodo.anoInicial, ano_fim: periodo.anoFinal });

export const clienteApi = {
  resumoDaBase: () => buscar<ResumoDaBase>("/sobre"),

  indicadoresPorAno: (periodo: Periodo) =>
    buscar<RespostaComDados<IndicadorAnual>>("/indicadores", parametrosDoPeriodo(periodo)),

  tiposDeAcidente: (periodo: Periodo, minimoDeAcidentes = 30) =>
    buscar<RespostaComDados<TipoDeAcidente>>("/tipos-acidente", { ...parametrosDoPeriodo(periodo), minimo: minimoDeAcidentes }),

  kmMaisCriticos: (periodo: Periodo, ordem: "mortos" | "acidentes", limite = 10) =>
    buscar<RespostaComDados<KmCritico>>("/ranking-km", { ...parametrosDoPeriodo(periodo), ordem, limite }),

  resultadosDasAnalises: () => buscar<ResultadosDasAnalises>("/resultados"),

  exclusoes: () => buscar<Exclusoes>("/exclusoes"),

  pontosDoMapa: (periodo: Periodo, grupo: Grupo | undefined, apenasFatais: boolean) =>
    buscar<PontosDoMapa>("/pontos-mapa", { ...parametrosDoPeriodo(periodo), grupo, apenas_fatais: apenasFatais }),

  detalheDoAcidente: (id: number, ano: number) => buscar<DetalheDoAcidente>("/acidente", { id, ano }),

  linhaDaRodovia: () => buscar<ColecaoGeoJson>("/rodovia"),
};
