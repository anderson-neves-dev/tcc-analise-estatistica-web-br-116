import { useExclusoes } from "../../ganchos/useDadosDaApi";
import { EXPLICACOES_DAS_EXCLUSOES } from "../../dados/etapasDoPipeline";
import { formatarNumero } from "../../utilitarios/formatacao";
import { Carregando, MensagemDeErro } from "../comum/EstadoDaConsulta";

interface DegrauDoFunil {
  rotulo: string;
  quantidade: number;
  explicacao?: string;
  removido?: boolean;
}

/** Do total lido até o que entra na comparação: cada degrau mostra quantos ficaram e quantos saíram, e por quê. */
export function FunilDeExclusoes() {
  const { data: exclusoes, isLoading, error, refetch } = useExclusoes();

  if (isLoading) return <Carregando altura={320} />;
  if (error || !exclusoes) return <MensagemDeErro erro={error} aoTentarDeNovo={refetch} />;

  const noPeriodo = exclusoes.periodo_2018_2025.reduce((soma, grupo) => soma + grupo.acidentes, 0);
  const naComparacao = exclusoes.periodo_2018_2025
    .filter((grupo) => grupo.grupo !== "urbano")
    .reduce((soma, grupo) => soma + grupo.acidentes, 0);
  const urbanos = noPeriodo - naComparacao;

  const degraus: DegrauDoFunil[] = [
    { rotulo: "Acidentes da PRF na BR-116, Bahia, 2007 a 2026", quantidade: exclusoes.lidos },
    ...exclusoes.motivos.map((motivo) => ({
      rotulo: `Excluídos: ${motivo.motivo}`,
      quantidade: motivo.registros,
      explicacao: `${EXPLICACOES_DAS_EXCLUSOES[motivo.motivo] ?? ""} De ${motivo.ano_min} a ${motivo.ano_max}; ${formatarNumero(motivo.registros_2018_2025)} deles em 2018–2025.`,
      removido: true,
    })),
    { rotulo: "Carregados no banco", quantidade: exclusoes.carregados },
    {
      rotulo: "No período do estudo, 2018 a 2025",
      quantidade: noPeriodo,
      explicacao: "Antes de 2018 a PRF usava outra lista de tipos e causas de acidente, e não havia coordenadas. 2026 ainda está incompleto.",
    },
    {
      rotulo: "Na comparação entre pista simples e duplicada",
      quantidade: naComparacao,
      explicacao: `Saem os ${formatarNumero(urbanos)} acidentes das travessias urbanas de Feira de Santana e Vitória da Conquista, que não são nem um tipo de pista nem outro.`,
    },
  ];

  return (
    <div className="space-y-3">
      {degraus.map((degrau) => (
        <div key={degrau.rotulo} className={`grid gap-x-4 gap-y-1 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] ${degrau.removido ? "pl-4 sm:pl-8" : ""}`}>
          <div>
            <p className={`text-sm font-semibold ${degrau.removido ? "text-tinta-secundaria" : "text-tinta"}`}>{degrau.rotulo}</p>
            {degrau.explicacao && <p className="mt-0.5 text-sm leading-snug text-tinta-suave">{degrau.explicacao}</p>}
          </div>
          <div className="flex items-center gap-3">
            <div className="h-7 flex-1">
              <div
                className={`h-full rounded-r ${degrau.removido ? "bg-[repeating-linear-gradient(135deg,#c3c7c1_0_3px,transparent_3px_7px)] border border-linha" : "bg-placa"}`}
                style={{ width: `${Math.max(0.6, (100 * degrau.quantidade) / exclusoes.lidos)}%` }}
              />
            </div>
            <span className="w-20 text-right text-lg font-bold text-tinta numeros-tabulares">
              {degrau.removido ? "−" : ""}
              {formatarNumero(degrau.quantidade)}
            </span>
          </div>
        </div>
      ))}

      <p className="mt-4 border-l-4 border-faixa bg-superficie px-4 py-3 text-sm leading-relaxed text-tinta">
        Nenhum acidente foi descartado por número repetido. O número de registro da PRF{" "}
        {exclusoes.ids_reaproveitados > 0
          ? `se repete em ${formatarNumero(exclusoes.ids_reaproveitados)} casos entre o sistema antigo e o novo, mas são acidentes diferentes`
          : "pode se repetir entre o sistema antigo e o novo para acidentes diferentes"}
        . Por isso cada acidente é identificado pelo número junto com o ano.
      </p>
    </div>
  );
}
