import type { EtapaDoPipeline } from "../../dados/etapasDoPipeline";

interface PropriedadesDoFluxo {
  etapas: EtapaDoPipeline[];
  etapaSelecionada: string;
  aoSelecionar: (id: string) => void;
}

// Faixa de asfalto com a linha tracejada no meio: o caminho que os dados percorrem.
const estiloDaEstrada = {
  backgroundColor: "var(--color-asfalto)",
  backgroundImage: "repeating-linear-gradient(to right, #fcfcfb 0 14px, transparent 14px 26px)",
  backgroundSize: "100% 2px",
  backgroundPosition: "center",
  backgroundRepeat: "no-repeat",
};
const estiloDaEstradaVertical = {
  backgroundColor: "var(--color-asfalto)",
  backgroundImage: "repeating-linear-gradient(to bottom, #fcfcfb 0 14px, transparent 14px 26px)",
  backgroundSize: "2px 100%",
  backgroundPosition: "center",
  backgroundRepeat: "no-repeat",
};

/** As etapas do pipeline como marcos ao longo de uma estrada. Clicar numa etapa mostra os detalhes. */
export function FluxoDoPipeline({ etapas, etapaSelecionada, aoSelecionar }: PropriedadesDoFluxo) {
  return (
    <div className="relative">
      <div aria-hidden="true" className="absolute left-0 right-0 top-[22px] hidden h-4 rounded-sm lg:block" style={estiloDaEstrada} />
      <div aria-hidden="true" className="absolute bottom-0 left-[22px] top-0 w-4 rounded-sm lg:hidden" style={estiloDaEstradaVertical} />

      <ol className="relative grid gap-4 lg:grid-cols-6 lg:gap-3" aria-label="Etapas do pipeline">
        {etapas.map((etapa, posicao) => {
          const selecionada = etapa.id === etapaSelecionada;
          return (
            <li key={etapa.id}>
              <button
                type="button"
                onClick={() => aoSelecionar(etapa.id)}
                aria-pressed={selecionada}
                className="group flex w-full items-start gap-4 text-left lg:flex-col lg:items-center lg:gap-3 lg:text-center"
              >
                <span
                  className={[
                    "flex size-[60px] shrink-0 items-center justify-center rounded-lg border-[3px] text-xl font-extrabold transition-colors",
                    selecionada
                      ? "border-white bg-placa text-white ring-4 ring-faixa"
                      : "border-white bg-placa-escura text-white/90 group-hover:bg-placa",
                  ].join(" ")}
                >
                  {posicao + 1}
                </span>
                <span className="pt-1 lg:pt-0">
                  <span className={`block font-bold ${selecionada ? "text-tinta" : "text-tinta-secundaria group-hover:text-tinta"}`}>
                    {etapa.titulo}
                  </span>
                  <span className="mt-1 block text-sm leading-snug text-tinta-suave">{etapa.resumo}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
