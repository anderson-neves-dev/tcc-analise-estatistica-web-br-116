import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CORES_DOS_GRUPOS, ORDEM_DOS_GRUPOS, ROTULOS_DOS_GRUPOS } from "../../constantes/grupos";
import type { Grupo, IndicadorAnual } from "../../tipos/api";
import { formatarNumero } from "../../utilitarios/formatacao";
import { DicaDoGrafico, type PropriedadesDaDicaDoRecharts } from "./DicaDoGrafico";
import { COR_DA_GRADE, MARGENS_DO_GRAFICO, propriedadesDoEixo } from "./estiloDosGraficos";

export type MedidaAnual = "acidentes" | "mortos" | "mortos_por_100_acidentes";

export const ROTULOS_DAS_MEDIDAS_ANUAIS: Record<MedidaAnual, string> = {
  acidentes: "Acidentes",
  mortos: "Mortos",
  mortos_por_100_acidentes: "Mortos por 100 acidentes",
};

export type LinhaPorAno = { ano: number } & Partial<Record<Grupo, number>>;

/** Uma linha por ano, uma coluna por grupo, com a medida escolhida. */
export function organizarPorAno(indicadores: IndicadorAnual[], medida: MedidaAnual): LinhaPorAno[] {
  const porAno = new Map<number, LinhaPorAno>();
  for (const indicador of indicadores) {
    const linha = porAno.get(indicador.ano) ?? { ano: indicador.ano };
    linha[indicador.grupo] = indicador[medida];
    porAno.set(indicador.ano, linha);
  }
  return [...porAno.values()].sort((a, b) => a.ano - b.ano);
}

interface PropriedadesDoGrafico {
  linhasPorAno: LinhaPorAno[];
  medida: MedidaAnual;
  altura: number;
}

export function GraficoEvolucaoAnual({ linhasPorAno, medida, altura }: PropriedadesDoGrafico) {
  const casasDecimais = medida === "mortos_por_100_acidentes" ? 1 : 0;

  return (
    <ResponsiveContainer width="100%" height={altura}>
      <LineChart data={linhasPorAno} margin={MARGENS_DO_GRAFICO}>
        <CartesianGrid stroke={COR_DA_GRADE} vertical={false} />
        <XAxis dataKey="ano" {...propriedadesDoEixo} />
        <YAxis {...propriedadesDoEixo} axisLine={false} width={44} tickFormatter={(valor: number) => formatarNumero(valor)} />
        <Tooltip
          cursor={{ stroke: "#c3c7c1" }}
          content={(propriedades) => {
            const { active, payload, label } = propriedades as unknown as PropriedadesDaDicaDoRecharts<LinhaPorAno>;
            if (!active || !payload?.length) return null;
            return (
              <DicaDoGrafico
                titulo={label}
                linhas={payload.map((item) => ({
                  rotulo: ROTULOS_DOS_GRUPOS[item.dataKey as Grupo],
                  valor: formatarNumero(item.value, casasDecimais),
                  cor: CORES_DOS_GRUPOS[item.dataKey as Grupo],
                }))}
              />
            );
          }}
        />
        {ORDEM_DOS_GRUPOS.map((grupo) => (
          <Line
            key={grupo}
            dataKey={grupo}
            name={ROTULOS_DOS_GRUPOS[grupo]}
            stroke={CORES_DOS_GRUPOS[grupo]}
            strokeWidth={2}
            dot={{ r: 3.5, strokeWidth: 0, fill: CORES_DOS_GRUPOS[grupo] }}
            activeDot={{ r: 5, stroke: "#fcfcfb", strokeWidth: 2 }}
            connectNulls={false}
            isAnimationActive={false}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}
