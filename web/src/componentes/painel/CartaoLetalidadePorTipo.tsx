import { useTiposDeAcidente } from "../../ganchos/useDadosDaApi";
import type { Periodo } from "../../tipos/api";
import { formatarNumero } from "../../utilitarios/formatacao";
import { GraficoBarrasSimples } from "../graficos/GraficoBarrasSimples";
import { PainelDoGrafico } from "../graficos/PainelDoGrafico";
import { COR_DE_DESTAQUE, COR_NEUTRA } from "../graficos/estiloDosGraficos";

const SENTIDO_OPOSTO = ["Colisão frontal", "Colisão lateral sentido oposto"];

export function CartaoLetalidadePorTipo({ periodo }: { periodo: Periodo }) {
  const { data, isLoading, error, refetch } = useTiposDeAcidente(periodo);
  const barras = (data?.dados ?? []).map((tipo) => ({
    categoria: tipo.tipo,
    valor: tipo.mortos_por_100_acidentes,
    cor: SENTIDO_OPOSTO.includes(tipo.tipo) ? COR_DE_DESTAQUE : COR_NEUTRA,
    acidentes: tipo.acidentes,
    mortos: tipo.mortos,
  }));
  const alturaNecessaria = Math.max(320, barras.length * 30 + 30);

  return (
    <PainelDoGrafico
      titulo="Qual tipo de acidente mais mata?"
      leitura="Mortos a cada 100 acidentes de cada tipo, em toda a BR-116 na Bahia. Em escuro, as batidas entre veículos em sentidos opostos, que a separação das pistas impede."
      carregando={isLoading}
      erro={error}
      aoTentarDeNovo={refetch}
      alturaNoPainel={alturaNecessaria}
      alturaAmpliada={Math.max(520, barras.length * 38 + 30)}
      grafico={(altura) => (
        <GraficoBarrasSimples
          barras={barras}
          altura={altura}
          larguraDosRotulos={190}
          linhasDaDica={(barra) => [
            { rotulo: "Mortos por 100 acidentes", valor: formatarNumero(barra.valor, 1) },
            { rotulo: "Acidentes", valor: formatarNumero(barra.acidentes) },
            { rotulo: "Mortos", valor: formatarNumero(barra.mortos) },
          ]}
        />
      )}
      observacao="Inclui todos os acidentes do período, também os urbanos, porque o tipo não depende do trecho. Só tipos com pelo menos 30 acidentes."
      tabela={{
        linhas: barras,
        colunas: [
          { titulo: "Tipo de acidente", valor: (barra) => barra.categoria },
          { titulo: "Acidentes", alinharADireita: true, valor: (barra) => formatarNumero(barra.acidentes) },
          { titulo: "Mortos", alinharADireita: true, valor: (barra) => formatarNumero(barra.mortos) },
          { titulo: "Mortos por 100", alinharADireita: true, valor: (barra) => formatarNumero(barra.valor, 1) },
        ],
      }}
    />
  );
}
