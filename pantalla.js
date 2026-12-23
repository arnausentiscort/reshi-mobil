// Les peces de "l'horitzó" al mòbil: la capçalera amb el cel de debò (cel.js), el perfil de les dades que fa d'horitzó i la línia
// del dia de l'Avui. El llenç del cel viu fora de #app (index.html) perquè no es torni a crear cada cop que es pinta la pàgina.
import {ara, hhmm, iso} from './avui.js';
import {astres, colorsCss, pintarCel} from './cel.js';
import {ICONES} from './icones.js';

// (i el número i la seva unitat, sempre a la mateixa línia)
export const esc = (t) => String(t ?? '').replace(/(\d) (?=[%€$](?!\w))/g, '$1\u00a0').replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]);
export const icona = (nom, mida = 18) =>
	`<svg class="ic" width="${mida}" height="${mida}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONES[nom] ?? ''}</svg>`;
export const quiet = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// --- el perfil: {tipus: 'linia' o 'barres', punts: [{v, valor, nota, dades: 'data-…' per tocar-la, triat, icona}], min, max, eix, que} ---
let perfil = null;
const alt = (p, v) => Math.max(0, Math.min(1, (v - p.min) / (p.max - p.min || 1)));
const lloc = (p, i) => (p.tipus === 'barres' ? (i + 0.5) / p.punts.length : p.punts.length > 1 ? i / (p.punts.length - 1) : 0.5);
const lectura = (p, i) => {
	const q = p.punts[i];
	if (!q) return '';
	const x = lloc(p, i);
	const y = p.tipus === 'linia' ? 0.12 + alt(p, q.v) * 0.88 : 1; // a les barres, sempre a dalt: així no tapa les del costat
	return `<span class="pf-llegir" style="left:${(x * 100).toFixed(2)}%;bottom:${(y * 100).toFixed(2)}%" data-costat="${x > 0.76 ? 'dreta' : x < 0.24 ? 'esquerra' : 'mig'}"><b>${esc(q.valor)}</b><small>${esc(q.nota)}</small></span>`;
};
function perfilHtml(p) {
	const vs = p.punts.map((x) => x.v);
	perfil = {...p, max: p.max ?? Math.max(...vs, 1e-9), min: p.min ?? (p.tipus === 'barres' ? 0 : Math.min(...vs))};
	const n = p.punts.length;
	const triat = p.punts.findIndex((x) => x.triat);
	let dins = '';
	if (p.tipus === 'linia') {
		const pts = p.punts.map((k, i) => `${(lloc(perfil, i) * 1000).toFixed(1)},${(100 - (12 + alt(perfil, k.v) * 88)).toFixed(2)}`);
		const tot = `-200,${pts[0].split(',')[1]} ${pts.join(' ')} 1200,${pts.at(-1).split(',')[1]}`;
		dins = `<svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><polygon points="-200,102 ${tot} 1200,102"/><polyline points="${tot}" vector-effect="non-scaling-stroke"/></svg>`;
	} else
		dins = p.punts
			.map((k, i) => {
				const estil = `--i:${i};left:${((i / n) * 100).toFixed(3)}%;width:${(100 / n).toFixed(3)}%`;
				const barra = `<i style="height:${k.v > 0 ? `max(3px,${(alt(perfil, k.v) * 100).toFixed(1)}%)` : 0}"></i>${k.icona ? `<em>${icona(k.icona, 16)}</em>` : ''}`;
				return k.dades ? `<button type="button" class="pf-barra ${i === triat ? 'mirat' : ''}" style="${estil}" ${k.dades} aria-pressed="${i === triat}" aria-label="${esc(k.nota)}: ${esc(k.valor)}">${barra}</button>` : `<span class="pf-barra ${i === triat ? 'mirat' : ''}" style="${estil}">${barra}</span>`;
			})
			.join('');
	const eix = p.eix ? `<div class="pf-eix" aria-hidden="true">${p.eix.map((e) => `<span style="left:${e.x * 100}%">${esc(e.text)}</span>`).join('')}</div>` : '';
	const amb = p.punts.some((x) => x.dades);
	return `<div class="pf ${p.tipus} ${p.punts.some((x) => x.icona) ? 'amb-icones' : ''}"><div class="pf-dins" ${amb ? `role="group" aria-label="${esc(p.que)}"` : `role="img" aria-label="${esc(p.que)}"`}>${dins}<span class="pf-lectura" aria-hidden="true">${triat >= 0 ? lectura(perfil, triat) : ''}</span></div>${eix}</div>`;
}
// passar-hi el dit: diu la xifra de cada punt; en deixar-lo anar, torna a la d'ara
const mirar = (ev) => {
	const caixa = ev.target.closest?.('.pf')?.querySelector('.pf-dins');
	if (!caixa || !perfil) return;
	const r = caixa.getBoundingClientRect();
	const n = perfil.punts.length;
	const t = Math.max(0, Math.min(0.9999, (ev.clientX - r.left) / r.width));
	posarLectura(caixa, perfil.tipus === 'barres' ? Math.floor(t * n) : Math.round(t * (n - 1)));
};
const posarLectura = (caixa, i) => {
	caixa.querySelector('.pf-lectura').innerHTML = i >= 0 ? lectura(perfil, i) : '';
	caixa.querySelectorAll('.pf-barra').forEach((b, j) => b.classList.toggle('mirat', j === i));
};
const deixar = () => {
	const caixa = document.querySelector('.pf-dins');
	if (caixa && perfil) posarLectura(caixa, perfil.punts.findIndex((x) => x.triat));
};
document.addEventListener('pointerdown', mirar);
document.addEventListener('pointermove', (ev) => (ev.buttons || ev.pointerType === 'mouse') && mirar(ev));
for (const e of ['pointerup', 'pointercancel']) document.addEventListener(e, (ev) => ev.target.closest?.('.pf') && setTimeout(deixar, 900));

// --- la capçalera ---
// marca: els botons de dalt a la dreta; sota: el que va damunt de la ratlla (la línia del dia)
export const capcalera = ({nom, titol, frase, perfil: p, marca = '', sota = '', boto = ''}) => {
	perfil = null;
	return `<header class="cel-cap ${p?.punts.length ? 'amb-perfil' : ''} ${sota ? 'amb-dia' : ''}">
		<div class="marca"><button type="button" class="marca-nom" data-vista="avui" aria-label="Reshi, a l’Avui"><img src="icona-192.png" alt=""><b>Reshi</b></button><span class="marca-dreta">${marca}</span></div>
		<div class="cel-text">${nom ? `<p class="cel-nom">${esc(nom)}</p>` : ''}<h1>${esc(titol)}</h1>${frase ? `<p class="cel-frase">${esc(frase)}</p>` : ''}${boto}</div>
		${sota}${p?.punts.length ? perfilHtml(p) : ''}
	</header>`;
};

// --- la línia del dia: es pot arrossegar per veure el cel d'una altra hora ---
const part = (d) => (d.getHours() + d.getMinutes() / 60) / 24;
let mirat = null;
export const liniaDia = (coses) => {
	const d = ara();
	const {surt, pon} = astres(d);
	const pos = (q) => `left:${(part(q) * 100).toFixed(2)}%`;
	return `<div class="dia" data-dia role="slider" tabindex="0" aria-label="L’hora del cel" aria-valuemin="0" aria-valuemax="1440" aria-valuenow="${d.getHours() * 60 + d.getMinutes()}" aria-valuetext="${hhmm(d)}">
		${Array.from({length: 25}, (_, h) => `<i class="${h % 6 ? '' : 'gran'}" style="left:${(h / 24) * 100}%"></i>`).join('')}
		${surt ? `<small style="${pos(surt)}">Surt ${hhmm(surt)}</small>` : ''}${pon ? `<small style="${pos(pon)}">Es pon ${hhmm(pon)}</small>` : ''}
		${coses.map((q) => `<em class="${q < d ? 'feta' : ''}" style="${pos(q)}"></em>`).join('')}
		<span class="dia-ara" style="${pos(d)}"><b>${hhmm(d)}</b></span>
	</div>`;
};
const posarHora = (q) => {
	mirat = q;
	const el = document.querySelector('[data-dia]');
	if (!el) return;
	const d = q ?? ara();
	const a = el.querySelector('.dia-ara');
	a.style.left = `${part(d) * 100}%`;
	a.classList.toggle('torna', !q);
	a.firstChild.textContent = hhmm(d);
	el.setAttribute('aria-valuenow', String(d.getHours() * 60 + d.getMinutes()));
	el.setAttribute('aria-valuetext', hhmm(d));
	pintarElCel();
};
const horaDe = (ev, el) => {
	const r = el.getBoundingClientRect();
	const q = ara();
	q.setHours(0, Math.round((Math.max(0, Math.min(0.9993, (ev.clientX - r.left) / r.width)) * 1440) / 5) * 5, 0, 0);
	return q;
};
let agafat = null;
document.addEventListener('pointerdown', (ev) => {
	agafat = ev.target.closest?.('[data-dia]') ?? null;
	if (!agafat) return;
	agafat.setPointerCapture(ev.pointerId);
	posarHora(horaDe(ev, agafat));
});
document.addEventListener('pointermove', (ev) => agafat && posarHora(horaDe(ev, agafat)));
for (const e of ['pointerup', 'pointercancel'])
	document.addEventListener(e, () => {
		if (!agafat) return;
		agafat = null;
		posarHora(null);
	});
document.addEventListener('focusout', (ev) => ev.target.matches?.('[data-dia]') && mirat && posarHora(null));
document.addEventListener('keydown', (ev) => {
	if (!ev.target.matches?.('[data-dia]') || !['ArrowLeft', 'ArrowRight'].includes(ev.key)) return;
	ev.preventDefault();
	const q = new Date((mirat ?? ara()).getTime() + (ev.key === 'ArrowRight' ? 30 : -30) * 6e4);
	if (iso(q) === iso(ara())) posarHora(q);
});

// --- el cel ---
const observador = new ResizeObserver(() => pintarElCel());
let observat = null;
export function pintarElCel() {
	const cel = document.getElementById('cel');
	const cap = document.querySelector('.cel-cap');
	cel.hidden = !cap;
	if (!cap) return;
	if (observat !== cap) {
		observador.disconnect();
		observador.observe(cap);
		observat = cap;
	}
	const pf = cap.querySelector('.pf');
	const H = pf ? pf.offsetTop + pf.offsetHeight : cap.offsetHeight; // les etiquetes de sota l'horitzó ja són pàgina
	if (cel.offsetHeight !== H) cel.style.height = `${H}px`;
	const d = mirat ?? ara();
	const clar = document.documentElement.dataset.mode === 'clar';
	const fons = getComputedStyle(document.documentElement).getPropertyValue('--fons').trim();
	const linia = cap.querySelector('.dia');
	// el lloc del text: les estrelles no li passen per sota
	const t = cap.querySelector('.cel-text');
	const dreta = Math.max(...[...t.children].map((e) => {
		const r = document.createRange();
		r.selectNodeContents(e);
		return r.getBoundingClientRect().right;
	}));
	const evita = {x: t.offsetLeft, y: t.offsetTop, w: dreta - t.getBoundingClientRect().left, h: t.offsetHeight};
	const llegir = cap.querySelector('.pf-llegir[data-costat="esquerra"]');
	if (llegir) evita.h = llegir.getBoundingClientRect().bottom - t.getBoundingClientRect().top;
	const [a, b] = cel.querySelectorAll('canvas');
	pintarCel(a, b, {data: d, horitzo: linia ? linia.offsetTop / H : 1, marge: 22, exposicio: clar ? 1 : 0.62, fonsPagina: fons, evita, llunaX: llegir ? cap.offsetWidth * 0.82 : 40});
	document.querySelector('meta[name="theme-color"]')?.setAttribute('content', colorsCss(astres(d).sol.alt, clar ? 1 : 0.62).dalt);
}
setInterval(() => {
	if (document.hidden || agafat || mirat) return;
	const el = document.querySelector('[data-dia]');
	el ? posarHora(null) : pintarElCel();
}, 60000);
