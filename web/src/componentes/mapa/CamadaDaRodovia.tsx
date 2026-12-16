import { useEffect } from "react";
import { GeoJSON, useMap } from "react-leaflet";
import L from "leaflet";
import type { ColecaoGeoJson } from "../../tipos/api";
import { CORES_DOS_GRUPOS } from "../../constantes/grupos";
import { COR_DA_RODOVIA_NEUTRA } from "./configuracaoDoMapa";

interface PropriedadesDaCamada {
  rodovia: ColecaoGeoJson;
  colorirPorGrupo: boolean;
}

/** Linha da BR-116 (geometria do SNV/DNIT). Pode ser colorida pelo tipo de pista de cada trecho. */
export function CamadaDaRodovia({ rodovia, colorirPorGrupo }: PropriedadesDaCamada) {
  const mapa = useMap();

  useEffect(() => {
    const limites = L.geoJSON(rodovia as GeoJSON.GeoJsonObject).getBounds();
    if (limites.isValid()) mapa.fitBounds(limites, { padding: [24, 24] });
  }, [mapa, rodovia]);

  return (
    <GeoJSON
      key={colorirPorGrupo ? "por-grupo" : "neutra"}
      data={rodovia as GeoJSON.GeoJsonObject}
      interactive={false}
      style={(trecho) => ({
        color:
          colorirPorGrupo && trecho?.properties?.grupo
            ? CORES_DOS_GRUPOS[trecho.properties.grupo as keyof typeof CORES_DOS_GRUPOS]
            : COR_DA_RODOVIA_NEUTRA,
        weight: colorirPorGrupo ? 4 : 2.5,
        opacity: 0.9,
      })}
    />
  );
}
