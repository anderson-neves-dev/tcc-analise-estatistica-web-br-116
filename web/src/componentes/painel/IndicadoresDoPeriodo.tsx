import { useIndicadoresPorAno, useResultadosDasAnalises } from "../../ganchos/useDadosDaApi";
import type { Grupo, IndicadorAnual, Periodo } from "../../tipos/api";
import { descreverRazao, formatarNumero, formatarPercentual } from "../../utilitarios/formatacao";
import { CartaoIndicador } from "../comum/CartaoIndicador";
import { Carregando, MensagemDeErro } from "../comum/EstadoDaConsulta";

function somarPorGrupo(indicadores: IndicadorAnual[]) {
  const totais: Record<Grupo, { acidentes: number; mortos: number; frontais: number }> = {
    simples: { acidentes: 0, mortos: 0, frontais: 0 },
    duplicada: { acidentes: 0, mortos: 0, frontais: 0 },
    urbano: { acidentes: 0, mortos: 0, frontais: 0 },
  };
  for (const linha of indicadores) {
    const total = totais[linha.grupo];
    total.acidentes += linha.acidentes;
    total.mortos += linha.mortos;
    total.frontais += (linha.pct_colisao_frontal / 100) * linha.acidentes;
  }
  return totais;
}

export function IndicadoresDoPeriodo({ periodo }: { periodo: Periodo }) {
  const consulta = useIndicadoresPorAno(periodo);
  const { data: resultados } = useResultadosDasAnalises();

  if (consulta.isLoading) return <Carregando altura={96} />;
  if (consulta.error) return <MensagemDeErro erro={consulta.error} aoTentarDeNovo={consulta.refetch} />;

  const totais = somarPorGrupo(consulta.data?.dados ?? []);
  const acidentes = totais.simples.acidentes + totais.duplicada.acidentes + totais.urbano.acidentes;
  const mortos = totais.simples.mortos + totais.duplicada.mortos + totais.urbano.mortos;
  const percentualFrontal = (grupo: Grupo) =>
    totais[grupo].acidentes ? (100 * totais[grupo].frontais) / totais[grupo].acidentes : null;
  const mortosPorVeiculoKm = resultados?.trafego_razao?.linhas.find((linha) => linha.medida.startsWith("mortos"));

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <CartaoIndicador
        rotulo="Acidentes registrados"
        valor={formatarNumero(acidentes)}
        complemento={`${formatarNumero(totais.simples.acidentes)} na pista simples, ${formatarNumero(totais.duplicada.acidentes)} na duplicada e ${formatarNumero(totais.urbano.acidentes)} em travessias urbanas`}
      />
      <CartaoIndicador
        rotulo="Mortes"
        valor={formatarNumero(mortos)}
        complemento={`${formatarNumero(acidentes ? (100 * mortos) / acidentes : 0, 1)} a cada 100 acidentes, somando todos os trechos`}
      />
      <CartaoIndicador
        rotulo="Colisões frontais"
        valor={`${formatarPercentual(percentualFrontal("duplicada"))} na duplicada`}
        complemento={`contra ${formatarPercentual(percentualFrontal("simples"))} dos acidentes na pista simples`}
      />
      {mortosPorVeiculoKm && (
        <CartaoIndicador
          rotulo="Mortes por veículo que passa"
          valor={`${descreverRazao(mortosPorVeiculoKm.razao)} na duplicada`}
          complemento="descontado o volume de tráfego, no trecho com pedágio (km 430 a 950), de 2018 a abril de 2025"
        />
      )}
    </div>
  );
}
