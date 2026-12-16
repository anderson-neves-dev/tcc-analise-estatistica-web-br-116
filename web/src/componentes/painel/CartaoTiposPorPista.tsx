import { useTiposDeAcidente } from "../../ganchos/useDadosDaApi";
import type { Periodo } from "../../tipos/api";
import { formatarNumero, formatarPercentual } from "../../utilitarios/formatacao";
import { GraficoBarrasPorGrupo } from "../graficos/GraficoBarrasPorGrupo";
import { LegendaDosGrupos } from "../graficos/LegendaDosGrupos";
import { PainelDoGrafico } from "../graficos/PainelDoGrafico";

export function CartaoTiposPorPista({ periodo }: { periodo: Periodo }) {
  const { data, isLoading, error, refetch } = useTiposDeAcidente(periodo);
  const linhas = (data?.dados ?? []).map((tipo) => ({
    categoria: tipo.tipo,
    simples: tipo.pct_na_simples ?? 0,
    duplicada: tipo.pct_na_duplicada ?? 0,
    letalidade: tipo.mortos_por_100_acidentes,
  }));
  const alturaNecessaria = Math.max(320, linhas.length * 34 + 30);

  return (
    <PainelDoGrafico
      titulo="Em que tipo de acidente cada pista se envolve?"
      leitura="Do mais letal (no alto) ao menos letal. Os tipos que matam mais aparecem bem mais na pista simples."
      carregando={isLoading}
      erro={error}
      aoTentarDeNovo={refetch}
      legenda={<LegendaDosGrupos grupos={["simples", "duplicada"]} />}
      alturaNoPainel={alturaNecessaria}
      alturaAmpliada={Math.max(520, linhas.length * 40 + 30)}
      grafico={(altura) => (
        <GraficoBarrasPorGrupo
          linhas={linhas}
          grupos={["simples", "duplicada"]}
          orientacao="horizontal"
          unidade="%"
          altura={altura}
          larguraDosRotulos={190}
          linhasExtrasDaDica={(linha) => [{ rotulo: "Mortos por 100 acidentes", valor: formatarNumero(linha.letalidade, 1) }]}
        />
      )}
      observacao="Só tipos com pelo menos 30 acidentes no período."
      tabela={{
        linhas,
        colunas: [
          { titulo: "Tipo de acidente", valor: (linha) => linha.categoria },
          { titulo: "% na simples", alinharADireita: true, valor: (linha) => formatarPercentual(linha.simples) },
          { titulo: "% na duplicada", alinharADireita: true, valor: (linha) => formatarPercentual(linha.duplicada) },
          { titulo: "Mortos por 100", alinharADireita: true, valor: (linha) => formatarNumero(linha.letalidade, 1) },
        ],
      }}
    />
  );
}
