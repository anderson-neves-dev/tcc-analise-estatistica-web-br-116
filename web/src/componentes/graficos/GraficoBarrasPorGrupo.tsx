import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CORES_DOS_GRUPOS, ROTULOS_DOS_GRUPOS } from "../../constantes/grupos";
import type { Grupo } from "../../tipos/api";
import { formatarNumero } from "../../utilitarios/formatacao";
import { DicaDoGrafico, type LinhaDaDica, type PropriedadesDaDicaDoRecharts } from "./DicaDoGrafico";
import { COR_DA_GRADE, propriedadesDoEixo } from "./estiloDosGraficos";

export type LinhaPorCategoria = { categoria: string } & Partial<Record<Grupo, number>>;

interface PropriedadesDoGrafico<T extends LinhaPorCategoria> {
  linhas: T[];
  grupos: Grupo[];
  altura: number;
  /** "horizontal": categorias no eixo vertical, barras deitadas (bom para nomes longos). */
  orientacao: "horizontal" | "vertical";
  unidade?: string;
  casasDecimais?: number;
  larguraDosRotulos?: number;
  linhasExtrasDaDica?: (linha: T) => LinhaDaDica[];
}

/** Barras agrupadas: para cada categoria, uma barra por grupo de pista lado a lado. */
export function GraficoBarrasPorGrupo<T extends LinhaPorCategoria>({
  linhas,
  grupos,
  altura,
  orientacao,
  unidade = "",
  casasDecimais = 1,
  larguraDosRotulos = 180,
  linhasExtrasDaDica,
}: PropriedadesDoGrafico<T>) {
  const deitadas = orientacao === "horizontal";
  const formatar = (valor: number) => `${formatarNumero(valor, casasDecimais)}${unidade}`;

  return (
    <ResponsiveContainer width="100%" height={altura}>
      <BarChart
        data={linhas}
        layout={deitadas ? "vertical" : "horizontal"}
        margin={{ top: 4, right: 16, bottom: 4, left: 0 }}
        barGap={2}
        barCategoryGap={deitadas ? "22%" : "28%"}
      >
        <CartesianGrid stroke={COR_DA_GRADE} horizontal={!deitadas} vertical={deitadas} />
        {deitadas ? (
          <>
            <XAxis type="number" {...propriedadesDoEixo} tickFormatter={(v: number) => formatarNumero(v)} />
            <YAxis type="category" dataKey="categoria" {...propriedadesDoEixo} axisLine={false} width={larguraDosRotulos} interval={0} />
          </>
        ) : (
          <>
            <XAxis type="category" dataKey="categoria" {...propriedadesDoEixo} interval={0} />
            <YAxis type="number" {...propriedadesDoEixo} axisLine={false} width={48} tickFormatter={(v: number) => formatarNumero(v, casasDecimais > 1 ? 1 : 0)} />
          </>
        )}
        <Tooltip
          cursor={{ fill: "rgba(21,25,27,0.05)" }}
          content={(propriedades) => {
            const { active, payload } = propriedades as unknown as PropriedadesDaDicaDoRecharts<T>;
            if (!active || !payload?.length) return null;
            const linha = payload[0].payload;
            return (
              <DicaDoGrafico
                titulo={linha.categoria}
                linhas={[
                  ...grupos
                    .filter((grupo) => linha[grupo] !== undefined)
                    .map((grupo) => ({ rotulo: ROTULOS_DOS_GRUPOS[grupo], valor: formatar(linha[grupo]!), cor: CORES_DOS_GRUPOS[grupo] })),
                  ...(linhasExtrasDaDica?.(linha) ?? []),
                ]}
              />
            );
          }}
        />
        {grupos.map((grupo) => (
          <Bar
            key={grupo}
            dataKey={grupo}
            name={ROTULOS_DOS_GRUPOS[grupo]}
            fill={CORES_DOS_GRUPOS[grupo]}
            radius={deitadas ? [0, 4, 4, 0] : [4, 4, 0, 0]}
            isAnimationActive={false}
          />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}
