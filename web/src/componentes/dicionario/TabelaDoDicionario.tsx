import { Check } from "lucide-react";
import type { CampoDoDicionario } from "../../dados/dicionarioDeDados";

export function TabelaDoDicionario({ campos }: { campos: CampoDoDicionario[] }) {
  if (campos.length === 0) {
    return <p className="rounded-md bg-superficie p-4 text-sm text-tinta-secundaria">Nenhum campo com esse nome ou descrição.</p>;
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-linha bg-superficie">
      <table className="w-full min-w-[720px] border-collapse text-sm">
        <thead className="bg-papel text-left">
          <tr>
            <th scope="col" className="px-4 py-2.5 font-semibold text-tinta-secundaria">Campo</th>
            <th scope="col" className="px-4 py-2.5 font-semibold text-tinta-secundaria">Tipo</th>
            <th scope="col" className="px-4 py-2.5 font-semibold text-tinta-secundaria">O que é</th>
            <th scope="col" className="px-4 py-2.5 font-semibold text-tinta-secundaria">Exemplo</th>
            <th scope="col" className="px-4 py-2.5 text-center font-semibold text-tinta-secundaria">Usado</th>
          </tr>
        </thead>
        <tbody>
          {campos.map((campo) => (
            <tr key={campo.nome} className="border-t border-linha align-top">
              <td className="px-4 py-3">
                <code className="font-mono text-[13px] font-semibold text-placa">{campo.nome}</code>
              </td>
              <td className="px-4 py-3 text-tinta-secundaria">{campo.tipo}</td>
              <td className="max-w-md px-4 py-3">
                <p className="text-tinta">{campo.descricao}</p>
                {campo.observacao && <p className="mt-1 text-[13px] leading-snug text-tinta-suave">{campo.observacao}</p>}
              </td>
              <td className="px-4 py-3">
                <code className="whitespace-nowrap rounded bg-papel px-1.5 py-0.5 font-mono text-[12px] text-tinta">{campo.exemplo}</code>
              </td>
              <td className="px-4 py-3 text-center">
                {campo.usadoNoTrabalho ? (
                  <Check size={18} className="inline text-placa" aria-label="Usado no trabalho" />
                ) : (
                  <span className="text-tinta-suave" aria-label="Não usado">–</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
