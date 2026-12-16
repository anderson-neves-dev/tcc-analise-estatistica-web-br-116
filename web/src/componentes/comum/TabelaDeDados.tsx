import type { ReactNode } from "react";

export interface ColunaDaTabela<T> {
  titulo: string;
  valor: (linha: T) => ReactNode;
  alinharADireita?: boolean;
}

interface PropriedadesDaTabela<T> {
  colunas: ColunaDaTabela<T>[];
  linhas: T[];
  legenda?: string;
}

export function TabelaDeDados<T>({ colunas, linhas, legenda }: PropriedadesDaTabela<T>) {
  return (
    <div className="overflow-x-auto rounded-md border border-linha">
      <table className="w-full border-collapse text-sm">
        {legenda && <caption className="sr-only">{legenda}</caption>}
        <thead className="bg-papel">
          <tr>
            {colunas.map((coluna) => (
              <th
                key={coluna.titulo}
                scope="col"
                className={`px-3 py-2 font-semibold text-tinta-secundaria ${coluna.alinharADireita ? "text-right" : "text-left"}`}
              >
                {coluna.titulo}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {linhas.map((linha, indice) => (
            <tr key={indice} className="border-t border-linha">
              {colunas.map((coluna) => (
                <td
                  key={coluna.titulo}
                  className={`px-3 py-1.5 ${coluna.alinharADireita ? "text-right numeros-tabulares" : "text-left"}`}
                >
                  {coluna.valor(linha)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
