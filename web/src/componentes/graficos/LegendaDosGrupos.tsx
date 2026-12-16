import { CORES_DOS_GRUPOS, ROTULOS_DOS_GRUPOS } from "../../constantes/grupos";
import type { Grupo } from "../../tipos/api";

export function LegendaDosGrupos({ grupos }: { grupos: Grupo[] }) {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-tinta-secundaria" aria-label="Legenda">
      {grupos.map((grupo) => (
        <li key={grupo} className="flex items-center gap-2">
          <span aria-hidden="true" className="inline-block size-3 rounded-sm" style={{ background: CORES_DOS_GRUPOS[grupo] }} />
          {ROTULOS_DOS_GRUPOS[grupo]}
        </li>
      ))}
    </ul>
  );
}
