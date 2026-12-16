// Ganchos (hooks) de leitura da API. O nome começa com "use" por exigência do React.
// O TanStack Query guarda cada resposta em cache: trocar de página e voltar não busca de novo.
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { clienteApi } from "../servicos/clienteApi";
import type { Grupo, Periodo } from "../tipos/api";

export const useResumoDaBase = () => useQuery({ queryKey: ["resumo"], queryFn: clienteApi.resumoDaBase });

export const useIndicadoresPorAno = (periodo: Periodo) =>
  useQuery({
    queryKey: ["indicadores", periodo],
    queryFn: () => clienteApi.indicadoresPorAno(periodo),
    placeholderData: keepPreviousData,
  });

export const useTiposDeAcidente = (periodo: Periodo) =>
  useQuery({
    queryKey: ["tipos", periodo],
    queryFn: () => clienteApi.tiposDeAcidente(periodo),
    placeholderData: keepPreviousData,
  });

export const useKmMaisCriticos = (periodo: Periodo, ordem: "mortos" | "acidentes") =>
  useQuery({
    queryKey: ["ranking", periodo, ordem],
    queryFn: () => clienteApi.kmMaisCriticos(periodo, ordem),
    placeholderData: keepPreviousData,
  });

export const useResultadosDasAnalises = () =>
  useQuery({ queryKey: ["resultados"], queryFn: clienteApi.resultadosDasAnalises });

export const useExclusoes = () => useQuery({ queryKey: ["exclusoes"], queryFn: clienteApi.exclusoes });

export const usePontosDoMapa = (periodo: Periodo, grupo: Grupo | undefined, apenasFatais: boolean) =>
  useQuery({
    queryKey: ["pontos", periodo, grupo, apenasFatais],
    queryFn: () => clienteApi.pontosDoMapa(periodo, grupo, apenasFatais),
    placeholderData: keepPreviousData,
  });

export const useDetalheDoAcidente = (id: number, ano: number) =>
  useQuery({ queryKey: ["acidente", id, ano], queryFn: () => clienteApi.detalheDoAcidente(id, ano) });

export const useLinhaDaRodovia = () =>
  useQuery({ queryKey: ["rodovia"], queryFn: clienteApi.linhaDaRodovia, staleTime: Infinity });
