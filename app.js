// Reshi al mòbil: les Notícies, el Mercat i la Vitrina. Sense llibreries: dades.json té l'edició pública, el mercat de
// la setmana (preus, anàlisi, la cartera de prova i les apostes) i la vitrina; privat.json, xifrat, el "per què
// t'importa" de cada notícia, les notes dels projectes i l'activitat (passos i gimnàs). El codi es posa un cop i el mòbil
// el recorda. Els passos arriben amb una drecera d'iOS que obre aquesta web amb #passos=8420&dia=2026-11-02 (i el
// gimnàs, amb #gimnas=1): es desen aquí i van a Reshi per la bústia.
import * as A from './avui.js';
import {colorDe, colorVariacio, compresDe, compresSobre, fetsDe, marquesSobre, perActiu, squarify} from './grafics.js';
import {capGastos, cosGastos} from './gastos.js';
import {capInversions, cosInversions, noticiesMeves} from './inversions.js';
import {cosHtml, cosNoticia, resalta, fotoDe} from './noticia.js';
import {capcalera, esc, icona, posarLaLlum, quiet} from './pantalla.js';
import {iconaPlena} from './ples.js';
import {area, corbaInversions, roda} from './portada.js';

const TEMES = {
	espai: {nom: 'Espai', icona: 'coet'},
	medicina: {nom: 'Medicina i salut', icona: 'cor'},
	ciencia: {nom: 'Ciència', icona: 'atom'},
	crear: {nom: 'Per crear', icona: 'vareta'},
	reus: {nom: 'Reus i Catalunya', icona: 'ciutat'},
	politica: {nom: 'Política', icona: 'politica'},
	mercat: {nom: 'Mercat', icona: 'mercat'},
	cripto: {nom: 'Cripto', icona: 'cripto'},
	conflictes: {nom: 'Món', icona: 'conflictes'},
	tecnologia: {nom: 'Tecnologia', icona: 'tecnologia'},
	ia: {nom: 'IA i coses boges', icona: 'tecnologia'},
	gadgets: {nom: 'Gadgets', icona: 'mobil'},
	jocs: {nom: 'Jocs', icona: 'jocs'},
	ofertes: {nom: 'Ofertes', icona: 'ofertes'},
	eina: {nom: 'Eina de la setmana', icona: 'eina'},
};
// les seccions (30/11/2026): les mateixes que a l'ordinador (interficie/src/Seccions.tsx), amb el seu color i dibuix
const FILTRES = [
	{id: 'totes', nom: 'Totes', temes: null, icona: 'noticies', color: '#d6b36a'},
	{id: 'ia', nom: 'IA', temes: ['ia'], icona: 'espurna', color: '#b9a3ff'},
	{id: 'espai', nom: 'Espai', temes: ['espai'], icona: 'coet', color: '#8ab4ff'},
	{id: 'medicina', nom: 'Medicina', temes: ['medicina'], icona: 'cor', color: '#fb7185'},
	{id: 'ciencia', nom: 'Ciència', temes: ['ciencia'], icona: 'atom', color: '#67e8f9'},
	{id: 'reus', nom: 'Reus i Catalunya', temes: ['reus'], icona: 'ciutat', color: '#f472b6'},
	{id: 'economia', nom: 'Economia', temes: ['mercat', 'cripto'], icona: 'mercat', color: '#4ade80'},
	{id: 'crear', nom: 'Per crear', temes: ['crear', 'eina'], icona: 'vareta', color: '#f0a35e'},
	{id: 'tecnologia', nom: 'Tecnologia', temes: ['tecnologia', 'gadgets'], icona: 'tecnologia', color: '#d6b36a'},
	{id: 'politica', nom: 'Política', temes: ['politica'], icona: 'politica', color: '#7aa2f7'},
	{id: 'mon', nom: 'Món', temes: ['conflictes'], icona: 'conflictes', color: '#f0716a'},
	{id: 'jocs', nom: 'Jocs', temes: ['jocs', 'ofertes'], icona: 'jocs', color: '#c792ea'},
];
const PLACA = {fet: 'Acabat', 'en curs': 'En marxa', aturat: 'Per acabar', idea: 'Idea'};
const DIES = ['diumenge', 'dilluns', 'dimarts', 'dimecres', 'dijous', 'divendres', 'dissabte'];
const DIES_CURTS = ['dg.', 'dl.', 'dt.', 'dc.', 'dj.', 'dv.', 'ds.'];
const MESOS = ['gen.', 'febr.', 'març', 'abr.', 'maig', 'juny', 'jul.', 'ag.', 'set.', 'oct.', 'nov.', 'des.'];
const MESOS_LLARGS = ['de gener', 'de febrer', 'de març', 'd’abril', 'de maig', 'de juny', 'de juliol', 'd’agost', 'de setembre', 'd’octubre', 'de novembre', 'de desembre'];

const dia = (s) => new Date(`${s}T12:00:00`);
const dataLlarga = (s) => `${DIES[dia(s).getDay()]}, ${dia(s).getDate()} ${MESOS_LLARGS[dia(s).getMonth()]}`;
const dataCurta = (s) => `${DIES_CURTS[dia(s).getDay()]} ${dia(s).getDate()} ${MESOS[dia(s).getMonth()]}`;
// el que el mòbil recorda (sempre amb try: hi ha navegadors que no deixen)
const guardat = {
	llegir(k, def) {
		try {
			return JSON.parse(localStorage.getItem(k)) ?? def;
		} catch {
			return def;
		}
	},
	posar(k, v) {
		try {
			localStorage.setItem(k, JSON.stringify(v));
		} catch {}
	},
};

// el mode clar o fosc (el botó del sol): es posa a <html data-mode> (index.html ja el posa abans de pintar) i el mòbil el recorda
const modeClar = () => document.documentElement.dataset.mode === 'clar';
const posarMode = (m) => {
	document.documentElement.dataset.mode = m;
	guardat.posar('reshi-mode', m);
};
posarMode(guardat.llegir('reshi-mode', 'fosc'));

const estat = {
	dades: null,
	vista: 'avui', // la pestanya oberta: avui, activitat, noticies, mercat o vitrina
	mesAct: 0, // a l'Activitat, el mes dels quadrets (0 = aquest, -1 = el passat...)
	filtre: 'totes',
	filtreToca: null, // al Mercat: només les notícies que toquen això (msci, btc...)
	personal: null,
	privat: null,
	vots: guardat.llegir('reshi-vots', {}),
	votsReshi: {}, // els que ja té Reshi (del privat.json): no cal tornar-los a enviar
	vistesReshi: new Set(), // les llegides que ja té Reshi
	notes: guardat.llegir('reshi-notes', []), // les notes per a Reshi que encara no han arribat
	bustia: '', // com ha anat l'últim enviament
	lector: null,
	error: null,
	vistes: new Set(guardat.llegir('reshi-vistes', [])), // les que ja ha llegit (aquí o a l'ordinador)
	projecte: null, // el projecte de la vitrina obert
	lectorIds: null, // quan el lector s'obre des del Mercat: les notícies de mercat, en aquest ordre
	llegidesAbans: new Set(), // les llegides quan es va pintar la llista: l'ordre es fa amb aquestes perquè res salti mentre llegeix
	activitat: guardat.llegir('reshi-activitat', []), // els passos i el gimnàs que encara no han arribat a Reshi
	activitatReshi: null, // el que ja té Reshi (del privat.json): dies, objectius i partits
	desat: null, // l'avís de dalt quan una drecera acaba de desar alguna cosa
	cosesReshi: null, // la llista que té Reshi (del privat.json)
	perBotiga: guardat.llegir('reshi-per-botiga', false) === true, // la Llista agrupada per botigues en lloc de per projectes
	vistaMercat: 'setmana', // la part del Mercat oberta: setmana, diners, futur o dins
	filtreLlista: 'tot', // tot, meu, regals o l'id d'un projecte
	carta: false, // la carta de regals oberta
	mesDespeses: null, // el mes que es mira a les despeses (per defecte, l'últim sencer)
	amagat: guardat.llegir('reshi-amagar-diners', false) === true || guardat.llegir('reshi-amagar-diners', 0) === 1, // amagar les xifres dels diners reals
	simActiu: null, // l'actiu triat al simulador "Si ho vengués a…"
	simPreu: null, // el preu escrit al simulador
};
const desarVistes = () => guardat.posar('reshi-vistes', [...estat.vistes]);
const llegir = (id) => {
	if (estat.vistes.has(id)) return;
	estat.vistes.add(id);
	desarVistes();
	enviarAviat();
};
const refreshLlegides = () => (estat.llegidesAbans = new Set(estat.vistes));
// el que surt del privat.json: el "per què t'importa", les notes dels projectes i les llegides a l'ordinador
const aplicar = (obert) => {
	estat.personal = obert?.noticies ?? obert;
	estat.idees = obert?.idees ?? null; // les idees que ja té Reshi
	estat.fotosInici = obert?.fotos_inici ?? null; // les fotos de la portada on surt gent o casa seva
	estat.projectes = obert?.projectes ?? null; // la nota de cada projecte de la vitrina (què ha fet, què falta)
	estat.diners = obert?.diners ?? null; // els seus diners de debò
	estat.resum = obert?.avui ?? null; // el que cal per dir què importa avui: extractes que falten, ritme del mes i torn de nit
	estat.despeses = obert?.despeses ?? null; // on se'n van els diners cada mes (despeses.py)
	estat.calendari = obert?.calendari ?? null; // els pròxims dies del Google Calendar (només lectura)
	for (const id of obert?.vistes ?? []) estat.vistes.add(id); // les que ja va llegir a l'ordinador
	// els vots que ja té Reshi: es marquen aquí també (i una votada és una llegida)
	estat.votsReshi = obert?.vots ?? {};
	estat.vistesReshi = new Set(obert?.vistes ?? []);
	for (const [id, v] of Object.entries(estat.votsReshi)) {
		if (!(id in estat.vots)) estat.vots[id] = v;
		estat.vistes.add(id);
	}
	for (const [id, v] of Object.entries(estat.vots)) if (v) estat.vistes.add(id);
	guardat.posar('reshi-vots', estat.vots);
	// les notes que Reshi ja té surten de la cua
	const rebudes = new Set(obert?.rebudes ?? []);
	estat.notes = estat.notes.filter((n) => !rebudes.has(n.id));
	guardat.posar('reshi-notes', estat.notes);
	// i els passos i el gimnàs que Reshi ja té, també
	estat.activitatReshi = obert?.activitat ?? null;
	const jaHi = estat.activitatReshi?.dies ?? {};
	estat.activitat = estat.activitat.filter(
		(a) =>
			(a.passos != null && jaHi[a.dia]?.passos !== a.passos) ||
			(a.gimnas != null && !!jaHi[a.dia]?.gimnas !== a.gimnas) ||
			(a.pantalla && Object.entries(a.pantalla).some(([k, v]) => (jaHi[a.dia]?.pantalla?.[k] ?? -1) < v)),
	);
	guardat.posar('reshi-activitat', estat.activitat);
	// la llista de coses (es fa sola a Reshi amb les llistes dels projectes)
	estat.cosesReshi = obert?.coses ?? null;
	desarVistes();
	enviarAviat(0);
	refreshLlegides();
};

// --- la part personal: PBKDF2 + AES-GCM, igual que web_mobil.py ---
const deB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const normalitzat = (c) => c.toUpperCase().replace(/[^A-Z0-9]/g, '');
async function obrir(codi) {
	const p = estat.privat;
	const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(normalitzat(codi)), 'PBKDF2', false, ['deriveKey']);
	const clau = await crypto.subtle.deriveKey({name: 'PBKDF2', salt: deB64(p.sal), iterations: p.iteracions, hash: 'SHA-256'}, base, {name: 'AES-GCM', length: 256}, false, ['decrypt']);
	const clar = await crypto.subtle.decrypt({name: 'AES-GCM', iv: deB64(p.iv)}, clau, deB64(p.dades));
	return JSON.parse(new TextDecoder().decode(clar));
}

// les de mercat i cripto viuen al Mercat, al costat dels preus; a Notícies, la resta
const TEMES_MERCAT = ['mercat', 'cripto'];
const meves = () => estat.dades.edicio.targetes.filter((t) => !TEMES_MERCAT.includes(t.tema));
// a Economia sí que hi surten les de mercat i cripto
const deFiltre = (f) => (f.id === 'economia' ? estat.dades.edicio.targetes : meves()).filter((t) => !f.temes || f.temes.includes(t.tema));
const targetesVisibles = () => deFiltre(FILTRES.find((f) => f.id === estat.filtre) ?? FILTRES[0]).sort(ordre);

// el que passa el lector: les de Notícies o, si s'ha obert des del Mercat, les de mercat
const llistaLector = () => (estat.lectorIds ? estat.lectorIds.map((id) => estat.dades.edicio.targetes.find((t) => t.id === id)).filter(Boolean) : targetesVisibles());
// les ja llegides al final; les urgents d'entre setmana ("nova") primer, les més noves davant; després, per importància
const ordre = (a, b) =>
	Number(estat.llegidesAbans.has(clau(a))) - Number(estat.llegidesAbans.has(clau(b))) ||
	(b.actualitzada ?? b.nova ?? '').localeCompare(a.actualitzada ?? a.nova ?? '') ||
	b.punts - a.punts;
const noves = () => meves().filter((t) => !estat.vistes.has(clau(t))).length;
// "2026-10-26 08:35" -> "avui a les 08:35", "ahir a les...", "dilluns a les..."
const quan = (s) => {
	const d = new Date(s.replace(' ', 'T'));
	const dies = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 86400000);
	return `${dies === 0 ? 'avui' : dies === 1 ? 'ahir' : DIES[d.getDay()]} a les ${s.slice(11, 16)}`;
};

const foto = (t, classe) =>
	fotoDe(t)
		? `<span class="${classe}" data-tema="${t.tema}"><img src="${esc(fotoDe(t))}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">${icona(TEMES[t.tema].icona, 28)}</span>`
		: `<span class="${classe}" data-tema="${t.tema}">${icona(TEMES[t.tema].icona, 28)}</span>`;

// la xifra que resumeix la notícia: grossa, en daurat
const xifra = (t, classe = 'xifra') => (t.xifra ? `<span class="${classe}"><b>${esc(t.xifra.valor)}</b><span>${esc(t.xifra.que)}</span></span>` : '');

// a què toca cada notícia: pastilla verda (bo per a qui ho té), vermella (dolent) o grisa (depèn)
const NOMS_TOCA = {msci: 'MSCI World', btc: 'Bitcoin', eth: 'Ethereum', compte: 'El teu compte', casa: 'La casa', butxaca: 'La butxaca'};
const FLETXA = {bo: '↗', dolent: '↘', depen: '⇄'};
const pastilla = (x, {petit = false, senseNom = false} = {}) =>
	`<span class="pastilla-toca ${x.efecte}"><i>${FLETXA[x.efecte]}</i>${senseNom ? '' : `<b>${esc(NOMS_TOCA[x.actiu])}</b>`}${petit ? '' : `<span>${esc(x.que)}</span>`}</span>`;
const toques = (t) => (t.toca?.length ? `<span class="toques">${t.toca.map((x) => pastilla(x, {petit: true})).join('')}</span>` : '');
const etiqueta = (tema, nova, actualitzada, vista = false) =>
	`<span class="etiqueta" data-tema="${tema}">${icona(TEMES[tema].icona, 12)} ${TEMES[tema].nom}${
		vista ? (actualitzada || nova ? `<em class="nou vist">${esc(dataCurta(actualitzada || nova))}</em>` : '') : actualitzada ? `<em class="nou actualitzada">Actualitzada · ${esc(dataCurta(actualitzada))}</em>` : nova ? `<em class="nou">Nou · ${esc(dataCurta(nova))}</em>` : ''
	}</span>`;
// el que es desa com a llegit: l'id, o l'id i la data de l'última actualització (així una actualitzada torna a ser nova)
const clau = (t) => t.clau ?? t.id;
const abans = (t) => (t.titol_abans ? `<small class="abans">Abans: ${esc(t.titol_abans)}</small>` : '');
// les actualitzacions (amb les **paraules clau** ressaltades); a les notícies amb el format nou (mobil/noticia.js) es diuen "Última hora"
const haPassat = (t, nou = false) =>
	t.actualitzacions?.length
		? `<section class="ha-passat"><h3>${nou ? 'Última hora' : 'Què ha passat'}</h3>${[...t.actualitzacions]
				.reverse()
				.map((a) => `<div><b>${esc(dataCurta(a.data))} · ${esc(a.titol)}</b>${(Array.isArray(a.text) ? a.text : [a.text]).map((x) => `<p>${resalta(x)}</p>`).join('')}</div>`)
				.join('')}</section>`
		: '';

const formCodi = (titol, text) => `<form class="cadenat" id="form-codi">
		<span class="cadenat-icona">${icona('cadenat', 18)}</span>
		<label for="codi"><b>${titol}</b><span>${text}</span></label>
		<div class="cadenat-fila">
			<input id="codi" name="codi" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX" maxlength="12">
			<button type="submit">Obrir</button>
		</div>
		${estat.error ? `<p class="cadenat-error">${esc(estat.error)}</p>` : ''}
	</form>`;

function vistaNoticies() {
	const e = estat.dades.edicio;
	const f = FILTRES.find((x) => x.id === estat.filtre) ?? FILTRES[0];
	const llista = targetesVisibles();
	const pendents = llista.filter((t) => !estat.llegidesAbans.has(clau(t)));
	const [primera, ...resta] = pendents;
	const llegides = llista.filter((t) => estat.llegidesAbans.has(clau(t)));
	const n = noves();
	const agenda = e.agenda.filter((a) => a.data >= avui()).slice(0, 5);
	const proper = f.temes ? e.agenda.filter((a) => a.data >= avui() && f.temes.includes(a.tema)).sort((a, b) => a.data.localeCompare(b.data))[0] : null;
	const perLlegir = llista.filter((t) => !estat.vistes.has(clau(t))).length;
	const seccions = FILTRES.filter((x) => x.temes && deFiltre(x).length).sort((a, b) => deFiltre(b).length - deFiltre(a).length);
	const fila = (t, i) => `<li><button type="button" class="fila ${estat.vots[t.id] === -1 ? 'sobra' : ''} ${estat.vistes.has(clau(t)) ? 'vista' : ''}" data-obrir="${i}">
		<span class="fila-text">${etiqueta(t.tema, t.nova, t.actualitzada, estat.vistes.has(clau(t)))}<b>${esc(t.titol)}</b>${xifra(t)}</span>
		${foto(t, 'fila-foto')}
	</button></li>`;
	const frase = f.temes
		? [perLlegir ? `${perLlegir} per llegir` : 'Totes llegides', proper ? `${quanEs(proper.data)}, ${proper.text}` : ''].filter(Boolean).join('. ')
		: `Actualitzat ${quan(e.actualitzat ?? `${e.data} 08:00`)}`;
	return `${cap({
		nom: 'Notícies',
		titol: f.temes ? f.nom : n ? (n === 1 ? 'Una notícia per llegir' : `${n} notícies per llegir`) : 'Ja ho has llegit tot',
		frase,
		perfil: {
			tipus: 'barres',
			que: 'Quantes notícies hi ha de cada tema',
			punts: seccions.map((x) => ({v: deFiltre(x).length, valor: deFiltre(x).length, nota: x.nom, icona: x.icona, triat: x.id === f.id, dades: `data-filtre="${x.id === f.id ? 'totes' : x.id}"`})),
		},
	})}
	${f.temes ? `<button type="button" class="act-mes-boto" data-filtre="totes">${icona('enrere', 16)} Totes les notícies</button>` : `<button type="button" class="intro" data-intro aria-expanded="false">${esc(e.intro)}</button>`}
	${estat.personal ? '' : formCodi('La part que va per tu', 'Posa el codi i cada notícia et dirà per què t’importa. El mòbil el recordarà.')}
	${
		primera
			? `<button type="button" class="portada" data-obrir="0">
		${foto(primera, 'portada-foto')}
		<span class="portada-text">${etiqueta(primera.tema, primera.nova, primera.actualitzada)}<h2>${esc(primera.titol)}</h2>${abans(primera)}<span class="portada-frase">${esc(primera.frase)}</span>${xifra(primera)}</span>
	</button>`
			: ''
	}
	${resta.length ? `<ul class="llista">${resta.map((t, i) => fila(t, i + 1)).join('')}</ul>` : ''}
	${n && !f.temes ? `<button type="button" class="act-mes-boto" data-llegir-totes>${icona('fet', 16)} Marcar-les totes com a llegides</button>` : ''}
	${
		!f.temes && e.targetes.length - meves().length
			? `<button type="button" class="act-mes-boto" data-vista="mercat" data-part="setmana">${icona('mercat', 16)} ${e.targetes.length - meves().length} notícies de mercat, al Mercat</button>`
			: ''
	}
	${agenda.length && !f.temes ? seccio('Pròximament', `<ol class="dates">${agenda.map((a) => filaData(a.data, a.text)).join('')}</ol>`) : ''}
	${llegides.length ? seccio('Ja llegides', `<ul class="llista ${pendents.length ? '' : 'tot-llegit'}">${llegides.map((t, i) => fila(t, pendents.length + i)).join('')}</ul>`, llegides.length) : ''}`;
}

// --- la bústia: els vots, les llegides i les notes arriben sols a Reshi (bustia.py), xifrats amb el codi, per ntfy.sh
// (un servei de missatges sense comptes). ntfy.sh els guarda 12 hores: el que Reshi encara no té es torna a enviar si fa
// més d'11 hores que es va enviar.
const NTFY = 'https://ntfy.sh/';
const TORNAR = 11 * 3600 * 1000;
const enviats = guardat.llegir('reshi-enviats', {}); // "v:id:vot", "l:id", "n:id", "a:id", "c:id:quan" -> quan es va enviar
const fresc = (k) => Date.now() - (enviats[k] ?? 0) < TORNAR;
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b)));
let bustia = null;
async function obrirBustia() {
	const codi = guardat.llegir('reshi-codi', null);
	if (!codi || !estat.personal) return null;
	if (bustia?.codi === codi) return bustia;
	const c = normalitzat(codi);
	const tema = `reshi-${hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`reshi-bustia:${c}`))).slice(0, 32)}`;
	const sal = crypto.getRandomValues(new Uint8Array(16));
	const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(c), 'PBKDF2', false, ['deriveKey']);
	const iteracions = estat.privat?.iteracions ?? 250000;
	const clau = await crypto.subtle.deriveKey({name: 'PBKDF2', salt: sal, iterations: iteracions, hash: 'SHA-256'}, base, {name: 'AES-GCM', length: 256}, false, ['encrypt']);
	return (bustia = {codi, tema, sal: b64(sal), clau});
}
// el que Reshi encara no té i no s'ha enviat fa poc
function perEnviar() {
	const vots = {};
	for (const [id, v] of Object.entries(estat.vots)) if ((estat.votsReshi[id] ?? 0) !== v && !fresc(`v:${id}:${v}`)) vots[id] = v;
	const vistes = [...estat.vistes].filter((id) => !estat.vistesReshi.has(id) && !fresc(`l:${id}`)).slice(0, 80);
	const notes = estat.notes.filter((n) => !fresc(`n:${n.id}`));
	const activitat = estat.activitat.filter((a) => !fresc(`a:${a.id}`));
	return {vots, vistes, notes, activitat};
}
let enviant = false;
async function enviar() {
	if (['localhost', '127.0.0.1'].includes(location.hostname)) return; // una còpia de prova no envia mai res
	const p = perEnviar();
	if (enviant || (!Object.keys(p.vots).length && !p.vistes.length && !p.notes.length && !p.activitat.length)) return;
	const b = await obrirBustia().catch(() => null);
	if (!b) return;
	enviant = true;
	try {
		const iv = crypto.getRandomValues(new Uint8Array(12));
		const xifrat = await crypto.subtle.encrypt({name: 'AES-GCM', iv}, b.clau, new TextEncoder().encode(JSON.stringify(p)));
		const r = await fetch(NTFY + b.tema, {method: 'POST', body: JSON.stringify({sal: b.sal, iv: b64(iv), dades: b64(xifrat)})});
		if (!r.ok) throw new Error(r.status);
		const ara = Date.now();
		for (const [id, v] of Object.entries(p.vots)) enviats[`v:${id}:${v}`] = ara;
		for (const id of p.vistes) enviats[`l:${id}`] = ara;
		for (const n of p.notes) enviats[`n:${n.id}`] = ara;
		for (const a of p.activitat) enviats[`a:${a.id}`] = ara;
		for (const [k, t] of Object.entries(enviats)) if (ara - t > 3 * 86400000) delete enviats[k];
		guardat.posar('reshi-enviats', enviats);
		estat.bustia = p.notes.length ? 'Enviat a Reshi.' : '';
		if (p.activitat.length && estat.desat) estat.desat.enviat = true;
	} catch {
		estat.bustia = 'No s’ha pogut enviar: ho tornaré a provar quan tinguis connexió.';
	} finally {
		enviant = false;
	}
	const caixa = document.getElementById('bustia-estat');
	if (caixa) caixa.textContent = estat.bustia;
	const avis = document.getElementById('desat');
	if (avis) avis.outerHTML = avisDesat();
}
let rellotge = null;
const enviarAviat = (ms = 2000) => {
	clearTimeout(rellotge);
	rellotge = setTimeout(enviar, ms);
};
document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && enviar());
window.addEventListener('online', () => enviarAviat(0));

// --- Activitat: els passos de cada dia i el gimnàs (el mateix que la pàgina Activitat de Reshi, en petit) ---
const OBJECTIUS = {passos: 10000, gimnas: 2, pantalla: 60};
// De moment, el gimnàs i el temps de pantalla van amagats: sense rellotge, l'Arnau no els vol apuntar des del mòbil. Les
// dreceres i les dades hi són igual; per tornar-los a ensenyar, posa-ho a true.
const AMB_GIMNAS = false;
// i, de moment, tota l'Activitat amagada (la pestanya i el bloc de l'Avui). Els passos que envien les dreceres es continuen
// desant; per tornar-la a ensenyar, posa-ho a true.
const AMB_ACTIVITAT = false;
// les idees (la caixa d'apuntar-ne i la vista) i les etiquetes d'estat de la vitrina no es mostren: no és per ensenyar (ESTIL.md)
const AMB_IDEES = false;
const AMB_PANTALLA = false;
const diaDe = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const avui = () => diaDe(A.ara());
const mil = (x) => Math.round(x).toLocaleString('ca-ES');
// el que escriu la drecera: "8420", "8420.6", "8420,6" o "8.420" (depèn de l'idioma de l'iPhone)
const llegirPassos = (t) => {
	const s = String(t ?? '').replace(/\s/g, '');
	const n = /^\d{1,3}([.,]\d{3})+$/.test(s) ? Number(s.replace(/[.,]/g, '')) : Number(s.replace(',', '.'));
	return s && Number.isFinite(n) && n >= 0 && n <= 200000 ? Math.round(n) : null;
};
// un apunt nou: el del mateix dia que encara no ha arribat es junta amb aquest (el nou mana) i es torna a enviar
function apuntar(a) {
	const abans = estat.activitat.find((x) => x.dia === a.dia);
	estat.activitat = [...estat.activitat.filter((x) => x.dia !== a.dia), {...abans, ...a, id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`}];
	guardat.posar('reshi-activitat', estat.activitat);
	enviarAviat(0);
}
// el temps de pantalla: el registre que escriuen les automatitzacions de l'iPhone, una línia per cada cop que s'obre o es
// tanca una app ("xarxes obre 2026-11-02 21:05:33"). Es junta cada obrir amb el tancar que ve després i surten els minuts
// de cada dia a les xarxes i als jocs. Una sessió de més de 4 hores és que s'ha perdut un tancar: no compta.
const PANTALLA = ['xarxes', 'jocs'];
function minutsPantalla(registre) {
	const fets = String(registre ?? '')
		.split(/[\r\n]+/)
		// la data, com "2026-11-02 21:05:33" o en ISO 8601 ("2026-11-02T21:05:33+01:00"): es pren l'hora tal com és
		.map((l) => l.trim().match(/^(xarxes|jocs)\s+(obre|tanca)\s+(\d{4}-\d\d-\d\d)[T\s](\d\d:\d\d(?::\d\d)?)/))
		.filter(Boolean)
		.map(([, cat, que, d, h]) => ({cat, que, t: new Date(`${d}T${h}`)}))
		.filter((x) => !Number.isNaN(x.t.getTime()))
		.sort((a, b) => a.t - b.t);
	const obert = {};
	const dies = {};
	for (const f of fets) {
		if (f.que === 'obre') {
			obert[f.cat] ??= f.t;
		} else if (obert[f.cat]) {
			const min = (f.t - obert[f.cat]) / 60000;
			if (min > 0 && min < 240) {
				const d = diaDe(obert[f.cat]);
				dies[d] = {xarxes: 0, jocs: 0, ...dies[d]};
				dies[d][f.cat] += min;
			}
			delete obert[f.cat];
		}
	}
	for (const d of Object.values(dies)) for (const k of PANTALLA) d[k] = Math.round(d[k]);
	return dies;
}
const temps = (min) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ''}`);

// les dreceres: #passos=8420&dia=2026-11-02 (i &pantalla=<el registre>), #gimnas=1&dia=2026-11-02 o #historial=<un dia
// per línia>. Es desa, s'esborra de l'adreça i es diu
function delFragment() {
	const p = new URLSearchParams(location.hash.slice(1));
	if (!p.has('passos') && !p.has('gimnas') && !p.has('pantalla') && !p.has('historial')) return;
	history.replaceState(null, '', location.pathname + location.search);
	// l'historial de passos (una drecera d'un sol cop): una línia per dia, "2026-10-03 8420"
	if (p.has('historial')) {
		let n = 0;
		for (const l of p.get('historial').split(/[\r\n]+/)) {
			const [d, x] = l.trim().split(/\s+/);
			const passos = llegirPassos(x);
			if (/^20\d\d-\d\d-\d\d$/.test(d ?? '') && passos != null) {
				apuntar({dia: d, passos});
				n++;
			}
		}
		estat.desat = {text: n ? `Desat: els passos de ${n} ${n === 1 ? 'dia' : 'dies'}` : 'L’historial no portava cap dia', enviat: false};
		if (!p.has('passos') && !p.has('gimnas') && !p.has('pantalla')) return;
	}
	const dia = /^20\d\d-\d\d-\d\d$/.test(p.get('dia') ?? '') ? p.get('dia') : avui();
	const a = {dia};
	const passos = p.has('passos') ? llegirPassos(p.get('passos')) : null;
	if (passos != null) a.passos = passos;
	if (p.has('gimnas')) a.gimnas = p.get('gimnas') !== '0';
	const pantalla = minutsPantalla(p.get('pantalla'));
	for (const [d, minuts] of Object.entries(pantalla)) {
		if (d === dia) a.pantalla = minuts;
		else apuntar({dia: d, pantalla: minuts});
	}
	if (a.passos == null && a.gimnas == null && !a.pantalla && !Object.keys(pantalla).length) return;
	if (a.passos != null || a.gimnas != null || a.pantalla) apuntar(a);
	const delDia = pantalla[dia];
	const que = [
		a.passos != null ? `${mil(a.passos)} passos` : '',
		a.gimnas ? 'gimnàs fet' : a.gimnas === false ? 'gimnàs tret' : '',
		delDia ? `${temps(delDia.xarxes + delDia.jocs)} de pantalla` : '',
	]
		.filter(Boolean)
		.join(' i ');
	estat.desat = {text: `Desat: ${que || 'temps de pantalla'}${a.dia === avui() ? '' : ` (${dataCurta(a.dia)})`}`, enviat: false};
}
window.addEventListener('hashchange', () => {
	delFragment();
	pintar();
});
const avisDesat = () =>
	estat.desat
		? `<p class="desat" id="desat" role="status">${icona('fet', 16)}<span><b>${esc(estat.desat.text)}</b><small>${
				estat.desat.enviat ? 'Ja és de camí a Reshi.' : guardat.llegir('reshi-codi', null) ? 'L’envio a Reshi…' : 'Posa el codi a sota perquè arribi a Reshi.'
			}</small></span></p>`
		: '';
// els dies (el que té Reshi i, a sobre, el que encara és aquí), els objectius i els partits
function dadesActivitat() {
	const r = estat.activitatReshi;
	const dies = structuredClone(r?.dies ?? {});
	for (const a of estat.activitat) dies[a.dia] = {...dies[a.dia], ...(a.passos != null && {passos: a.passos}), ...(a.gimnas != null && {gimnas: a.gimnas}), ...(a.pantalla && {pantalla: a.pantalla})};
	return {dies, objectius: {...OBJECTIUS, ...r?.objectius}, partits: new Set((r?.partits ?? []).map((x) => x.data))};
}
// el temps de pantalla de l'últim dia que n'hi ha (avui o ahir): xarxes i jocs, contra el límit
function pantallaFitxa(dies, limit) {
	const ara = new Date();
	const quin = [avui(), diaDe(new Date(ara.getFullYear(), ara.getMonth(), ara.getDate() - 1))].find((d) => dies[d]?.pantalla);
	if (!quin) return '';
	const {xarxes = 0, jocs = 0} = dies[quin].pantalla;
	const total = xarxes + jocs;
	const max = Math.max(limit, total);
	return `<div class="act-pantalla ${total > limit ? 'passat' : ''}">
		<span class="act-pantalla-cap"><small>Pantalla ${quin === avui() ? 'avui' : 'ahir'}</small><b>${temps(total)}</b><small>${total > limit ? `${temps(total - limit)} més del límit` : `límit ${temps(limit)}`}</small></span>
		<span class="act-pantalla-barra" role="img" aria-label="Xarxes ${temps(xarxes)}, jocs ${temps(jocs)}"><i class="xarxes" style="width:${(xarxes / max) * 100}%"></i><i class="jocs" style="width:${(jocs / max) * 100}%"></i><em style="left:${(limit / max) * 100}%"></em></span>
		<span class="act-pantalla-llegenda"><span><i class="xarxes"></i>Xarxes ${temps(xarxes)}</span><span><i class="jocs"></i>Jocs ${temps(jocs)}</span></span>
	</div>`;
}
// --- les pestanyes Avui i Activitat: el resum de l'Arnau i la seva activitat sencera ---
const sumarDies = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const dilluns = (d) => sumarDies(d, -((d.getDay() + 6) % 7));
const setmanaDe = (d) => [...Array(7)].map((_, i) => diaDe(sumarDies(dilluns(d), i)));
const ahir = () => diaDe(sumarDies(new Date(), -1));
// els passos que toca ensenyar: els d'avui si ja hi són; si no (la drecera va a les 23:00), els d'ahir
const passosRecents = (dies) => {
	const d = dies[avui()]?.passos != null ? avui() : ahir();
	return {d, quan: d === avui() ? 'Avui' : 'Ahir', passos: dies[d]?.passos};
};
const totalPantalla = (p) => (p ? (p.xarxes ?? 0) + (p.jocs ?? 0) : null);
const mitjana = (llista) => (llista.length ? llista.reduce((t, x) => t + x, 0) / llista.length : null);
const milers = (x) => `${(x / 1000).toLocaleString('ca-ES', {maximumFractionDigits: x >= 10000 ? 0 : 1})}k`;
// setmanes seguides complint l'objectiu de gimnàs; la d'ara, si encara no l'ha complert, no trenca la ratxa
function ratxaGimnas(dies, objectiu) {
	const primer = Object.keys(dies).sort()[0];
	if (!primer) return 0;
	let ratxa = 0;
	for (let d = dilluns(new Date()), ara = true; diaDe(sumarDies(d, 6)) >= primer; d = sumarDies(d, -7), ara = false) {
		if (setmanaDe(d).filter((x) => dies[x]?.gimnas).length >= objectiu) ratxa++;
		else if (!ara) break;
	}
	return ratxa;
}

// el cor de l'activitat: l'anell dels passos, el botó del gimnàs i el temps de pantalla
function activitatGran({dies, objectius}) {
	const {quan, passos} = passosRecents(dies);
	const pc = passos != null ? Math.min(1, passos / objectius.passos) : 0;
	const R = 52;
	const L = 2 * Math.PI * R;
	const gimnasAvui = !!dies[avui()]?.gimnas;
	return `<div class="act-cap gran">
			<div class="act-anell-gran">
				<svg class="act-anell" viewBox="0 0 120 120" role="img" aria-label="${Math.round(pc * 100)} % de l’objectiu"><circle cx="60" cy="60" r="${R}"/>${pc > 0 ? `<circle class="ple" cx="60" cy="60" r="${R}" stroke-dasharray="${(pc * L).toFixed(1)} ${L.toFixed(1)}"/>` : ''}</svg>
				<span><small>${quan}</small><b>${passos != null ? mil(passos) : '—'}</b><small>${passos != null ? `${Math.round(pc * 100)} % de ${mil(objectius.passos)}` : 'encara no han arribat'}</small></span>
			</div>
			${AMB_GIMNAS ? `<button type="button" class="act-gimnas gran" data-gimnas aria-pressed="${gimnasAvui}">${icona('pesa', 26)}<b>${gimnasAvui ? 'Gimnàs fet' : 'He anat al gimnàs'}</b><small>${gimnasAvui ? 'toca per treure-ho' : 'un toc i queda apuntat'}</small></button>` : ''}
		</div>
		${AMB_PANTALLA ? pantallaFitxa(dies, objectius.pantalla) : ''}`;
}
// la setmana en barres: passos (en daurat els dies de gimnàs, l'escut els partits)
function barresSetmana({dies, objectius, partits}, gran = false) {
	const setmana = setmanaDe(new Date());
	const max = Math.max(objectius.passos * 1.2, ...setmana.map((d) => dies[d]?.passos ?? 0));
	return `<ol class="act-setmana ${gran ? 'gran' : ''}">${setmana
		.map((d) => {
			const x = dies[d] ?? {};
			return `<li class="${x.gimnas ? 'gimnas' : ''} ${d === avui() ? 'avui' : ''} ${x.passos >= objectius.passos ? 'complert' : ''}">${gran ? `<b class="act-num">${x.passos != null ? milers(x.passos) : ''}</b>` : ''}<span class="act-barra">${gran ? `<em class="act-meta" style="bottom:${(objectius.passos / max) * 100}%"></em>` : ''}<i style="height:${x.passos ? Math.max(4, (x.passos / max) * 100) : 0}%"></i></span>
			<small>${DIES_CURTS[dia(d).getDay()].slice(0, 2)}</small>${partits.has(d) ? `<em class="act-partit" title="Partit del Real Tiesada">${icona('escut', 10)}</em>` : ''}</li>`;
		})
		.join('')}</ol>`;
}
// el temps de pantalla de la setmana: xarxes i jocs apilats, amb la ratlla del límit
function pantallaSetmana({dies, objectius}) {
	const setmana = setmanaDe(new Date());
	const limit = objectius.pantalla;
	const max = Math.max(limit * 1.3, ...setmana.map((d) => totalPantalla(dies[d]?.pantalla) ?? 0));
	const ara = mitjana(setmana.map((d) => totalPantalla(dies[d]?.pantalla)).filter((x) => x != null));
	const abans = mitjana(setmanaDe(sumarDies(new Date(), -7)).map((d) => totalPantalla(dies[d]?.pantalla)).filter((x) => x != null));
	if (ara == null && abans == null) return `<p class="act-peu">Encara no hi ha temps de pantalla: arribarà amb la drecera de la nit, quan les automatitzacions de les apps estiguin muntades.</p>`;
	return `<ol class="act-setmana gran pantalla">${setmana
		.map((d) => {
			const p = dies[d]?.pantalla;
			const t = totalPantalla(p);
			return `<li class="${d === avui() ? 'avui' : ''} ${t > limit ? 'passat' : ''}"><b class="act-num">${t != null ? (t >= 60 ? `${Math.floor(t / 60)}h${String(t % 60).padStart(2, '0')}` : `${t}′`) : ''}</b><span class="act-barra"><em class="act-meta" style="bottom:${(limit / max) * 100}%"></em><span class="act-pila" style="height:${t ? (t / max) * 100 : 0}%"><i class="jocs" style="flex-grow:${p?.jocs ?? 0}"></i><i class="xarxes" style="flex-grow:${p?.xarxes ?? 0}"></i></span></span><small>${DIES_CURTS[dia(d).getDay()].slice(0, 2)}</small></li>`;
		})
		.join('')}</ol>
		<p class="act-peu">${ara != null ? `<b>${temps(Math.round(ara))}</b> al dia de mitjana` : 'Aquesta setmana encara res'}${ara != null && abans != null ? ` · ${Math.abs(ara - abans) < 1 ? 'igual que' : `${temps(Math.round(Math.abs(ara - abans)))} ${ara < abans ? 'menys' : 'més'} que`} la setmana passada` : ''} · límit ${temps(limit)}</p>`;
}
// el mes en quadrets, com els de GitHub: més color, més passos; vora daurada, gimnàs; punt vermell, partit
const NOMS_MESOS = ['Gener', 'Febrer', 'Març', 'Abril', 'Maig', 'Juny', 'Juliol', 'Agost', 'Setembre', 'Octubre', 'Novembre', 'Desembre'];
function mesQuadrets({dies, objectius, partits}) {
	const ara = new Date();
	const primer = new Date(ara.getFullYear(), ara.getMonth() + estat.mesAct, 1);
	const n = new Date(primer.getFullYear(), primer.getMonth() + 1, 0).getDate();
	const delMes = [...Array(n)].map((_, i) => diaDe(new Date(primer.getFullYear(), primer.getMonth(), i + 1)));
	const nivell = (p) => (p == null ? 'n0' : p >= objectius.passos ? 'n4' : p >= objectius.passos * 0.75 ? 'n3' : p >= objectius.passos * 0.5 ? 'n2' : 'n1');
	const m = mitjana(delMes.map((d) => dies[d]?.passos).filter((x) => x != null));
	const gimnasos = delMes.filter((d) => dies[d]?.gimnas).length;
	return `<div class="act-mes-cap"><button type="button" class="rodo-petit" data-mes="-1" aria-label="Mes anterior">${icona('enrere', 16)}</button><b>${NOMS_MESOS[primer.getMonth()]}${primer.getFullYear() !== ara.getFullYear() ? ` ${primer.getFullYear()}` : ''}</b><button type="button" class="rodo-petit" data-mes="1" ${estat.mesAct >= 0 ? 'disabled' : ''} aria-label="Mes següent">${icona('endavant', 16)}</button></div>
		<div class="act-quadrets">${['dl', 'dt', 'dc', 'dj', 'dv', 'ds', 'dg'].map((x) => `<small>${x}</small>`).join('')}${'<span></span>'.repeat((primer.getDay() + 6) % 7)}${delMes
			.map((d) => `<span class="q ${nivell(dies[d]?.passos)} ${dies[d]?.gimnas ? 'gimnas' : ''} ${d === avui() ? 'avui' : ''} ${d > avui() ? 'futur' : ''}">${Number(d.slice(8))}${partits.has(d) ? '<i></i>' : ''}</span>`)
			.join('')}</div>
		<p class="act-peu">${m != null ? `<b>${mil(m)}</b> passos al dia de mitjana` : 'Aquest mes no hi ha passos'} ${AMB_GIMNAS ? ` · <b>${gimnasos}</b> ${gimnasos === 1 ? 'dia' : 'dies'} de gimnàs` : ''}</p>`;
}

// una fila de la llista curta de l'Avui: què és, una línia de detall i la xifra
const filaAvui = (vista, titol, detall, valor, dibuix) =>
	`<button type="button" class="s-fila" data-vista="${vista}">${iconaPlena(dibuix)}<span class="s-fila-text"><b>${esc(titol)}</b><small>${esc(detall)}</small></span>${valor != null ? `<span class="s-fila-valor">${esc(valor)}</span>` : ''}${icona('endavant', 15)}</button>`;

// el que té invertit de debò (amb el codi posat): quant val ara i quant hi guanya o hi perd
const xifraFina = (x) => `${x.toLocaleString('ca-ES', Math.abs(x) < 10000 ? {minimumFractionDigits: 2, maximumFractionDigits: 2} : {maximumFractionDigits: 0})} €`;
const signeFi = (x) => `${(Math.abs(x) < 0.005 ? 0 : x) >= 0 ? '+' : '−'}${xifraFina(Math.abs(x))}`;
function meuInvertit() {
	const inv = estat.diners?.inversions ?? [];
	const cripto = estat.diners?.cripto ?? [];
	const aportat = inv.reduce((t, i) => t + i.aportat, 0);
	if (!aportat && !cripto.length) return null;
	const valor = inv.reduce((t, i) => t + i.valor, 0) + cripto.reduce((t, c) => t + c.valor, 0);
	// a quin preu ho va comprar: el de la compra si només n'hi ha una, o el preu mitjà de totes
	const compres = inv.flatMap((i) => i.compres.filter((c) => !c.saveback));
	const parts = compres.reduce((t, c) => t + c.participacions, 0);
	const guany = inv.reduce((t, i) => t + i.valor - i.aportat - i.saveback, 0) + cripto.reduce((t, c) => t + c.guany, 0);
	return {valor, guany, comprat: parts ? aportat / parts : null, unaCompra: compres.length === 1};
}
function criptosAgrupades(d) {
	const acc = {};
	for (const c of d?.cripto ?? []) {
		const prev = acc[c.simbol];
		acc[c.simbol] = prev
			? {nom: c.nom, valor: prev.valor + c.valor, import: prev.import + c.import, guany: prev.guany + c.guany}
			: {nom: c.nom, valor: c.valor, import: c.import, guany: c.guany};
	}
	return Object.values(acc);
}
function dinersAvui(msci) {
	const d = estat.diners;
	if (!d) return msci ? `<button type="button" class="prt-p" data-vista="mercat"><small>MSCI World</small><strong class="prt-n">${pct(msci.canvis.setmana)}</strong><span class="prt-s">aquesta setmana</span>${msci.serie?.length > 1 ? area({linia: msci.serie, color: 'var(--g1)', que: 'El MSCI World, l’últim mes'}) : ''}</button>` : '';
	const meu = meuInvertit();
	const corba = corbaInversions(d, estat.dades.mercat);
	return `<button type="button" class="prt-p" data-vista="mercat" data-part="diners">
		<small>Els teus diners</small>
		<strong class="prt-n ${d.total >= 1e5 ? 'llarga' : ''}">${estat.amagat ? '•••• €' : xifraFina(d.total)}</strong>
		<span class="prt-s">${estat.amagat ? 'Amagats' : meu ? `<b class="${meu.guany < 0 ? 'baixa' : 'puja'}">${signeDiners(meu.guany)}</b> invertint` : 'Al compte'}</span>
		${corba ? `${area({linia: corba.valor, compara: corba.posat, color: 'var(--g1)', que: 'El que valen les inversions l’últim mes i, en puntejat, el que hi has posat'})}<span class="prt-peu">Puntejat, hi has posat</span>` : ''}
	</button>`;
}
// com va el mes: el que ha gastat dia a dia (línia) al costat del que és normal (puntejada); l'últim mes sencer si l'extracte és vell
function mesAvui() {
	const m = estat.despeses?.meus;
	if (!m || !Object.keys(m).length) return '';
	const r = estat.resum?.ritme;
	const nom = (mes) => { const n = A.MESOS[Number(mes.slice(5)) - 1]; return n[0].toUpperCase() + n.slice(1); };
	if (!r) return `<button type="button" class="prt-p" data-vista="despeses"><small>${nom(mesDespeses())}</small><strong class="prt-t">${estat.amagat ? 'Gastat •••' : `${eur(m[mesDespeses()].despesa)} gastats`}</strong></button>`;
	const gastat = r.ara.at(-1) ?? 0;
	const dif = r.normal ? gastat - r.normal[Math.min(r.ara.length, r.normal.length) - 1] : 0;
	const sentit = dif > 0 ? 'més' : 'menys';
	const titol = !r.normal ? (estat.amagat ? 'Gastat •••' : `${eur(gastat)} gastats`) : Math.abs(dif) < 15 ? 'Has gastat el de sempre' : estat.amagat ? `Has gastat ${sentit} del normal` : `${eur(Math.abs(dif))} ${sentit} del normal`;
	return `<button type="button" class="prt-p" data-vista="despeses"><small>${nom(r.mes)}${r.fins < r.dies ? `, fins al ${r.fins}` : ''}</small><strong class="prt-t">${titol}</strong>
		${area({linia: r.ara, compara: r.normal, total: r.dies, zero: true, color: 'var(--g2)', que: 'El que has gastat dia a dia i, en puntejat, el normal'})}
		${r.normal ? '<span class="prt-peu">Puntejat, el normal</span>' : ''}</button>`;
}
// el projecte que ha tocat fa menys, dels que tenen feina pendent. Els que tenen foto; la resta, el seu color
const FOTO_PROJECTE = {'lampara-mesita': 'projecte-lampara-mesita.jpg', firestick: 'projecte-firestick.webp', reshi: 'projecte-reshi.webp'};
const net = (t) => t.replace(/^\s*(?:[-*]\s*)?(?:\[[ x]\]\s*)?(?:\d+\.\s*)?/i, '').replace(/~~.*?~~/g, '').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/[`*]/g, '').replace(/\s+/g, ' ').trim();
function tocaAvui() {
	const p = estat.resum?.toca;
	if (!p) return '';
	const f = FOTO_PROJECTE[p.id];
	const icon = estat.dades.vitrina.find((x) => x.id === p.id)?.icona ?? 'espurna';
	return `<button type="button" class="prt-p prt-toca" data-projecte="${esc(p.id)}" ${estat.projectes?.[p.id] ? '' : 'disabled'} ${f ? `style="background-image:url(${f})"` : ''}>${f ? '' : `<i class="prt-logo">${icona(icon, 30)}</i>`}<span><small>El projecte que toca</small><b>${esc(p.titol)}</b><em>${esc(net(p.pendent))}</em></span></button>`;
}
const noticiesAvui = () => {
	const quatre = [...meves()].sort(ordre).filter((t) => fotoDe(t)).slice(0, 4);
	return quatre.length < 2 ? '' : `<div class="prt-noticies">${quatre.slice(0, quatre.length - (quatre.length % 2)).map((t) => `<button type="button" class="prt-p prt-noticia" data-noticia-avui="${t.id}">${foto(t, 'prt-foto-n')}<span>${esc(t.titol)}</span></button>`).join('')}</div>`;
};
// el quadradet de color: cada dia, un projecte seu. Les que comencen per «privat:» (gent i casa) venen xifrades a privat.json: sense el codi no hi són.
// En tocar-lo s'obre la nota del projecte, si el mòbil la té
const FOTOS_MEVES = [['ini-joc.jpg', 'El vostre joc', 'joc-recuperat'], ['privat:equip', 'La Real Tiesada', 'real-tiesada-app'], ['projecte-lampara-mesita.jpg', 'La làmpada', 'lampara-mesita'], ['ini-joc2.jpg', 'El vostre joc', 'joc-recuperat'], ['privat:pis', 'El pis de la Prim', ''], ['ini-copa.jpg', 'La copa', 'peces-3d']];
function portadaAvui({nom, titol, frase, boto}) {
	const fotos = FOTOS_MEVES.map(([f, ...x]) => [f.startsWith('privat:') ? estat.fotosInici?.[f.slice(7)] : f, ...x]).filter(([f]) => f);
	const dia = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
	const [src, que, id] = fotos[dia % fotos.length];
	return `<header class="ini">
		<div class="marca"><button type="button" class="marca-nom" data-vista="avui" aria-label="Reshi, a l’Avui"><img src="icona-192.png" alt=""><b>Reshi</b></button><span class="marca-dreta">${botonsMarca()}</span></div>
		<div class="ini-cos"><div class="ini-text"><p>${esc(nom)}</p><h1 class="${titol.length > 34 ? 'llarg' : ''}">${esc(titol)}</h1>${frase ? `<span>${esc(frase)}</span>` : ''}</div>
			<button type="button" class="ini-foto" aria-label="${esc(que)}" ${estat.projectes?.[id] ? `data-projecte="${id}"` : 'disabled'}><img src="${esc(src)}" alt=""></button></div>
		${boto}
	</header>`;
}

// el que val la pena saber ara: una frase, la notícia que més importa i el que ve (calendari, o l'agenda de les notícies)
// les seccions de cada pantalla: un títol i el que hi va, sense caixa
const seccio = (titol, cos, nota = '', classe = '') => `<section class="sc ${classe}"><h2>${esc(titol)}${nota !== '' ? ` <small>${esc(nota)}</small>` : ''}</h2>${cos}</section>`;
// una data amb el dia en gran
const filaData = (data, text, hora = '') => `<li class="${data === avui() ? 'avui' : ''}"><span class="dates-dia"><b>${dia(data).getDate()}</b><small>${data === avui() ? 'avui' : DIES_CURTS[dia(data).getDay()].slice(0, 2)}</small></span><span class="dates-que">${esc(text)}${hora ? `<small>${esc(hora)}</small>` : ''}</span></li>`;
const quanEs = (iso) => {
	const d = iso.slice(0, 10);
	const f = Math.round((dia(d).getTime() - dia(avui()).getTime()) / 864e5);
	return f === 0 ? 'Avui' : f === 1 ? 'Demà' : dataCurta(d);
};
function avuiDeDebo() {
	const e = estat.dades.edicio;
	const cal = estat.calendari?.disponible ? estat.calendari.esdeveniments : [];
	let properes = cal.filter((x) => !A.passat(x)).slice(0, 7).map((x) => ({data: x.inici.slice(0, 10) < avui() ? avui() : x.inici.slice(0, 10), text: x.titol, hora: x.tot_el_dia ? '' : x.inici.slice(11, 16)}));
	const meus = properes.length > 0; // si no té res al calendari, les dates de les notícies
	if (!meus) properes = e.agenda.filter((a) => a.data >= avui()).slice(0, 4).map((a) => ({data: a.data, text: a.text, hora: ''}));
	return {properes, meus};
}
// què importa ara mateix (avui.js, el mateix que a l'ordinador), amb el que el mòbil sap
function importa() {
	const d = estat.diners;
	const simbol = (c) => (c.simbol.toUpperCase().startsWith('BTC') ? 'btc' : c.simbol.toUpperCase().startsWith('ETH') ? 'eth' : c.simbol);
	const r = estat.resum;
	return A.queImporta({
		calendari: estat.calendari,
		despeses: r ? {falten: r.falten, mes_que_toca: r.mes_que_toca} : null,
		coses: estat.cosesReshi,
		edicio: {...estat.dades.edicio, targetes: meves().map((t) => ({...t, vista: estat.vistes.has(clau(t))}))},
		mercat: estat.dades.mercat,
		nit: r?.nit_pendents ? {pendents: Array(r.nit_pendents).fill(0)} : null,
		tinc: [...(d?.inversions ?? []).map((i) => i.id), ...(d?.cripto ?? []).map(simbol)],
	});
}
const DIBUIX_DE = {mercat: 'mercat', despeses: 'cartera', llista: 'llista', noticies: 'noticies', 'torn-nit': 'lluna'};
const VISTA_DE = {mercat: 'mercat', despeses: 'despeses', llista: 'llista', noticies: 'noticies'};
function vistaAvui() {
	const ara = A.ara();
	const nom = A.dataLlarga(ara);
	const saluda = `${A.salutacio(ara)}, Arnau`;
	const {properes, meus} = avuiDeDebo();
	const msci = estat.dades.mercat?.actius?.find((x) => x.id === 'msci');
	const [primer, ...altres] = importa();
	const vaA = (x) => VISTA_DE[x?.va?.[1]];
	const detall = (x) => (x.diners && estat.amagat ? 'Xifra amagada' : x.detall);
	const a = dadesActivitat();
	const gimnasos = setmanaDe(new Date()).filter((d) => a.dies[d]?.gimnas).length;
	const perComprar = dadesCoses().coses.filter((c) => c.estat !== 'comprada');
	const majuscula = (t) => t[0].toUpperCase() + t.slice(1);
	const jaSurt = primer?.id?.startsWith('cal-') ? primer.titol : '';
	const repetit = properes.findIndex((e) => jaSurt.includes(e.text)); // el pla que ja surt a la foto no es repeteix a sota
	if (repetit >= 0) properes.splice(repetit, 1);
	const tambe = altres.filter((x) => !/^(cal-|noticies$|agenda$)/.test(x.id ?? '')).slice(0, 3);
	const mes = estat.resum?.ritme?.mes ?? (estat.despeses?.meus ? mesDespeses() : null);
	const grafics = [dinersAvui(msci), mesAvui()].filter(Boolean);
	return `${portadaAvui({
		nom: majuscula(nom),
		titol: primer ? primer.titol : A.fraseTranquilla(ara),
		frase: primer ? detall(primer) : '',
		boto: vaA(primer) ? `<button type="button" class="prt-boto" data-vista="${vaA(primer)}">${vaA(primer) === 'noticies' ? 'Llegir' : 'Obrir'}</button>` : '',
	})}
	${estat.personal ? '' : formCodi('La teva part', `Posa el codi per veure ${AMB_ACTIVITAT ? 'els teus passos i ' : ''}els diners, el calendari i la llista. El mòbil el recordarà.`)}
	${tambe.length ? `<ul class="tambe">${tambe.map((x) => { const v = vaA(x); return `<li>${v ? `<button type="button" data-vista="${v}">` : '<div>'}${iconaPlena(DIBUIX_DE[x.va?.[1]] ?? 'calendari')}<span><b>${esc(x.titol)}</b><small>${esc(detall(x))}</small></span>${v ? '</button>' : '</div>'}</li>`; }).join('')}</ul>` : ''}
	${grafics.length ? `<div class="prt-costat ${grafics.length < 2 ? 'un' : ''}">${grafics.join('')}</div>` : ''}
	${properes.length ? seccio(meus ? 'El que ve' : 'Dates de les notícies', `<ol class="dates">${properes.slice(0, 3).map((e) => filaData(e.data, e.text, e.hora)).join('')}</ol>`) : ''}
	${mes ? roda(estat.despeses?.meus?.[mes]?.categories, mes, estat.amagat, eur) : ''}
	${!AMB_ACTIVITAT || !estat.personal ? '' : `<section class="activitat">${activitatGran(a)}${barresSetmana(a)}
		${AMB_GIMNAS ? `<p class="act-peu"><b>${gimnasos} de ${a.objectius.gimnas}</b> dies de gimnàs aquesta setmana</p>` : ''}
		<button type="button" class="act-mes-boto" data-vista="activitat">Tota l’activitat ${icona('endavant', 16)}</button>
	</section>`}
	${tocaAvui()}
	${noticiesAvui()}
	<div class="s-llista">
		${estat.personal ? filaAvui('llista', 'Per comprar', perComprar.slice(0, 3).map((c) => c.nom.split(/[(,]/)[0].trim()).join(', ') || 'Res per comprar', perComprar.length, 'llista') : ''}
		${filaAvui('vitrina', 'Vitrina', 'El que has fet', null, 'copa')}
	</div>
	${seccio('Les teves webs', `<div class="s-llista webs">
		<a class="s-fila" href="https://arnausentiscort.github.io/llar/" target="_blank" rel="noopener">${iconaPlena('casa')}<span class="s-fila-text"><b>Llar</b><small>La llista, el menú i el calendari de casa</small></span>${icona('fletxa', 16)}</a>
		<a class="s-fila" href="https://arnausentiscort.github.io/real-tiesada/" target="_blank" rel="noopener">${iconaPlena('escut')}<span class="s-fila-text"><b>Real Tiesada</b><small>Estadístiques i anàlisi de l’equip</small></span>${icona('fletxa', 16)}</a>
		<a class="s-fila" href="https://arnausentiscort.github.io/boletus/" target="_blank" rel="noopener">${iconaPlena('bolet')}<span class="s-fila-text"><b>Boletus</b><small>Quan anar a buscar bolets</small></span>${icona('fletxa', 16)}</a>
	</div>`)}
	${votsPerPassar()}`;
}

// Activitat sencera: avui, el gimnàs i la ratxa, la setmana de passos i de pantalla, i el mes en quadrets
function vistaActivitat() {
	const dalt = `${cap({nom: `Activitat`, titol: `La teva setmana`, frase: `${AMB_GIMNAS || AMB_PANTALLA ? 'Els passos arriben sols cada nit, el gimnàs amb un toc i el temps de pantalla de les xarxes i els jocs.' : 'Els passos arriben sols cada nit des de l’iPhone.'}`})}`;
	if (!estat.personal) return `${dalt}${formCodi('La teva activitat', 'Posa el codi per veure-la.')}`;
	const a = dadesActivitat();
	const gimnasos = setmanaDe(new Date()).filter((d) => a.dies[d]?.gimnas).length;
	const ratxa = ratxaGimnas(a.dies, a.objectius.gimnas);
	const connectat = arribat(a.dies, 'passos');
	return `${dalt}
	${connectat ? '' : `<button type="button" class="ip-entrada" data-vista="iphone">${icona('mobil', 20)}<span><b>Connecta l’iPhone</b><small>Encara no ha arribat cap dia de passos. Aquí tens com fer-ho, pas a pas.</small></span>${icona('endavant', 16)}</button>`}
	<section class="activitat">${activitatGran(a)}</section>
	${AMB_GIMNAS ? `<div class="resum-fitxes xifres">
		<div>${icona('pesa', 18)}<b>${gimnasos}/${a.objectius.gimnas}</b><small>Gimnàs aquesta setmana</small></div>
		<div>${icona('espurna', 18)}<b>${ratxa}</b><small>${ratxa === 1 ? 'Setmana de ratxa' : 'Setmanes de ratxa'}</small></div>
	</div>` : ''}
	<section class="activitat"><h2 class="etiqueta">${icona('peus', 12)} Passos d’aquesta setmana</h2>${barresSetmana(a, true)}<p class="act-peu">La ratlla és l’objectiu (${mil(a.objectius.passos)}).${AMB_GIMNAS ? ' En daurat, els dies de gimnàs;' : ''} L’escut, els partits del Real Tiesada.</p></section>
	${AMB_PANTALLA ? `<section class="activitat"><h2 class="etiqueta">${icona('mobil', 12)} Temps de pantalla</h2>${pantallaSetmana(a)}<p class="act-llegenda"><span><i class="xarxes"></i>Xarxes</span><span><i class="jocs"></i>Jocs</span></p></section>` : ''}
	<section class="activitat"><h2 class="etiqueta">${icona('calendari', 12)} El mes</h2>${mesQuadrets(a)}</section>
	${connectat ? `<button type="button" class="act-mes-boto" data-vista="iphone">${icona('mobil', 16)} Les dreceres de l’iPhone</button>` : ''}`;
}

// --- Connectar l'iPhone: la guia de les dreceres, per fer-la des del mateix mòbil. Cada pas diu si ja n'arriba res, i el
// que s'ha d'escriure es copia amb un toc. Les dreceres no porten la data: la web hi posa la d'avui.
const WEB = 'https://arnausentiscort.github.io/reshi-mobil/';
// l'últim dia que ha arribat una cosa (passos, gimnàs o pantalla), o null
const arribat = (dies, que) =>
	Object.keys(dies)
		.filter((d) => (que === 'passos' ? dies[d].passos != null : que === 'gimnas' ? dies[d].gimnas : dies[d].pantalla))
		.sort()
		.pop() ?? null;
const copiar = (text) => `<button type="button" class="ip-copiar" data-copiar="${esc(text)}"><code>${esc(text.trim())}</code><span>${icona('copiar', 14)} Copiar</span></button>`;
const accio = (nom, cerca) => `<b class="ip-accio">${esc(nom)}</b>${cerca ? ` <small class="ip-cerca">(busca «${esc(cerca)}»)</small>` : ''}`;
function pasIphone(n, titol, quan, fet, cos) {
	return `<details class="ip-pas ${fet ? 'fet' : ''}" ${fet ? '' : 'open'}>
		<summary><span class="ip-num">${fet ? icona('fet', 14) : n}</span><span><b>${titol}</b><small>${fet === true ? 'Fet' : fet ? `Funciona: l’últim, ${dataCurta(fet).toLowerCase()}` : quan}</small></span></summary>
		<div class="ip-cos">${cos}</div>
	</details>`;
}
function vistaIphone() {
	const dalt = `${cap({nom: `Activitat`, titol: `Connecta l’iPhone`, frase: `${AMB_GIMNAS || AMB_PANTALLA ? 'Tres dreceres i els passos, el gimnàs i el temps de pantalla arriben sols.' : 'Una drecera i els passos arriben sols cada nit.'} Es fan un sol cop, a l’app Dreceres, en aquest ordre. Cada pas es marca sol quan funciona.`})}`;
	if (!estat.personal) return `${dalt}${formCodi('Connecta l’iPhone', 'Posa el codi per començar.')}`;
	const {dies} = dadesActivitat();
	const app = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
	return `${dalt}
	${pasIphone(
		0,
		'El codi, també al Safari',
		'Un minut',
		!app,
		app
			? `<p>Les dreceres obren Reshi al <b>Safari</b>, i el Safari no veu el codi que has posat a la icona. Copia l’enllaç, obre’l al Safari, posa-hi el codi i ja el recordarà.</p>${copiar(WEB)}`
			: `<p>Ja ets al Safari i amb el codi posat: aquest pas ja està.</p>`,
	)}
	${!AMB_GIMNAS ? '' : pasIphone(
		1,
		'Gimnàs, amb un toc',
		'Dos minuts. Una drecera de dues accions.',
		arribat(dies, 'gimnas'),
		`<ol>
			<li>Obre l’app <b>Dreceres</b> i toca el <b>+</b> de dalt a la dreta.</li>
			<li>Afegeix l’acció ${accio('Text')} i enganxa-hi això:${copiar(`${WEB}#gimnas=1`)}</li>
			<li>A sota, l’acció ${accio('Obrir URLs', 'obrir URL')}.</li>
			<li>A dalt de tot, posa-li de nom <b>Gimnàs</b> i toca <b>Fet</b>.</li>
		</ol>
		<p class="ip-prova">${icona('fet', 14)} <b>Prova-la:</b> toca-la. S’obrirà Reshi i dirà «Desat: gimnàs fet». Si no hi has anat, el botó del gimnàs de l’activitat el treu.</p>
		<p class="ip-extra">Per tenir-la a mà: <b>Configuració → Accessibilitat → Tocar → Tocar el darrere → Doble toc → Gimnàs</b>. Dos copets a l’esquena del mòbil i fet.</p>`,
	)}
	${pasIphone(
		AMB_GIMNAS ? 2 : 1,
		'Passos, cada nit sols',
		'Cinc minuts. Una drecera i una automatització.',
		arribat(dies, 'passos'),
		`<p><b>La drecera.</b> A Dreceres, <b>+</b>, i posa-li de nom <b>Passos Reshi</b>. Les accions, en ordre:</p>
		<ol>
			<li>${accio('Buscar mostres de salut', 'salut')}: toca <i>Tipus</i> i tria <b>Passos</b>. La data ja diu «avui»: deixa-la.</li>
			<li>${accio('Calcular estadístiques', 'estadístiques')}: on diu <i>Mitjana</i>, tria <b>Suma</b>.</li>
			<li>${accio('Text')}: enganxa-hi això ${copiar(`${WEB}#passos=`)} i, just darrere, toca <b>Estadístiques</b> a la barra de sobre el teclat (és el número de passos).</li>
			<li>${accio('Obrir URLs', 'obrir URL')}.</li>
		</ol>
		<p class="ip-prova">${icona('fet', 14)} <b>Prova-la</b> amb el ▶ de baix. El primer cop demana permís per llegir Salut: <b>Permetre</b>. Ha de dir «Desat: … passos», els d’avui.</p>
		<p><b>Que vagi sola.</b> Pestanya <b>Automatització</b> → <b>+</b> → <b>Hora del dia</b>: <b>23:00</b>, <b>Cada dia</b> → <b>Executar immediatament</b> → tria <b>Passos Reshi</b>.</p>
		<p class="ip-extra">Si alguna nit no arriba, és que el mòbil estava bloquejat (llavors l’iPhone no deixa llegir Salut). Canvia l’automatització a <b>Executar després de confirmar</b>: a les 23:00 et sortirà un avís i amb un toc s’envia.</p>`,
	)}
	${!AMB_PANTALLA ? '' : pasIphone(
		AMB_GIMNAS ? 3 : 2,
		'Temps de pantalla (xarxes i jocs)',
		'Deu minuts. Quatre automatitzacions iguals i tres accions més a Passos Reshi.',
		arribat(dies, 'pantalla'),
		`<p>Apple no deixa llegir el Temps d’ús. Per això l’iPhone apuntarà ell mateix, en un fitxer, quan obres i tanques les apps que no aporten, i cada nit Passos Reshi l’envia amb els passos.</p>
		<p><b>Les quatre automatitzacions.</b> Pestanya <b>Automatització</b> → <b>+</b> → <b>App</b>. Fes-ne una per fila:</p>
		<table class="ip-taula"><thead><tr><th>Apps</th><th>Marca</th><th>El text</th></tr></thead><tbody>
			<tr><td>Instagram, TikTok, YouTube</td><td><b>S’obre</b></td><td>${copiar('xarxes obre ')}</td></tr>
			<tr><td>Instagram, TikTok, YouTube</td><td><b>Es tanca</b></td><td>${copiar('xarxes tanca ')}</td></tr>
			<tr><td>Els teus jocs</td><td><b>S’obre</b></td><td>${copiar('jocs obre ')}</td></tr>
			<tr><td>Els teus jocs</td><td><b>Es tanca</b></td><td>${copiar('jocs tanca ')}</td></tr>
		</tbody></table>
		<p>A cadascuna: <b>Executar immediatament</b> (i treu «Notificar») → <b>Nova drecera buida</b> → una sola acció, ${accio('Afegir al fitxer de text', 'afegir')}:</p>
		<ol>
			<li>On diu <i>Text</i>: enganxa el text de la fila i, darrere, la variable <b>Data actual</b>. Toca la variable → <i>Format de la data</i>: <b>ISO 8601</b>, i activa <b>Incloure l’hora</b>.</li>
			<li>On diu <i>Fitxer</i>: ${copiar('reshi-pantalla.txt')} (a la carpeta Dreceres, la que surt). Que estigui activat <b>Fer una línia nova</b>.</li>
		</ol>
		<p><b>A la drecera Passos Reshi.</b> Dues accions a dalt de tot (afegeix-les i arrossega-les amunt):</p>
		<ol>
			<li>${accio('Obtenir fitxer', 'obtenir fitxer')}: carpeta <b>Dreceres</b>, camí ${copiar('reshi-pantalla.txt')} i treu <b>Error si no es troba</b>.</li>
			<li>${accio('Codificar URL', 'codificar')}, del fitxer d’abans.</li>
		</ol>
		<p>Al <b>Text</b> de l’enllaç, al final de tot, enganxa ${copiar('&pantalla=')} i darrere la variable <b>Text codificat</b>.</p>
		<p>I al final de la drecera, perquè l’endemà comenci net: ${accio('Text')} amb només un espai i ${accio('Desar fitxer', 'desar')} a la carpeta Dreceres, camí <code>reshi-pantalla.txt</code>, amb <b>Substituir</b> activat i <b>Preguntar on desar</b> apagat.</p>
		<p class="ip-prova">${icona('fet', 14)} <b>Prova-ho:</b> obre Instagram un minut, tanca’l i toca el ▶ de Passos Reshi. Ha de dir «Desat: … passos i 1 min de pantalla».</p>`,
	)}
	<button type="button" class="act-mes-boto" data-vista="activitat">${icona('enrere', 16)} Tornar a l’activitat</button>`;
}

// --- La llista de coses: el que ha de comprar, per mirar-ho (la mateixa que a Reshi). Es fa sola amb la llista de compra de
// cada projecte (el seu COMPRAS.md) i la seva (dades/LLISTA.md); aquí no s'edita. Cada cosa porta la icona del que és i,
// si té enllaç, tota la fila l'obre.
const preuEur = (x) => `${x.toLocaleString('ca-ES', {minimumFractionDigits: x % 1 ? 2 : 0, maximumFractionDigits: 2})} €`;
const botiga = (url) => {
	try {
		return new URL(url).hostname.replace(/^www\./, '').split('.').slice(-2, -1)[0];
	} catch {
		return '';
	}
};
function dadesCoses() {
	const r = estat.cosesReshi;
	return {coses: r?.coses ?? [], projectes: r?.projectes ?? []};
}
// el color del grup de cada cosa: el del seu projecte, o el de "Per a mi" i "Regals" (els mateixos que a Reshi)
const colorCosa = (c) => colorDe(c.projecte ?? (c.regal ? 'regals' : 'meu'));
// la botiga d'una cosa: la que diu la llista; si hi ha una adreça, el nom de la web
const onEs = (c) => {
	const on = /^https?:/.test(c.on ?? '') ? botiga(c.on) : c.on || (c.enllac ? botiga(c.enllac) : '');
	return on ? on[0].toUpperCase() + on.slice(1) : '';
};
function filaCosa(c, ambProjecte) {
	const on = onEs(c);
	const cos = `<span class="ll-icona-cosa ${c.estat === 'comprada' ? 'feta' : ''}">${icona(`c-${c.icona ?? 'paquet'}`, 20)}${c.estat === 'comprada' ? `<i class="ll-fet">${icona('fet', 10)}</i>` : ''}</span>
		<span class="ll-text"><b>${esc(c.nom)}</b><small>${[
			on || (c.quantitat && c.quantitat !== '1') ? `<span class="ll-on">${esc([on, c.quantitat !== '1' ? c.quantitat : ''].filter(Boolean).join(', '))}</span>` : '',
			c.regal ? `<span class="ll-xip regal">${icona('regal', 11)} Regal</span>` : '',
			ambProjecte && c.projecte_nom ? `<span class="ll-xip">${esc(c.projecte_nom)}</span>` : '',
		].join('')}</small></span>
		<span class="ll-preu">${c.preu_ara != null && c.preu_ara !== c.preu ? `${c.preu != null ? `<s>${preuEur(c.preu)}</s>` : ''}<b class="${c.preu != null && c.preu_ara < c.preu ? 'baixa-preu' : ''}">${preuEur(c.preu_ara)}</b>` : c.preu != null ? preuEur(c.preu) : '<em>per mirar</em>'}</span>`;
	return `<li class="ll-cosa ${c.estat === 'comprada' ? 'comprada' : ''}" style="--c:${colorCosa(c)}">${
		c.enllac && /^https:\/\//.test(c.enllac) ? `<a href="${esc(c.enllac)}" target="_blank" rel="noopener">${cos}${icona('fletxa', 14)}</a>` : `<div tabindex="0">${cos}</div>`
	}</li>`;
}
function vistaLlista() {
	if (!estat.personal) return `${cap({nom: 'Llista', titol: 'Per comprar', frase: 'El que falta de cada projecte, els regals i el que és per a tu.'})}${formCodi('La teva llista', 'Posa el codi per veure-la.')}`;
	const {coses, projectes} = dadesCoses();
	const f = estat.filtreLlista;
	const dins = f === 'meu' ? coses.filter((c) => !c.projecte && !c.regal) : f === 'regals' ? coses.filter((c) => c.regal) : f !== 'tot' ? coses.filter((c) => c.projecte === f) : coses;
	const vull = dins.filter((c) => c.estat !== 'comprada');
	const comprades = dins.filter((c) => c.estat === 'comprada');
	const regals = coses.filter((c) => c.regal && c.estat !== 'comprada');
	const preuDe = (c) => c.preu_ara ?? c.preu ?? 0;
	const suma = (l) => l.reduce((t, c) => t + preuDe(c), 0);
	const rodo = (x) => eur(Math.round(x));
	const filtres = [
		['tot', 'Tot', coses.filter((c) => c.estat !== 'comprada').length],
		['meu', 'Per a mi', coses.filter((c) => !c.projecte && !c.regal && c.estat !== 'comprada').length],
		['regals', 'Regals', regals.length],
		...projectes.map((p) => [p.id, p.titol, coses.filter((c) => c.projecte === p.id && c.estat !== 'comprada').length]),
	].filter(([id, , n]) => n || id === 'tot' || id === f);
	// per botiga (què hi puc comprar ara que hi sóc) o per grups: a "Tot", per projecte; dins d'un projecte, les seccions de la seva llista
	const grups = new Map();
	for (const c of vull) {
		const k = estat.perBotiga ? onEs(c).split(/[(,;]/)[0].trim().replace(/\.(es|com)$/, '') || 'Sense botiga' : f === 'tot' ? c.projecte_nom ?? (c.regal ? 'Regals' : 'Per a mi') : c.grup ?? '';
		grups.set(k, [...(grups.get(k) ?? []), c]);
	}
	const ordenats = [...grups.entries()];
	if (estat.perBotiga) ordenats.sort((a, b) => (a[0] === 'Sense botiga') - (b[0] === 'Sense botiga') || b[1].length - a[1].length);
	const perPreu = vull.filter((c) => preuDe(c) > 0).sort((a, b) => preuDe(b) - preuDe(a));
	const nomCurt = (c) => c.nom.split(/[(,]/)[0].trim();
	const senseP = vull.filter((c) => !preuDe(c)).length;
	return `${cap({
		nom: 'Llista',
		titol: !vull.length ? 'No et falta res' : `${vull.length === 1 ? 'Una cosa' : `${vull.length} coses`}${suma(vull) ? `, ${rodo(suma(vull))}` : ''}`,
		frase: [suma(comprades) ? `Ja n’hi has gastat ${rodo(suma(comprades))}` : '', senseP ? `${senseP === 1 ? 'una encara no té' : `${senseP} encara no tenen`} preu` : ''].filter(Boolean).join('. ').replace(/\. ./, (x) => x.toUpperCase()),
		perfil: perPreu.length > 1 ? {tipus: 'barres', que: 'El preu de cada cosa, de més a menys', punts: perPreu.map((c, i) => ({v: preuDe(c), valor: preuEur(preuDe(c)), nota: nomCurt(c).length > 24 ? `${nomCurt(c).slice(0, 23).trim()}…` : nomCurt(c), triat: i === 0}))} : null,
	})}
	<div class="tria"><nav class="filtres" aria-label="Filtres de la llista">${filtres.map(([id, nom, n]) => `<button type="button" data-filtre-llista="${esc(id)}" aria-pressed="${f === id}">${esc(nom)} <small>${n}</small></button>`).join('')}</nav>
	${vull.length ? `<div class="s-seg" role="group" aria-label="Com s’agrupa"><button type="button" data-per-botiga="0" class="${estat.perBotiga ? '' : 'triat'}" aria-pressed="${!estat.perBotiga}">${f === 'tot' ? 'Per projecte' : 'Per grups'}</button><button type="button" data-per-botiga="1" class="${estat.perBotiga ? 'triat' : ''}" aria-pressed="${estat.perBotiga}">Per botiga</button></div>` : ''}</div>
	${vull.length ? ordenats.map(([nom, l]) => `<section class="sc ll-grup">${nom ? `<h2>${esc(nom)} <small>${l.length === 1 ? '1 cosa' : `${l.length} coses`}${suma(l) ? `, ${rodo(suma(l))}` : ''}</small></h2>` : ''}<ul class="ll-llista">${l.map((c) => filaCosa(c, estat.perBotiga)).join('')}</ul></section>`).join('') : '<p class="buit">Res per comprar aquí.</p>'}
	${regals.length ? `<button type="button" class="act-mes-boto" data-carta>${icona('regal', 16)} Carta de regals (${regals.length})</button>` : ''}
	${comprades.length ? `<details class="ll-comprades"><summary>${icona('fet', 16)} ${comprades.length} ${comprades.length === 1 ? 'comprada' : 'comprades'}</summary><ul class="ll-llista">${comprades.map((c) => filaCosa(c, true)).join('')}</ul></details>` : ''}`;
}
// la carta de regals: un full net, sense res de l'app, per fer-ne una captura
function vistaCarta() {
	const regals = dadesCoses().coses.filter((c) => c.regal && c.estat !== 'comprada');
	return `<div class="ll-carta" role="dialog" aria-modal="true" aria-label="Carta de regals">
		<button type="button" class="rodo" data-tancar-carta aria-label="Tancar">${icona('tancar', 18)}</button>
		<div class="ll-carta-paper">${icona('regal', 30)}<h1>La meva carta de regals</h1><p>Arnau</p>
			<ol>${regals.map((c) => `<li><b>${esc(c.nom)}</b>${c.preu != null ? `<span>${preuEur(c.preu)}</span>` : ''}${c.on ? `<small>${esc(c.on)}</small>` : ''}</li>`).join('')}</ol>
		</div>
	</div>`;
}
// les despeses en una pestanya pròpia (s'hi va des de la fitxa de l'Avui): el mateix bloc que al Mercat
function vistaDespeses() {
	const buida = {nom: 'Despeses', titol: 'On van els diners', frase: 'Dels extractes de Trade Republic i CaixaBank que importes a Reshi.'};
	if (!estat.personal) return `${cap(buida)}${formCodi('Els teus diners', 'Posa el codi per veure’ls.')}`;
	if (!estat.despeses?.meus || !Object.keys(estat.despeses.meus).length) return `${cap(buida)}<p class="buit">Encara no hi ha extractes importats.</p>`;
	const v = estat.despeses.viure;
	if (v?.detall) return `${cap({nom: 'Despeses', ...capGastos(v, estat.gsMes, estat.amagat, estat.gsVista)})}${cosGastos({v, mes: estat.gsMes, obert: estat.gsObert, amagat: estat.amagat, vista: estat.gsVista, inv: estat.gsInv})}`;
	const d = estat.despeses.meus;
	const mes = mesDespeses();
	const x = d[mes];
	const queda = x.ingressos - x.despesa;
	const nom = (m) => A.MESOS[Number(m.slice(5, 7)) - 1];
	const al = /^[aeiou]/.test(nom(mes)) ? `A l’${nom(mes)}` : `Al ${nom(mes)}`;
	const esAra = mes === avui().slice(0, 7);
	const altres = Object.keys(d).filter((m) => m !== mes && !d[m].incomplet && m < avui().slice(0, 7));
	const mitjana = altres.length ? altres.reduce((t, m) => t + d[m].despesa, 0) / altres.length : null;
	const dif = mitjana != null ? x.despesa - mitjana : null;
	const amagat = estat.amagat;
	const mesos = Object.keys(d).filter((m) => m <= avui().slice(0, 7)).sort().slice(-12);
	return `${cap({
		nom: 'Despeses',
		titol: amagat ? `${al}, xifres amagades` : esAra ? `De moment, ${eur(x.despesa)} ${al.toLowerCase()}` : queda >= 0 ? `${al} vas guardar ${eur(queda)}` : `${al} te’n van faltar ${eur(-queda)}`,
		frase: amagat ? 'L’ull de dalt les torna a ensenyar.' : dif != null ? `${esAra ? 'Has gastat' : 'Vas gastar'} ${eur(x.despesa)}, ${eur(Math.abs(dif))} ${dif > 0 ? 'més' : 'menys'} que la mitjana dels altres mesos.` : `Hi va entrar ${eur(x.ingressos)}.`,
		perfil: {tipus: 'barres', que: 'El que has gastat cada mes', punts: mesos.map((m) => ({v: d[m].despesa, valor: amagat ? '•••' : eur(d[m].despesa), nota: `${nom(m)}${d[m].incomplet ? ', incomplet' : ''}`, triat: m === mes, dades: `data-mes-despeses="${m}"`})), eix: mesos.map((m, i) => ({x: (i + 0.5) / mesos.length, text: nom(m).slice(0, mesos.length > 8 ? 1 : 3)}))},
	})}${despesesMeves()}${compartitResum()}`;
}
// el compte compartit amb la Núria, per sobre: què s'hi ha gastat el mes, qui hi ha posat què i en què se n'ha anat
function compartitResum() {
	const x = estat.despeses?.compartit?.[mesDespeses()];
	if (!x) return '';
	const e = (v) => (estat.amagat ? '•••' : eur(v));
	const cats = Object.entries(x.categories).sort((p, q) => q[1] - p[1]);
	const max = Math.max(...cats.map(([, v]) => Math.abs(v)), 1);
	const posat = Object.values(x.aportacions ?? {}).reduce((t, v) => t + v, 0);
	const files = [
		['S’hi ha gastat', e(x.despesa), `la teva meitat, ${e(x.despesa / 2)}`],
		...Object.entries(x.aportacions ?? {}).map(([qui, v]) => [`Hi ha posat ${qui === 'Arnau' ? 'tu' : qui === 'Nuria' ? 'la Núria' : qui}`.replace('Hi ha posat tu', 'Hi has posat'), e(v), '']),
		...(posat ? [['Queda del mes', e(posat - x.despesa), 'el que heu posat menys el gastat']] : []),
	];
	return seccio('Compte compartit', `<ul class="parelles">${files.map(([a, b, c]) => `<li><span>${esc(a)}${c ? `<small>${esc(c)}</small>` : ''}</span><b>${b}</b></li>`).join('')}</ul>
		<ul class="ds-cats">${cats.map(([k, v]) => `<li><span>${esc(k)}</span><b>${e(v)}</b><span class="ds-barra"><i style="width:${(Math.abs(v) / max) * 100}%"></i></span></li>`).join('')}</ul>`, 'amb la Núria');
}

// el formulari per enviar una nota a Reshi (una idea, un tema que vol seguir, una compra...): només amb el codi posat
// les idees: el quadre per apuntar-ne una. Es desa al mòbil a l'instant (també sense connexió) i arriba sola a Reshi, que
// la guarda i la posa a la safata del vault
function votsPerPassar(ambEnllac = true) {
	if (!AMB_IDEES || !estat.personal) return '';
	const cua = estat.notes.length;
	return `<form class="passar" id="form-nota">
		<p><b>${icona('idea', 15)} Apunta una idea.</b> Es queda guardada al mòbil encara que no tinguis connexió, i arriba sola a Reshi i al vault.</p>
		<textarea name="text" rows="3" maxlength="2000" placeholder="La idea…" required></textarea>
		<button type="submit">Desar la idea</button>
		<p class="bustia-estat" id="bustia-estat" aria-live="polite">${esc(estat.bustia || (cua ? `${cua} ${cua === 1 ? 'idea encara és només al mòbil' : 'idees encara són només al mòbil'}: arribaran quan hi hagi connexió.` : ''))}</p>
		${ambEnllac ? `<button type="button" class="ll-plegat" data-vista="idees">Totes les idees ${icona('endavant', 14)}</button>` : ''}
	</form>`;
}
// totes les idees: les que encara són al mòbil (per enviar) i les que ja té Reshi
function vistaIdees() {
	const dalt = `${cap({nom: `Idees`, titol: `Les teves idees`, frase: `Apunta-les aquí: no cal connexió ni el Claude. Arriben soles a Reshi i a la safata del vault.`})}`;
	if (!estat.personal) return `${dalt}${formCodi('Les teves idees', 'Posa el codi per apuntar-ne i veure-les.')}`;
	const ja = new Set((estat.idees ?? []).map((i) => i.id));
	const totes = [...estat.notes.filter((n) => !ja.has(n.id)).map((n) => ({...n, pendent: true})), ...(estat.idees ?? [])];
	return `${dalt}${votsPerPassar(false)}
	<ul class="idees-llista">${totes
		.map((i) => `<li class="${i.pendent ? 'pendent' : ''}"><small>${i.pendent ? `${icona('mobil', 12)} ${enviats[`n:${i.id}`] ? 'Enviada: Reshi la recollirà' : 'Encara al mòbil (sense connexió)'}` : `${icona(i.origen === 'mòbil' ? 'mobil' : 'tauler', 12)} ${esc(i.quan)}`}</small><p>${esc(i.text)}</p></li>`)
		.join('') || '<p class="buit">Encara no n’has apuntat cap.</p>'}</ul>`;
}

// --- Mercat: com està la setmana, per què, la cartera de prova de Reshi i què pot passar (el mateix que a Reshi) ---
const eur = (x) => `${Math.round(x).toLocaleString('ca-ES')} €`;
const pct = (x) => {
	const r = Math.round(x * 10) / 10; // si no s'ha mogut, "0 %", no "−0 %"
	return `${r > 0 ? '+' : r < 0 ? '−' : ''}${Math.abs(r).toLocaleString('ca-ES', {maximumFractionDigits: 1})} %`;
};
const preu = (a) =>
	a.id === 'eurusd'
		? a.preu.toLocaleString('ca-ES', {minimumFractionDigits: 3, maximumFractionDigits: 3})
		: `${a.preu.toLocaleString('ca-ES', {maximumFractionDigits: a.preu > 1000 ? 0 : 2})} ${a.moneda === 'EUR' ? '€' : '$'}`;
// l'últim mes; a sobre, un punt el dia que va sortir cada notícia que hi toca (amb el número si n'hi ha més d'una)
// Al Mercat només hi surten aquests gràfics, en gran (l'or, el petroli i la resta no li importen; les dades es calculen igual)
const GRAFICS = ['msci', 'btc'];
const AMB_BCE = false;
// l'avís de moviments forts només parla de la borsa i les cripto
const FORA_DE_L_AVIS = ['or', 'brent', 'eurusd'];
const linia = (serie, puja, marques = [], eixos = null, sobre = null) => {
	const min = Math.min(...serie);
	const max = Math.max(...serie);
	// amb compres seves, l'escala s'eixampla perquè hi càpiguen el seu preu mitjà i els punts on va comprar
	const [emin, emax] = sobre ? [sobre.min, sobre.max] : [min, max];
	const pts = serie.map((v, i) => `${((i / (serie.length - 1)) * 100).toFixed(2)},${(30 - ((v - emin) / (emax - emin || 1)) * 26 - 2).toFixed(2)}`).join(' ');
	const meu = sobre
		? `${sobre.liniaY != null ? `<span class="m-mitja" style="top:${(sobre.liniaY / 30) * 100}%"><em>el teu preu</em></span>` : ''}${sobre.punts
				.map((c) => `<span class="m-compra" style="left:${c.x}%;top:${(c.y / 30) * 100}%" title="Vas comprar el ${dataBarra(c.data)} a ${esc(c.on)}"></span>`)
				.join('')}`
		: '';
	return `<div class="m-grafic"><svg class="m-linia ${puja ? 'puja' : 'baixa'}" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><polygon points="0,30 ${pts} 100,30"/><polyline points="${pts}" vector-effect="non-scaling-stroke"/></svg>${meu}${marques
		.map(
			(x) =>
				`<button type="button" class="m-marca ${x.efecte} ${x.fets.length > 1 ? 'moltes' : ''}" style="left:${x.x}%;top:${(x.y / 30) * 100}%" data-noticia-cartera="${x.fets[0].id}" aria-label="${x.fets.length} notícies del ${dataBarra(x.data)}" title="${esc(x.fets.map((f) => f.titol).join(' · '))}">${x.fets.length > 1 ? x.fets.length : ''}</button>`,
		)
		.join('')}${
		eixos
			? `<span class="m-eix-dates"><span>${eixos.dates?.length ? esc(dataCurta(eixos.dates[0])) : ''}</span><span class="m-eix-mm">mín. ${esc(eixos.fmt(min))} · màx. ${esc(eixos.fmt(max))}</span><span>${eixos.dates?.length ? esc(dataCurta(eixos.dates[eixos.dates.length - 1])) : ''}</span></span>`
			: ''
	}</div>`;
};
const dataBarra = (s) => s.split('-').reverse().join('/');
const diners = (x) => (x >= 1e6 ? `${Math.round(x / 1e6).toLocaleString('ca-ES')} M$` : `${Math.round(x / 1e3).toLocaleString('ca-ES')} mil $`);

// un termòmetre de por: el de les cripto va de 0 a 100; el VIX (borsa) sol estar a 20, a 30 hi ha por i a 40, pànic
function termo(nom, t, tipus) {
	const pos = tipus === 'cripto' ? t.valor : Math.min(100, Math.max(0, 50 - (t.valor - 20) * 2.5));
	const etiqueta = pos < 25 ? 'Molta por' : pos < 45 ? 'Por' : pos < 55 ? 'Neutral' : pos < 75 ? 'Confiança' : 'Eufòria';
	return `<div class="m-termo"><span>${nom}</span><b>${etiqueta}</b><div class="m-termo-barra"><i style="left:${pos}%"></i></div>
		<small>${tipus === 'cripto' ? `${t.valor} de 100` : `VIX ${t.valor.toLocaleString('ca-ES')}`}${t.fa_setmana != null ? ` · fa una setmana, ${t.fa_setmana.toLocaleString('ca-ES')}` : ''}</small></div>`;
}

// les notícies de mercat, en l'ordre de les causes i després la resta: el lector les passa des d'aquí
const idsMercat = () => {
	const s = estat.dades.setmana;
	const delsMotius = (s?.causes ?? []).map((x) => x.noticia).filter(Boolean);
	const altres = estat.dades.edicio.targetes
		.filter((t) => !delsMotius.includes(t.id) && (TEMES_MERCAT.includes(t.tema) || t.toca?.some((x) => MERCAT_TOCA.includes(x.actiu))))
		.map((t) => t.id);
	return [...delsMotius, ...altres].filter((id) => estat.dades.edicio.targetes.some((t) => t.id === id));
};
const filaNoticia = (t) => `<button type="button" class="m-noticia" data-noticia-mercat="${t.id}">
		${foto(t, 'fila-foto')}<span class="fila-text">${etiqueta(t.tema, t.nova, t.actualitzada)}<b>${esc(t.titol)}</b>${xifra(t)}</span>
	</button>`;

// on són els diners: una barra repartida i la llegenda amb els euros (el mateix que a Reshi)
const TO = [1, 0.55, 0.32, 0.2]; // els mateixos grisos que a l'Avui
function repartiment(parts) {
	const total = parts.reduce((t, x) => t + x.valor, 0);
	const pc = (v) => Math.round((v / total) * 100);
	return `<div class="m-rep">
		<h3 class="etiqueta">On són els diners</h3>
		<div class="m-rep-barra" role="img" aria-label="${parts.map((x) => `${esc(x.nom)} ${pc(x.valor)} %`).join(', ')}">${parts.map((x, i) => `<i style="flex-grow:${x.valor};opacity:${TO[i] ?? 0.14}" title="${esc(x.nom)}: ${eur(x.valor)}"></i>`).join('')}</div>
		<ul class="m-rep-llegenda">${parts.map((x, i) => `<li><i style="opacity:${TO[i] ?? 0.14}"></i><span>${esc(x.nom)}</span><b>${pc(x.valor)} %</b><small>${eur(x.valor)}</small></li>`).join('')}</ul>
	</div>`;
}

// dins del MSCI World: el mapa de rectangles (mida = pes al fons, color = la setmana), qui l'ha mogut, sectors i països
function dinsMsci(d, setmanaFons) {
	if (!d) return '';
	const W = 380;
	const H = 360;
	const rects = squarify(d.top.map((e) => ({...e, valor: e.pes})), 0, 0, W, H);
	const ord = [...d.top].filter((e) => e.aporta != null).sort((a, b) => a.aporta - b.aporta);
	const max = Math.max(...ord.map((e) => Math.abs(e.aporta)), 0.01);
	const barres = (llista, titol) => `<div class="m-barres"><h3 class="etiqueta">${titol}</h3><ul>${llista
		.map(([nom, pes]) => `<li><span>${esc(nom)}</span><span class="m-barra-fons"><i style="width:${(pes / llista[0][1]) * 100}%"></i></span><b>${pes.toLocaleString('ca-ES', {maximumFractionDigits: 1})} %</b></li>`)
		.join('')}</ul></div>`;
	return `<section class="m-bloc">
		<h2 class="m-titol">Dins del MSCI World <small>${d.empreses.toLocaleString('ca-ES')} empreses; aquestes ${d.top.length} en són el ${d.pes_top.toLocaleString('ca-ES')} %</small></h2>
		<div class="m-msci">
			<div class="m-mapa">
				<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Les empreses que més pesen al MSCI World i què han fet aquesta setmana">${rects
					.map(
						(r) => `<g><title>${esc(r.nom)}: ${r.pes.toLocaleString('ca-ES')} % del fons · aquesta setmana ${r.setmana != null ? pct(r.setmana) : '—'}</title>
					<rect x="${r.x + 1}" y="${r.y + 1}" width="${Math.max(0, r.w - 2)}" height="${Math.max(0, r.h - 2)}" rx="8" fill="${colorVariacio(r.setmana)}"/>
					${
						r.w > 58 && r.h > 44
							? `<text x="${r.x + 9}" y="${r.y + 21}" class="m-mapa-nom">${esc(r.nom.split(" (")[0])}</text><text x="${r.x + 9}" y="${r.y + 38}" class="m-mapa-pct">${r.setmana != null ? pct(r.setmana) : ''}</text>${r.h > 90 && r.w > 90 ? `<text x="${r.x + 9}" y="${r.y + r.h - 10}" class="m-mapa-pes">${r.pes.toLocaleString('ca-ES')} % del fons</text>` : ''}`
							: ''
					}</g>`,
					)
					.join('')}</svg>
				<p class="m-peu">La mida és el que pesa cada empresa al fons; el color, què ha fet aquesta setmana (verd puja, vermell baixa; més intens, més moviment).${setmanaFons != null ? ` El fons sencer: ${pct(setmanaFons)}.` : ''} Pesos de la fitxa de MSCI del ${dataBarra(d.data)}.</p>
			</div>
			<div class="m-qui">
				<h3 class="etiqueta">Qui ha mogut el fons aquesta setmana</h3>
				<ul>${ord
					.map(
						(e) => `<li><span>${esc(e.nom)}</span><span class="m-qui-eix"><i class="${e.aporta >= 0 ? 'puja' : 'baixa'}" style="width:${(Math.abs(e.aporta) / max) * 50}%;${e.aporta >= 0 ? 'left' : 'right'}:50%"></i></span><b class="${e.aporta >= 0 ? 'puja' : 'baixa'}">${pct(e.setmana)}</b></li>`,
					)
					.join('')}</ul>
				<p class="m-peu">La barra és quant ha empès el fons: el que ha fet l’empresa per com hi pesa.</p>
			</div>
			<div class="m-dos-barres">${barres(d.sectors, 'Per sectors')}${barres(d.paisos, 'Per països')}</div>
		</div>
	</section>`;
}


function posicioMeva(id) {
	const meus = estat.diners;
	if (!meus) return null;
	if (id === 'msci') {
		const invs = (meus.inversions ?? []).filter((i) => i.id === 'msci');
		const valor = invs.reduce((s, i) => s + i.valor, 0);
		const aportat = invs.reduce((s, i) => s + i.aportat, 0);
		if (!valor && !aportat) return null;
		const guany = invs.reduce((s, i) => s + i.valor - i.aportat - i.saveback, 0);
		return {valor, aportat, guany};
	}
	if (id === 'btc') {
		const btcs = (meus.cripto ?? []).filter((c) => c.simbol.toUpperCase().startsWith('BTC'));
		if (!btcs.length) return null;
		return {
			valor: btcs.reduce((s, c) => s + c.valor, 0),
			aportat: btcs.reduce((s, c) => s + c.import, 0),
			guany: btcs.reduce((s, c) => s + c.guany, 0),
		};
	}
	return null;
}

// una moneda (el Bitcoin): totes les compres juntes, el preu de mitjana, a quin preu no perdria res i cada compra amb on és
const preuEurM = (n) => `${Math.round(n).toLocaleString('ca-ES')} €`;
const pctFiM = (n) => `${n >= 0 ? '+' : '−'}${Math.abs(n).toLocaleString('ca-ES', {maximumFractionDigits: 1})} %`;
function monedaMeva(m, compres) {
	const unitat = esc(m.simbol.split('-')[0]);
	const falta = m.preu_zero && m.preu_ara ? (m.preu_zero / m.preu_ara - 1) * 100 : null;
	const llocs = m.llocs.length > 1 ? ` (${m.llocs.map(esc).join(' i ')})` : m.llocs.length ? ` a ${esc(m.llocs[0])}` : '';
	return `<li class="m-moneda"><header><b>${esc(m.nom)}</b><span>${xifraFina(m.posat)} → <strong>${xifraFina(m.valor)}</strong></span><em class="${m.guany >= 0 ? 'puja' : 'baixa'}">${signeFi(m.guany)} (${pctFiM(m.guany_pct)})</em></header>
		<p>Tens <b>${m.quantitat.toLocaleString('ca-ES', {maximumFractionDigits: 4})} ${unitat}</b>${m.compres > 1 ? ` de ${m.compres} compres` : ''}${llocs}.${m.preu_mitja && m.preu_ara ? ` De mitjana l’has pagat a <b>${preuEurM(m.preu_mitja)}</b> i ara en val <b>${preuEurM(m.preu_ara)}</b>.` : ''}</p>
		${falta === null ? '' : falta <= 0 ? `<p class="m-zero puja">Ja estàs per sobre: si ho venguessis tot avui, guanyaries diners.</p>` : `<p class="m-zero">Per no perdre res si ho venguessis tot, el ${esc(m.nom)} hauria de tornar a <b>${preuEurM(m.preu_zero)}</b> (${pctFiM(falta)} des d’ara).</p>`}
		<div class="m-taula"><table class="m-compres"><thead><tr><th>On</th><th>Posat</th><th>Comprat a</th><th>Guany</th></tr></thead><tbody>${[...compres]
			.reverse()
			.map((c) => `<tr><td><em class="m-etiq">${esc(c.on ?? 'Trade Republic')}</em><small class="m-dia">${new Date(c.data + 'T12:00').toLocaleDateString('ca-ES', {day: 'numeric', month: 'short'})}</small></td><td>${eur(c.import)}</td><td>${preuEurM(c.preu)}</td><td class="${c.guany >= 0 ? 'puja' : 'baixa'}">${signeFi(c.guany)}</td></tr>`)
			.join('')}</tbody></table></div>
		<p class="m-peu">Vendre-ho no costa el mateix a tot arreu: ${compres.map((c) => `a ${esc(c.on ?? 'Trade Republic')}, uns ${eur(c.cost_venda ?? 0)}`).join('; ')}. Si ho venguessis tot avui, te’n quedarien ${xifraFina(m.net)}.</p></li>`;
}

// sota la gràfica: les seves compres, d'una ullada (si està en positiu o no i cada compra amb com va ara)
function compresSota(meves, fmt) {
	const amagat = estat.amagat;
	const guany = meves.valor - meves.posat;
	const amunt = meves.pct >= 0;
	return `<div class="m-compres-sota">${
		meves.mitja && meves.preuAra
			? `<p class="m-veredicte ${amunt ? 'puja' : 'baixa'}">${amunt ? '↗' : '↘'} <span>${amunt ? 'En positiu' : 'Encara en negatiu'}: ${pct(meves.pct)}${amagat ? '' : ` (${signeFi(guany)})`}<small>El teu preu mitjà és ${esc(fmt(meves.mitja))}; ara és ${esc(fmt(meves.preuAra))}.</small></span></p>`
			: ''
	}<ul>${[...meves.compres]
		.reverse()
		.map(
			(c) =>
				`<li><i></i><span>${esc(dataCurta(c.data))} · ${esc(c.on)}<small>comprat a ${esc(fmt(c.preu))}${amagat ? '' : ` · ${eur(c.import)}`}</small></span><b class="${c.guany >= 0 ? 'puja' : 'baixa'}">${pct(c.pct)}${amagat ? '' : `<small>${signeFi(c.guany)}</small>`}</b></li>`,
		)
		.join('')}</ul></div>`;
}

// els seus diners de debò: el compte, el pla (compres estimades fins que n'hi ha la real) i les cripto
function dinersMeus() {
	const d = estat.diners;
	if (!d) return estat.personal ? '' : formCodi('Els teus diners', 'Posa el codi per veure el que tens de debò al compte i invertit.');
	const amagat = estat.amagat;
	const criptos = d.cripto ?? [];
	const invertitInversions = (d.inversions ?? []).reduce((t, i) => t + i.valor, 0);
	const aportatInversions = (d.inversions ?? []).reduce((t, i) => t + i.aportat, 0);
	const invertit = invertitInversions + criptos.reduce((t, c) => t + c.valor, 0);
	const aportat = aportatInversions + criptos.reduce((t, c) => t + c.import, 0);
	const guany = invertitInversions - aportatInversions - (d.inversions ?? []).reduce((t, i) => t + i.saveback, 0) + criptos.reduce((t, c) => t + c.guany, 0);
	const inversionsActives = (d.inversions ?? []).filter((i) => i.valor > 0);
	return `<section class="m-bloc">
		<h2 class="m-titol m-meus-cap">Els meus diners <small>el que tens de debò a ${esc(d.compte.nom)}</small></h2>
		<div class="m-cartera m-dues m-meus">
			<div class="m-col">
				<div class="m-cartera-xifres">
					<div><span>Tot plegat</span><b>${amagat ? '•••• €' : xifraFina(d.total)}</b><small>al compte i invertit</small></div>
					<div><span>Al compte</span><b>${amagat ? '•••• €' : xifraFina(d.compte.saldo_ara)}</b><small>al ${d.compte.interes.toLocaleString('ca-ES')} %${amagat ? '' : `: uns ${eur(d.compte.interessos_any)} l’any nets`}</small></div>
					<div><span>Invertit</span><b>${amagat ? '•••• €' : xifraFina(invertit)}</b><small class="${amagat || !aportat ? '' : guany >= 0 ? 'puja' : 'baixa'}">${amagat ? 'xifres amagades' : aportat ? `${signeFi(guany)} sobre el que hi has posat` : 'encara no ha començat'}</small></div>
				</div>
				${!amagat && invertit > 0 ? repartiment([...inversionsActives.map((i, k) => ({nom: i.nom, valor: i.valor})), ...(d.monedes ?? criptos).filter((c) => c.valor > 0).map((c, k) => ({nom: c.nom, valor: c.valor})), {nom: 'Al compte', valor: d.compte.saldo_ara}]) : ''}
				<p class="m-costos">El saldo és el del ${dataBarra(d.compte.data)}, menys el que en treuen el pla i el Bitcoin comprat allà, i més els interessos (ja sense el 19 % d’Hisenda). La nòmina que hi entra no la sé: dis-m’ho i el poso al dia.</p>
			</div>
			${
				amagat
					? `<p class="m-peu">Xifres amagades. Toca l’ull de dalt per veure el detall de cada posició.</p>`
					: `<ul class="m-posicions">${(d.inversions ?? [])
							.map((i) => {
								const guanyI = i.valor - i.aportat - i.saveback;
								return `<li><header><b>${esc(i.nom)}</b>${i.compres.length ? `<span>${xifraFina(i.aportat)} → <strong>${xifraFina(i.valor)}</strong></span><em class="${guanyI >= 0 ? 'puja' : 'baixa'}">${signeFi(guanyI)}</em>` : `<em class="m-proxima">Pròxima: ${dataBarra(i.proxima)}</em>`}</header>
				${
					i.compres.length
						? `<p>Hi has posat <b>${xifraFina(i.aportat)}</b>${i.saveback ? ` (més ${xifraFina(i.saveback)} de Saveback)` : ''} · ${i.participacions.toLocaleString('ca-ES', {maximumFractionDigits: 3})} participacions · ara valen <b>${xifraFina(i.valor)}</b>; si les vengués avui, en quedarien ${xifraFina(i.net)}. Pròxima: ${dataBarra(i.proxima)} (${eur(i.import)}).</p>
				<div class="m-taula"><table class="m-compres"><thead><tr><th>Dia</th><th>Import</th><th>Preu</th><th>Part.</th><th></th></tr></thead><tbody>${[...i.compres]
					.reverse()
					.map(
						(x) => `<tr><td>${dataBarra(x.data)}</td><td>${x.import < 100 ? xifraFina(x.import) : eur(x.import)}</td><td>${x.preu.toLocaleString('ca-ES', {minimumFractionDigits: 2, maximumFractionDigits: 2})} €</td><td>${x.participacions.toLocaleString('ca-ES', {maximumFractionDigits: 3})}</td><td><em class="m-etiq ${x.saveback ? '' : x.estimada ? 'estimada' : 'real'}">${x.saveback ? 'Saveback' : x.estimada ? 'estimada' : 'real'}</em></td></tr>`,
					)
					.join('')}</tbody></table></div>`
						: `<p>El pla comença el <b>${dataBarra(i.inici)}</b>: ${eur(i.import)} cada mes, sense comissió. ISIN ${esc(i.isin)}. També hi va a parar l’1 % del Saveback de la targeta.</p>`
				}</li>`;
							})
							.join('')}${(d.monedes ?? []).map((m) => monedaMeva(m, criptos.filter((c) => c.simbol === m.simbol))).join('')}</ul>`
			}
		</div>
	</section>`;
}

// simulador / taula de prediccions: què treuria net (sense comissions, spread ni Hisenda) si vengués a un preu concret
function actiusSimulables(d) {
	if (!d) return [];
	const actius = [];
	const perSimbol = new Map();
	for (const c of d.cripto ?? []) {
		if (!c.preu_ara || c.quantitat <= 0) continue;
		const prev = perSimbol.get(c.simbol);
		const tram = {unitats: c.quantitat, part: c.venda_part ?? d.costos?.spread_cripto ?? 0.0166, fix: c.venda_fix ?? d.costos?.ordre ?? 1, on: c.on ?? 'Trade Republic'};
		if (prev) {
			prev.unitats += c.quantitat;
			prev.aportat += c.import;
			prev.baseFiscal += c.import;
			prev.trams.push(tram);
		} else {
			perSimbol.set(c.simbol, {
				id: `cripto-${c.simbol}`,
				nom: c.nom,
				esCripto: true,
				unitats: c.quantitat,
				aportat: c.import,
				baseFiscal: c.import,
				preuAra: c.preu_ara,
				trams: [tram],
			});
		}
	}
	actius.push(...perSimbol.values());
	for (const i of d.inversions ?? []) {
		if (!i.preu_ara || i.participacions <= 0) continue;
		actius.push({
			id: `inv-${i.id}`,
			nom: i.nom,
			esCripto: false,
			unitats: i.participacions,
			aportat: i.aportat,
			baseFiscal: i.aportat + i.saveback,
			preuAra: i.preu_ara,
		});
	}
	return actius;
}
function preuDefecteSim(a) {
	if (!a) return '';
	if (a.esCripto && a.preuAra >= 15000 && a.preuAra < 100000) return '100000';
	const pas = a.preuAra >= 20000 ? 10000 : a.preuAra >= 2000 ? 500 : a.preuAra >= 200 ? 25 : 10;
	return String(Math.max(pas, Math.round((a.preuAra * 1.25) / pas) * pas));
}
function parsejarPreuSim(s) {
	const net = String(s ?? '').trim();
	if (!net) return NaN;
	if (net.includes(',')) return Number(net.replace(/\./g, '').replace(',', '.'));
	if (/^\d{1,3}(\.\d{3})+$/.test(net)) return Number(net.replace(/\./g, ''));
	return Number(net);
}
function calcularNetSim(a, preuObj, costos) {
	const brut = a.unitats * preuObj;
	const spread = a.trams ? a.trams.reduce((s, t) => s + t.unitats * preuObj * t.part, 0) : a.esCripto ? brut * (costos?.spread_cripto ?? 0.0166) : 0;
	const ordre = brut > 0 ? (a.trams ? a.trams.reduce((s, t) => s + t.fix, 0) : (costos?.ordre ?? 1)) : 0;
	const venda = Math.max(0, brut - spread - ordre);
	const guanyFiscal = venda - a.baseFiscal;
	const impost = Math.max(0, guanyFiscal) * (costos?.impost ?? 0.19);
	const net = Math.max(0, venda - impost);
	const guanyNet = net - a.baseFiscal;
	return {brut, net, guanyNet, costosTotal: spread + ordre + impost};
}
function escenarisPer(a) {
	const ara = a.preuAra;
	if (!ara || ara <= 0) return [];
	const pas = ara >= 20000 ? 10000 : ara >= 2000 ? 500 : ara >= 200 ? 25 : 10;
	const arrodonir = (v) => Math.max(pas, Math.round(v / pas) * pas);
	const candidats = new Set([ara]);
	for (const mult of [0.8, 1.15, 1.35, 1.6, 2, 2.5]) candidats.add(arrodonir(ara * mult));
	if (a.esCripto && ara >= 15000) {
		for (const fita of [80000, 100000, 120000, 150000, 200000]) {
			if (fita >= ara * 0.6 && fita <= ara * 3.5) candidats.add(fita);
		}
	}
	return [...candidats]
		.filter((v) => v === ara || Math.abs(v - ara) / ara >= 0.04)
		.sort((x, y) => x - y)
		.slice(0, 8);
}
function htmlResultatSim(actiu, entrada, costos) {
	const preuNum = parsejarPreuSim(entrada);
	if (!Number.isFinite(preuNum) || preuNum <= 0) return '';
	const sim = calcularNetSim(actiu, preuNum, costos);
	const amagat = estat.amagat;
	return `<div><span>Treuries net</span><b>${amagat ? '•••• €' : xifraFina(sim.net)}</b></div>
		<div><span>Guany net</span><b class="${amagat ? '' : sim.guanyNet >= 0 ? 'puja' : 'baixa'}">${amagat ? '•••• €' : signeFi(sim.guanyNet)}</b></div>
		<div><span>Hisenda i costos</span><small>${amagat ? '•••• €' : xifraFina(sim.costosTotal)}</small></div>`;
}
function simuladorVenda() {
	const d = estat.diners;
	const actius = actiusSimulables(d);
	if (!actius.length) return '';
	const actiu = actius.find((x) => x.id === estat.simActiu) ?? actius[0];
	estat.simActiu = actiu.id;
	if (estat.simPreu === null) estat.simPreu = preuDefecteSim(actiu);
	const costos = d.costos ?? {ordre: 1, spread_cripto: 0.0166, impost: 0.19};
	const escenaris = escenarisPer(actiu);
	const fmtPreu = (v) => `${v.toLocaleString('ca-ES', {maximumFractionDigits: v >= 1000 ? 0 : 2})} €`;
	const amagat = estat.amagat;
	return `<section class="m-bloc">
		<h2 class="m-titol">Si ho vengués a… <small>el que treuries net en mà segons el preu</small></h2>
		<div class="m-cartera m-sim">
			${
				actius.length > 1
					? `<nav class="filtres m-sim-tabs" aria-label="Actiu a simular">${actius
							.map((x) => `<button type="button" data-sim-actiu="${esc(x.id)}" aria-pressed="${x.id === actiu.id}">${esc(x.nom)}</button>`)
							.join('')}</nav>`
					: ''
			}
			<div class="m-sim-barra">
				<label class="m-sim-camp">
					<span>Si ${esc(actiu.nom)} arriba a</span>
					<span class="m-sim-input">
						<input id="sim-preu" type="text" inputmode="decimal" value="${esc(estat.simPreu)}" aria-label="Preu objectiu de ${esc(actiu.nom)} en euros">
						<em>€</em>
					</span>
				</label>
				<div class="m-sim-res" id="sim-res">${htmlResultatSim(actiu, estat.simPreu, costos)}</div>
			</div>
			<div class="m-taula"><table class="m-compres m-sim-taula">
				<thead><tr><th>Preu</th><th>Canvi</th><th>Valdria</th><th>Net</th><th>Guany net</th></tr></thead>
				<tbody>${escenaris
					.map((p) => {
						const r = calcularNetSim(actiu, p, costos);
						const esAra = p === actiu.preuAra;
						const diff = (p / actiu.preuAra - 1) * 100;
						const val = String(Math.round(p * 100) / 100).replace('.', ',');
						return `<tr class="${esAra ? 'ara' : ''}" data-sim-fila="${val}">
							<td><b>${fmtPreu(p)}</b>${esAra ? ' <em class="m-etiq">ara</em>' : ''}</td>
							<td class="${esAra ? '' : diff >= 0 ? 'puja' : 'baixa'}">${esAra ? '—' : pct(diff)}</td>
							<td>${amagat ? '•••• €' : xifraFina(r.brut)}</td>
							<td><strong>${amagat ? '•••• €' : xifraFina(r.net)}</strong></td>
							<td class="${amagat ? '' : r.guanyNet >= 0 ? 'puja' : 'baixa'}">${amagat ? '•••• €' : signeFi(r.guanyNet)}</td>
						</tr>`;
					})
					.join('')}</tbody>
			</table></div>
			<p class="m-peu">Calculat amb el que tens comprat (${amagat ? '••••' : xifraFina(actiu.baseFiscal)} posats). ${actiu.trams ? `Descompta el que costa vendre a cada lloc (${actiu.trams.map((t) => `${esc(t.on)}: ${(t.part * 100).toLocaleString('ca-ES', {maximumFractionDigits: 2})} %${t.fix ? ` i ${eur(t.fix)}` : ''}`).join('; ')})` : `Descompta ${eur(costos.ordre)} de venda`} i el ${Math.round(costos.impost * 100)} % d’Hisenda si hi ha guany.</p>
		</div>
	</section>`;
}
// on se'n van els diners: el mes triat, què ha entrat, què s'ha gastat per categories i l'estalvi (el mateix que la
// pàgina Despeses de Reshi). Els traspassos entre els seus comptes no compten; el compte compartit va a part.
function mesDespeses() {
	const d = estat.despeses;
	const mesos = Object.keys(d.meus).sort().reverse();
	const sencers = mesos.filter((m) => !d.meus[m].incomplet && m < avui().slice(0, 7));
	return estat.mesDespeses && d.meus[estat.mesDespeses] ? estat.mesDespeses : sencers[0] ?? mesos[0];
}
function despesesMeves() {
	const d = estat.despeses;
	if (!d?.meus) return '';
	const mes = mesDespeses();
	const x = d.meus[mes];
	const e = (v) => (estat.amagat ? '•••' : eur(v));
	const cats = Object.entries(x.categories).sort((a, b) => b[1] - a[1]);
	const max = Math.max(...cats.map(([, v]) => Math.abs(v)), 1);
	const comp = d.compartit?.[mes];
	return `<div class="tres"><div><span>Ha entrat</span><b>${e(x.ingressos)}</b></div><div><span>Ha sortit</span><b>${e(x.despesa)}</b></div><div><span>Ha quedat</span><b class="${x.ingressos - x.despesa >= 0 ? 'puja' : 'baixa'}">${e(x.ingressos - x.despesa)}</b></div></div>
	${x.incomplet ? '<p class="m-peu">Falta algun extracte d’aquest mes.</p>' : ''}
	${seccio('On se n’han anat', `<ul class="ds-cats">${cats
		.map(([c, v]) => `<li><span>${esc(c)}</span><b>${v < 0 ? '+' : ''}${e(Math.abs(v))}</b><span class="ds-barra"><i style="width:${(Math.abs(v) / max) * 100}%;${v < 0 ? 'opacity:.4' : ''}"></i></span></li>`)
		.join('')}</ul>${comp ? `<p class="m-peu">Al compte compartit amb la Núria s’hi ha gastat ${e(comp.despesa)} aquest mes.</p>` : ''}`)}`;
}
const signeDiners = (x) => `${(Math.abs(x) < 0.005 ? 0 : x) >= 0 ? '+' : '−'}${eur(Math.abs(x))}`;

// el Mercat, més net: una fila amb què li toca a cada cosa que té o mira (en triar-ne una, només queden les notícies
// d'aquella cosa), les causes de la setmana en targetes grans amb foto, i la llibreta d'encerts plegada en una línia.
// Que el fons i el compte són seus només es diu amb el codi posat (és el que hi ha a la part xifrada).
const ES_TEU = {msci: 'el teu pla', compte: 'el teu compte'};
const MERCAT_TOCA = ['msci', 'btc', 'eth', 'compte'];
const tocaA = (t, actiu) => !actiu || !!t.toca?.some((x) => x.actiu === actiu);
function queEtToca() {
	const grups = perActiu(estat.dades.edicio.targetes);
	if (!grups.length) return '';
	const d = estat.diners;
	const te = new Set(d ? ['compte', ...(d.inversions?.length ? ['msci'] : [])] : []);
	return `<div class="m-que-toca" role="group" aria-label="Què li toca a cada cosa">${grups
		.map((g) => {
			const sentit = g.bo > g.dolent ? 'bo' : g.dolent > g.bo ? 'dolent' : 'depen';
			const text = [g.dolent ? `${g.dolent} en contra` : '', g.bo ? `${g.bo} a favor` : '', g.depen ? `${g.depen} depèn` : ''].filter(Boolean).join(' · ');
			return `<button type="button" class="m-toca-xip ${sentit} ${estat.filtreToca === g.actiu ? 'triat' : ''} ${te.has(g.actiu) ? 'meu' : ''}" data-filtre-toca="${g.actiu}" aria-pressed="${estat.filtreToca === g.actiu}">
			<span><b>${esc(NOMS_TOCA[g.actiu])}</b>${te.has(g.actiu) ? `<small>${ES_TEU[g.actiu]}</small>` : ''}</span>
			<span class="m-balanc-barra" aria-hidden="true">${g.bo ? `<i class="bo" style="flex-grow:${g.bo}"></i>` : ''}${g.depen ? `<i class="depen" style="flex-grow:${g.depen}"></i>` : ''}${g.dolent ? `<i class="dolent" style="flex-grow:${g.dolent}"></i>` : ''}</span>
			<em>${text}</em></button>`;
		})
		.join('')}</div>`;
}

const ESTAT_LLIBRETA = {encert: '✓', error: '✗', quiet: '–', pendent: '…'};
function laLlibreta() {
	const l = estat.dades.llibreta;
	if (!l?.fets.length) return '';
	const mirats = l.encerts + l.errors;
	const primera = l.fets.filter((x) => x.estat === 'pendent').sort((a, b) => a.mira.localeCompare(b.mira))[0];
	return `<details class="m-llibreta">
		<summary><span class="m-llibreta-marcador">${mirats ? `${l.encerts}/${mirats}` : '—'}</span>
			<span><b>Llibreta d’encerts</b><small>${mirats ? `${Math.round((l.encerts / mirats) * 100)} % d’encerts (a cara o creu, un 50 %)` : 'Encara no se n’ha pogut mirar cap'}${primera ? ` · ${l.pendents} per mirar, la primera el ${dataBarra(primera.mira)}` : ''}</small></span>
			${icona('endavant', 18)}</summary>
		<ul class="m-llibreta-llista">${l.fets
			.map(
				(x) => `<li class="${x.estat}"><b class="m-llibreta-estat">${ESTAT_LLIBRETA[x.estat]}</b>
			<span><b>${esc(x.titol)}</b><small>${esc(NOMS_TOCA[x.actiu])}: deia <em class="m-que ${x.efecte}">${esc(x.que)}</em> · ${dataBarra(x.data)}</small></span>
			<em class="m-llibreta-canvi ${x.canvi == null ? '' : x.canvi >= 0 ? 'puja' : 'baixa'}">${x.canvi != null ? pct(x.canvi) : `es mira el ${dataBarra(x.mira)}`}</em></li>`,
			)
			.join('')}</ul>
		<p class="m-peu">Compara el preu del dia que va sortir la notícia amb el d’${l.dies} dies després. Un encert no vol dir que la notícia en fos la causa: serveix per veure si la manera d’explicar-ho té sentit.</p>
	</details>`;
}

// el diari d'una cartera: les dues últimes entrades; la resta, plegada
const diari = (xs) => {
	const files = [...xs].reverse().map((x) => `<li><b>${dataBarra(x.data)}</b> ${esc(x.text)}</li>`);
	return `<ol class="m-moviments">${files.slice(0, 2).join('')}</ol>${files.length > 2 ? `<details class="m-diari"><summary>${files.length - 2} entrades més</summary><ol class="m-moviments">${files.slice(2).join('')}</ol></details>` : ''}`;
};
// Inversions (30/12/2026): com van les seves, i prou (inversions.js, el mateix que a l'ordinador). El Mercat d'abans és darrere el botó
function vistaInversions() {
	const d = estat.diners;
	return `${cap({nom: 'Inversions', ...capInversions(d.cartera, estat.amagat)})}
	${cosInversions({d, targetes: estat.dades.edicio.targetes, quina: estat.ivQuina, amagat: estat.amagat, foto: fotoDe})}
	<button type="button" class="act-mes-boto iv-mes" data-mercat-sencer>Tot el mercat</button>`;
}
function vistaMercat() {
	if (estat.diners?.cartera && !estat.mercatSencer) return vistaInversions();
	const m = estat.dades.mercat;
	const s = estat.dades.setmana;
	const c = estat.dades.cartera_prova;
	if (!m) return '<p class="buit">Encara no hi ha dades del mercat.</p>';
	const noticia = (id) => estat.dades.edicio.targetes.find((t) => t.id === id);
	// els moviments forts dels últims dies (la borsa o les cripto movent-se molt en un sol dia), amb la notícia que ho explica
	const perDia = new Map();
	for (const x of (m.moviments ?? []).filter((x) => !FORA_DE_L_AVIS.includes(x.id))) perDia.set(x.data, [...(perDia.get(x.data) ?? []), x]);
	const seguentDia = (s) => {
		const d = dia(s);
		d.setDate(d.getDate() + 1);
		return diaDe(d);
	};
	const moviments = perDia.size
		? `<section class="m-forts-sec"><h2 class="s-titol">Moviments forts</h2><div class="m-forts">${[...perDia.entries()]
				.slice(0, 3)
				.map(([d, ms]) => {
					// la notícia que ho explica: d'aquell dia o de l'endemà, de borsa si s'ha mogut la borsa (té preferència), de cripto si les cripto
					const borsa = ms.some((x) => ['msci', 'sp500', 'nasdaq'].includes(x.id));
					const cripto = ms.some((x) => x.id === 'btc' || x.id === 'eth');
					const punts = (x) => (x.tema === 'mercat' && borsa ? 2 : 0) + (x.tema === 'cripto' && cripto ? 1 : 0) + (x.nova === seguentDia(d) ? 0.5 : 0);
					const n = estat.dades.edicio.targetes
						.filter((x) => (x.tema === 'mercat' || x.tema === 'cripto') && x.nova && x.nova >= d && x.nova <= seguentDia(d) && punts(x) >= 1)
						.sort((a, b) => punts(b) - punts(a))[0];
					return `<div class="m-moviment-dia"><b>${esc(dataCurta(d))}</b><span class="m-moviment-coses">${ms
						.sort((a, b) => Math.abs(b.pct) - Math.abs(a.pct))
						.map((x) => `<span class="${x.pct < 0 ? 'baixa' : 'puja'}">${esc(x.nom)} <b>${pct(x.pct)}</b></span>`)
						.join('')}</span>${n ? `<button type="button" class="m-perque" data-noticia-mercat="${n.id}">Per què?</button>` : ''}</div>`;
				})
				.join('')}</div></section>`
		: '';
	const comEsta = `${moviments}<h2 class="s-titol">Preus</h2><div class="m-actius grans">${GRAFICS.flatMap((id) => m.actius.filter((a) => a.id === id))
		.map((a) => {
			const pos = posicioMeva(a.id);
			const xifraPrincipal = pos
				? `<div class="m-preu-meu"><span class="m-preu">${estat.amagat ? '•••• €' : xifraFina(pos.valor)}</span>${!estat.amagat ? `<span class="m-preu-guany ${pos.guany >= 0 ? 'puja' : 'baixa'}">${signeFi(pos.guany)}</span>` : ''}</div>
		<small class="m-preu-mercat">${estat.amagat ? `Preu mercat: ${preu(a)}` : `Posats: ${xifraFina(pos.aportat)} · Preu mercat: ${preu(a)}`}</small>`
				: `<span class="m-preu">${preu(a)}</span>`;
			return `<article class="m-actiu gran ${a.canvis.setmana >= 0 ? 'puja' : 'baixa'}">
		<header><b>${esc(a.nom)}</b><span class="m-setmana ${a.canvis.setmana > 0 ? 'puja' : a.canvis.setmana < 0 ? 'baixa' : ''}">${a.canvis.setmana >= 0 ? '↗' : '↘'} ${pct(a.canvis.setmana)}</span></header>
		${xifraPrincipal}
		${(() => {
			const meves = compresDe(estat.diners, a.id);
			const sobre = meves ? compresSobre(a.serie, a.dates, meves) : null;
			const fmt = (v) => preu({...a, preu: v});
			return `${linia(a.serie, a.canvis.mes >= 0, marquesSobre(a.serie, a.dates, fetsDe(estat.dades.edicio.targetes, a.id, estat.dades.edicio.data), sobre), {dates: a.dates, fmt}, sobre)}${meves ? compresSota(meves, fmt) : ''}`;
		})()}
		${s?.actius?.[a.id] ? `<p>${esc(s.actius[a.id])}</p>` : ''}
		<small class="m-mes">${a.canvis.dia !== undefined && a.dia_data ? `<span class="m-dia ${Math.abs(a.canvis.dia) >= 1.5 ? (a.canvis.dia < 0 ? 'baixa fort' : 'puja fort') : ''}">${esc(dataCurta(a.dia_data))}: ${pct(a.canvis.dia)}</span> · ` : ''}Un mes: ${pct(a.canvis.mes)}</small>
	</article>`;
		})
		.join('')}
		${AMB_BCE && m.tipus_bce !== undefined ? `<article class="m-actiu m-bce"><header><b>Tipus del BCE</b></header><span class="m-preu">${m.tipus_bce.toLocaleString('ca-ES', {minimumFractionDigits: 2})} %</span>${s?.actius?.compte ? `<p>${esc(s.actius.compte)}</p>` : ''}</article>` : ''}
	</div>
<section class="m-resum">
		<span class="etiqueta">${icona('mercat', 12)} Aquesta setmana${s?.to ? `<em>${esc(s.to)}</em>` : ''}</span>
		<p>${esc(s?.resum ?? 'Encara no hi ha l’anàlisi d’aquesta setmana.')}</p>
	</section>
	${m.termometres ? `<div class="m-termos">${m.termometres.borsa ? termo('Borsa', m.termometres.borsa, 'borsa') : ''}${m.termometres.cripto ? termo('Cripto', m.termometres.cripto, 'cripto') : ''}</div>` : ''}
	<p class="m-peu">Preus del ${dataBarra(m.actualitzat.slice(0, 10))} a les ${m.actualitzat.slice(11)}.</p>`;

	const f = estat.filtreToca;
	const lligades = new Set((s?.causes ?? []).map((x) => x.noticia));
	const altres = estat.dades.edicio.targetes.filter((t) => !lligades.has(t.id) && (TEMES_MERCAT.includes(t.tema) || t.toca?.some((x) => MERCAT_TOCA.includes(x.actiu))) && tocaA(t, f));
	const causes = (s?.causes ?? []).map((x, i) => ({x, i, n: noticia(x.noticia)})).filter(({n}) => !f || (n && tocaA(n, f)));
	const perQue = s?.causes?.length
		? `<section class="m-bloc">
		<h2 class="m-titol">Per què està així</h2>
		${queEtToca()}
		<div class="m-causes-grans">${causes
			.map(
				({x, i, n}) => `<button type="button" class="m-causa ${fotoDe(n) ? 'amb-foto' : ''} ${n && estat.vistes.has(clau(n)) ? 'vista' : ''}" ${n ? `data-noticia-mercat="${n.id}"` : 'disabled'}>
			${fotoDe(n) ? `<img src="${esc(fotoDe(n))}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}
			<span class="m-causa-cos"><span class="m-num">${i + 1}</span><h3>${esc(x.titol)}</h3>
			${n?.xifra ? `<span class="m-causa-xifra"><b>${esc(n.xifra.valor)}</b><small>${esc(n.xifra.que)}</small></span>` : ''}
			<p>${esc(x.text)}</p>
			${n?.toca?.length ? `<span class="toques">${n.toca.filter((y) => MERCAT_TOCA.includes(y.actiu) || y.actiu === f).map((y) => pastilla(y, {petit: true})).join('')}</span>` : ''}</span>
		</button>`,
			)
			.join('')}</div>
		${altres.length ? `<h3 class="etiqueta">${icona('noticies', 12)} També aquesta setmana</h3><div class="m-altres">${altres.map(filaNoticia).join('')}</div>` : ''}
		${f && !causes.length && !altres.length ? `<p class="m-peu">Aquesta setmana no hi ha cap notícia de mercat que toqui ${esc(NOMS_TOCA[f])}.</p>` : ''}
	</section>`
		: '';

	const signe = (x) => `${(Math.abs(x) < 0.005 ? 0 : x) >= 0 ? '+' : '−'}${eur(Math.abs(x))}`;
	const cartera = c
		? `<section class="m-bloc${plegat('capital') ? ' plegat' : ''}">
		${titolPlegable('capital', 'Reshi Capital <small>10.000 € ficticis que gestiono jo, amb comissions i impostos de debò</small>', `${eur(c.valor)} · ${signe(c.valor - c.capital)}`)}
		<div class="m-cartera m-dues">
			<div class="m-col">
			<div class="m-cartera-xifres">
				<div><span>Val ara</span><b>${eur(c.valor)}</b><small class="${c.valor >= c.capital ? 'puja' : 'baixa'}">${signe(c.valor - c.capital)} des del ${dataBarra(c.inici)}</small></div>
				<div><span>Si ho vengués tot avui</span><b class="${c.net >= c.capital ? 'puja' : 'baixa'}">${eur(c.net)}</b><small>després de comissions i impostos</small></div>
				${
					c.comparar.valor != null
						? `<div><span>Contra ${esc(c.comparar.nom)}</span><b class="${c.valor >= c.comparar.valor ? 'puja' : 'baixa'}">${signe(c.valor - c.comparar.valor)}</b><small>${c.valor >= c.comparar.valor ? 'de moment ho faig millor que el fons sol' : 'de moment el fons sol ho faria millor'}</small></div>`
						: ''
				}
			</div>
			${repartiment([
				...c.posicions.filter((x) => x.estat === 'oberta').map((x, i) => ({nom: x.nom, valor: x.valor})),
				{nom: 'Reserva', valor: c.liquiditat.valor},
			])}
			</div>
			<ul class="m-posicions">${c.posicions
				.filter((x) => x.estat === 'oberta')
				.map(
					(x) => `<li><header><b>${esc(x.nom)}</b><span>${eur(x.import)} → <strong>${eur(x.valor)}</strong></span><em class="${x.valor >= x.import ? 'puja' : 'baixa'}">${pct((x.valor / x.import - 1) * 100)}</em></header>
				<p>${esc(x.per_que)}</p><p class="m-vigilem">Què vigilo: ${esc(x.vigilem)}${x.net != null ? ` · Si la vengués avui, en quedarien ${eur(x.net)}.` : ''}</p></li>`,
				)
				.join('')}
				<li><header><b>Reserva al compte</b><span>${eur(c.liquiditat.import)} → <strong>${eur(c.liquiditat.valor)}</strong></span><em class="puja">${c.liquiditat.interes} % l’any</em></header><p>${esc(c.liquiditat.per_que)}</p></li>
			</ul>
			<p class="m-costos">${esc(c.costos.explica)}</p>
			<h3 class="etiqueta">Què he fet</h3>
			${diari(c.moviments)}
		</div>
	</section>`
		: '';

	const ap = estat.dades.apostes;
	const preuDe = (x, moneda) => `${x.toLocaleString('ca-ES', {maximumFractionDigits: 2})} ${moneda === 'USD' ? '$' : '€'}`;
	const apostes = ap
		? `<section class="m-bloc${plegat('risc') ? ' plegat' : ''}">
		${titolPlegable('risc', 'Reshi Risc <small>1.000 € ficticis en jugades abans que passi alguna cosa: més risc, més emoció</small>', `${eur(ap.valor)} · ${signe(ap.valor - ap.capital)}`)}
		<div class="m-cartera">
			<div class="m-cartera-xifres">
				<div><span>Val ara</span><b>${eur(ap.valor)}</b><small class="${ap.valor >= ap.capital ? 'puja' : 'baixa'}">${signe(ap.valor - ap.capital)} des del ${dataBarra(ap.inici)}</small></div>
				<div><span>Si ho vengués tot avui</span><b class="${ap.net >= ap.capital ? 'puja' : 'baixa'}">${eur(ap.net)}</b><small>després de comissions i impostos</small></div>
				<div><span>Encerts</span><b>${ap.tancades ? `${ap.encerts} de ${ap.tancades}` : '—'}</b><small>${ap.tancades ? 'apostes tancades que han sortit bé' : 'encara no se n’ha tancat cap'}</small></div>
			</div>
			${repartiment([
				...ap.apostes.filter((x) => x.estat === 'oberta').map((x, i) => ({nom: x.nom, valor: x.valor ?? x.import})),
				{nom: 'Reserva', valor: ap.reserva},
			])}
			<ul class="m-apostes-llista">${ap.apostes
				.filter((x) => x.estat === 'oberta')
				.map(
					(x) => `<li>
				<header><b>${esc(x.nom)}</b><em class="${(x.valor ?? x.import) >= x.import ? 'puja' : 'baixa'}">${eur(x.import)} → ${eur(x.valor ?? x.import)}</em></header>
				<span class="m-esdeveniment">${icona('calendari', 12)} ${esc(x.esdeveniment)}</span>
				<div class="m-cami"><span class="m-cami-barra"><i style="left:${(x.cami ?? 0.5) * 100}%"></i></span>
					<span class="m-cami-etiquetes"><small class="baixa">${preuDe(x.stop, x.moneda)}</small><small>ara ${x.preu_ara ? preuDe(x.preu_ara, x.moneda) : '—'}</small><small class="puja">${preuDe(x.objectiu, x.moneda)}</small></span>
					<span class="m-cami-etiquetes"><small>venc si baixa aquí</small><small>recullo guanys aquí</small></span></div>
				<p>${esc(x.tesi)}</p>
				<p class="m-vigilem">Entrada a ${preuDe(x.preu, x.moneda)} el ${dataBarra(x.data)} ·${x.net != null ? ` si la vengués avui, en quedarien ${eur(x.net)} ·` : ''} ${x.dies >= 0 ? `queden ${x.dies} dies` : `límit ${dataBarra(x.limit)}`}</p>
			</li>`,
				)
				.join('')}</ul>
			<p class="m-costos">${esc(ap.costos.explica)}</p>
			${
				ap.apostes.some((x) => x.estat === 'tancada')
					? `<h3 class="etiqueta">Tancades</h3><ol class="m-moviments">${ap.apostes
							.filter((x) => x.estat === 'tancada')
							.map((x) => `<li><b class="${x.encert ? 'puja' : 'baixa'}">${x.encert ? '✓' : '✗'}</b> ${esc(x.nom)}: ${eur(x.import)} → ${eur(x.valor_sortida ?? x.import)}. ${esc(x.llico ?? '')}</li>`)
							.join('')}</ol>`
					: ''
			}
			<h3 class="etiqueta">Què he fet</h3>
			${diari(ap.historial)}
		</div>
	</section>`
		: '';

	const futur = s?.que_pot_passar?.length
		? `<section class="m-bloc">
		<h2 class="m-titol">Què pot passar</h2>
		<ol class="m-futur">${s.que_pot_passar
			.map((x) => {
				const d = dia(x.data);
				const pr = x.polymarket?.ara;
				const fet = x.resultat
					? `<div class="m-resultat"><b>${x.resultat.com_esperat ? 'Ha passat el que s’esperava' : 'Sorpresa'}</b><p>${esc(x.resultat.text)}</p></div>`
					: '';
				return `<li class="${fet ? 'passat' : ''}"><span class="m-data"><small>${DIES_CURTS[d.getDay()]}</small><b>${d.getDate()}</b><small>${MESOS[d.getMonth()]}</small></span>
			<div><h3>${esc(x.titol)}</h3>${fet}
			${
				pr && !fet
					? `<a class="m-aposta" href="${esc(pr.url)}" target="_blank" rel="noopener"><span class="m-aposta-barra"><i style="width:${Math.round(pr.probabilitat * 100)}%"></i></span>
				<span><b>${Math.round(pr.probabilitat * 100)} %</b> aposta ${esc(x.polymarket.text)}</span>
				<small>Polymarket · ${diners(pr.volum)} apostats${pr.volum < 300000 ? ' · hi aposta poca gent: fiable a mitges' : ''}</small></a>`
					: ''
			}
			${fet ? '' : `<p><b>Si passa:</b> ${esc(x.si)}</p><p><b>Si no:</b> ${esc(x.si_no)}</p>`}</div></li>`;
			})
			.join('')}</ol>
		${
			s.apostes?.some((x) => x.ara)
				? `<ul class="m-apostes">${s.apostes
						.filter((x) => x.ara)
						.map((x) => `<li><a href="${esc(x.ara.url)}" target="_blank" rel="noopener"><b>${Math.round(x.ara.probabilitat * 100)} %</b> aposta ${esc(x.text)} <small>· ${diners(x.ara.volum)}</small></a></li>`)
						.join('')}</ul>`
				: ''
		}
		<p class="m-peu">Les probabilitats són el que hi aposta la gent amb diners de debò a Polymarket, no una previsió del Claude. Com més diners hi ha apostats, més s’hi pot confiar.</p>
	</section>`
		: '';

	// què fan els grans: inversors (13F), congressistes dels EUA i notícies
	const g = estat.dades.grans;
	const EST = {NEW: 'Hi entra', 'SOLD OUT': 'Ho ven tot', ADDED: 'En compra més', TRIMMED: 'En ven una part'};
	const cong = [...(g?.congres ?? [])].sort((a, b) => (b.amount_high ?? 0) - (a.amount_high ?? 0)).slice(0, 6);
	const grans = g
		? `<section class="m-bloc m-grans">
		<h2 class="m-titol">Què fan els grans</h2>
		${(g.inversors ?? [])
			.map((i) => `<div class="m-grans-inv"><b>${esc(i.nom)}</b><small>${esc(i.fons)}</small><ul>${i.moviments
				.slice(0, 4)
				.map((m) => `<li><span class="${m.estat === 'NEW' || m.estat === 'ADDED' ? 'puja' : 'baixa'}">${EST[m.estat] ?? ''}</span><b>${esc(m.ticker ?? m.empresa)}</b><small>${m.pes ? `${m.pes} %` : ''}</small></li>`)
				.join('')}</ul></div>`)
			.join('')}
		${cong.length ? `<h3 class="m-grans-sub">Els congressistes dels EUA</h3><ul class="m-grans-cong">${cong
			.map((c) => `<li><a href="${esc(c.url)}" target="_blank" rel="noopener"><span class="${c.type === 'P' ? 'puja' : 'baixa'}">${({purchase: 'Compra', sale: 'Venda', 'partial sale': 'Ven part', exchange: 'Canvi'})[c.type_name] ?? esc(c.type_name)}</span><b>${esc(c.ticker)}</b><span>${esc(c.qui)}<small>${esc(c.amount)}</small></span></a></li>`)
			.join('')}</ul>` : ''}
		${g.noticies?.length ? `<h3 class="m-grans-sub">Què se’n diu</h3><ul class="m-grans-not">${g.noticies
			.slice(0, 4)
			.map((n) => `<li><a href="${esc(n.link)}" target="_blank" rel="noopener"><b>${esc(n.ticker)}</b> ${esc(n.title)}</a></li>`)
			.join('')}</ul>` : ''}
		<p class="m-peu">Dades públiques de la SEC i del Congrés dels EUA. Van amb retard: és saber què fan, no una ordre de compra.</p>
	</section>`
		: '';

	const parts = {
		setmana: `${comEsta}${perQue}`,
		diners: `${dinersMeus()}${simuladorVenda()}`,
		futur: futur || '<p class="buit">Aquesta setmana no hi ha cap data apuntada.</p>',
		dins: `${laLlibreta()}${dinsMsci(estat.dades.msci, m.actius.find((x) => x.id === 'msci')?.canvis.setmana)}${cartera}${apostes}${grans}`,
	};
	const noms = [['setmana', 'La setmana'], ['diners', 'Diners'], ['futur', 'Què ve'], ['dins', 'A fons']];
	const part = parts[estat.vistaMercat] ? estat.vistaMercat : 'setmana';
	const a = m.actius.find((x) => x.id === 'msci');
	const canvi = a?.canvis.setmana ?? 0;
	return `${cap({
		nom: 'Mercat',
		titol: !a ? 'Com està el mercat' : Math.abs(canvi) < 0.3 ? 'La borsa està quieta' : `La borsa ${canvi > 0 ? 'puja' : 'baixa'} un ${Math.abs(canvi).toLocaleString('ca-ES', {maximumFractionDigits: 1})}\u00a0% aquesta\u00a0setmana`,
		frase: a ? `MSCI World, ${preu(a)}. En un mes, ${pct(a.canvis.mes)}.` : '',
		perfil: a?.serie?.length > 2 ? {tipus: 'linia', que: 'El MSCI World, l’últim mes', punts: a.serie.map((v, i) => ({v, valor: preu({...a, preu: v}), nota: a.dates?.[i] ? dataCurta(a.dates[i]) : '', triat: i === a.serie.length - 1})), eix: a.dates?.length ? [0, 0.5, 1].map((x) => ({x, text: dataCurta(a.dates[Math.round(x * (a.dates.length - 1))])})) : null} : null,
	})}
	<div class="s-seg quatre" role="group" aria-label="Parts del Mercat">${noms.map(([id, nom]) => `<button type="button" data-part="${id}" class="${part === id ? 'triat' : ''}" aria-pressed="${part === id}">${nom}</button>`).join('')}</div>
	${parts[part]}
	<p class="m-peu">L’anàlisi es posa al dia cada dia feiner. Reshi analitza i explica: no és un assessor financer.</p>`;
}

function vistaVitrina() {
	const v = estat.dades.vitrina;
	return `
	${cap({nom: `Vitrina`, titol: `El que he fet`, frase: `Els projectes dels quals estic orgullós: apps per a la colla, per a la família i els treballs de la carrera.`})}
	${estat.projectes ? '' : formCodi('Què has fet a cada projecte', 'Posa el codi per entrar a cada projecte: què has fet, les decisions i el que falta.')}
	<ul class="vitrina">${v
		.map((p) => {
			const nota = !!estat.projectes?.[p.id];
			// el que té web l'obre directament; la nota del projecte (amb el codi) queda en un botó a sota
			const cos = `<span class="medalla">${icona(p.icona, 24)}</span><span><b>${esc(p.titol)}</b><small>${esc(p.resum)}</small></span>`;
			return p.web
				? `<li><a class="trofeu" href="${esc(p.web)}" target="_blank" rel="noopener" aria-label="Obrir la web de ${esc(p.titol)}">${cos}${icona('fletxa', 16)}</a>${nota ? `<button type="button" class="trofeu-nota" data-projecte="${p.id}">Què hi has fet</button>` : ''}</li>`
				: `<li><button type="button" class="trofeu" data-projecte="${p.id}" ${nota ? '' : 'disabled'} aria-label="Obrir ${esc(p.titol)}">${cos}${nota ? icona('endavant', 16) : ''}</button></li>`;
		})
		.join('')}</ul>`;
}

// --- la fitxa d'un projecte: el mateix que la pàgina de projecte de Reshi, llegit de la nota del brain ---
// el text de la nota: [[enllaços]] d'Obsidian com a text (o botó, si porten a un altre projecte de la vitrina),
// **negretes** i `codi`
const textNota = (t) => {
	const ids = new Set(estat.dades.vitrina.map((p) => p.id));
	return esc(t)
		.replace(/\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]+))?\]\]/g, (_, nom, alias) =>
			ids.has(nom.trim()) && estat.projectes?.[nom.trim()] ? `<button type="button" class="enllac" data-projecte="${nom.trim()}">${alias ?? nom}</button>` : `<em>${alias ?? nom}</em>`,
		)
		.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
		.replace(/`([^`]+)`/g, '<code>$1</code>');
};
// les línies d'una secció: "- " són punts (seguits, una llista), "> " una cita, la resta paràgrafs
const cosNota = (linies) => {
	let html = '';
	let punts = [];
	let cita = [];
	const tancar = () => {
		if (punts.length) html += `<ul>${punts.map((x) => `<li>${textNota(x)}</li>`).join('')}</ul>`;
		if (cita.length) html += `<blockquote>${textNota(cita.join(' '))}</blockquote>`; // les línies seguides de "> ", una sola cita
		punts = [];
		cita = [];
	};
	for (const l of linies) {
		const tipus = !l ? '' : l.startsWith('- ') || l.startsWith('* ') ? 'punt' : l.startsWith('>') ? 'cita' : 'p';
		if ((tipus !== 'punt' && punts.length) || (tipus !== 'cita' && cita.length)) tancar();
		if (tipus === 'punt') punts.push(l.slice(2));
		else if (tipus === 'cita') cita.push(l.replace(/^>\s?/, ''));
		else if (tipus === 'p') html += `<p>${textNota(l)}</p>`;
	}
	tancar();
	return html;
};

function vistaProjecte() {
	const p = estat.projectes[estat.projecte];
	const v = estat.dades.vitrina.find((x) => x.id === estat.projecte);
	return `<div class="fitxa" role="dialog" aria-modal="true" aria-label="${esc(p.titol)}">
	<div class="fitxa-barra"><button type="button" class="rodo" data-tancar aria-label="Tornar a la vitrina">${icona('enrere', 18)}</button></div>
	<div class="fitxa-cos">
		<header class="fitxa-cap">
			<span class="medalla">${icona(v?.icona ?? 'espurna', 30)}</span>
			<div><h1>${esc(p.titol)}</h1>${p.actualitzat ? `<small>Tocat el ${esc(p.actualitzat.split('-').reverse().join('/'))}</small>` : ''}</div>
		</header>
		<p class="fitxa-resum">${textNota(p.resum)}</p>
		${v?.web ? `<a class="fitxa-web" href="${esc(v.web)}" target="_blank" rel="noopener">Obrir la web ${icona('fletxa', 14)}</a>` : ''}
		${
			p.pendents?.length
				? `<section class="fitxa-pendents"><h2 class="etiqueta">${icona('cadenat', 12)} Què falta</h2><ol>${p.pendents.map((x) => `<li>${textNota(x)}</li>`).join('')}</ol></section>`
				: ''
		}
		${(p.seccions ?? [])
			.filter((x) => x.linies.some(Boolean))
			.map((x) => `<section class="fitxa-seccio">${x.titol ? `<h2>${esc(x.titol)}</h2>` : ''}${cosNota(x.linies)}</section>`)
			.join('')}
	</div>
</div>`;
}

function vistaLector() {
	const llista = llistaLector();
	return `<div class="lector" role="dialog" aria-modal="true" aria-label="Notícies">
	<div class="lector-barra">
		<button type="button" class="rodo" data-tancar aria-label="Tancar">${icona('tancar', 18)}</button>
		<span class="lector-compte" id="compte">${estat.lector + 1} / ${llista.length}</span>
		<button type="button" class="rodo pas" data-pas="-1" aria-label="Notícia anterior">${icona('enrere', 18)}</button>
		<button type="button" class="rodo pas" data-pas="1" aria-label="Notícia següent">${icona('endavant', 18)}</button>
		<span class="lector-punts">${llista.map((_, i) => `<i class="${i === estat.lector ? 'ara' : ''}"></i>`).join('')}</span>
	</div>
	<div class="lector-pistes" id="pistes">${llista
		.map((t) => {
			const vot = estat.vots[t.id] ?? 0;
			const perTu = estat.personal?.[t.id];
			return `<article class="pagina" data-id="${t.id}">
		${foto(t, 'pagina-foto')}
		<div class="pagina-cos">
			${etiqueta(t.tema, t.nova, t.actualitzada)}
			<h2>${esc(t.titol)}</h2>
			${abans(t)}
			${xifra(t, 'xifra gran')}
			<p class="entradeta">${esc(t.frase)}</p>
			${
				cosNoticia(t)
					? cosHtml(t, haPassat(t, true))
					: `${haPassat(t)}<section class="explica"><h3>${t.actualitzacions?.length ? 'D’on venia' : 'Què passa'}</h3>${(Array.isArray(t.que_passa) ? t.que_passa : [t.que_passa]).map((x) => `<p>${esc(x)}</p>`).join('')}</section>`
			}
			${t.dades?.length ? `<section><h3>Les dades</h3><dl class="dades">${t.dades.map((d) => `<div><dt>${esc(d.valor)}</dt><dd>${esc(d.que)}</dd></div>`).join('')}</dl></section>` : ''}
			${
				t.fotos?.length
					? `<div class="fotos">${t.fotos.map((f) => `<figure><img src="${esc(f.url)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.closest('figure').remove()"><figcaption>${esc(f.font)}</figcaption></figure>`).join('')}</div>`
					: ''
			}
			${
				!t.te_per_que
					? ''
					: perTu
						? `<section class="per-tu"><h3>Per què t’importa</h3><p>${esc(perTu)}</p></section>`
						: `<section class="per-tu tancat"><h3>${icona('cadenat', 12)} Per què t’importa</h3><p>Posa el codi a la portada per veure-ho.</p></section>`
			}
			${t.que_canvia ? `<section><h3>Què pot canviar</h3><p>${esc(t.que_canvia)}</p></section>` : ''}
			${
				t.toca?.length
					? `<section class="que-et-fa"><h3>Què li fa al que tens o mires</h3><ul>${t.toca.map((x) => `<li>${pastilla(x)}<p>${esc(x.per_que)}</p></li>`).join('')}</ul></section>`
					: ''
			}
			<footer class="fonts">${t.fonts.map((f) => `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.nom)} ${icona('fletxa', 12)}</a>`).join('')}</footer>
		</div>
		<div class="vots">
			<button type="button" data-vot="1" data-id="${t.id}" data-clau="${clau(t)}" aria-pressed="${vot === 1}">${icona('amunt', 18)} M’interessa</button>
			<button type="button" data-vot="-1" data-id="${t.id}" data-clau="${clau(t)}" aria-pressed="${vot === -1}">${icona('avall', 18)} Em sobra</button>
		</div>
	</article>`;
		})
		.join('')}</div>
</div>`;
}

// els botons de dalt a la dreta: amagar els diners (si n'hi ha) i el mode clar o fosc
const botonsMarca = () => `${estat.diners || estat.despeses ? `<button type="button" data-amagar-diners aria-pressed="${estat.amagat}" aria-label="${estat.amagat ? 'Mostrar els meus diners' : 'Amagar els meus diners'}">${iconaPlena(estat.amagat ? 'ull-tancat' : 'ull', 22)}</button>` : ''}<button type="button" data-mode aria-label="${modeClar() ? 'Passar al mode fosc' : 'Passar al mode clar'}">${iconaPlena(modeClar() ? 'lluna' : 'sol', 22)}</button>`;
const cap = (x) => capcalera({...x, marca: botonsMarca()});
// el que canvia tota la pantalla (de pestanya, de clar a fosc) es fon en lloc de saltar, si el mòbil en sap
const fondre = (fes) => {
	if (!document.startViewTransition || quiet() || document.hidden) return fes();
	document.startViewTransition(fes);
};
// canviar de pantalla: a dalt de tot i amb l'entrada animada (només aquí: en tocar un botó de dins, la pàgina no torna a entrar)
function anar(vista, part) {
	estat.vista = vista;
	estat.mercatSencer = part === 'setmana';
	if (part) estat.vistaMercat = part;
	refreshLlegides();
	const app = document.getElementById('app');
	fondre(() => {
		app.classList.add('entra');
		pintar();
		window.scrollTo(0, 0);
	});
	setTimeout(() => app.classList.remove('entra'), 900);
}

function pintar() {
	const app = document.getElementById('app');
	if (!AMB_ACTIVITAT && (estat.vista === 'activitat' || estat.vista === 'iphone')) estat.vista = 'avui';
	if (!AMB_IDEES && estat.vista === 'idees') estat.vista = 'avui';
	if (estat.error && !estat.dades) {
		app.innerHTML = `<main class="pantalla"><p class="buit">${esc(estat.error)}</p></main>`;
		return;
	}
	if (!estat.dades) {
		app.innerHTML = `<main class="pantalla"><p class="buit carregant">Carregant…</p></main>`;
		return;
	}
	const TECLES = [['avui', 'casa', 'Avui'], ...(AMB_ACTIVITAT ? [['activitat', 'peus', 'Activitat']] : []), ['llista', 'llista', 'Llista'], ['noticies', 'noticies', 'Notícies'], ['mercat', 'mercat', 'Inversions'], ['despeses', 'cartera', 'Despeses']];
	const n = noves();
	app.innerHTML = `
	<main class="pantalla v-${estat.vista}">${{avui: vistaAvui, activitat: vistaActivitat, llista: vistaLlista, despeses: vistaDespeses, idees: vistaIdees, noticies: vistaNoticies, mercat: vistaMercat, vitrina: vistaVitrina, iphone: vistaIphone}[estat.vista]()}</main>
	${avisDesat()}
	<nav class="pestanyes" aria-label="Seccions">${TECLES.map(([id, dibuix, nom]) => `<button type="button" data-vista="${id}" ${estat.vista === id ? 'aria-current="page"' : ''}>${estat.vista === id ? '<em class="pindola"></em>' : ''}${iconaPlena(dibuix, 23)}<span>${nom}</span>${id === 'noticies' && n ? `<i class="pastilla" aria-label="${n} per llegir">${n}</i>` : ''}</button>`).join('')}</nav>
	${estat.lector !== null ? vistaLector() : ''}
	${estat.carta ? vistaCarta() : ''}
	${estat.projecte && estat.projectes?.[estat.projecte] ? vistaProjecte() : ''}`;
	posarLaLlum();
	document.querySelector('.filtres [aria-pressed="true"]')?.scrollIntoView({inline: 'center', block: 'nearest'});
	document.body.classList.toggle('llegint', estat.lector !== null || !!estat.projecte);
	if (estat.lector !== null) {
		const pistes = document.getElementById('pistes');
		pistes.scrollLeft = estat.lector * pistes.clientWidth;
		pistes.addEventListener('scroll', () => {
			const i = Math.round(pistes.scrollLeft / pistes.clientWidth);
			if (i === estat.lector) return;
			estat.lector = i;
			llegir(clau(llistaLector()[i]));
			document.getElementById('compte').textContent = `${i + 1} / ${llistaLector().length}`;
			document.querySelectorAll('.lector-punts i').forEach((p, j) => p.classList.toggle('ara', j === i));
		});
	}
}

function obrirLector(i) {
	estat.lector = i;
	llegir(clau(llistaLector()[i]));
	history.pushState({lector: true}, ''); // el botó d'enrere del mòbil tanca el lector en lloc de sortir de l'app
	pintar();
}
function tancarLector() {
	if (estat.lector === null) return;
	estat.lector = null;
	estat.lectorIds = null;
	refreshLlegides(); // les que acaba de llegir baixen a "Ja llegides"
	pintar();
}
window.addEventListener('popstate', () => {
	if (estat.projecte) {
		estat.projecte = null;
		pintar();
	} else tancarLector();
});

document.addEventListener('click', (ev) => {
	const amagar = ev.target.closest('[data-amagar-diners]');
	if (amagar) {
		estat.amagat = !estat.amagat;
		guardat.posar('reshi-amagar-diners', estat.amagat ? 1 : 0);
		pintar();
		return;
	}
	const filaSim = ev.target.closest('[data-sim-fila]');
	if (filaSim) {
		estat.simPreu = filaSim.dataset.simFila;
		const input = document.getElementById('sim-preu');
		const res = document.getElementById('sim-res');
		if (input) input.value = estat.simPreu;
		const actius = actiusSimulables(estat.diners);
		const actiu = actius.find((x) => x.id === estat.simActiu) ?? actius[0];
		if (res && actiu) res.innerHTML = htmlResultatSim(actiu, estat.simPreu, estat.diners?.costos);
		return;
	}
	const b = ev.target.closest('button');
	if (!b) return;
	if (b.hasAttribute('data-intro')) {
		b.setAttribute('aria-expanded', String(b.getAttribute('aria-expanded') !== 'true'));
		return;
	}
	if (b.dataset.perBotiga) {
		estat.perBotiga = b.dataset.perBotiga === '1';
		guardat.posar('reshi-per-botiga', estat.perBotiga);
		pintar();
		return;
	}
	if (b.dataset.gsMes) {
		estat.gsMes = b.dataset.gsMes;
		estat.gsObert = null;
		pintar();
		return;
	}
	if (b.dataset.gsVista || b.dataset.gsInv) {
		if (b.dataset.gsVista) estat.gsVista = b.dataset.gsVista;
		else estat.gsInv = Number(b.dataset.gsInv);
		pintar();
		return;
	}
	if (b.dataset.gsObre) {
		estat.gsObert = estat.gsObert === b.dataset.gsObre ? null : b.dataset.gsObre;
		pintar();
		return;
	}
	if (b.dataset.ivQuina) {
		estat.ivQuina = b.dataset.ivQuina;
		pintar();
		if (b.hasAttribute('data-iv-dalt')) window.scrollTo({top: 0, behavior: 'smooth'});
		return;
	}
	if (b.dataset.ivNoticia) {
		estat.lectorIds = noticiesMeves(estat.dades.edicio.targetes, estat.diners.cartera).map((t) => t.id);
		obrirLector(Math.max(0, estat.lectorIds.indexOf(b.dataset.ivNoticia)));
		return;
	}
	if (b.hasAttribute('data-mercat-sencer')) {
		estat.mercatSencer = true;
		pintar();
		window.scrollTo(0, 0);
		return;
	}
	if (b.dataset.part && !b.dataset.vista) {
		estat.vistaMercat = b.dataset.part;
		const y = scrollY;
		pintar();
		// si ja havia baixat, la part nova comença sota els botons
		const top = document.querySelector('.s-seg.quatre').offsetTop - 12;
		window.scrollTo(0, Math.min(y, top));
		return;
	}
	if (b.dataset.noticiaAvui) {
		estat.lectorIds = [...meves()].sort(ordre).map((t) => t.id);
		obrirLector(Math.max(0, estat.lectorIds.indexOf(b.dataset.noticiaAvui)));
		return;
	}
	if (b.dataset.simActiu) {
		estat.simActiu = b.dataset.simActiu;
		const actiu = actiusSimulables(estat.diners).find((x) => x.id === estat.simActiu);
		estat.simPreu = preuDefecteSim(actiu);
		pintar();
		return;
	}
	if (b.dataset.vista) {
		anar(b.dataset.vista, b.dataset.part);
	} else if (b.dataset.copiar !== undefined) {
		// el que s'ha d'escriure a les dreceres, al porta-retalls (i si no es pot, seleccionat per copiar-lo a mà)
		const aMa = () => getSelection().selectAllChildren(b.querySelector('code'));
		const fet = () => {
			b.classList.add('copiat');
			b.querySelector('span').innerHTML = `${icona('fet', 14)} Copiat`;
		};
		if (navigator.clipboard) navigator.clipboard.writeText(b.dataset.copiar).then(fet, aMa);
		else aMa();
	} else if (b.dataset.noticiaMercat) {
		// des del Mercat: el lector passa les notícies de mercat, començant per la clicada
		estat.lectorIds = idsMercat();
		obrirLector(Math.max(0, estat.lectorIds.indexOf(b.dataset.noticiaMercat)));
	} else if (b.dataset.noticiaCartera) {
		// des d'un punt d'una línia: el lector passa les notícies del Mercat, començant per la clicada
		estat.lectorIds = idsMercat();
		if (!estat.lectorIds.includes(b.dataset.noticiaCartera)) estat.lectorIds.unshift(b.dataset.noticiaCartera);
		obrirLector(Math.max(0, estat.lectorIds.indexOf(b.dataset.noticiaCartera)));
	} else if (b.dataset.filtreLlista) {
		estat.filtreLlista = b.dataset.filtreLlista;
		pintar();
	} else if (b.hasAttribute('data-carta')) {
		estat.carta = true;
		pintar();
	} else if (b.hasAttribute('data-tancar-carta')) {
		estat.carta = false;
		pintar();
	} else if (b.dataset.mesDespeses) {
		estat.mesDespeses = b.dataset.mesDespeses;
		pintar();
	} else if (b.dataset.mes) {
		estat.mesAct = Math.min(0, estat.mesAct + Number(b.dataset.mes));
		pintar();
	} else if (b.hasAttribute('data-mode')) {
		fondre(() => {
			posarMode(modeClar() ? 'fosc' : 'clar');
			pintar();
		});
		pintar();
	} else if (b.hasAttribute('data-gimnas')) {
		apuntar({dia: avui(), gimnas: !dadesActivitat().dies[avui()]?.gimnas});
		pintar();
	} else if (b.hasAttribute('data-llegir-totes')) {
		for (const t of estat.dades.edicio.targetes) estat.vistes.add(clau(t));
		desarVistes();
		refreshLlegides();
		pintar();
	} else if (b.dataset.projecte) {
		const obert = !!estat.projecte;
		estat.projecte = b.dataset.projecte;
		if (!obert) history.pushState({projecte: true}, ''); // el botó d'enrere torna a la vitrina
		pintar();
		document.querySelector('.fitxa')?.scrollTo(0, 0);
	} else if (b.dataset.filtreToca) {
		estat.filtreToca = estat.filtreToca === b.dataset.filtreToca ? null : b.dataset.filtreToca;
		pintar();
	} else if (b.dataset.filtre) {
		estat.filtre = b.dataset.filtre;
		pintar();
	} else if (b.dataset.obrir !== undefined) {
		obrirLector(Number(b.dataset.obrir));
	} else if (b.dataset.pas) {
		const pistes = document.getElementById('pistes');
		pistes.scrollBy({left: Number(b.dataset.pas) * pistes.clientWidth, behavior: quiet() ? 'auto' : 'smooth'});
	} else if (b.hasAttribute('data-tancar')) {
		history.back();
	} else if (b.dataset.vot) {
		const v = Number(b.dataset.vot);
		const id = b.dataset.id;
		// treure un vot és un 0 (no esborrar-lo): així Reshi també el treu
		estat.vots[id] = estat.vots[id] === v ? 0 : v;
		guardat.posar('reshi-vots', estat.vots);
		llegir(b.dataset.clau ?? id);
		enviarAviat();
		b.parentElement.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(estat.vots[id] === Number(x.dataset.vot))));
	}
});

document.addEventListener('submit', (ev) => {
	if (ev.target.id !== 'form-nota') return;
	ev.preventDefault();
	const text = String(new FormData(ev.target).get('text') ?? '').trim();
	if (!text) return;
	const ara = new Date();
	estat.notes.push({id: `${ara.getTime().toString(36)}-${Math.random().toString(36).slice(2, 6)}`, text, quan: ara.toISOString().slice(0, 16).replace('T', ' ')});
	guardat.posar('reshi-notes', estat.notes);
	ev.target.reset();
	estat.bustia = navigator.onLine ? 'Enviant…' : 'Desada al mòbil: arribarà quan hi hagi connexió.';
	if (estat.vista === 'idees') pintar();
	document.getElementById('bustia-estat').textContent = estat.bustia;
	enviar();
});

document.addEventListener('submit', async (ev) => {
	if (ev.target.id !== 'form-codi') return;
	ev.preventDefault();
	const codi = new FormData(ev.target).get('codi') ?? '';
	try {
		aplicar(await obrir(codi));
		estat.error = null;
		guardat.posar('reshi-codi', codi);
	} catch {
		estat.error = 'Aquest codi no obre res. Mira’l a Reshi, a l’ordinador.';
	}
	pintar();
});

document.addEventListener('input', (ev) => {
	if (ev.target.id !== 'sim-preu') return;
	const net = ev.target.value.replace(/[^\d.,]/g, '');
	if (net !== ev.target.value) ev.target.value = net;
	estat.simPreu = net;
	const res = document.getElementById('sim-res');
	const actius = actiusSimulables(estat.diners);
	const actiu = actius.find((x) => x.id === estat.simActiu) ?? actius[0];
	if (res && actiu) res.innerHTML = htmlResultatSim(actiu, net, estat.diners?.costos);
});

document.addEventListener('keydown', (ev) => {
	if (ev.key === 'Escape' && (estat.projecte || estat.carta)) {
		if (estat.projecte) return history.back();
		estat.carta = false;
		return pintar();
	}
	if (estat.lector === null) return;
	const pistes = document.getElementById('pistes');
	if (ev.key === 'Escape') history.back();
	if (ev.key === 'ArrowRight') pistes.scrollBy({left: pistes.clientWidth, behavior: quiet() ? 'auto' : 'smooth'});
	if (ev.key === 'ArrowLeft') pistes.scrollBy({left: -pistes.clientWidth, behavior: quiet() ? 'auto' : 'smooth'});
});

async function arrencar() {
	delFragment(); // si l'ha obert una drecera (passos o gimnàs)
	pintar();
	try {
		const [dades, privat] = await Promise.all([fetch('dades.json', {cache: 'no-cache'}).then((r) => r.json()), fetch('privat.json', {cache: 'no-cache'}).then((r) => r.json())]);
		estat.dades = dades;
		estat.privat = privat;
		refreshLlegides();
		const codi = guardat.llegir('reshi-codi', null);
		if (codi) aplicar(await obrir(codi).catch(() => null)); // si el codi ha canviat, es torna a demanar
	} catch {
		estat.error = 'No he pogut carregar les notícies. Torna-ho a provar quan tinguis connexió.';
	}
	pintar();
}
arrencar();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

// Reshi Capital i Reshi Risc es poden fer petits: el títol fa de botó i se'n recorda (en aquest mòbil)
function plegat(clau) {
	return guardat.llegir('reshi-plegat', {})[clau] === true;
}
function titolPlegable(clau, titol, resum) {
	return `<button type="button" class="m-titol m-plegable" data-plegar="${clau}" aria-expanded="${!plegat(clau)}"><span class="m-plegable-nom">${titol}</span><span class="m-plegable-resum">${esc(resum)}</span>${icona('endavant', 18)}</button>`;
}
document.addEventListener('click', (ev) => {
	const b = ev.target.closest('[data-plegar]');
	if (!b) return;
	const tots = guardat.llegir('reshi-plegat', {});
	tots[b.dataset.plegar] = !tots[b.dataset.plegar];
	guardat.posar('reshi-plegat', tots);
	b.closest('section')?.classList.toggle('plegat', tots[b.dataset.plegar]);
	b.setAttribute('aria-expanded', String(!tots[b.dataset.plegar]));
});
