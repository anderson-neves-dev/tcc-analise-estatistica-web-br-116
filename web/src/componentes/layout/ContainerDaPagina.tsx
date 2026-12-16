import type { ReactNode } from "react";

interface PropriedadesDoContainer {
  children: ReactNode;
  /** "estreita" para páginas de texto corrido (linhas mais curtas são mais fáceis de ler). */
  largura?: "larga" | "estreita";
  className?: string;
}

export function ContainerDaPagina({ children, largura = "larga", className = "" }: PropriedadesDoContainer) {
  const larguraMaxima = largura === "estreita" ? "max-w-3xl" : "max-w-7xl";
  return <div className={`mx-auto ${larguraMaxima} px-4 py-8 sm:px-6 sm:py-10 ${className}`}>{children}</div>;
}
