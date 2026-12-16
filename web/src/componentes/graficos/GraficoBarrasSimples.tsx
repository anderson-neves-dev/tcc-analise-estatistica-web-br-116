import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { ReactNode } from "react";
import { formatarNumero } from "../../utilitarios/formatacao";
import { DicaDoGrafico, type LinhaDaDica, type PropriedadesDaDicaDoRecharts } from "./DicaDoGrafico";
import { COR_DA_GRADE, COR_DO_TEXTO_DO_EIXO, propriedadesDoEixo } from "./estiloDosGraficos";

export interface BarraSimples {
  categoria: string;
  valor: number;
  cor: string;
}

interface PropriedadesDoGrafico<T extends BarraSimples> {
  barras: T[];
  altura: number;
  casasDecimais?: number;
  larguraDosRotulos?: number;
  tituloDaDica?: (barra: T) => ReactNode;
  linhasDaDica: (barra: T) => LinhaDaDica[];
  /** Desenha o rótulo do eixo (permite duas linhas, por exemplo). */
  rotuloDoEixo?: (barra: T) => { principal: string; secundario?: string };
}

/** Barras deitadas, uma por categoria, cada uma com a sua cor e o valor escrito na ponta. */
export function GraficoBarrasSimples<T extends BarraSimples>({
  barras,
  altura,
  casasDecimais = 1,
  larguraDosRotulos = 180,
  tituloDaDica,
  linhasDaDica,
  rotuloDoEixo,
}: PropriedadesDoGrafico<T>) {
  const porCategoria = new Map(barras.map((barra) => [barra.categoria, barra]));

  return (
    <ResponsiveContainer width="100%" height={altura}>
      <BarChart data={barras} layout="vertical" margin={{ top: 4, right: 48, bottom: 4, left: 0 }} barCategoryGap="22%">
        <CartesianGrid stroke={COR_DA_GRADE} horizontal={false} />
        <XAxis type="number" {...propriedadesDoEixo} tickFormatter={(v: number) => formatarNumero(v)} />
        <YAxis
          type="category"
          dataKey="categoria"
          {...propriedadesDoEixo}
          axisLine={false}
          width={larguraDosRotulos}
          interval={0}
          tick={
            rotuloDoEixo
              ? (propriedadesDoRotulo: unknown) => {
                  const { x, y, payload } = propriedadesDoRotulo as { x: number; y: number; payload: { value: string } };
                  const barra = porCategoria.get(payload.value);
                  const rotulo = barra ? rotuloDoEixo(barra) : { principal: payload.value };
                  return (
                    <g transform={`translate(${x - 6},${y})`}>
                      <text textAnchor="end" fontSize={12} fontWeight={700} fill="#4d5551" dy={rotulo.secundario ? -2 : 4}>
                        {rotulo.principal}
                      </text>
                      {rotulo.secundario && (
                        <text textAnchor="end" fontSize={11} fill={COR_DO_TEXTO_DO_EIXO} dy={11}>
                          {rotulo.secundario}
                        </text>
                      )}
                    </g>
                  );
                }
              : propriedadesDoEixo.tick
          }
        />
        <Tooltip
          cursor={{ fill: "rgba(21,25,27,0.05)" }}
          content={(propriedades) => {
            const { active, payload } = propriedades as unknown as PropriedadesDaDicaDoRecharts<T>;
            if (!active || !payload?.length) return null;
            const barra = payload[0].payload;
            return <DicaDoGrafico titulo={tituloDaDica?.(barra) ?? barra.categoria} linhas={linhasDaDica(barra)} />;
          }}
        />
        <Bar dataKey="valor" radius={[0, 4, 4, 0]} isAnimationActive={false}>
          {barras.map((barra) => (
            <Cell key={barra.categoria} fill={barra.cor} />
          ))}
          <LabelList
            dataKey="valor"
            position="right"
            fontSize={12}
            fill="#4d5551"
            formatter={(valor: unknown) => formatarNumero(Number(valor), casasDecimais)}
          />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
