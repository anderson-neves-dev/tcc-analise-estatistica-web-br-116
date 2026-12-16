import { useResultadosDasAnalises } from "../../ganchos/useDadosDaApi";
import { formatarRazaoComIntervalo } from "../../utilitarios/formatacao";
import { GraficoDeIntervalos, type ItemDoIntervalo } from "../graficos/GraficoDeIntervalos";
import { PainelDoGrafico } from "../graficos/PainelDoGrafico";

export function CartaoRazoesEntrePistas() {
  const { data: resultados, isLoading, error, refetch } = useResultadosDasAnalises();
  const original = resultados?.robustez?.linhas.find((linha) => linha.cenario.startsWith("Original"));
  const razoesDoTrafego = resultados?.trafego_razao?.linhas ?? [];

  const itens: ItemDoIntervalo[] = [
    ...(original
      ? [{ rotulo: "Mortos por acidente", detalhe: "simples e duplicada, IC por bootstrap", razao: original.razao_mortos_por_acidente, inferior: original.ic95_inf, superior: original.ic95_sup }]
      : []),
    ...razoesDoTrafego.map((linha) => ({
      rotulo: linha.medida.startsWith("mortos") ? "Mortos por veículo-km" : "Acidentes por veículo-km",
      detalhe: "trecho com pedágio, km 430 a 950",
      razao: linha.razao,
      inferior: linha.ic95_inf,
      superior: linha.ic95_sup,
    })),
  ];

  return (
    <PainelDoGrafico
      titulo="Quanto a duplicada difere da simples?"
      leitura="Cada linha é uma razão entre a pista duplicada e a simples. Abaixo de 1, a duplicada tem menos. O traço mostra o intervalo de confiança de 95%: quando ele não cruza a linha tracejada, a diferença é significativa (ponto cheio)."
      periodoFixo
      carregando={isLoading}
      erro={error}
      aoTentarDeNovo={refetch}
      alturaNoPainel={230}
      alturaAmpliada={360}
      grafico={(altura) => <GraficoDeIntervalos itens={itens} altura={altura} />}
      tabela={{
        linhas: itens,
        colunas: [
          { titulo: "Medida", valor: (item) => item.rotulo },
          { titulo: "Recorte", valor: (item) => item.detalhe },
          { titulo: "Razão (IC 95%)", alinharADireita: true, valor: (item) => (item.razao === null ? "–" : formatarRazaoComIntervalo(item.razao, item.inferior!, item.superior!)) },
        ],
      }}
    />
  );
}
