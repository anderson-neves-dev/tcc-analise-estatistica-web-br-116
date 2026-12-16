import { useResultadosDasAnalises } from "../../ganchos/useDadosDaApi";
import { formatarNumero, formatarPercentual, formatarRazaoComIntervalo, formatarValorP } from "../../utilitarios/formatacao";
import { GraficoDeIntervalos } from "../graficos/GraficoDeIntervalos";
import { PainelDoGrafico } from "../graficos/PainelDoGrafico";

export function CartaoRobustez() {
  const { data: resultados, isLoading, error, refetch } = useResultadosDasAnalises();
  const cenarios = resultados?.robustez?.linhas ?? [];

  return (
    <PainelDoGrafico
      titulo="O resultado se mantém em outros cenários?"
      leitura="A mesma comparação de mortos por acidente, refeita tirando 2020 (pandemia) e o trecho cuja data de duplicação não é oficial (km 465 a 494). Se o ponto continua do mesmo lado do 1, o resultado não depende dessas escolhas."
      periodoFixo
      carregando={isLoading}
      erro={error}
      aoTentarDeNovo={refetch}
      alturaNoPainel={290}
      alturaAmpliada={420}
      grafico={(altura) => (
        <GraficoDeIntervalos
          altura={altura}
          itens={cenarios.map((cenario) => ({
            rotulo: cenario.cenario,
            detalhe: `${formatarNumero(cenario.acidentes_duplicada)} acidentes na duplicada`,
            razao: cenario.razao_mortos_por_acidente,
            inferior: cenario.ic95_inf,
            superior: cenario.ic95_sup,
          }))}
        />
      )}
      observacao="Intervalos por bootstrap com 10.000 reamostras de acidentes inteiros."
      tabela={{
        linhas: cenarios,
        colunas: [
          { titulo: "Cenário", valor: (c) => c.cenario },
          { titulo: "Frontal (dup × simples)", alinharADireita: true, valor: (c) => `${formatarPercentual(c.pct_frontal_duplicada)} × ${formatarPercentual(c.pct_frontal_simples)}` },
          { titulo: "p (frontal)", alinharADireita: true, valor: (c) => formatarValorP(c.p_valor_frontal) },
          { titulo: "Mortos por 100 (dup × simples)", alinharADireita: true, valor: (c) => `${formatarNumero(c.mortos_100_duplicada, 1)} × ${formatarNumero(c.mortos_100_simples, 1)}` },
          { titulo: "Razão (IC 95%)", alinharADireita: true, valor: (c) => formatarRazaoComIntervalo(c.razao_mortos_por_acidente, c.ic95_inf, c.ic95_sup) },
        ],
      }}
    />
  );
}
