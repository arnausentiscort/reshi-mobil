// Tipus de noticia.js per a la interfície de Reshi (TypeScript).
export type Grafic =
	| {tipus: 'barres'; titol?: string; barres: {nom: string; valor: number; text?: string; destaca?: boolean}[]}
	| {tipus: 'part'; titol?: string; pct: number; text?: string; nom?: string};
type AmbCos = {que_ha_passat?: string | string[]; que_pot_passar?: string | string[]; aprendre?: string | string[]; grafic?: Grafic | null; actualitzacions?: unknown[]};
export const fotoDe: (n: {imatge?: string | null; fotos?: {url: string}[]}) => string | null;
export function resalta(text: string): string;
export function graficNet(g: unknown): unknown;
export function graficHtml(g: unknown): string;
export function cosNoticia(t: AmbCos): {haPassat: string[]; potPassar: string[]; aprendre: string[]; grafic: Grafic | null} | null;
export function cosHtml(t: AmbCos, ultimaHora?: string): string;
