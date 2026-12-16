import { useState } from "react";
import { PERIODO_DO_ESTUDO } from "../constantes/grupos";
import type { Periodo } from "../tipos/api";
import { CabecalhoDaPagina } from "../componentes/layout/CabecalhoDaPagina";
import { ContainerDaPagina } from "../componentes/layout/ContainerDaPagina";
import { TituloDeSecao } from "../componentes/layout/TituloDeSecao";
import { FiltroDePeriodo } from "../componentes/comum/FiltroDePeriodo";
import { DestaqueDoResultado } from "../componentes/painel/DestaqueDoResultado";
import { IndicadoresDoPeriodo } from "../componentes/painel/IndicadoresDoPeriodo";
import { CartaoRazoesEntrePistas } from "../componentes/painel/CartaoRazoesEntrePistas";
import { CartaoComparacaoDosIndicadores } from "../componentes/painel/CartaoComparacaoDosIndicadores";
import { CartaoEvolucaoAnual } from "../componentes/painel/CartaoEvolucaoAnual";
import { CartaoTiposPorPista } from "../componentes/painel/CartaoTiposPorPista";
import { CartaoLetalidadePorTipo } from "../componentes/painel/CartaoLetalidadePorTipo";
import { CartaoTrafegoPorZona } from "../componentes/painel/CartaoTrafegoPorZona";
import { CartaoKmCriticos } from "../componentes/painel/CartaoKmCriticos";
import { CartaoRobustez } from "../componentes/painel/CartaoRobustez";
import { CartaoAntesEDepois } from "../componentes/painel/CartaoAntesEDepois";

export function PaginaPainel() {
  const [periodo, setPeriodo] = useState<Periodo>({ ...PERIODO_DO_ESTUDO });

  return (
    <ContainerDaPagina>
      <DestaqueDoResultado />

      <div className="mt-10">
        <CabecalhoDaPagina
          titulo="Painel"
          descricao="Os resultados da pesquisa em gráficos. Clique em qualquer gráfico para ampliá-lo. O filtro de período vale para os números do topo e para os gráficos que não são do período fixo do estudo."
          acoes={<FiltroDePeriodo periodo={periodo} aoMudar={setPeriodo} />}
        />
        <IndicadoresDoPeriodo periodo={periodo} />
      </div>

      <TituloDeSecao
        titulo="Pista simples × pista duplicada"
        descricao="A comparação principal do trabalho: trechos de pista simples e de pista duplicada, sem as travessias urbanas."
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <CartaoRazoesEntrePistas />
        <CartaoComparacaoDosIndicadores />
      </div>

      <TituloDeSecao titulo="Ao longo do tempo" />
      <CartaoEvolucaoAnual periodo={periodo} />

      <TituloDeSecao
        titulo="Tipos de acidente"
        descricao="A duplicação muda o tipo de acidente que acontece, e os tipos não matam igual."
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <CartaoTiposPorPista periodo={periodo} />
        <CartaoLetalidadePorTipo periodo={periodo} />
      </div>

      <TituloDeSecao titulo="Onde acontecem" descricao="O risco descontado o tráfego e os pontos com mais vítimas." />
      <div className="grid gap-6 lg:grid-cols-2">
        <CartaoTrafegoPorZona />
        <CartaoKmCriticos periodo={periodo} />
      </div>

      <TituloDeSecao
        titulo="O resultado é confiável?"
        descricao="Dois testes para ver se a conclusão depende de alguma escolha feita na análise."
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <CartaoRobustez />
        <CartaoAntesEDepois />
      </div>
    </ContainerDaPagina>
  );
}
