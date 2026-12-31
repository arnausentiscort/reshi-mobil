export type Parada = [string, number];
export const aLloc: (nom: string) => string;
export function camiDe(passos: number): {km: number; lloc: string | null; seguent: Parada | null; falten: number; parades: Parada[]; aqui: number};
export const NOMS_DIA: string[];
type Fila = {k: number; n: number; v: number};
export function perDies(dies: Record<string, {passos?: number}>, avui: string): {files: Fila[]; n: number; mes: Fila; menys: Fila} | null;
