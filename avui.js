// Què importa avui: mira tot el que Reshi ja sap (calendari, extractes, càrrecs que venen, preus, torn de nit, notícies...) i en
// treu una llista ordenada. La primera és la frase gran de l'inici; les altres, les de sota. Aquí no s'inventa res: si no hi
// ha res que demani atenció, ho diu. El fan servir l'ordinador (Inici.tsx) i el mòbil (app.js).
//
// Cada cosa: {id, pes, titol, detall, va: ['app', 'mercat'] o null, quan?: Date, diners?: true (té una xifra seva: s'amaga amb l'ull)}

export const DIES = ['diumenge', 'dilluns', 'dimarts', 'dimecres', 'dijous', 'divendres', 'dissabte'];
export const DIES_CURTS = ['dg.', 'dl.', 'dt.', 'dc.', 'dj.', 'dv.', 'ds.'];
export const MESOS = ['gener', 'febrer', 'març', 'abril', 'maig', 'juny', 'juliol', 'agost', 'setembre', 'octubre', 'novembre', 'desembre'];
const MESOS_CURTS = ['gen.', 'febr.', 'març', 'abr.', 'maig', 'juny', 'jul.', 'ag.', 'set.', 'oct.', 'nov.', 'des.'];

// l'hora d'ara; per provar altres hores del dia: localStorage 'reshi-ara' = "2026-12-24T07:30"
export const ara = () => {
	try {
		const prova = localStorage.getItem('reshi-ara');
		if (prova) return new Date(prova);
	} catch {
		// sense localStorage: l'hora de debò
	}
	return new Date();
};
export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const migdia = (s) => new Date(`${s.slice(0, 10)}T12:00`);
export const diesEntre = (a, b) => Math.round((migdia(a) - migdia(b)) / 864e5);
export const deMes = (m) => (/^[aeiou]/.test(MESOS[m]) ? `d’${MESOS[m]}` : `de ${MESOS[m]}`);
export const dataLlarga = (d) => `${DIES[d.getDay()]}, ${d.getDate()} ${deMes(d.getMonth())}`;
export const salutacio = (d) => (d.getHours() < 6 || d.getHours() >= 21 ? 'Bona nit' : d.getHours() < 14 ? 'Bon dia' : d.getHours() >= 19 ? 'Bon vespre' : 'Bona tarda');
export const quanEs = (s, d = ara()) => {
	const f = diesEntre(s, iso(d));
	const x = migdia(s);
	return f === 0 ? 'Avui' : f === 1 ? 'Demà' : f === -1 ? 'Ahir' : f > 1 && f < 7 ? DIES[x.getDay()][0].toUpperCase() + DIES[x.getDay()].slice(1) : `${DIES_CURTS[x.getDay()]} ${x.getDate()} ${MESOS_CURTS[x.getMonth()]}`;
};
export const hhmm = (d) => `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
// "d'aquí a 1 h 20 min"
export const falta = (quan, d = ara()) => {
	const m = Math.round((quan - d) / 6e4);
	if (m < 1) return 'Ara mateix';
	if (m < 60) return `D’aquí a ${m} min`;
	const h = Math.floor(m / 60);
	return h < 6 && m % 60 ? `D’aquí a ${h} h ${m % 60} min` : `D’aquí a ${Math.round(m / 60)} h`;
};
const euros = (x, dec = 2) => `${x.toLocaleString('ca-ES', {minimumFractionDigits: dec, maximumFractionDigits: dec})} €`;
const pct = (x) => `${x > 0 ? '+' : x < 0 ? '−' : ''}${Math.abs(x).toLocaleString('ca-ES', {maximumFractionDigits: 1})} %`;
const curt = (t) => t.split(/[(,:;]/)[0].trim();
const aLes = (d) => (d.getHours() === 1 || d.getHours() === 13 ? (d.getHours() === 1 ? 'a la 1' : 'a les 13') : `a les ${d.getHours()}`) + `:${String(d.getMinutes()).padStart(2, '0')}`;

// un esdeveniment de tot el dia s'acaba el dia abans de la seva "fi" (Google la posa un dia més tard)
export const passat = (e, d = ara()) => (e.tot_el_dia ? diesEntre(e.fi, iso(d)) <= 0 : new Date(e.fi) < d);

export const queImporta = ({calendari, despeses, carrecs, coses, edicio, mercat, nit, tinc = [], instagram, falla = [], d = ara()}) => {
	const avui = iso(d);
	const fora = [];
	const posa = (id, pes, titol, detall, va, mes = {}) => fora.push({id, pes, titol, detall, va, ...mes});

	for (const e of calendari?.esdeveniments ?? []) {
		if (passat(e, d)) continue;
		const f = diesEntre(e.inici, avui);
		const lloc = e.lloc ? `, a ${e.lloc.split(',')[0]}` : '';
		if (e.tot_el_dia) {
			if (f <= 0) posa(`cal-${e.id}`, 86, e.titol, diesEntre(e.fi, avui) > 1 ? `Fins ${quanEs(iso(new Date(migdia(e.fi) - 864e5)), d).toLowerCase()}` : `Avui, tot el dia${lloc}`, null, {quan: migdia(e.inici)});
			else if (f === 1) posa(`cal-${e.id}`, 66, `${e.titol}, demà`, `Tot el dia${lloc}`, null, {quan: migdia(e.inici)});
			continue;
		}
		const q = new Date(e.inici);
		if (q <= d) posa(`cal-${e.id}`, 99, `Ara, ${e.titol}`, `Fins a les ${hhmm(new Date(e.fi))}${lloc}`, null, {quan: q});
		else if (f === 0) posa(`cal-${e.id}`, 98 - (q - d) / 36e5, `${e.titol} ${aLes(q)}`, falta(q, d) + lloc, null, {quan: q});
		else if (f === 1) posa(`cal-${e.id}`, 66 - q.getHours() / 100, `${e.titol}, demà ${aLes(q)}`, lloc ? lloc.slice(2)[0].toUpperCase() + lloc.slice(3) : 'Demà', null, {quan: q});
	}
	// el que falla a Reshi (ho mira el servidor de casa, salut_reshi.py): una sola línia, i només si hi ha algun problema
	if (falla.length) posa('falla', 64, falla[0].titol, falla.length > 1 ? `${falla[0].detall} I ${falla.length - 1 === 1 ? 'una cosa' : `${falla.length - 1} coses`} més.` : falla[0].detall, null);
	// el torn de nit: dimarts, l'ordinador ha de quedar encès; i els informes nous
	const estat = nit?.estat?.estat;
	if (estat === 'treballant') posa('nit', 78, 'El torn de nit està treballant', nit.estat.feina_actual ?? 'No apaguis l’ordinador', ['app', 'torn-nit']);
	else if (d.getDay() === 2 && d.getHours() < 20 && nit?.pendents?.length) posa('nit', 82, 'Avui, deixa l’ordinador encès', 'El torn de nit comença a les 20:00', ['app', 'torn-nit']);
	const fa2 = iso(new Date(d - 2 * 864e5));
	const informes = (nit?.informes ?? []).filter((i) => i.dia >= fa2);
	if (informes.length) posa('informes', 48, informes.length === 1 ? 'Un informe nou per llegir' : `${informes.length} informes nous per llegir`, informes.slice(0, 3).map((i) => i.titol[0].toUpperCase() + i.titol.slice(1)).join(', '), ['app', 'torn-nit']);

	if (despeses?.falten?.length) posa('extractes', d.getDate() <= 10 ? 72 : 52, 'Toca baixar l’extracte del banc', `${despeses.falten.join(' i ')}, ${MESOS[Number(despeses.mes_que_toca.slice(5, 7)) - 1]}`, ['app', 'despeses']);
	for (const c of carrecs?.propers ?? []) {
		const f = diesEntre(c.proper, avui);
		if (f >= 0 && f <= 2) posa(`carrec-${c.nom}`, 50 - f, `${f === 0 ? 'Avui' : f === 1 ? 'Demà' : 'Demà passat'} et cobren ${c.nom}`, `Uns ${euros(c.import)}, com cada mes`, ['app', 'despeses'], {diners: true});
		if (c.puja && diesEntre(c.ultim, avui) > -40) posa(`puja-${c.nom}`, 46, `${c.nom} ha pujat de preu`, `De ${euros(c.abans)} a ${euros(c.import)} al mes`, ['app', 'despeses'], {diners: true});
	}
	// el que ha baixat de preu de la llista
	const rebaixes = (coses?.coses ?? []).filter((c) => c.estat !== 'comprada' && c.preu != null && c.preu_ara != null && c.preu_ara < c.preu - 0.005);
	if (rebaixes.length) posa('rebaixa', 58, `Ha baixat de preu: ${curt(rebaixes[0].nom)}`, `Ara ${euros(rebaixes[0].preu_ara)}, abans ${euros(rebaixes[0].preu)}`, ['app', 'llista']);
	// un moviment fort del que ell té (o del que mou el que té)
	const fort = (mercat?.moviments ?? []).filter((x) => tinc.includes(x.id) && diesEntre(x.data, avui) >= -1).sort((a, b) => b.data.localeCompare(a.data) || Math.abs(b.pct) - Math.abs(a.pct))[0];
	if (fort) posa('mercat', 60, `${fort.nom} ${pct(fort.pct)} ${quanEs(fort.data, d).toLowerCase()}`, 'Un moviment més fort del normal', ['app', 'mercat']);

	const publica = (instagram?.posts ?? []).filter((p) => p.quan && p.estat !== 'publicat' && new Date(p.quan) >= d && diesEntre(p.quan, avui) <= 1)[0];
	if (publica) posa('insta', 44, `${quanEs(publica.quan, d)} es publica «${publica.titol}»`, `A l’Instagram del Real Tiesada ${aLes(new Date(publica.quan))}`, ['app', 'instagram']);

	const noves = (edicio?.targetes ?? []).filter((t) => !t.vista);
	// el que passa avui segons les notícies; si el text diu l'hora i ja ha passat, ja no importa
	const HORA = /\s*\((?:a les )?(\d{1,2})[:.](\d{2})\s*h?\)/;
	const agenda = (edicio?.agenda ?? []).filter((a) => a.data === avui).map((a) => ({text: a.text.replace(HORA, ''), h: a.text.match(HORA)})).find((a) => !a.h || +a.h[1] * 60 + +a.h[2] + 60 > d.getHours() * 60 + d.getMinutes());
	if (agenda) posa('agenda', 45, agenda.text, `Avui${agenda.h ? ` a les ${agenda.h[1]}:${agenda.h[2]}` : ''}, segons les notícies`, ['app', 'noticies']);
	if (noves.length) {
		const t = [...noves].sort((x, y) => (y.actualitzada ?? y.nova ?? '').localeCompare(x.actualitzada ?? x.nova ?? '') || y.punts - x.punts)[0];
		posa('noticies', 42, noves.length === 1 ? 'Una notícia per llegir' : `${noves.length} notícies per llegir`, t.titol, ['app', 'noticies']);
	}
	fora.sort((a, b) => b.pes - a.pes);
	return fora;
};

// quan no hi ha res: una frase tranquil·la i certa
export const fraseTranquilla = (d = ara()) => (d.getHours() >= 21 || d.getHours() < 6 ? 'Res més per avui.' : 'Avui no hi ha res que t’esperi.');
