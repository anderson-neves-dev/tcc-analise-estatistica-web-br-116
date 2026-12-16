interface Opcao<T extends string> {
  valor: T;
  rotulo: string;
}

interface PropriedadesDoSeletor<T extends string> {
  opcoes: Opcao<T>[];
  valorSelecionado: T;
  aoMudar: (valor: T) => void;
  rotuloAcessivel: string;
}

// Botões lado a lado em que só um fica ativo (troca a medida de um gráfico, o modo do mapa...).
export function SeletorDeOpcoes<T extends string>({ opcoes, valorSelecionado, aoMudar, rotuloAcessivel }: PropriedadesDoSeletor<T>) {
  return (
    <div role="radiogroup" aria-label={rotuloAcessivel} className="inline-flex flex-wrap rounded-md border border-linha bg-papel p-0.5">
      {opcoes.map((opcao) => {
        const selecionada = opcao.valor === valorSelecionado;
        return (
          <button
            key={opcao.valor}
            type="button"
            role="radio"
            aria-checked={selecionada}
            onClick={() => aoMudar(opcao.valor)}
            className={[
              "rounded px-3 py-1 text-sm font-semibold transition-colors",
              selecionada ? "bg-superficie text-tinta shadow-sm" : "text-tinta-secundaria hover:text-tinta",
            ].join(" ")}
          >
            {opcao.rotulo}
          </button>
        );
      })}
    </div>
  );
}
