import { useState } from "react";
import { useKmMaisCriticos } from "../../ganchos/useDadosDaApi";
import { CORES_DOS_GRUPOS, ROTULOS_DOS_GRUPOS } from "../../constantes/grupos";
import type { Grupo, Periodo } from "../../tipos/api";
import { formatarNumero, nomeProprio } from "../../utilitarios/formatacao";
import { SeletorDeOpcoes } from "../comum/SeletorDeOpcoes";
import { GraficoBarrasSimples } from "../graficos/GraficoBarrasSimples";
import { LegendaDosGrupos } from "../graficos/LegendaDosGrupos";
import { PainelDoGrafico } from "../graficos/PainelDoGrafico";

type Ordem = "mortos" | "acidentes";

export function CartaoKmCriticos({ periodo }: { periodo: Periodo }) {
  const [ordem, setOrdem] = useState<Ordem>("mortos");
  const { data, isLoading, error, refetch } = useKmMaisCriticos(periodo, ordem);
  const barras = (data?.dados ?? []).map((km) => ({
    categoria: `km ${km.km}`,
    valor: km[ordem],
    cor: CORES_DOS_GRUPOS[km.grupo],
    ...km,
  }));
  const gruposPresentes = [...new Set(barras.map((barra) => barra.grupo))] as Grupo[];

  return (
    <PainelDoGrafico
      titulo="Quais quilômetros concentram mais vítimas?"
      leitura="Os 10 quilômetros da BR-116 com mais mortes (ou mais acidentes) no período. A cor indica o tipo de pista naquele ponto."
      carregando={isLoading}
      erro={error}
      aoTentarDeNovo={refetch}
      legenda={<LegendaDosGrupos grupos={gruposPresentes} />}
      controles={
        <SeletorDeOpcoes
          rotuloAcessivel="Ordenar por"
          valorSelecionado={ordem}
          aoMudar={setOrdem}
          opcoes={[
            { valor: "mortos", rotulo: "Mais mortes" },
            { valor: "acidentes", rotulo: "Mais acidentes" },
          ]}
        />
      }
      alturaNoPainel={420}
      grafico={(altura) => (
        <GraficoBarrasSimples
          barras={barras}
          altura={altura}
          casasDecimais={0}
          larguraDosRotulos={150}
          rotuloDoEixo={(barra) => ({ principal: barra.categoria, secundario: nomeProprio(barra.municipio) })}
          tituloDaDica={(barra) => `${barra.categoria}, ${nomeProprio(barra.municipio)}`}
          linhasDaDica={(barra) => [
            { rotulo: "Mortos", valor: formatarNumero(barra.mortos) },
            { rotulo: "Acidentes", valor: formatarNumero(barra.acidentes) },
            { rotulo: "Pista", valor: ROTULOS_DOS_GRUPOS[barra.grupo], cor: barra.cor },
          ]}
        />
      )}
      observacao="Cada barra soma os acidentes do km inteiro (por exemplo, do km 811,0 ao 811,9)."
      tabela={{
        linhas: barras,
        colunas: [
          { titulo: "km", valor: (barra) => barra.km },
          { titulo: "Município", valor: (barra) => nomeProprio(barra.municipio) },
          { titulo: "Pista", valor: (barra) => ROTULOS_DOS_GRUPOS[barra.grupo] },
          { titulo: "Acidentes", alinharADireita: true, valor: (barra) => formatarNumero(barra.acidentes) },
          { titulo: "Mortos", alinharADireita: true, valor: (barra) => formatarNumero(barra.mortos) },
        ],
      }}
    />
  );
}
