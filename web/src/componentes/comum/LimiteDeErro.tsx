import { Component, type ErrorInfo, type ReactNode } from "react";

interface Estado {
  erro: Error | null;
}

/**
 * Se um componente quebrar, mostra um aviso só no lugar dele em vez de deixar a página inteira em branco.
 * (No React, isso só pode ser feito com um componente de classe.)
 */
export class LimiteDeErro extends Component<{ children: ReactNode }, Estado> {
  state: Estado = { erro: null };

  static getDerivedStateFromError(erro: Error): Estado {
    return { erro };
  }

  componentDidCatch(erro: Error, informacoes: ErrorInfo) {
    console.error("Erro capturado pelo LimiteDeErro:", erro, informacoes.componentStack);
  }

  render() {
    if (!this.state.erro) return this.props.children;
    return (
      <div role="alert" className="mx-auto max-w-3xl px-4 py-16">
        <h1 className="text-2xl font-bold text-tinta">Algo deu errado nesta parte do site.</h1>
        <p className="mt-2 text-tinta-secundaria">Recarregue a página. Se continuar, avise o autor pelo contato na página Sobre.</p>
        <p className="mt-4 font-mono text-xs text-tinta-suave">{this.state.erro.message}</p>
      </div>
    );
  }
}
