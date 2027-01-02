// Les icones plenes de Reshi (dibuixades per a ell al Taller d'estils). cos: el que s'omple; forat: el que s'hi retalla a sobre;
// trac: el que és només línia. Les fan servir la barra del mòbil, el menú de l'ordinador i les files de l'Avui.
const c = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
export const PLES = {
	casa: {cos: 'M3 11 12 3l9 8v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z', forat: 'M9.5 21v-6h5v6'},
	llista: {cos: 'M6 3h12a1.500 1.500 0 0 1 1.500 1.500v15A1.500 1.500 0 0 1 18 21H6a1.500 1.500 0 0 1-1.500-1.500v-15A1.500 1.500 0 0 1 6 3z', forat: 'M8.500 8.500h7M8.500 12.500h7M8.500 16.500h4'},
	noticies: {cos: 'M3 5h14v15H5a2 2 0 0 1-2-2zM18 9h3v9a1.500 1.500 0 0 1-3 0z', forat: 'M6.500 9h7M6.500 12.500h7M6.500 16h4'},
	mercat: {cos: 'M3 21v-7l5-5 4 4 9-9v17z'},
	cartera: {cos: 'M5 5h13a2 2 0 0 1 2 2v1h1v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z', forat: 'M6 8.500h11M21 12.500h-4.500a1.700 1.700 0 0 0 0 3.500H21'},
	calendari: {cos: 'M5 5h14a1.500 1.500 0 0 1 1.500 1.500V19a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2V6.500A1.500 1.500 0 0 1 5 5z', forat: 'M4 10h16', trac: 'M8 3v3.500M16 3v3.500'},
	copa: {cos: 'M7 3h10v6a5 5 0 0 1-10 0z', trac: 'M7 5H4c0 3 1 5 3.500 5M17 5h3c0 3-1 5-3.500 5M12 14v4.500M8 21h8'},
	escut: {cos: 'M12 2.500l8.500 2.700V12c0 5-3.700 8-8.500 9.800C7.200 20 3.500 17 3.500 12V5.200z'},
	bolet: {cos: 'M2.500 12.500C2.500 7 7 3 12 3s9.500 4 9.500 9.500zM9.300 13.500h5.400l1 5.500a2 2 0 0 1-2 2h-3.400a2 2 0 0 1-2-2z', forat: c(8.5, 8.8, 0.6) + c(14.5, 7.5, 0.6)},
	lluna: {cos: 'M20 14.500A8.500 8.500 0 1 1 9.500 4 7 7 0 0 0 20 14.500z'},
	sol: {cos: c(12, 12, 4.4), trac: 'M12 2.500v2.200M12 19.300v2.200M2.500 12h2.200M19.300 12h2.200M5.300 5.300l1.500 1.500M17.200 17.200l1.500 1.500M5.300 18.700l1.500-1.500M17.200 6.800l1.500-1.500'},
	projectes: {cos: 'M3 6a2 2 0 0 1 2-2h4.500l2 2.500H19a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z'},
	bombeta: {cos: 'M12 2.500a6.800 6.800 0 0 0-4 12.300V17h8v-2.200a6.800 6.800 0 0 0-4-12.300z', trac: 'M9.500 20.500h5'},
	camera: {cos: 'M9 4h6l1.700 2.500H19a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8.500a2 2 0 0 1 2-2h2.300z', forat: c(12, 13, 3.2)},
	passos: {cos: 'M3 7c2 0 3 2.500 5 2.500L11 7l3 4c2 2 7 1.500 7 5v3H3z', forat: 'M3 15h18'},
	quadres: {cos: 'M5 4h4.500v6.500H4V5a1 1 0 0 1 1-1zM14.500 4H19a1 1 0 0 1 1 1v5.500h-5.500zM4 14.500h5.500V20H5a1 1 0 0 1-1-1zM14.500 14.500H20V19a1 1 0 0 1-1 1h-4.500z'},
	informe: {cos: 'M6 3h8l5 5v11.500A1.500 1.500 0 0 1 17.500 21h-11A1.500 1.500 0 0 1 5 19.500V4a1 1 0 0 1 1-1z', forat: 'M8.500 12.500h7M8.500 16.500h5'},
	ull: {cos: 'M12 5c5 0 8.500 4 10 7-1.500 3-5 7-10 7S3.500 15 2 12c1.500-3 5-7 10-7z', forat: c(12, 12, 2.6)},
	'ull-tancat': {cos: 'M12 5c5 0 8.500 4 10 7-1.500 3-5 7-10 7S3.500 15 2 12c1.500-3 5-7 10-7z', forat: 'M2 3.500 21.500 20.500', trac: 'M4 3l17 17'},
	avis: {cos: 'M12 3.2 22 20.5H2z', forat: 'M12 9.5v5M12 17.3v.4'},
	cerca: {trac: `${c(10.8, 10.8, 6.3)}M15.600 15.600 20.500 20.500`},
};
let n = 0;
// el dibuix, dins d'un <svg viewBox="0 0 24 24">: el forat és un forat de debò (una màscara), perquè el vidre de sota es vegi
export const dibuixPle = (nom) => {
	const {cos, forat, trac} = PLES[nom] ?? {};
	const id = forat ? `ple${++n}` : '';
	return `${forat ? `<mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><path d="M0 0h24v24H0z" fill="#fff" stroke="none"/><path d="${forat}" fill="none" stroke="#000" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round"/></mask>` : ''}${cos ? `<path d="${cos}" fill="currentColor" stroke="none"${forat ? ` mask="url(#${id})"` : ''}/>` : ''}${trac ? `<path d="${trac}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>` : ''}`;
};
export const iconaPlena = (nom, mida = 22) => `<svg class="ic ple" width="${mida}" height="${mida}" viewBox="0 0 24 24" aria-hidden="true">${dibuixPle(nom)}</svg>`;
