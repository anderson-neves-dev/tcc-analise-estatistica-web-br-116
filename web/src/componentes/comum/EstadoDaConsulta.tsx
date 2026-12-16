import { AlertTriangle, RotateCw } from "lucide-react";

export function Carregando({ altura = 240, rotulo = "Carregando dados" }: { altura?: number; rotulo?: string }) {
  return (
    <div
      role="status"
      aria-label={rotulo}
      className="w-full animate-pulse rounded-md bg-linha/50"
      style={{ height: altura }}
    />
  );
}

interface PropriedadesDoErro {
  erro: unknown;
  aoTentarDeNovo?: () => void;
}

export function MensagemDeErro({ erro, aoTentarDeNovo }: PropriedadesDoErro) {
  const mensagem = erro instanceof Error ? erro.message : "Não foi possível carregar os dados.";
  return (
    <div role="alert" className="flex items-start gap-3 rounded-md border border-linha bg-superficie p-4 text-sm">
      <AlertTriangle size={18} className="mt-0.5 shrink-0 text-simples" aria-hidden="true" />
      <div>
        <p className="font-semibold text-tinta">Os dados não carregaram.</p>
        <p className="mt-1 text-tinta-secundaria">{mensagem} Confira se a API está no ar (docker-compose ps).</p>
        {aoTentarDeNovo && (
          <button
            type="button"
            onClick={aoTentarDeNovo}
            className="mt-3 inline-flex items-center gap-1.5 font-semibold text-placa hover:underline"
          >
            <RotateCw size={14} aria-hidden="true" /> Tentar de novo
          </button>
        )}
      </div>
    </div>
  );
}

export function AvisoSemDados({ mensagem }: { mensagem: string }) {
  return <p className="rounded-md bg-papel p-4 text-sm text-tinta-secundaria">{mensagem}</p>;
}
