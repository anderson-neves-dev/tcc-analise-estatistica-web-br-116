import type { ReactNode } from "react";

export interface LinhaDaDica {
  rotulo: string;
  valor: ReactNode;
  cor?: string;
}

// Caixa que aparece ao passar o mouse num gráfico.
export function DicaDoGrafico({ titulo, linhas }: { titulo: ReactNode; linhas: LinhaDaDica[] }) {
  return (
    <div className="min-w-44 rounded-md border border-linha bg-superficie px-3 py-2 text-sm shadow-lg">
      <p className="mb-1 font-bold text-tinta">{titulo}</p>
      <ul className="space-y-0.5">
        {linhas.map((linha) => (
          <li key={linha.rotulo} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-2 text-tinta-secundaria">
              {linha.cor && <span aria-hidden="true" className="inline-block size-2.5 rounded-sm" style={{ background: linha.cor }} />}
              {linha.rotulo}
            </span>
            <span className="font-semibold text-tinta numeros-tabulares">{linha.valor}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Formato mínimo que o Recharts passa para o conteúdo da dica. */
export interface PropriedadesDaDicaDoRecharts<T> {
  active?: boolean;
  label?: string | number;
  payload?: { payload: T; dataKey?: string | number; value?: number; color?: string; name?: string }[];
}
