import { useEffect, useRef } from "react";
import L from "leaflet";
import { useMap } from "react-leaflet";
import type { PontoDoMapa } from "../../tipos/api";
import { RAMPA_DO_CALOR } from "./configuracaoDoMapa";

interface PropriedadesDaCamada {
  pontos: PontoDoMapa[];
  /** Quando ligado, acidentes com mortes pesam mais na mancha de calor. */
  pesoPorMortos: boolean;
}

// O plugin leaflet.heat espera o Leaflet como variável global; por isso é carregado depois de definir window.L.
async function carregarPluginDeCalor() {
  (window as unknown as { L: typeof L }).L = L;
  await import("leaflet.heat");
}

// O plugin soma a intensidade dos pontos próximos e reduz a contribuição quando o mapa está afastado
// (fator 1/2^(zoomMaximo - zoom)). Esses valores deixam o trecho comum claro e só as concentrações escuras.
const ZOOM_DE_INTENSIDADE_TOTAL = 13;
const intensidade = ([, , mortos]: PontoDoMapa, pesoPorMortos: boolean) =>
  pesoPorMortos ? (mortos > 0 ? 1.5 * Math.min(mortos, 4) : 0.1) : 0.5;

export function CamadaDeCalor({ pontos, pesoPorMortos }: PropriedadesDaCamada) {
  const mapa = useMap();
  const camada = useRef<L.HeatLayer | null>(null);

  useEffect(() => {
    let ativo = true;
    const pontosComPeso = pontos.map((ponto) => [ponto[0], ponto[1], intensidade(ponto, pesoPorMortos)] as L.HeatLatLngTuple);

    carregarPluginDeCalor().then(() => {
      // O plugin quebra se o mapa ainda não tem altura (por exemplo, durante a montagem da página).
      if (!ativo || mapa.getSize().y === 0) return;
      if (!camada.current) {
        camada.current = L.heatLayer(pontosComPeso, {
          radius: 14,
          blur: 18,
          maxZoom: ZOOM_DE_INTENSIDADE_TOTAL,
          minOpacity: 0.25,
          gradient: RAMPA_DO_CALOR,
        }).addTo(mapa);
      } else {
        camada.current.setLatLngs(pontosComPeso);
      }
    });
    return () => {
      ativo = false;
    };
  }, [mapa, pontos, pesoPorMortos]);

  useEffect(
    () => () => {
      camada.current?.remove();
      camada.current = null;
    },
    [],
  );

  return null;
}
