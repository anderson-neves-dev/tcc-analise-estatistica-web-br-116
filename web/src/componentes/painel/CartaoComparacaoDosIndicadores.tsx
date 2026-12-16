import { useResultadosDasAnalises } from "../../ganchos/useDadosDaApi";
import type { TesteEntreGrupos } from "../../tipos/api";
import { formatarPercentual, formatarValorP } from "../../utilitarios/formatacao";
import { GraficoBarrasPorGrupo } from "../graficos/GraficoBarrasPorGrupo";
import { LegendaDosGrupos } from "../graficos/LegendaDosGrupos";
import { PainelDoGrafico } from "../graficos/PainelDoGrafico";

type LinhaDoIndicador = { categoria: string; simples: number; duplicada: number; valorP: number | null };

export function CartaoComparacaoDosIndicadores() {
  const { data: resultados, isLoading, error, refetch } = useResultadosDasAnalises();
  const testes: TesteEntreGrupos[] = (resultados?.teste_grupos?.linhas ?? []).filter((teste) => teste.p_valor !== null);
  const linhas: LinhaDoIndicador[] = testes.map((teste) => ({
    categoria: teste.indicador,
    simples: teste.pct_simples,
    duplicada: teste.pct_duplicada,
    valorP: teste.p_valor,
  }));

  return (
    <PainelDoGrafico
      titulo="Que tipo de acidente muda com a duplicação?"
      leitura="Porcentagem dos acidentes de cada pista com a característica indicada. A colisão frontal quase some na duplicada; saídas de pista e colisões traseiras aumentam."
      periodoFixo
      carregando={isLoading}
      erro={error}
      aoTentarDeNovo={refetch}
      legenda={<LegendaDosGrupos grupos={["simples", "duplicada"]} />}
      alturaNoPainel={330}
      grafico={(altura) => (
        <GraficoBarrasPorGrupo
          linhas={linhas}
          grupos={["simples", "duplicada"]}
          orientacao="horizontal"
          unidade="%"
          altura={altura}
          larguraDosRotulos={175}
          linhasExtrasDaDica={(linha) => [{ rotulo: "Valor de p", valor: formatarValorP(linha.valorP) }]}
        />
      )}
      observacao="Valor de p pelo teste qui-quadrado; abaixo de 0,05 a diferença é estatisticamente significativa."
      tabela={{
        linhas,
        colunas: [
          { titulo: "Indicador", valor: (linha) => linha.categoria },
          { titulo: "Simples", alinharADireita: true, valor: (linha) => formatarPercentual(linha.simples) },
          { titulo: "Duplicada", alinharADireita: true, valor: (linha) => formatarPercentual(linha.duplicada) },
          { titulo: "Valor de p", alinharADireita: true, valor: (linha) => formatarValorP(linha.valorP) },
        ],
      }}
    />
  );
}
