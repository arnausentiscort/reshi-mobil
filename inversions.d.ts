import type {ElsMeusDiners, Noticia} from '../interficie/src/api';
type Cartera = NonNullable<ElsMeusDiners['cartera']>;
export function capInversions(c: Cartera, amagat: boolean): {titol: string; frase: string};
export function noticiesMeves(targetes: Noticia[], c: Cartera): Noticia[];
export function cosInversions(x: {d: ElsMeusDiners; targetes: Noticia[]; quina?: string; amagat?: boolean; foto?: (t: Noticia) => string | null | undefined}): string;
