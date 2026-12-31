// Gràfics del Mercat que fan servir igual Reshi (ordinador) i el mòbil.

/** Mapa de rectangles ("treemap" quadrat): reparteix el rectangle (x, y, w, h) entre els elements segons `valor`, amb
 * rectangles tan quadrats com es pugui (Bruls, Huizing i van Wijk). Torna cada element amb x, y, w, h. */
export function squarify(elements, x, y, w, h) {
	const total = elements.reduce((s, e) => s + e.valor, 0);
	const items = [...elements].sort((a, b) => b.valor - a.valor).map((e) => ({...e, area: (e.valor / total) * w * h}));
	const surt = [];
	let rect = {x, y, w, h};
	let fila = [];
	const pitjor = (f, costat) => {
		const s = f.reduce((t, e) => t + e.area, 0);
		const max = Math.max(...f.map((e) => e.area));
		const min = Math.min(...f.map((e) => e.area));
		return Math.max((costat * costat * max) / (s * s), (s * s) / (costat * costat * min));
	};
	const col·loca = (f) => {
		const s = f.reduce((t, e) => t + e.area, 0);
		if (rect.w >= rect.h) {
			const amplada = s / rect.h;
			let yy = rect.y;
			for (const e of f) {
				const alt = e.area / amplada;
				surt.push({...e, x: rect.x, y: yy, w: amplada, h: alt});
				yy += alt;
			}
			rect = {x: rect.x + amplada, y: rect.y, w: rect.w - amplada, h: rect.h};
		} else {
			const alt = s / rect.w;
			let xx = rect.x;
			for (const e of f) {
				const amplada = e.area / alt;
				surt.push({...e, x: xx, y: rect.y, w: amplada, h: alt});
				xx += amplada;
			}
			rect = {x: rect.x, y: rect.y + alt, w: rect.w, h: rect.h - alt};
		}
	};
	for (const e of items) {
		const costat = Math.min(rect.w, rect.h);
		if (!fila.length || pitjor([...fila, e], costat) <= pitjor(fila, costat)) fila.push(e);
		else {
			col·loca(fila);
			fila = [e];
		}
	}
	if (fila.length) col·loca(fila);
	return surt;
}

/** El color d'una variació de la setmana: verd si puja, vermell si baixa, més intens com més es mou (fins a ±6 %). */
export function colorVariacio(pct) {
	if (pct === undefined || pct === null) return 'rgba(255,255,255,0.08)';
	const k = Math.min(1, Math.abs(pct) / 6);
	return pct >= 0 ? `rgba(74, 222, 128, ${0.18 + k * 0.62})` : `rgba(229, 83, 75, ${0.18 + k * 0.62})`;
}

// colors per a les parts de les carteres: validats sobre el fons fosc (dataviz, scripts/validate_palette.js)
export const COLORS_PARTS = ['#3987e5', '#d95926', '#199e70', '#c98500'];
export const COLOR_RESERVA = '#5c5b57';

// el color de cada eina i projecte, per reconèixer-los d'un cop d'ull a l'inici i a la llista (els que no hi són, un de la
// paleta pel nom). "meu" i "regals" són els dos grups de la llista que no són de cap projecte.
export const COLORS_APPS = {
	activitat: '#4ade80',
	llista: '#f5b94a',
	idees: '#fde047',
	llar: '#e8916b',
	despeses: '#38bdf8',
	noticies: '#7aa2f7',
	mercat: '#a3e635',
	tall: '#f0716a',
	'editor-directos': '#f0716a',
	memoria: '#c792ea',
	'vault-memoria': '#c792ea',
	finde: '#818cf8',
	boletus: '#d6a05c',
	'lampara-mesita': '#fcd34d',
	'real-tiesada-app': '#ef4444',
	'jocs-performance': '#f472b6',
	tfm: '#67e8f9',
	tfg: '#94a3b8',
	'setup-escriptori': '#60a5fa',
	domotica: '#2dd4bf',
	meu: '#a78bfa',
	regals: '#f472b6',
};
const PALETA_APPS = ['#f0a35e', '#2dd4bf', '#fb7185', '#a78bfa', '#facc15', '#60a5fa'];
export const colorDe = (id) => COLORS_APPS[id] ?? PALETA_APPS[[...String(id)].reduce((t, c) => t + c.charCodeAt(0), 0) % PALETA_APPS.length];

// --- Les notícies i la cartera: a què toca cada notícia i quan va sortir ---

/** El dia de cada notícia que toca `actiu`: el que va entrar (o el de l'edició) i el de cada actualització. Torna
 * [{id, data, efecte, titol}], de la més vella a la més nova. */
export function fetsDe(targetes, actiu, dataEdicio) {
	const fets = [];
	for (const t of targetes) {
		const x = t.toca?.find((y) => y.actiu === actiu);
		if (!x) continue;
		fets.push({id: t.id, data: t.nova ?? dataEdicio, efecte: x.efecte, titol: t.titol_abans ?? t.titol});
		for (const a of t.actualitzacions ?? []) fets.push({id: t.id, data: a.data, efecte: x.efecte, titol: a.titol ?? t.titol});
	}
	return fets.sort((a, b) => a.data.localeCompare(b.data));
}

/** On cau cada fet a la línia del preu (la mateixa escala que el gràfic: x de 0 a 100, y de 0 a 30): sobre l'últim
 * tancament d'aquell dia o d'abans. Els del mateix punt van junts en una sola marca (`fets`); l'efecte és el de tots si
 * coincideixen, i si no, "depen". Els de fora del gràfic no hi són. */
export function marquesSobre(serie, dates, fets, rang = null) {
	if (!dates?.length || dates.length !== serie.length) return [];
	const min = rang?.min ?? Math.min(...serie);
	const max = rang?.max ?? Math.max(...serie);
	const marques = new Map();
	for (const f of fets) {
		if (f.data < dates[0]) continue;
		let i = dates.length - 1;
		while (i > 0 && dates[i] > f.data) i--;
		if (!marques.has(i)) marques.set(i, {i, data: dates[i], x: (i / (serie.length - 1)) * 100, y: 30 - ((serie[i] - min) / (max - min || 1)) * 26 - 2, fets: []});
		marques.get(i).fets.push(f);
	}
	return [...marques.values()].map((m) => ({...m, efecte: m.fets.every((f) => f.efecte === m.fets[0].efecte) ? m.fets[0].efecte : 'depen'}));
}

/** Les coses que té o mira, en aquest ordre, amb les notícies que hi toquen i el balanç (a favor, en contra, depèn). */
export const ORDRE_TOCA = ['msci', 'compte', 'btc', 'eth', 'casa', 'butxaca'];
export function perActiu(targetes) {
	return ORDRE_TOCA.map((actiu) => {
		const llista = targetes.filter((t) => t.toca?.some((y) => y.actiu === actiu)).map((t) => ({t, x: t.toca.find((y) => y.actiu === actiu)}));
		const compte = (e) => llista.filter((y) => y.x.efecte === e).length;
		return {actiu, llista, bo: compte('bo'), dolent: compte('dolent'), depen: compte('depen')};
	}).filter((g) => g.llista.length);
}

/** Les compres de l'Arnau d'un actiu de les gràfiques del Mercat ('msci' o 'btc'), de la més antiga a la més nova: el dia,
 * el preu al qual va comprar, el que hi va posar, on, i com va ara cada compra. També el preu mitjà (el que li surt de
 * mitjana cada unitat) i el preu d'ara. Sense compres, null. */
export function compresDe(meus, id) {
	if (!meus) return null;
	let compres = [];
	let preuAra = null;
	if (id === 'msci') {
		const inv = (meus.inversions ?? []).find((i) => i.id === 'msci');
		if (!inv) return null;
		preuAra = inv.preu_ara;
		compres = (inv.compres ?? []).filter((c) => !c.saveback && !c.estimada).map((c) => ({data: c.data, preu: c.preu, import: c.import, unitats: c.participacions, on: 'Trade Republic'}));
	} else if (id === 'btc') {
		const btcs = (meus.cripto ?? []).filter((c) => c.simbol.toUpperCase().startsWith('BTC'));
		preuAra = btcs[0]?.preu_ara ?? null;
		compres = btcs.map((c) => ({data: c.data, preu: c.preu, import: c.import, unitats: c.quantitat, on: c.on ?? 'Trade Republic'}));
	}
	if (!compres.length) return null;
	compres.sort((a, b) => a.data.localeCompare(b.data));
	for (const c of compres) {
		c.valor = preuAra ? c.unitats * preuAra : c.import;
		c.guany = c.valor - c.import;
		c.pct = c.import ? (c.valor / c.import - 1) * 100 : 0;
	}
	const unitats = compres.reduce((s, c) => s + c.unitats, 0);
	const posat = compres.reduce((s, c) => s + c.import, 0);
	const mitja = unitats ? posat / unitats : null;
	return {compres, mitja, preuAra, posat, valor: compres.reduce((s, c) => s + c.valor, 0), pct: mitja && preuAra ? (preuAra / mitja - 1) * 100 : 0};
}

/** On van les compres i el preu mitjà sobre la gràfica (x de 0 a 100, y de 0 a 30, com la línia). L'escala s'eixampla
 * perquè hi càpiguen el preu mitjà i el de cada compra; les compres d'abans del primer dia de la gràfica no hi surten
 * (però sí a la llista de sota). */
export function compresSobre(serie, dates, meves) {
	const dins = meves && dates?.length === serie.length ? meves.compres.filter((c) => c.data >= dates[0]) : [];
	const valors = [...serie, ...dins.map((c) => c.preu), ...(meves?.mitja ? [meves.mitja] : [])];
	const min = Math.min(...valors);
	const max = Math.max(...valors);
	const y = (v) => 30 - ((v - min) / (max - min || 1)) * 26 - 2;
	const punts = dins.map((c) => {
		let i = dates.length - 1;
		while (i > 0 && dates[i] > c.data) i--;
		return {...c, x: (i / (serie.length - 1)) * 100, y: y(c.preu)};
	});
	return {min, max, punts, liniaY: meves?.mitja ? y(meves.mitja) : null};
}
