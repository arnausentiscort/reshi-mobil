import type {Despeses} from '../interficie/src/api';
type Viure = NonNullable<Despeses['viure']>;
export function nomMes(m: string): string;
export function capGastos(v: Viure, mes: string | null, amagat: boolean, vista?: string): {titol: string; frase: string};
export function cosGastos(x: {v: Viure; mes: string | null; obert?: string | null; amagat?: boolean; vista?: string; inv?: number | null}): string;
