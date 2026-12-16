import { useState } from "react";
import { MapContainer, Popup, TileLayer } from "react-leaflet";
import { useLinhaDaRodovia } from "../../ganchos/useDadosDaApi";
import type { PontoDoMapa } from "../../tipos/api";
import { CamadaDaRodovia } from "./CamadaDaRodovia";
import { CamadaDeCalor } from "./CamadaDeCalor";
import { CamadaDePontos, type AcidenteSelecionado } from "./CamadaDePontos";
import { CAMADA_BASE, CENTRO_INICIAL, ZOOM_INICIAL } from "./configuracaoDoMapa";
import { DetalheDoAcidente } from "./DetalheDoAcidente";
import type { ModoDoMapa } from "./LegendaDoMapa";

interface PropriedadesDoMapa {
  pontos: PontoDoMapa[];
  modo: ModoDoMapa;
  pesoPorMortos: boolean;
}

export function MapaDosAcidentes({ pontos, modo, pesoPorMortos }: PropriedadesDoMapa) {
  const { data: rodovia } = useLinhaDaRodovia();
  const [acidenteSelecionado, setAcidenteSelecionado] = useState<AcidenteSelecionado | null>(null);

  return (
    <MapContainer center={CENTRO_INICIAL} zoom={ZOOM_INICIAL} preferCanvas className="h-full w-full" scrollWheelZoom>
      <TileLayer url={CAMADA_BASE.endereco} attribution={CAMADA_BASE.atribuicao} />
      {rodovia && <CamadaDaRodovia rodovia={rodovia} colorirPorGrupo={modo === "pontos"} />}
      {modo === "calor" ? (
        <CamadaDeCalor pontos={pontos} pesoPorMortos={pesoPorMortos} />
      ) : (
        <CamadaDePontos pontos={pontos} aoSelecionar={setAcidenteSelecionado} />
      )}
      {modo === "pontos" && acidenteSelecionado && (
        <Popup position={acidenteSelecionado.posicao} eventHandlers={{ remove: () => setAcidenteSelecionado(null) }}>
          <DetalheDoAcidente id={acidenteSelecionado.id} ano={acidenteSelecionado.ano} />
        </Popup>
      )}
    </MapContainer>
  );
}
