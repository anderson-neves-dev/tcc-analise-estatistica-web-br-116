import { DIMENSOES, TABELA_FATO, TABELAS_DE_APOIO, type TabelaDoModelo } from "../../dados/etapasDoPipeline";

function CaixaDaTabela({ tabela, destaque = false }: { tabela: TabelaDoModelo; destaque?: boolean }) {
  return (
    <div className={`relative rounded-md border p-3 ${destaque ? "border-placa bg-placa text-white" : "border-linha bg-superficie"}`}>
      <p className={`font-mono text-[13px] font-semibold ${destaque ? "text-white" : "text-placa"}`}>{tabela.nome}</p>
      <p className={`mt-1 text-sm leading-snug ${destaque ? "text-white/90" : "text-tinta"}`}>{tabela.descricao}</p>
      <p className={`mt-1 font-mono text-[11px] leading-snug ${destaque ? "text-white/70" : "text-tinta-suave"}`}>{tabela.colunas}</p>
    </div>
  );
}

// Posições ao redor da tabela fato numa grade 3 × 3 (o centro é a fato).
const POSICOES = ["col-start-1 row-start-1", "col-start-2 row-start-1", "col-start-3 row-start-1", "col-start-1 row-start-2", "col-start-3 row-start-2", "col-start-1 row-start-3", "col-start-2 row-start-3"];
const CENTROS_DAS_POSICOES: [number, number][] = [
  [16.7, 16.7], [50, 16.7], [83.3, 16.7], [16.7, 50], [83.3, 50], [16.7, 83.3], [50, 83.3],
];

/** Desenho do modelo estrela: a tabela fato no centro, ligada às dimensões em volta. */
export function ModeloEstrela() {
  return (
    <div>
      {/* Telas largas: estrela de verdade */}
      <div className="relative hidden md:grid md:grid-cols-3 md:grid-rows-3 md:gap-x-10 md:gap-y-8">
        <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {CENTROS_DAS_POSICOES.map(([x, y]) => (
            <line key={`${x}-${y}`} x1={50} y1={50} x2={x} y2={y} stroke="#0b6b45" strokeWidth={0.35} vectorEffect="non-scaling-stroke" strokeDasharray="4 3" />
          ))}
        </svg>
        {DIMENSOES.map((dimensao, posicao) => (
          <div key={dimensao.nome} className={`${POSICOES[posicao]} flex items-center`}>
            <div className="w-full">
              <CaixaDaTabela tabela={dimensao} />
            </div>
          </div>
        ))}
        <div className="col-start-2 row-start-2 flex items-center">
          <div className="w-full">
            <CaixaDaTabela tabela={TABELA_FATO} destaque />
          </div>
        </div>
      </div>

      {/* Celular: a fato primeiro e as dimensões em lista */}
      <div className="space-y-3 md:hidden">
        <CaixaDaTabela tabela={TABELA_FATO} destaque />
        <p className="text-sm text-tinta-secundaria">ligada a:</p>
        {DIMENSOES.map((dimensao) => (
          <CaixaDaTabela key={dimensao.nome} tabela={dimensao} />
        ))}
      </div>

      <h3 className="mt-8 text-sm font-semibold text-tinta-secundaria">Tabelas de apoio, fora da estrela</h3>
      <div className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {TABELAS_DE_APOIO.map((tabela) => (
          <CaixaDaTabela key={tabela.nome} tabela={tabela} />
        ))}
      </div>
    </div>
  );
}
