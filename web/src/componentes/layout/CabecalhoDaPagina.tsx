import type { ReactNode } from "react";

interface PropriedadesDoCabecalho {
  titulo: string;
  descricao?: ReactNode;
  /** Controles alinhados à direita do título (filtros, por exemplo). */
  acoes?: ReactNode;
}

export function CabecalhoDaPagina({ titulo, descricao, acoes }: PropriedadesDoCabecalho) {
  return (
    <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div className="max-w-3xl">
        <h1 className="text-3xl font-bold tracking-tight text-tinta sm:text-4xl">{titulo}</h1>
        {descricao && <div className="mt-3 text-lg leading-relaxed text-tinta-secundaria">{descricao}</div>}
      </div>
      {acoes && <div className="shrink-0">{acoes}</div>}
    </div>
  );
}
