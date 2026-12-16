import { useState } from "react";
import { useResultadosDasAnalises } from "../../ganchos/useDadosDaApi";
import type { TaxaPorZona } from "../../tipos/api";
import { formatarNumero } from "../../utilitarios/formatacao";
import { SeletorDeOpcoes } from "../comum/SeletorDeOpcoes";
import { GraficoBarrasPorGrupo, type LinhaPorCategoria } from "../graficos/GraficoBarrasPorGrupo";
import { LegendaDosGrupos } from "../graficos/LegendaDosGrupos";
import { PainelDoGrafico } from "../graficos/PainelDoGrafico";

type MedidaDoTrafego = "mortos_por_100milhoes_vkm" | "acid_por_milhao_vkm";

const ROTULOS: Record<MedidaDoTrafego, string> = {
  mortos_por_100milhoes_vkm: "Mortos por 100 milhões de veículos-km",
  acid_por_milhao_vkm: "Acidentes por milhão de veículos-km",
};

type LinhaDaZona = LinhaPorCategoria & { faixa: string; veiculosPorDia: number };

function organizarPorZona(zonas: TaxaPorZona[], medida: MedidaDoTrafego): LinhaDaZona[] {
  const porZona = new Map<number, LinhaDaZona>();
  for (const zona of zonas) {
    const linha = porZona.get(zona.n) ?? {
      categoria: zona.praca,
      faixa: `km ${formatarNumero(zona.z_ini)} a ${formatarNumero(zona.z_fim)}`,
      veiculosPorDia: zona.vmd_medio,
    };
    linha[zona.grupo] = zona[medida];
    porZona.set(zona.n, linha);
  }
  return [...porZona.entries()].sort(([a], [b]) => a - b).map(([, linha]) => linha);
}

export function CartaoTrafegoPorZona() {
  const [medida, setMedida] = useState<MedidaDoTrafego>("mortos_por_100milhoes_vkm");
  const { data: resultados, isLoading, error, refetch } = useResultadosDasAnalises();
  const linhas = organizarPorZona(resultados?.trafego_zona?.linhas ?? [], medida);
  const casas = medida === "acid_por_milhao_vkm" ? 3 : 2;

  return (
    <PainelDoGrafico
      titulo="Descontado o tráfego, onde é mais perigoso?"
      leitura="Cada praça de pedágio da ViaBahia mede o tráfego do seu pedaço da rodovia. Dividindo os acidentes pelo número de veículos que passaram, as taxas ficam comparáveis entre trechos com movimentos diferentes."
      periodoFixo
      carregando={isLoading}
      erro={error}
      aoTentarDeNovo={refetch}
      legenda={<LegendaDosGrupos grupos={["simples", "duplicada"]} />}
      controles={
        <SeletorDeOpcoes
          rotuloAcessivel="Medida do gráfico"
          valorSelecionado={medida}
          aoMudar={setMedida}
          opcoes={[
            { valor: "mortos_por_100milhoes_vkm", rotulo: "Mortos" },
            { valor: "acid_por_milhao_vkm", rotulo: "Acidentes" },
          ]}
        />
      }
      grafico={(altura) => (
        <GraficoBarrasPorGrupo
          linhas={linhas}
          grupos={["simples", "duplicada"]}
          orientacao="vertical"
          altura={altura}
          casasDecimais={casas}
          linhasExtrasDaDica={(linha) => [
            { rotulo: "Trecho", valor: linha.faixa },
            { rotulo: "Veículos por dia", valor: formatarNumero(linha.veiculosPorDia) },
          ]}
        />
      )}
      observacao={`${ROTULOS[medida]}. Trecho da concessão (km 430 a 950), janeiro de 2018 a abril de 2025.`}
      tabela={{
        linhas,
        colunas: [
          { titulo: "Praça", valor: (linha) => linha.categoria },
          { titulo: "Trecho", valor: (linha) => linha.faixa },
          { titulo: "Veículos por dia", alinharADireita: true, valor: (linha) => formatarNumero(linha.veiculosPorDia) },
          { titulo: "Simples", alinharADireita: true, valor: (linha) => formatarNumero(linha.simples, casas) },
          { titulo: "Duplicada", alinharADireita: true, valor: (linha) => formatarNumero(linha.duplicada, casas) },
        ],
      }}
    />
  );
}
