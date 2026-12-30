// Les inversions (30/12/2026): com van, i prou. Un gràfic gran amb el que valen i el que hi ha posat, cada cosa que té i les notícies que
// la toquen. El mateix cos a l'ordinador (Inversions.tsx) i al mòbil (app.js); els números els fa eines.cartera_meva.
// Dos colors i sempre els mateixos: el violeta és el MSCI World i l'ambre és el Bitcoin. Verd i vermell, només per guanyar o perdre.

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]);
const MESOS = ['gener', 'febrer', 'març', 'abril', 'maig', 'juny', 'juliol', 'agost', 'setembre', 'octubre', 'novembre', 'desembre'];
const xifra = (x, dec = 0) => `${x.toLocaleString('ca-ES', {minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: 'always'})} €`;
const signe = (x) => (Math.round(x) === 0 ? '0 €' : `${x > 0 ? '+' : '−'}${xifra(Math.abs(x))}`);
const pct = (x) => `${x > 0 ? '+' : x < 0 ? '−' : ''}${Math.abs(x).toLocaleString('ca-ES', {maximumFractionDigits: 1})} %`;
const to = (x) => (Math.round(x) === 0 ? '' : x > 0 ? 'puja' : 'baixa');
const diaMes = (s) => {
	const m = MESOS[Number(s.slice(5, 7)) - 1];
	return `${Number(s.slice(8))} ${/^[aeiou]/.test(m) ? 'd’' : 'de '}${m}`;
};

// la frase de dalt: quant valen i com va, en diners i en tant per cent
export function capInversions(c, amagat) {
	const guanya = c.guany >= 0;
	return {
		titol: amagat ? `Les teves inversions ${guanya ? 'guanyen' : 'perden'} un ${Math.abs(c.pct).toLocaleString('ca-ES')} %` : `Les teves inversions valen ${xifra(c.valor)}`,
		frase: amagat ? 'L’ull torna a ensenyar els diners.' : `Hi has posat ${xifra(c.posat)}, així que ara ${guanya ? 'guanyes' : 'perds'} ${xifra(Math.abs(c.guany))} (${pct(c.pct)}).`,
	};
}

let ultim = null; // el que hi ha dibuixat ara, per llegir-hi un dia en passar-hi

function grafic(c, quina, amagat) {
	const ps = quina === 'tot' ? [...c.posicions].reverse() : c.posicions.filter((p) => p.id === quina); // la més petita, a sota
	const n = c.dates.length;
	const comenca = quina === 'tot' ? 0 : Math.max(0, ps[0].posats.findIndex((v) => v > 0));
	const idx = Array.from({length: n - comenca}, (_, i) => i + comenca);
	const suma = (camp, i) => ps.reduce((t, p) => t + p[camp][i], 0);
	const sostre = Math.max(...idx.map((i) => Math.max(suma('valors', i), suma('posats', i)))) || 1;
	const pas = [100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000].find((p) => sostre / p <= 4) ?? sostre;
	const max = Math.max(sostre * 1.06, pas);
	const x = (i) => ((i - comenca) / Math.max(1, n - 1 - comenca)) * 1000;
	const y = (v) => 300 - (v / max) * 300;
	// els punts del dibuix: el dia que compra n'hi ha dos, el d'abans i el de després, i la línia puja recta
	const compra = (i) => ps.some((p) => p.posats[i] > p.posats[i - 1]);
	const pts = idx.flatMap((i) => (i > comenca && compra(i) ? [[i, i - 1], [i, i]] : [[i, i]]));
	const base = pts.map(() => 0);
	const capes = ps.map((p) => {
		const sota = [...base];
		pts.forEach(([, j], k) => (base[k] += p.valors[j]));
		const dalt = pts.map(([i], k) => `${x(i).toFixed(1)},${y(base[k]).toFixed(1)}`);
		const baix = pts.map(([i], k) => `${x(i).toFixed(1)},${y(sota[k]).toFixed(1)}`).reverse();
		return `<polygon class="iv-${esc(p.id)}" points="${dalt.join(' ')} ${baix.join(' ')}"/><polyline class="iv-${esc(p.id)}" points="${dalt.join(' ')}" vector-effect="non-scaling-stroke"/>`;
	});
	// el que hi ha posat va a graons: puja el dia que compra
	const posat = idx.map((i, k) => (k ? `${x(i).toFixed(1)},${y(suma('posats', i - 1)).toFixed(1)} ` : '') + `${x(i).toFixed(1)},${y(suma('posats', i)).toFixed(1)}`).join(' ');
	const ratlles = [];
	for (let v = pas; v < max; v += pas) ratlles.push(v);
	const marques = [0, 0.5, 1].map((t) => c.dates[Math.round(comenca + t * (n - 1 - comenca))]);
	ultim = {c, ps, comenca, amagat, max};
	return `<div class="iv-graf" data-iv-graf role="img" aria-label="${amagat ? 'El que han valgut les inversions des de la primera compra' : `Des del ${diaMes(c.dates[comenca])}: ara valen ${xifra(suma('valors', n - 1))} i hi has posat ${xifra(suma('posats', n - 1))}`}">
		${amagat ? '' : ratlles.map((v) => `<span class="iv-ratlla" style="bottom:${(v / max) * 100}%"><small>${xifra(v)}</small></span>`).join('')}
		<svg viewBox="0 0 1000 300" preserveAspectRatio="none" aria-hidden="true">${capes.join('')}<polyline class="iv-posat" points="${posat}" vector-effect="non-scaling-stroke"/></svg>
		<span class="iv-agulla" hidden></span><div class="iv-llegir" hidden></div>
	</div>
	<div class="iv-eix" aria-hidden="true">${marques.map((d, i) => `<span>${i === 2 ? 'avui' : diaMes(d)}</span>`).join('')}</div>
	<p class="iv-clau">${[...ps].reverse().map((p) => `<span><i class="iv-${esc(p.id)}"></i>${esc(p.nom)}</span>`).join('')}<span><i class="iv-posat"></i>El que hi has posat</span></p>`;
}

// una sola cosa: el preu de cada dia, un punt a cada compra i la ratlla del preu mitjà que li surt de totes
function graficPreu(c, p, amagat) {
	const preus = p.corba.preus;
	const n = preus.length;
	const dia0 = new Date(`${p.corba.des_de}T12:00`);
	const data = (i) => {
		const d = new Date(dia0);
		d.setDate(d.getDate() + i);
		return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
	};
	const compres = p.compres.filter((x) => !x.regal && x.preu).map((x) => ({...x, i: Math.round((new Date(`${x.data}T12:00`) - dia0) / 864e5)}));
	const tots = [...preus.filter(Boolean), ...compres.map((x) => x.preu), p.preu_mitja];
	const marge = (Math.max(...tots) - Math.min(...tots)) * 0.16 || 1;
	const min = Math.min(...tots) - marge;
	const max = Math.max(...tots) + marge;
	const x = (i) => (i / Math.max(1, n - 1)) * 100;
	const y = (v) => ((v - min) / (max - min)) * 100;
	const dec = p.preu_mitja < 1000 ? 2 : 0;
	const pts = preus.map((v, i) => (v ? `${(x(i) * 10).toFixed(1)},${(300 - y(v) * 3).toFixed(1)}` : null)).filter(Boolean);
	const primer = preus.findIndex(Boolean);
	const ambText = compres.length <= 5; // amb una compra cada mes, els textos es taparien: els punts sols, i el detall a la llista
	ultim = {preu: {preus, data, compres, dec}, amagat};
	const ara = preus.at(-1);
	return `<div class="iv-graf iv-preu" data-iv-graf role="img" aria-label="El preu ${p.id === 'btc' ? 'del Bitcoin' : `de l’${esc(p.nom)}`} des del ${diaMes(p.corba.des_de)}, amb ${compres.length} compres marcades. De mitjana, ${xifra(p.preu_mitja, dec)}; ara, ${xifra(ara, dec)}">
		<svg viewBox="0 0 1000 300" preserveAspectRatio="none" aria-hidden="true"><polygon class="iv-${esc(p.id)}" points="${x(primer) * 10},300 ${pts.join(' ')} 1000,300"/><polyline class="iv-${esc(p.id)}" points="${pts.join(' ')}" vector-effect="non-scaling-stroke"/></svg>
		<span class="iv-mitja" style="bottom:${y(p.preu_mitja)}%"><small>El teu preu mitjà, ${xifra(p.preu_mitja, dec)}</small></span>
		${compres.map((k, j) => `<span class="iv-punt iv-${esc(p.id)}" style="left:${x(k.i)}%;bottom:${y(k.preu)}%" data-costat="${x(k.i) > 78 ? 'esquerra' : x(k.i) < 12 ? 'dreta' : ''}">${ambText ? `<b>${amagat ? `Compra ${j + 1}` : xifra(k.import)}</b>` : ''}</span>`).join('')}
		<span class="iv-agulla" hidden></span><div class="iv-llegir" hidden></div>
	</div>
	<div class="iv-eix" aria-hidden="true"><span>${diaMes(p.corba.des_de)}</span><span>${diaMes(data(Math.round((n - 1) / 2)))}</span><span>avui</span></div>
	<p class="iv-clau"><span><i class="iv-${esc(p.id)}"></i>El preu</span><span><i class="iv-punt-clau iv-${esc(p.id)}"></i>Quan hi vas posar diners</span><span><i class="iv-posat"></i>El teu preu mitjà, ${xifra(p.preu_mitja, dec)}</span></p>
	${llistaCompres(p, compres, ara, dec, amagat)}`;
}

function llistaCompres(p, compres, ara, dec, amagat) {
	const fila = (k) => {
		const v = (ara / k.preu - 1) * 100;
		return `<li><span>${diaMes(k.data)}${k.on ? `<small>${esc(k.on)}</small>` : ''}</span><b>${amagat ? '•••• €' : xifra(k.import)}</b><span>a ${xifra(k.preu, dec)}</span><em class="${v > 0 ? 'puja' : 'baixa'}">${pct(v)}</em></li>`;
	};
	const ordre = [...compres].reverse();
	const regal = p.compres.filter((k) => k.regal).reduce((t, k) => t + k.import, 0);
	const total = `<li class="iv-total"><span>${compres.length === 1 ? 'Una compra' : `Les ${compres.length} juntes`}</span><b>${amagat ? '•••• €' : xifra(p.posat)}</b><span>a ${xifra(p.preu_mitja, dec)} de mitjana</span><em class="${to(p.guany)}">${pct(p.pct)}</em></li>`;
	return `<ul class="iv-llista">${ordre.slice(0, 5).map(fila).join('')}${total}</ul>
	${ordre.length > 5 ? `<details><summary>Les ${ordre.length - 5} d’abans</summary><ul class="iv-llista">${ordre.slice(5).map(fila).join('')}</ul></details>` : ''}
	${regal ? `<p class="iv-nota">El total també compta ${amagat ? 'el' : `${xifra(regal, 2)} de`} Saveback de la targeta.</p>` : ''}`;
}

function posicio(p, amagat) {
	const e = (v, dec) => (amagat ? '•••• €' : xifra(v, dec));
	const dif = p.preu_ara && p.preu_mitja ? (p.preu_ara / p.preu_mitja - 1) * 100 : null;
	return `<article class="iv-pos">
		<header><i class="iv-${esc(p.id)}"></i><h3>${esc(p.nom)}</h3><small>${p.pes} % del total</small></header>
		<p class="iv-val"><strong>${e(p.valor)}</strong><b class="${to(p.guany)}">${amagat ? pct(p.pct) : `${signe(p.guany)} <small>${pct(p.pct)}</small>`}</b></p>
		<dl>
			<div><dt>Hi has posat</dt><dd>${e(p.posat)}</dd></div>
			<div><dt>Aquesta setmana</dt><dd class="${to(p.setmana)}">${amagat ? '••••' : signe(p.setmana)}</dd></div>
			<div><dt>Preu de compra, de mitjana</dt><dd>${xifra(p.preu_mitja, p.preu_mitja < 1000 ? 2 : 0)}</dd></div>
			<div><dt>Preu d’ara</dt><dd>${p.preu_ara ? xifra(p.preu_ara, p.preu_ara < 1000 ? 2 : 0) : 'sense preu'}${dif != null ? ` <small>${pct(dif)}</small>` : ''}</dd></div>
		</dl>
		<button type="button" class="iv-veure" data-iv-quina="${esc(p.id)}" data-iv-dalt>Veure les compres al gràfic</button>
	</article>`;
}

// les notícies que toquen el que té, com a molt tres: primer les noves i les més importants
export const noticiesMeves = (targetes, c) => {
	const meus = new Set(c.posicions.map((p) => p.id));
	const pes = (t) => (t.punts ?? 0) + (['mercat', 'cripto'].includes(t.tema) ? 5 : 0);
	return (targetes ?? []).filter((t) => t.toca?.some((x) => meus.has(x.actiu))).sort((a, b) => pes(b) - pes(a)).slice(0, 3);
};
const EFECTE = {bo: 'a favor', dolent: 'en contra', depen: 'pot anar cap als dos costats'};
function noticia(t, c, foto) {
	const x = t.toca.find((q) => c.posicions.some((p) => p.id === q.actiu));
	const src = foto(t);
	return `<button type="button" class="iv-not" data-iv-noticia="${esc(t.id)}">
		<span class="iv-foto">${src ? `<img src="${esc(src)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}</span>
		<b>${esc(t.titol)}</b><small><i class="iv-${esc(x.actiu)}"></i>${esc(c.posicions.find((p) => p.id === x.actiu).nom)}, ${EFECTE[x.efecte] ?? EFECTE.depen}</small></button>`;
}

// tot el cos. d: els seus diners (eines.els_meus_diners); quina: 'tot' o l'id d'una posició; foto: t => url
export function cosInversions({d, targetes, quina = 'tot', amagat = false, foto = (t) => t.imatge}) {
	const c = d.cartera;
	const q = c.posicions.some((p) => p.id === quina) ? quina : 'tot';
	const ns = noticiesMeves(targetes, c);
	const pla = d.inversions.map((i) => i).sort((a, b) => a.proxima.localeCompare(b.proxima))[0];
	const e = (v) => (amagat ? '•••• €' : xifra(v));
	const tries = [['tot', 'Tot'], ...c.posicions.map((p) => [p.id, p.nom])];
	return `<div class="iv">
	<section class="sc iv-gran">
		<header><h2>${q === 'tot' ? 'Com han anat' : `Les teves compres ${q === 'btc' ? 'de Bitcoin' : `de l’${esc(c.posicions.find((p) => p.id === q).nom)}`}`}</h2>${tries.length > 2 ? `<div class="s-seg" role="group" aria-label="Què es mira">${tries.map(([id, nom]) => `<button type="button" data-iv-quina="${esc(id)}" class="${q === id ? 'triat' : ''}" aria-pressed="${q === id}">${esc(nom)}</button>`).join('')}</div>` : ''}</header>
		${q === 'tot' || !c.posicions.find((p) => p.id === q)?.corba ? grafic(c, q, amagat) : graficPreu(c, c.posicions.find((p) => p.id === q), amagat)}
	</section>
	<div class="iv-posicions">${c.posicions.map((p) => `<section class="sc">${posicio(p, amagat)}</section>`).join('')}</div>
	${ns.length ? `<section class="sc"><header><h2>Què les mou</h2></header><div class="iv-noticies">${ns.map((t) => noticia(t, c, foto)).join('')}</div></section>` : ''}
	<section class="sc iv-peu"><dl>
		<div><dt>Al compte, sense invertir</dt><dd>${e(d.compte.saldo_ara)}</dd></div>
		<div><dt>Tot plegat</dt><dd>${e(d.total)}</dd></div>
		${pla ? `<div><dt>Pròxima compra del pla</dt><dd>${diaMes(pla.proxima)}${amagat ? '' : `, ${xifra(pla.import)}`}</dd></div>` : ''}
	</dl></section>
	</div>`;
}

// passar pel gràfic (o tocar-lo): el que valia aquell dia. Un sol oient per a tota la pàgina, que el mòbil la torna a pintar sovint
const amagaAgulla = () => document.querySelectorAll('.iv-agulla, .iv-llegir').forEach((x) => (x.hidden = true));
const posa = (g, on, html) => {
	const agulla = g.querySelector('.iv-agulla');
	const llegir = g.querySelector('.iv-llegir');
	agulla.style.left = llegir.style.left = `${on * 100}%`;
	llegir.dataset.costat = on > 0.5 ? 'esquerra' : 'dreta';
	llegir.innerHTML = html;
	agulla.hidden = llegir.hidden = false;
};
if (typeof document !== 'undefined') {
	const mirar = (ev) => {
		const g = ev.target.closest?.('[data-iv-graf]');
		if (!g || !ultim) return amagaAgulla();
		const r = g.getBoundingClientRect();
		const t = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width));
		if (ultim.preu) {
			const {preus, data, compres, dec} = ultim.preu;
			const i = Math.round(t * (preus.length - 1));
			if (!preus[i]) return amagaAgulla();
			const k = compres.filter((x) => Math.abs(x.i - i) <= 1);
			return posa(g, i / Math.max(1, preus.length - 1), `<b>${diaMes(k[0]?.data ?? data(i))}</b><span>Preu<em>${xifra(preus[i], dec)}</em></span>${k.map((x) => `<span>Hi vas posar<em>${ultim.amagat ? '•••• €' : xifra(x.import)}</em></span><span>a<em>${xifra(x.preu, dec)}</em></span>`).join('')}`);
		}
		const {c, ps, comenca, amagat} = ultim;
		const i = Math.round(comenca + t * (c.dates.length - 1 - comenca));
		const on = (i - comenca) / Math.max(1, c.dates.length - 1 - comenca);
		const valor = ps.reduce((s, p) => s + p.valors[i], 0);
		const posat = ps.reduce((s, p) => s + p.posats[i], 0);
		const guany = valor - posat;
		posa(g, on, `<b>${diaMes(c.dates[i])}</b>${amagat ? '' : [...ps].reverse().filter((p) => p.posats[i] > 0).map((p) => `<span><i class="iv-${esc(p.id)}"></i>${esc(p.nom)}<em>${xifra(p.valors[i])}</em></span>`).join('')}<span class="iv-suma">${guany >= 0 ? 'Guanyaves' : 'Perdies'}<em class="${to(guany)}">${amagat ? pct(posat ? (valor / posat - 1) * 100 : 0) : xifra(Math.abs(guany))}</em></span>`);
	};
	document.addEventListener('pointermove', mirar, {passive: true});
	document.addEventListener('pointerdown', mirar, {passive: true});
}
