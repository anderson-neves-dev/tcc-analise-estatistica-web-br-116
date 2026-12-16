import { useEffect, useRef, useState } from "react";

/** Mede a largura de um elemento e acompanha quando a tela muda de tamanho. */
export function useLarguraDoElemento<T extends HTMLElement>() {
  const referencia = useRef<T>(null);
  const [largura, setLargura] = useState(0);

  useEffect(() => {
    const elemento = referencia.current;
    if (!elemento) return;
    const observador = new ResizeObserver(([entrada]) => setLargura(entrada.contentRect.width));
    observador.observe(elemento);
    return () => observador.disconnect();
  }, []);

  return { referencia, largura };
}
