import type { ReactNode } from "react";

interface PropriedadesDoCartao {
  rotulo: string;
  valor: ReactNode;
  complemento?: ReactNode;
}

export function CartaoIndicador({ rotulo, valor, complemento }: PropriedadesDoCartao) {
  return (
    <div className="border-l-4 border-placa bg-superficie px-4 py-3">
      <p className="text-sm font-semibold text-tinta-secundaria">{rotulo}</p>
      <p className="mt-1 text-3xl font-bold tracking-tight text-tinta">{valor}</p>
      {complemento && <p className="mt-1 text-sm text-tinta-secundaria">{complemento}</p>}
    </div>
  );
}
