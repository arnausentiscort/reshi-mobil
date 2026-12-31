// Tipus de grafics.js per a la interfície de Reshi (TypeScript).
export function squarify<T extends {valor: number}>(elements: T[], x: number, y: number, w: number, h: number): (T & {x: number; y: number; w: number; h: number})[];
export function colorVariacio(pct: number | undefined | null): string;
export const COLORS_PARTS: string[];
export const COLOR_RESERVA: string;
export const COLORS_APPS: Record<string, string>;
export function colorDe(id: string): string;
export type Fet = {id: string; data: string; efecte: 'bo' | 'dolent' | 'depen'; titol: string};
export function fetsDe(targetes: {id: string; titol: string; titol_abans?: string; nova?: string; toca?: {actiu: string; efecte: string}[]; actualitzacions?: {data: string; titol?: string}[]}[], actiu: string, dataEdicio: string): Fet[];
export function marquesSobre(serie: number[], dates: string[] | undefined, fets: Fet[], rang?: {min: number; max: number} | null): {i: number; data: string; x: number; y: number; fets: Fet[]; efecte: Fet['efecte']}[];
export const ORDRE_TOCA: string[];
export function perActiu<T extends {toca?: {actiu: string; efecte: string}[]}>(targetes: T[]): {actiu: string; llista: {t: T; x: NonNullable<T['toca']>[number]}[]; bo: number; dolent: number; depen: number}[];

export type CompraMeva = {data: string; preu: number; import: number; unitats: number; on: string; valor: number; guany: number; pct: number};
export type CompresMeves = {compres: CompraMeva[]; mitja: number | null; preuAra: number | null; posat: number; valor: number; pct: number};
export function compresDe(meus: unknown, id: string): CompresMeves | null;
export function compresSobre(serie: number[], dates: string[] | undefined, meves: CompresMeves | null): {min: number; max: number; punts: (CompraMeva & {x: number; y: number})[]; liniaY: number | null};
