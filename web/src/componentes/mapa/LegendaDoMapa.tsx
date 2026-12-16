import { ORDEM_DOS_GRUPOS } from "../../constantes/grupos";
import { LegendaDosGrupos } from "../graficos/LegendaDosGrupos";
import { RAMPA_DO_CALOR } from "./configuracaoDoMapa";

export type ModoDoMapa = "calor" | "pontos";

export function LegendaDoMapa({ modo }: { modo: ModoDoMapa }) {
  const gradiente = Object.entries(RAMPA_DO_CALOR)
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([parada, cor]) => `${cor} ${Number(parada) * 100}%`)
    .join(", ");

  return (
    <div className="pointer-events-auto rounded-md border border-linha bg-superficie/95 px-3 py-2 text-sm shadow-md">
      {modo === "calor" ? (
        <>
          <p className="font-semibold text-tinta">Concentração de acidentes</p>
          <div className="mt-1.5 h-2.5 w-48 rounded-sm" style={{ background: `linear-gradient(to right, ${gradiente})` }} />
          <div className="mt-0.5 flex w-48 justify-between text-xs text-tinta-suave">
            <span>menos</span>
            <span>mais</span>
          </div>
        </>
      ) : (
        <>
          <p className="mb-1 font-semibold text-tinta">Tipo de pista</p>
          <LegendaDosGrupos grupos={ORDEM_DOS_GRUPOS} />
          <p className="mt-1 text-xs text-tinta-suave">Círculo maior: mais mortos. Clique para ver o acidente.</p>
        </>
      )}
    </div>
  );
}
