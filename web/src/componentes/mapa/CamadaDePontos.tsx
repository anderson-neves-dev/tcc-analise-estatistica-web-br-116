import { CircleMarker } from "react-leaflet";
import { CORES_DOS_GRUPOS } from "../../constantes/grupos";
import type { PontoDoMapa } from "../../tipos/api";

export interface AcidenteSelecionado {
  id: number;
  ano: number;
  posicao: [number, number];
}

interface PropriedadesDaCamada {
  pontos: PontoDoMapa[];
  aoSelecionar: (acidente: AcidenteSelecionado) => void;
}

/** Um círculo por acidente, na cor do tipo de pista; quanto mais mortos, maior o círculo. */
export function CamadaDePontos({ pontos, aoSelecionar }: PropriedadesDaCamada) {
  return (
    <>
      {pontos.map(([latitude, longitude, mortos, grupo, id, ano]) => (
        <CircleMarker
          key={`${id}-${ano}`}
          center={[latitude, longitude]}
          radius={mortos > 0 ? 4 + 2 * Math.min(mortos, 4) : 3.5}
          pathOptions={{ color: "#fcfcfb", weight: 1, fillColor: CORES_DOS_GRUPOS[grupo], fillOpacity: mortos > 0 ? 0.95 : 0.6 }}
          eventHandlers={{ click: () => aoSelecionar({ id, ano, posicao: [latitude, longitude] }) }}
        />
      ))}
    </>
  );
}
