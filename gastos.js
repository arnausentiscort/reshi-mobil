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

// un mes normal: la nòmina, el que costa viure (amb la part de les coses que no són de cada mes) i el que sobra
const normal = (v) => {
	const viure = v.normal + v.al_any / 12;
	const entra = v.flux.sou?.mes ?? v.flux.nomina; // amb el sou apuntat, les pagues extres hi van repartides
	return {entra, viure, sobra: entra - viure};
};

export function capGastos(v, mes, amagat, vista = 'mes') {
	const m = triat(v, mes);
	const e = euros(amagat);
	if (vista === 'general' && v.flux) {
		const {entra, viure, sobra} = normal(v);
		return {titol: sobra >= 0 ? `Un mes normal et sobren ${e(sobra)}` : `Un mes normal te’n falten ${e(-sobra)}`, frase: `Entren ${e(entra)}${v.flux.sou ? ' al mes, amb les pagues extres repartides,' : ' de nòmina'} i viure et costa ${e(viure)}.`};
	}
	const coses = m.total - m.dia_a_dia;
	const dif = m.dia_a_dia - v.normal;
	const com = Math.abs(dif) < SEMBLANT ? 'com un mes normal' : amagat ? (dif > 0 ? 'més que un mes normal' : 'menys que un mes normal') : `${xifra(Math.abs(dif))} ${dif > 0 ? 'més' : 'menys'} que un mes normal`;
	const f = v.flux?.mesos.find((x) => x.mes === m.mes);
	return {
		titol: `${Maj(al(m.mes))}${m.fins ? ` portes gastats` : ' vas gastar'} ${e(m.total)}`,
		frase: `${f ? `En van entrar ${e(f.entra)}. ` : ''}${e(m.dia_a_dia)} del dia a dia, ${com}${coses >= 1 ? `, i ${e(coses)} de coses que no pagues cada mes` : ''}.`,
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

// el banc ho escriu tot en majúscules: «BAR EXEMPLE» → «Bar Exemple» (les sigles curtes, com IKEA o K10, es queden)
const net = (brut, n = brut.replace(/^SUMUP \*/i, '')) => (/[a-zà-ú]{2}/.test(n) ? n : n.replace(/\p{L}{5,}|(?<=\s)\p{L}{2,4}(?=\s|$)|^\p{L}{2,4}(?=\s)/gu, (x) => x[0] + x.slice(1).toLowerCase()));

const pagament = (p, e, boto) => `<li><small>${Number(p.data.slice(8))}/${Number(p.data.slice(5, 7))}</small><span>${esc(net(p.nom))}${p.meitat ? '<small>la teva meitat</small>' : ''}</span><b>${e(-p.import, 2)}</b>${boto && p.id ? `<button type="button" data-gs-puntual="${esc(p.id)}" data-si="${p.puntual ? '' : '1'}">${p.puntual ? 'És de cada mes' : 'No és de cada mes'}</button>` : ''}</li>`;

// al mòbil, els pagaments junts per lloc: «Forn Exemple, 3 cops». A l'ordinador van d'un en un, que s'hi poden canviar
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

const NOM_ENTRA = {'Nòmina': 'La nòmina', Interessos: 'Interessos del banc', 'Transferències rebudes': 'T’han enviat', 'Altres ingressos': 'Altres'};
const tros = (classe, x, max) => (x > 0 ? `<i class="${classe}" style="width:${(x / max) * 100}%"></i>` : '');
const fila = (classe, nom, valor, nota = '') => `<li><i class="${classe}"></i><span>${nom}${nota ? `<small>${nota}</small>` : ''}</span><b>${valor}</b></li>`;

// d'on van venir i cap on van anar els diners d'aquell mes
function onVan(f, e) {
	const surt = Math.max(0, f.gastat) + f.invertit;
	const max = Math.max(f.entra, surt, 1);
	const pc = f.entra > 0 ? Math.round((f.gastat / f.entra) * 100) : null;
	const net = f.entra - f.gastat;
	return `<section class="sc"><header><h2>On van anar els diners</h2></header>
	<div class="gs-flux" aria-hidden="true"><small>Entra</small><span>${tros('gs-entra', f.entra, max)}</span><small>Surt</small><span>${tros('gs-dia', f.gastat, max)}${tros('gs-inv', f.invertit, max)}${tros('gs-guarda', f.queda, max)}</span></div>
	<ul class="gs-parts">
		${fila('gs-entra', 'Va entrar', e(f.entra), f.de.map((x) => `${NOM_ENTRA[x.nom] ?? esc(x.nom)} ${e(x.v)}`).join(' · '))}
		${fila('gs-dia', 'Vas gastar', e(f.gastat), pc != null ? `${pc} de cada 100 € que van entrar` : '')}
		${f.invertit ? fila('gs-inv', 'Vas invertir', e(f.invertit), net > 0 ? `Després de gastar te’n quedaven ${e(net)}` : '') : ''}
		${f.queda >= 0 ? fila('gs-guarda', 'Vas guardar', e(f.queda)) : fila('gs-treu', 'Va sortir dels estalvis', e(-f.queda), f.invertit > 0 && net > 0 ? 'Perquè vas invertir més del que et quedava, no per gastar massa' : '')}
	</ul></section>`;
}

const QUANT = [0, 250, 500, 750, 1000];
function siInverteixo(v, e, inv) {
	const {flux: f} = v;
	const {viure, sobra} = normal(v);
	const tria = [...new Set([...QUANT, f.pla])].sort((a, b) => a - b);
	const x = inv ?? f.pla;
	const queda = sobra - x;
	const any = f.estalvis + queda * 12;
	const mesos = queda < 0 ? Math.floor(f.estalvis / -queda) : null;
	return `<section class="sc"><header><h2>Un mes normal</h2></header>
	<ul class="gs-parts">
		${
			f.sou
				? `${fila('gs-entra', 'Entra la nòmina', e(f.sou.nomina), `Amb l’IRPF sencer, un ${f.sou.irpf.toLocaleString('ca-ES')} %. Ara encara en cobres ${e(f.nomina)}`)}
		${fila('gs-entra', 'Les pagues extres', e(f.sou.mes - f.sou.nomina), `${f.sou.pagues - 12} a l’any, repartides entre els dotze mesos`)}`
				: fila('gs-entra', 'Entra la nòmina', e(f.nomina), 'Sense pagues extres ni el que t’envien')
		}
		${fila('gs-dia', 'Et costa viure', e(viure), `${e(v.normal)} del dia a dia i ${e(v.al_any / 12)} per a les coses que no són de cada mes`)}
		${fila('gs-guarda', sobra >= 0 ? 'Et sobren' : 'Te’n falten', e(Math.abs(sobra)))}
	</ul>
	<h3 class="gs-prova">I si cada mes inverteixo…</h3>
	<div class="gs-tria" role="group" aria-label="Quant inverteixes cada mes">${tria.map((q) => `<button type="button" data-gs-inv="${q}" class="${q === x ? 'triat' : ''}" aria-pressed="${q === x}">${xifra(q)}${q === f.pla ? '<small>ara</small>' : ''}</button>`).join('')}</div>
	<p class="gs-resultat"><strong>${queda >= 0 ? `Guardes ${e(queda)} al mes` : `Et falten ${e(-queda)} al mes`}</strong>
	${queda >= 0 ? `En un any, els ${e(f.estalvis)} que tens a Trade Republic serien ${e(any)}.` : `Surten dels ${e(f.estalvis)} que tens a Trade Republic. ${mesos > 36 ? `En un any en quedarien ${e(any)}.` : `${mesos > 12 ? `En un any en quedarien ${e(any)}, i` : 'A aquest ritme'} s’acabarien d’aquí a ${mesos} ${mesos === 1 ? 'mes' : 'mesos'}.`}`}</p>
	<p class="gs-que">${sobra > 0 ? `Fins a ${e(sobra)} al mes no toques els estalvis. ` : ''}${f.sou ? 'El sou net és una estimació a partir del brut' : 'És un càlcul amb el que has cobrat i gastat aquests mesos'}, no un consell.</p></section>`;
}

// tots els mesos de costat: el que va entrar i, al costat, el que va sortir
function entraISurt(v, m, e) {
	const ms = v.flux.mesos;
	const max = Math.max(...ms.map((f) => Math.max(f.entra, f.gastat + f.invertit)), 1);
	const h = (x) => `style="height:${(Math.max(0, x) / max) * 100}%"`;
	const suma = (k) => ms.reduce((t, f) => t + f[k], 0);
	return `<section class="sc"><header><h2>Mes a mes</h2></header>
	<ol class="gs-parells">${ms.map((f) => `<li aria-label="${Maj(nomMes(f.mes))}: van entrar ${e(f.entra)}, vas gastar ${e(f.gastat)} i vas invertir ${e(f.invertit)}"><span><i class="gs-entra" ${h(f.entra)}></i><em>${f.invertit ? `<i class="gs-inv" ${h(f.invertit)}></i>` : ''}<i class="gs-dia" ${h(f.gastat)}></i></em></span><small>${Maj(nomMes(f.mes))}</small><b class="${f.queda >= 0 ? 'puja' : 'baixa'}">${e(0) === '••• €' ? '•••' : `${f.queda >= 0 ? '+' : '−'}${xifra(Math.abs(f.queda))}`}</b></li>`).join('')}</ol>
	<p class="gs-clau"><span><i class="gs-entra"></i>Entra</span><span><i class="gs-dia"></i>Gastes</span><span><i class="gs-inv"></i>Inverteixes</span></p>
	<p class="gs-que gs-peu">En total han entrat ${e(suma('entra'))}, n’has gastat ${e(suma('gastat'))} i n’has invertit ${e(suma('invertit'))}. El número de sota és el que vas guardar o el que va sortir dels estalvis.</p></section>`;
}

export function cosGastos({v, mes, obert = null, amagat = false, vista = 'mes', inv = null}) {
	const m = triat(v, mes);
	const e = euros(amagat);
	const f = v.flux?.mesos.find((x) => x.mes === m.mes);
	const general = vista === 'general';
	const tria = [['mes', 'Un mes'], ['general', 'En general']].map(([id, nom]) => `<button type="button" data-gs-vista="${id}" class="${id === (general ? 'general' : 'mes') ? 'triat' : ''}" aria-pressed="${id === (general ? 'general' : 'mes')}">${nom}</button>`).join('');
	const cap = `<div class="s-seg gs-vista" role="group" aria-label="Què es mira">${tria}</div>`;
	if (general)
		return `<div class="gs">${cap}
	<div class="gs-dues">${v.flux ? `${siInverteixo(v, e, inv)}${entraISurt(v, m, e)}` : ''}<section class="sc"><header><h2>El que em costa viure</h2></header>
		<p class="gs-gran"><strong>${e(v.normal)}</strong> un mes normal</p>
		<p class="gs-que">Sense comptar les coses que no pagues cada mes${exemples(v) ? `, com ara ${exemples(v)}` : ''}. L’últim any han sumat ${e(v.al_any)}: repartides entre dotze mesos, viure et surt a <b>${e(v.normal + v.al_any / 12)}</b> al mes.</p></section>
	${mesNormal(v, m, e)}</div></div>`;
	return `<div class="gs">${cap}
	<section class="sc"><header><h2>El que vas gastar</h2></header>${barres(v, m, e)}</section>
	<h2 class="gs-sep">${Maj(nomMes(m.mes))}${m.fins ? ` <small>fins al dia ${m.fins}</small>` : ''}</h2>
	<div class="gs-dues"><div>${f ? onVan(f, e) : ''}${coses(m, e, obert)}${nuria(m, e)}</div><div>${diaADia(m, e, obert, amagat)}</div></div>
	</div>`;
}
