// Les despeses, mes a mes (30/12/2026). Es tria un mes i tota la pantalla parla d'aquell mes: quant, quines coses no són de cada mes (i per
// tant expliquen que un mes pugi) i el dia a dia al costat del que és normal. El mateix cos a l'ordinador (Despeses.tsx) i al mòbil (app.js);
// els números els fa despeses.viure. Cada grup s'obre i ensenya els pagaments; al mòbil, sense el nom de cap persona i sense poder-los canviar.

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]);
const MESOS = ['gener', 'febrer', 'març', 'abril', 'maig', 'juny', 'juliol', 'agost', 'setembre', 'octubre', 'novembre', 'desembre'];
export const nomMes = (m) => MESOS[Number(m.slice(5, 7)) - 1];
const vocal = (n) => /^[aeiou]/.test(n);
const al = (m) => (vocal(nomMes(m)) ? `a l’${nomMes(m)}` : `al ${nomMes(m)}`);
const de = (m) => (vocal(nomMes(m)) ? `d’${nomMes(m)}` : `de ${nomMes(m)}`);
const Maj = (s) => s[0].toUpperCase() + s.slice(1);
const xifra = (x, dec = 0) => `${x.toLocaleString('ca-ES', {minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: 'always'})} €`;
const euros = (amagat) => (x, dec) => (Math.abs(x) < 0.5 && !dec ? (amagat ? '••• €' : '0 €') : amagat ? '••• €' : x < 0 ? `+${xifra(-x, dec)}` : xifra(x, dec));
const triat = (v, mes) => v.detall.find((m) => m.mes === mes) ?? v.detall.at(-1);
const SEMBLANT = 30; // per sota d'això, és el mateix que un mes normal

export function capGastos(v, mes, amagat) {
	const m = triat(v, mes);
	const e = euros(amagat);
	const coses = m.total - m.dia_a_dia;
	const dif = m.dia_a_dia - v.normal;
	const com = Math.abs(dif) < SEMBLANT ? 'com un mes normal' : amagat ? (dif > 0 ? 'més que un mes normal' : 'menys que un mes normal') : `${xifra(Math.abs(dif))} ${dif > 0 ? 'més' : 'menys'} que un mes normal`;
	return {
		titol: `${Maj(al(m.mes))}${m.fins ? ` portes gastats` : ' vas gastar'} ${e(m.total)}`,
		frase: `${e(m.dia_a_dia)} del dia a dia, ${com}${coses >= 1 ? `, i ${e(coses)} de coses que no pagues cada mes` : ''}.`,
	};
}

function barres(v, m, e) {
	const max = Math.max(...v.detall.map((x) => x.total), v.normal) * 1.04;
	return `<div class="gs-mesos" role="group" aria-label="Tria un mes" style="--normal:${(v.normal / max) * 100}%">
		${v.detall
			.map((x) => {
				const coses = Math.max(0, x.total - x.dia_a_dia);
				return `<button type="button" data-gs-mes="${x.mes}" class="${x === m ? 'triat' : ''}" aria-pressed="${x === m}" aria-label="${Maj(nomMes(x.mes))}: ${e(x.total)}, ${e(x.dia_a_dia)} del dia a dia i ${e(coses)} de coses que no són de cada mes">
				<b>${e(x.total)}</b><span class="gs-barra">${coses ? `<i class="gs-coses" style="height:${(coses / max) * 100}%"></i>` : ''}<i class="gs-dia" style="height:${(Math.max(0, x.dia_a_dia) / max) * 100}%"></i></span><small>${Maj(nomMes(x.mes))}</small></button>`;
			})
			.join('')}
	</div>
	<p class="gs-clau"><span><i class="gs-dia"></i>El dia a dia</span><span><i class="gs-coses"></i>Coses que no pagues cada mes</span><span><i class="gs-ratlla"></i>Un mes normal, ${e(v.normal)}</span></p>`;
}

// el banc ho escriu tot en majúscules: «BON AREA PASSEIG» → «Bon Area Passeig» (les sigles curtes, com IKEA o K10, es queden)
const net = (brut, n = brut.replace(/^SUMUP \*/i, '')) => (/[a-zà-ú]{2}/.test(n) ? n : n.replace(/\p{L}{5,}|(?<=\s)\p{L}{2,4}(?=\s|$)|^\p{L}{2,4}(?=\s)/gu, (x) => x[0] + x.slice(1).toLowerCase()));

const pagament = (p, e, boto) => `<li><small>${Number(p.data.slice(8))}/${Number(p.data.slice(5, 7))}</small><span>${esc(net(p.nom))}${p.meitat ? '<small>la teva meitat</small>' : ''}</span><b>${e(-p.import, 2)}</b>${boto && p.id ? `<button type="button" data-gs-puntual="${esc(p.id)}" data-si="${p.puntual ? '' : '1'}">${p.puntual ? 'És de cada mes' : 'No és de cada mes'}</button>` : ''}</li>`;

// al mòbil, els pagaments junts per lloc: «La Pasion Bcn, 14 cops». A l'ordinador van d'un en un, que s'hi poden canviar
function pagaments(movs, e) {
	if (movs[0]?.id) return `<ul class="gs-pagaments">${movs.map((p) => pagament(p, e, true)).join('')}</ul>`;
	const llocs = new Map();
	for (const p of movs) {
		const clau = `${p.nom}|${p.import > 0}`;
		const l = llocs.get(clau) ?? {nom: p.nom, dies: [], total: 0};
		l.dies.push(p.data);
		l.total -= p.import;
		llocs.set(clau, l);
	}
	const quan = (l) => (l.dies.length > 1 ? `${l.dies.length} cops` : `el dia ${Number(l.dies[0].slice(8))}`);
	return `<ul class="gs-pagaments gs-llocs">${[...llocs.values()].sort((a, b) => Math.abs(b.total) - Math.abs(a.total)).map((l) => `<li><span>${esc(net(l.nom))}<small>${l.total < 0 ? 't’ho van tornar, ' : ''}${quan(l)}</small></span><b>${e(l.total, 2)}</b></li>`).join('')}</ul>`;
}

function coses(m, e, obert) {
	if (!m.coses.length) return '';
	const total = m.coses.reduce((t, c) => t + c.v, 0);
	return `<section class="sc"><header><h2>Coses que no pagues cada mes</h2><b class="gs-tot">${e(total)}</b></header>
	<p class="gs-que">Això és el que fa pujar ${vocal(nomMes(m.mes)) ? 'l’' : 'el '}${nomMes(m.mes)}.</p>
	<ul class="gs-coses-llista">${m.coses
		.map((c, i) => {
			const tornat = c.pagat - c.v;
			const id = `cosa-${i}`;
			const dins = `<span class="gs-nom"><b>${esc(Maj(net(c.nom)))}</b><small>${tornat >= 1 ? `Vas pagar ${e(c.pagat)} i te’n van tornar ${e(tornat)}` : esc(c.cat)}</small></span><b class="gs-v">${e(c.v)}</b>`;
			return `<li>${c.movs ? `<button type="button" class="gs-fila" data-gs-obre="${id}" aria-expanded="${obert === id}">${dins}<i class="gs-fletxa"></i></button>${obert === id ? pagaments(c.movs, e) : ''}` : `<div class="gs-fila">${dins}</div>`}</li>`;
		})
		.join('')}</ul></section>`;
}

function diaADia(m, e, obert, amagat) {
	const max = Math.max(...m.grups.flatMap((g) => [g.v, g.normal]), 1);
	return `<section class="sc"><header><h2>El dia a dia</h2><b class="gs-tot">${e(m.dia_a_dia)}</b></header>
	<ul class="gs-grups">${m.grups
		.map((g) => {
			const dif = g.v - g.normal;
			const nota = Math.abs(dif) < 15 ? 'com sempre' : amagat ? (dif > 0 ? 'més que sempre' : 'menys que sempre') : `${xifra(Math.abs(dif))} ${dif > 0 ? 'més' : 'menys'}`;
			const id = `grup-${g.nom}`;
			const dins = `<span class="gs-nom"><b>${esc(g.nom)}</b><small class="${dif >= 15 ? 'gs-puja' : ''}">${g.v < 0 ? 'T’han tornat més del que has posat' : nota}</small></span><b class="gs-v">${e(g.v)}</b>
			<span class="gs-linia" aria-hidden="true"><i style="width:${(Math.max(0, g.v) / max) * 100}%"></i>${g.normal > 0 ? `<em style="left:${(g.normal / max) * 100}%"></em>` : ''}</span>`;
			return `<li>${g.movs?.length ? `<button type="button" class="gs-fila" data-gs-obre="${esc(id)}" aria-expanded="${obert === id}">${dins}<i class="gs-fletxa"></i></button>${obert === id ? pagaments(g.movs, e) : ''}` : `<div class="gs-fila">${dins}</div>`}</li>`;
		})
		.join('')}</ul>
	<p class="gs-clau"><span><i class="gs-marca"></i>El que és normal per a tu</span></p></section>`;
}

const nuria = (m, e) =>
	m.nuria.teu < 1
		? ''
		: `<section class="sc"><header><h2>Amb la Núria</h2><b class="gs-tot">${e(m.nuria.teu)}</b></header>
	<p class="gs-que">La teva meitat dels ${e(m.nuria.teu * 2)} que vau gastar entre tots dos. Ja hi és, sumada a dalt.</p>
	<ul class="gs-parelles">${m.nuria.grups.filter((g) => Math.abs(g.v) >= 1).map((g) => `<li><span>${esc(g.nom)}</span><b>${e(g.v)}</b></li>`).join('')}</ul></section>`;

function mesNormal(v, m, e) {
	const tot = (x) => x.fora + x.super;
	const max = Math.max(...v.menjar.map(tot), 1);
	const mitjana = (f) => v.menjar.reduce((t, x) => t + f(x), 0) / v.menjar.length;
	return `<section class="sc gs-menjar"><header><h2>El menjar</h2><b class="gs-tot">${e(mitjana(tot))} al mes</b></header>
	<p class="gs-que">${e(mitjana((x) => x.fora))} són fora de casa.</p>
	<ol>${v.menjar.map((x) => `<li class="${x.mes === m.mes ? 'triat' : ''}" aria-label="${nomMes(x.mes)}: ${e(tot(x))}, fora ${e(x.fora)} i súper ${e(x.super)}"><b>${e(tot(x))}</b><span><i class="gs-fora" style="height:${(x.fora / max) * 100}%"></i><i class="gs-super" style="height:${(x.super / max) * 100}%"></i></span><small>${Maj(nomMes(x.mes))}</small></li>`).join('')}</ol>
	<p class="gs-clau"><span><i class="gs-fora"></i>Fora de casa</span><span><i class="gs-super"></i>Súper</span></p></section>`;
}

// les coses més grosses que no són de cada mes, dites pel seu nom (surten de les dades: aquest fitxer es publica)
const exemples = (v) => [...new Set(v.detall.flatMap((m) => m.coses).sort((a, b) => b.v - a.v).map((c) => c.nom))].slice(0, 3).map((n) => `«${esc(n)}»`).join(', ');

export function cosGastos({v, mes, obert = null, amagat = false}) {
	const m = triat(v, mes);
	const e = euros(amagat);
	return `<div class="gs">
	<section class="sc"><header><h2>Tria un mes</h2></header>${barres(v, m, e)}</section>
	<h2 class="gs-sep">${Maj(nomMes(m.mes))}${m.fins ? ` <small>fins al dia ${m.fins}</small>` : ''}</h2>
	<div class="gs-dues"><div>${coses(m, e, obert)}${nuria(m, e)}</div><div>${diaADia(m, e, obert, amagat)}</div></div>
	<h2 class="gs-sep">En general <small>${de(v.mesos[0])} a ${nomMes(v.mesos.at(-1))}</small></h2>
	<div class="gs-dues"><section class="sc"><header><h2>El que em costa viure</h2></header>
		<p class="gs-gran"><strong>${e(v.normal)}</strong> un mes normal</p>
		<p class="gs-que">Sense comptar les coses que no pagues cada mes${exemples(v) ? `, com ara ${exemples(v)}` : ''}. L’últim any han sumat ${e(v.al_any)}: repartides entre dotze mesos, viure et surt a <b>${e(v.normal + v.al_any / 12)}</b> al mes.</p></section>
	${mesNormal(v, m, e)}</div>
	</div>`;
}
