import { useState } from "react";
import { PERIODO_DO_ESTUDO } from "../constantes/grupos";
import { usePontosDoMapa } from "../ganchos/useDadosDaApi";
import { MensagemDeErro } from "../componentes/comum/EstadoDaConsulta";
import { FiltrosDoMapa, type FiltrosDoMapaSelecionados } from "../componentes/mapa/FiltrosDoMapa";
import { LegendaDoMapa } from "../componentes/mapa/LegendaDoMapa";
import { MapaDosAcidentes } from "../componentes/mapa/MapaDosAcidentes";

export function PaginaMapa() {
  const [filtros, setFiltros] = useState<FiltrosDoMapaSelecionados>({
    modo: "calor",
    periodo: { ...PERIODO_DO_ESTUDO },
    grupo: "todos",
    apenasFatais: false,
    pesoPorMortos: false,
  });
  const consulta = usePontosDoMapa(filtros.periodo, filtros.grupo === "todos" ? undefined : filtros.grupo, filtros.apenasFatais);

  return (
    <div className="flex flex-col lg:h-[calc(100vh-70px)] lg:flex-row">
      <aside className="border-b border-linha bg-superficie px-4 py-6 sm:px-6 lg:w-[22rem] lg:shrink-0 lg:overflow-y-auto lg:border-b-0 lg:border-r">
        <h1 className="text-2xl font-bold tracking-tight text-tinta">Mapa dos acidentes</h1>
        <p className="mt-2 text-sm leading-relaxed text-tinta-secundaria">
          Onde os acidentes se concentram ao longo da BR-116 na Bahia. As manchas mais escuras são os trechos com mais
          ocorrências. Aproxime o mapa para ver cada cidade.
        </p>
        <div className="mt-6">
          <FiltrosDoMapa
            filtros={filtros}
            aoMudar={setFiltros}
            totalDeAcidentes={consulta.data?.total}
            carregando={consulta.isLoading}
          />
        </div>
        <p className="mt-6 text-xs leading-relaxed text-tinta-suave">
          A PRF só registra a localização (latitude e longitude) dos acidentes a partir de 2017. Acidentes sem coordenada
          válida e os excluídos na limpeza dos dados não aparecem.
        </p>
      </aside>

      <section aria-label="Mapa" className="relative h-[70vh] lg:h-auto lg:flex-1">
        {consulta.error ? (
          <div className="p-6">
            <MensagemDeErro erro={consulta.error} aoTentarDeNovo={consulta.refetch} />
          </div>
        ) : (
          <MapaDosAcidentes pontos={consulta.data?.pontos ?? []} modo={filtros.modo} pesoPorMortos={filtros.pesoPorMortos} />
        )}
        <div className="pointer-events-none absolute bottom-6 left-3 z-[1000]">
          <LegendaDoMapa modo={filtros.modo} />
        </div>
      </section>
    </div>
  );
}
