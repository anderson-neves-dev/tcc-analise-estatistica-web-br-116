import { useState } from "react";
import { ETAPAS_DO_PIPELINE } from "../dados/etapasDoPipeline";
import { FONTES_DE_DADOS } from "../dados/fontesDeDados";
import { CabecalhoDaPagina } from "../componentes/layout/CabecalhoDaPagina";
import { ContainerDaPagina } from "../componentes/layout/ContainerDaPagina";
import { TituloDeSecao } from "../componentes/layout/TituloDeSecao";
import { FluxoDoPipeline } from "../componentes/pipeline/FluxoDoPipeline";
import { DetalheDaEtapa } from "../componentes/pipeline/DetalheDaEtapa";
import { CartaoDaFonte } from "../componentes/pipeline/CartaoDaFonte";
import { FunilDeExclusoes } from "../componentes/pipeline/FunilDeExclusoes";
import { ModeloEstrela } from "../componentes/pipeline/ModeloEstrela";

export function PaginaComoFoiFeito() {
  const [etapaSelecionada, setEtapaSelecionada] = useState(ETAPAS_DO_PIPELINE[0].id);
  const posicao = ETAPAS_DO_PIPELINE.findIndex((etapa) => etapa.id === etapaSelecionada);

  return (
    <ContainerDaPagina>
      <CabecalhoDaPagina
        titulo="Como foi feito"
        descricao="O caminho dos dados, do arquivo baixado no site do governo até o gráfico nesta página. Tudo é refeito por scripts, então qualquer pessoa pode repetir o trabalho e chegar aos mesmos números."
      />

      <TituloDeSecao titulo="As seis etapas" descricao="Clique numa etapa para ver o que acontece nela, as ferramentas usadas e os arquivos do projeto." />
      <FluxoDoPipeline etapas={ETAPAS_DO_PIPELINE} etapaSelecionada={etapaSelecionada} aoSelecionar={setEtapaSelecionada} />
      <div className="mt-8">
        <DetalheDaEtapa etapa={ETAPAS_DO_PIPELINE[posicao]} numero={posicao + 1} />
      </div>

      <TituloDeSecao
        titulo="De onde vêm os dados"
        descricao="Três bases públicas, cada uma com o seu formato. Abaixo, como cada arquivo chega e a primeira linha dele, do jeito que vem."
      />
      <div className="grid gap-6 lg:grid-cols-3">
        {FONTES_DE_DADOS.map((fonte) => (
          <CartaoDaFonte key={fonte.id} fonte={fonte} />
        ))}
      </div>

      <TituloDeSecao
        titulo="O que ficou de fora, e por quê"
        descricao="Nenhum registro foi corrigido à mão. Os que não podiam ser classificados com segurança foram separados, e continuam guardados no banco, na tabela de exceções."
      />
      <div className="rounded-lg border border-linha bg-superficie p-5 sm:p-6">
        <FunilDeExclusoes />
      </div>

      <TituloDeSecao
        titulo="Como o banco foi organizado"
        descricao="Modelo estrela: uma tabela central com os fatos (os acidentes) ligada a tabelas que descrevem quando, onde e como cada um aconteceu. É o formato comum em data warehouses, porque deixa as consultas simples e rápidas."
      />
      <ModeloEstrela />
    </ContainerDaPagina>
  );
}
