// La portada de l'Avui (la mateixa que l'ordinador, interficie/src/Portada.tsx): el que més importa ara amb una foto petita al costat, els gràfics
// dels diners i del mes, en què ha gastat, el projecte que toca i quatre notícies amb foto. Tots els números surten del que Reshi ja té.
import {MESOS} from './avui.js';
import {esc} from './pantalla.js';

let compte = 0;
// una línia amb el fons ple, i una de puntejada per comparar
export function area({linia, compara, total, zero, color, que}) {
	const id = `area-${++compte}`;
	const tots = [...linia, ...(compara ?? [])];
	const baix = zero ? 0 : Math.min(...tots);
	const dalt = Math.max(...tots);
	const n = Math.max(2, total ?? linia.length) - 1;
	const punts = (xs) => xs.map((v, i) => `${((i / n) * 600).toFixed(1)},${(188 - ((v - baix) / (dalt - baix || 1)) * 176).toFixed(1)}`);
	const l = punts(linia);
	return `<svg class="prt-area" viewBox="0 0 600 200" preserveAspectRatio="none" role="img" aria-label="${esc(que)}" style="color:${color}">
		<defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".4"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>
		<polygon points="${l.join(' ')} ${l.at(-1).split(',')[0]},200 0,200" fill="url(#${id})"/>
		${compara ? `<polyline class="compara" points="${punts(compara).join(' ')}" vector-effect="non-scaling-stroke"/>` : ''}
		<polyline points="${l.join(' ')}" vector-effect="non-scaling-stroke"/></svg>`;
}

// el que han valgut les inversions cada dia de l'últim mes i el que hi havia posat (igual que corbaInversions, a l'ordinador)
export function corbaInversions(diners, mercat) {
	const actius = new Map((mercat?.actius ?? []).filter((a) => a.dates?.length === a.serie?.length && a.serie?.length > 1).map((a) => [a.id, a]));
	const peces = [];
	for (const i of diners?.inversions ?? []) if (i.valor > 0) peces.push({id: i.id, preu: i.preu_ara ?? 0, compres: i.compres.map((c) => ({data: c.data, q: c.participacions, posat: c.saveback ? 0 : c.import}))});
	for (const c of diners?.cripto ?? []) if (c.valor > 0) peces.push({id: c.simbol.split('-')[0].toLowerCase(), preu: c.preu_ara ?? 0, compres: [{data: c.data, q: c.quantitat, posat: c.valor - c.guany}]});
	if (!peces.length || peces.some((p) => !actius.has(p.id) || !p.preu)) return null; // si en falta una, la corba enganyaria
	const des = peces.map((p) => actius.get(p.id).dates[0]).sort().at(-1);
	const dies = [...new Set(peces.flatMap((p) => actius.get(p.id).dates))].sort().filter((d) => d >= des);
	const valor = [];
	const posat = [];
	for (const dia of dies) {
		let v = 0;
		let q = 0;
		for (const p of peces) {
			const a = actius.get(p.id);
			const quin = a.dates.filter((d) => d <= dia).length - 1; // el cap de setmana, l'últim preu
			const meves = p.compres.filter((c) => c.data <= dia);
			v += (meves.reduce((s, c) => s + c.q, 0) * p.preu * a.serie[quin]) / a.serie.at(-1);
			q += meves.reduce((s, c) => s + c.posat, 0);
		}
		valor.push(v);
		posat.push(q);
	}
	return valor.length > 2 ? {valor, posat} : null;
}

// en què ha gastat: els quatre grups més grossos i la resta, del mateix mes que el gràfic del costat
export function roda(categories, mes, amagat, eur) {
	const tot = Object.entries(categories ?? {}).filter(([, v]) => v >= 1).sort((a, b) => b[1] - a[1]);
	if (!tot.length) return '';
	const resta = tot.slice(4).reduce((s, [, v]) => s + v, 0);
	const parts = [...tot.slice(0, 4), ...(resta ? [[tot.length === 5 ? tot[4][0] : 'La resta', resta]] : [])];
	const total = parts.reduce((s, [, v]) => s + v, 0);
	const L = 2 * Math.PI * 80;
	let fet = 0;
	const arcs = parts.map(([, v], i) => {
		const mida = (v / total) * L;
		const c = `<circle cx="100" cy="100" r="80" style="stroke:var(--g${i + 1})" stroke-dasharray="${Math.max(1.5, mida - (parts.length > 1 ? 4 : 0)).toFixed(2)} ${L.toFixed(2)}" stroke-dashoffset="${(-fet).toFixed(2)}"/>`;
		fet += mida;
		return c;
	});
	return `<button type="button" class="prt-p" data-vista="despeses"><small>En què has gastat</small><span class="prt-roda">
		<svg viewBox="0 0 200 200" aria-hidden="true">${arcs.join('')}<text x="100" y="102" class="n">${amagat ? '•••' : eur(total)}</text><text x="100" y="124">${MESOS[Number(mes.slice(5)) - 1]}</text></svg>
		<span class="prt-llegenda">${parts.map(([nom, v], i) => `<span><i style="background:var(--g${i + 1})"></i><em>${esc(nom)}</em><b>${amagat ? `${Math.round((v / total) * 100)} %` : eur(v)}</b></span>`).join('')}</span></span></button>`;
}
