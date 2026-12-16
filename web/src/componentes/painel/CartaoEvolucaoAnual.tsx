import { useState } from "react";
import { useIndicadoresPorAno } from "../../ganchos/useDadosDaApi";
import { ORDEM_DOS_GRUPOS, ROTULOS_DOS_GRUPOS } from "../../constantes/grupos";
import type { Periodo } from "../../tipos/api";
import { formatarNumero } from "../../utilitarios/formatacao";
import { SeletorDeOpcoes } from "../comum/SeletorDeOpcoes";
import { GraficoEvolucaoAnual, organizarPorAno, ROTULOS_DAS_MEDIDAS_ANUAIS, type MedidaAnual } from "../graficos/GraficoEvolucaoAnual";
import { LegendaDosGrupos } from "../graficos/LegendaDosGrupos";
import { PainelDoGrafico } from "../graficos/PainelDoGrafico";

export function CartaoEvolucaoAnual({ periodo }: { periodo: Periodo }) {
  const [medida, setMedida] = useState<MedidaAnual>("mortos_por_100_acidentes");
  const { data, isLoading, error, refetch } = useIndicadoresPorAno(periodo);
  const linhasPorAno = organizarPorAno(data?.dados ?? [], medida);
  const casasDecimais = medida === "mortos_por_100_acidentes" ? 1 : 0;

  return (
    <PainelDoGrafico
      titulo="Como os números mudaram ano a ano?"
      leitura="A pista duplicada só existe a partir de 2016 e foi crescendo; por isso o total de acidentes nela sobe. Para comparar a gravidade, use mortos por 100 acidentes."
      carregando={isLoading}
      erro={error}
      aoTentarDeNovo={refetch}
      legenda={<LegendaDosGrupos grupos={ORDEM_DOS_GRUPOS} />}
      controles={
        <SeletorDeOpcoes
          rotuloAcessivel="Medida do gráfico"
          valorSelecionado={medida}
          aoMudar={setMedida}
          opcoes={(Object.keys(ROTULOS_DAS_MEDIDAS_ANUAIS) as MedidaAnual[]).map((valor) => ({ valor, rotulo: ROTULOS_DAS_MEDIDAS_ANUAIS[valor] }))}
        />
      }
      grafico={(altura) => <GraficoEvolucaoAnual linhasPorAno={linhasPorAno} medida={medida} altura={altura} />}
      tabela={{
        linhas: linhasPorAno,
        colunas: [
          { titulo: "Ano", valor: (linha) => linha.ano },
          ...ORDEM_DOS_GRUPOS.map((grupo) => ({
            titulo: ROTULOS_DOS_GRUPOS[grupo],
            alinharADireita: true,
            valor: (linha: (typeof linhasPorAno)[number]) => formatarNumero(linha[grupo], casasDecimais),
          })),
        ],
      }}
    />
  );
}
