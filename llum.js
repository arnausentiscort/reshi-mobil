// La llum del fons de Reshi, al mòbil i a l'ordinador: va d'esquerra a dreta amb les hores i es torna càlida quan surt i quan
// es pon el sol (el de debò, a Barcelona: cel.js). És el que queda del cel de «L'horitzó»; els colors del fons són a cristal.css.
import {astres} from './cel.js';

const TONS = {
	clar: {dia: [185, 211, 255], baix: [255, 205, 184], nit: [196, 196, 246]},
	fosc: {dia: [42, 66, 136], baix: [108, 54, 92], nit: [58, 58, 142]},
};
const barreja = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));

export const posarLlum = (d, clar) => {
	const alt = astres(d).sol.alt;
	const t = TONS[clar ? 'clar' : 'fosc'];
	// el sol molt per sota de l'horitzó, nit; a prop, càlid; per sobre de 12 graus, dia
	const color = alt <= 0 ? barreja(t.nit, t.baix, Math.max(0, 1 + alt / 10)) : barreja(t.baix, t.dia, Math.min(1, alt / 12));
	const hora = (d.getHours() + d.getMinutes() / 60) / 24;
	const css = `rgb(${color.join(' ')})`;
	const llum = document.getElementById('llum')?.style;
	llum?.setProperty('--llum', css);
	llum?.setProperty('--llum-x', `${(hora * 100).toFixed(1)}%`);
	return css;
};
