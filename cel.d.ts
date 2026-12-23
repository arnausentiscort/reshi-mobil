export type Astre = {alt: number; az: number};
export type Lluna = Astre & {fase: number; llum: number};
export type PuntCel = {nom: string; x: number; y: number; mag: number; v: number; figura?: string};
export function sol(data: Date): Astre;
export function lluna(data: Date): Lluna;
export function nomFase(fase: number): string;
export function astres(data: Date): {sol: Astre; lluna: Lluna; surt: Date | null; pon: Date | null};
export function colorsCss(alt: number, exposicio?: number): {dalt: string; mig: string; baix: string};
export function pintarCel(fons: HTMLCanvasElement, estels: HTMLCanvasElement, opcions: {data: Date; horitzo?: number; marge?: number; exposicio?: number; fonsPagina?: string; figura?: string | null; evita?: {x: number; y: number; w: number; h: number} | null; llunaX?: number | null}): PuntCel[];
