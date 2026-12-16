import { useState, type ReactNode } from "react";
import { Maximize2, Table2 } from "lucide-react";
import { Modal } from "../comum/Modal";
import { Carregando, MensagemDeErro } from "../comum/EstadoDaConsulta";
import { TabelaDeDados, type ColunaDaTabela } from "../comum/TabelaDeDados";

interface PropriedadesDoPainel<T> {
  titulo: string;
  /** Uma frase dizendo o que o gráfico mostra, em linguagem simples. */
  leitura?: ReactNode;
  /** true quando o gráfico usa o período fixo do estudo (2018–2025) e não o filtro da página. */
  periodoFixo?: boolean;
  controles?: ReactNode;
  legenda?: ReactNode;
  observacao?: ReactNode;
  alturaNoPainel?: number;
  alturaAmpliada?: number;
  grafico: (altura: number) => ReactNode;
  tabela?: { colunas: ColunaDaTabela<T>[]; linhas: T[] };
  carregando?: boolean;
  erro?: unknown;
  aoTentarDeNovo?: () => void;
}

const podeAmpliarClicandoNoGrafico = () =>
  typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

/**
 * Moldura de todo gráfico do painel: título, frase de leitura, controles, legenda,
 * botão "Ver tabela" (acessibilidade) e botão "Ampliar", que abre o mesmo gráfico numa modal.
 */
export function PainelDoGrafico<T>({
  titulo,
  leitura,
  periodoFixo = false,
  controles,
  legenda,
  observacao,
  alturaNoPainel = 300,
  alturaAmpliada = 520,
  grafico,
  tabela,
  carregando,
  erro,
  aoTentarDeNovo,
}: PropriedadesDoPainel<T>) {
  const [ampliado, setAmpliado] = useState(false);
  const [tabelaVisivel, setTabelaVisivel] = useState(false);
  const temDados = !carregando && !erro;

  const rodape = (
    <p className="mt-3 text-xs text-tinta-suave">
      {periodoFixo ? "Período fixo do estudo: 2018 a 2025." : "Período escolhido no filtro da página."}
      {observacao && <> {observacao}</>}
    </p>
  );

  return (
    <section className="flex flex-col rounded-lg border border-linha bg-superficie p-5" aria-label={titulo}>
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-lg font-bold leading-snug tracking-tight text-tinta">{titulo}</h3>
        {temDados && (
          <div className="flex shrink-0 gap-1">
            {tabela && (
              <button
                type="button"
                onClick={() => setTabelaVisivel((visivel) => !visivel)}
                aria-pressed={tabelaVisivel}
                className="rounded p-1.5 text-tinta-secundaria hover:bg-papel hover:text-tinta aria-pressed:bg-papel aria-pressed:text-tinta"
                title={tabelaVisivel ? "Esconder tabela" : "Ver tabela"}
                aria-label={tabelaVisivel ? "Esconder tabela" : "Ver tabela"}
              >
                <Table2 size={18} />
              </button>
            )}
            <button
              type="button"
              onClick={() => setAmpliado(true)}
              className="rounded p-1.5 text-tinta-secundaria hover:bg-papel hover:text-tinta"
              title="Ampliar gráfico"
              aria-label={`Ampliar o gráfico: ${titulo}`}
            >
              <Maximize2 size={18} />
            </button>
          </div>
        )}
      </div>
      {leitura && <p className="mt-1.5 text-sm leading-relaxed text-tinta-secundaria">{leitura}</p>}

      {(controles || legenda) && temDados && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          {legenda}
          {controles}
        </div>
      )}

      <div className="mt-4 flex-1">
        {carregando && <Carregando altura={alturaNoPainel} />}
        {!!erro && <MensagemDeErro erro={erro} aoTentarDeNovo={aoTentarDeNovo} />}
        {temDados && (
          <div
            className="cursor-zoom-in"
            onClick={() => podeAmpliarClicandoNoGrafico() && setAmpliado(true)}
            title="Clique para ampliar"
          >
            {grafico(alturaNoPainel)}
          </div>
        )}
      </div>

      {temDados && tabelaVisivel && tabela && (
        <div className="mt-4">
          <TabelaDeDados colunas={tabela.colunas} linhas={tabela.linhas} legenda={titulo} />
        </div>
      )}
      {rodape}

      <Modal aberta={ampliado} aoFechar={() => setAmpliado(false)} titulo={titulo}>
        {leitura && <p className="mb-4 max-w-3xl leading-relaxed text-tinta-secundaria">{leitura}</p>}
        {(controles || legenda) && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            {legenda}
            {controles}
          </div>
        )}
        {grafico(alturaAmpliada)}
        {tabela && (
          <div className="mt-6">
            <TabelaDeDados colunas={tabela.colunas} linhas={tabela.linhas} legenda={titulo} />
          </div>
        )}
        {rodape}
      </Modal>
    </section>
  );
}
