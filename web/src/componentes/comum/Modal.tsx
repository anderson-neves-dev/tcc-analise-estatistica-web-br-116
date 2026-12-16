import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

interface PropriedadesDaModal {
  aberta: boolean;
  aoFechar: () => void;
  titulo: string;
  children: ReactNode;
}

// Usa o <dialog> nativo do navegador: Esc fecha, o foco fica preso dentro e o leitor de tela entende.
export function Modal({ aberta, aoFechar, titulo, children }: PropriedadesDaModal) {
  const referenciaDoDialogo = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialogo = referenciaDoDialogo.current;
    if (!dialogo) return;
    if (aberta && !dialogo.open) dialogo.showModal();
    if (!aberta && dialogo.open) dialogo.close();
    document.documentElement.style.overflow = aberta ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [aberta]);

  return (
    <dialog
      ref={referenciaDoDialogo}
      onClose={aoFechar}
      onClick={(evento) => evento.target === referenciaDoDialogo.current && aoFechar()}
      aria-label={titulo}
      className="m-auto w-[min(1100px,calc(100vw-1.5rem))] max-h-[calc(100vh-1.5rem)] rounded-lg bg-superficie p-0 text-tinta shadow-2xl"
    >
      {aberta && (
        <div className="p-5 sm:p-7">
          <div className="mb-4 flex items-start justify-between gap-4">
            <h2 className="text-xl font-bold tracking-tight sm:text-2xl">{titulo}</h2>
            <button
              type="button"
              onClick={aoFechar}
              className="rounded p-1.5 text-tinta-secundaria hover:bg-papel hover:text-tinta"
              aria-label="Fechar"
            >
              <X size={22} />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}
