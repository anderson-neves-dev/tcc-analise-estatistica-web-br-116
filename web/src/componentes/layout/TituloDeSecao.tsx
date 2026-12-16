import type { ReactNode } from "react";

export function TituloDeSecao({ titulo, descricao, id }: { titulo: string; descricao?: ReactNode; id?: string }) {
  return (
    <div className="mb-5 mt-12 max-w-3xl first:mt-0" id={id}>
      <h2 className="text-2xl font-bold tracking-tight text-tinta">{titulo}</h2>
      {descricao && <p className="mt-2 leading-relaxed text-tinta-secundaria">{descricao}</p>}
    </div>
  );
}
