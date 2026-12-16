import type { Periodo } from "../../tipos/api";
import { PERIODO_DO_ESTUDO, PRIMEIRO_ANO_DA_BASE, ULTIMO_ANO_COMPLETO } from "../../constantes/grupos";

interface PropriedadesDoFiltro {
  periodo: Periodo;
  aoMudar: (periodo: Periodo) => void;
  primeiroAno?: number;
}

const classeDoSeletor =
  "rounded-md border border-linha bg-superficie px-2 py-1.5 text-sm font-semibold text-tinta numeros-tabulares";

export function FiltroDePeriodo({ periodo, aoMudar, primeiroAno = PRIMEIRO_ANO_DA_BASE }: PropriedadesDoFiltro) {
  const anos = Array.from({ length: ULTIMO_ANO_COMPLETO - primeiroAno + 1 }, (_, i) => primeiroAno + i);
  const ehPeriodoDoEstudo =
    periodo.anoInicial === PERIODO_DO_ESTUDO.anoInicial && periodo.anoFinal === PERIODO_DO_ESTUDO.anoFinal;

  return (
    <fieldset className="flex flex-wrap items-center gap-2">
      <legend className="sr-only">Período</legend>
      <label className="flex items-center gap-2 text-sm text-tinta-secundaria">
        De
        <select
          className={classeDoSeletor}
          value={periodo.anoInicial}
          onChange={(e) => {
            const anoInicial = Number(e.target.value);
            aoMudar({ anoInicial, anoFinal: Math.max(anoInicial, periodo.anoFinal) });
          }}
        >
          {anos.map((ano) => (
            <option key={ano} value={ano}>
              {ano}
            </option>
          ))}
        </select>
      </label>
      <label className="flex items-center gap-2 text-sm text-tinta-secundaria">
        até
        <select
          className={classeDoSeletor}
          value={periodo.anoFinal}
          onChange={(e) => {
            const anoFinal = Number(e.target.value);
            aoMudar({ anoInicial: Math.min(anoFinal, periodo.anoInicial), anoFinal });
          }}
        >
          {anos.map((ano) => (
            <option key={ano} value={ano}>
              {ano}
            </option>
          ))}
        </select>
      </label>
      {!ehPeriodoDoEstudo && (
        <button
          type="button"
          onClick={() => aoMudar({ ...PERIODO_DO_ESTUDO })}
          className="text-sm font-semibold text-placa hover:underline"
        >
          Voltar para 2018–2025
        </button>
      )}
    </fieldset>
  );
}
