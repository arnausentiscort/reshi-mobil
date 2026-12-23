// El cos d'una notícia amb el format nou (des del 21/12/2026), igual a Reshi (ordinador) i al mòbil:
//   que_ha_passat  2-3 frases planeres, sense noms de científics ni institucions ni tecnicismes
//   que_pot_passar les conseqüències reals per a la gent
//   aprendre       el detall tècnic (noms, institucions, com funciona), plegat
//   grafic         opcional: barres per comparar (abans/després, una cosa contra una altra) o una part d'un total
// Les paraules clau van entre **dobles asteriscs** i surten ressaltades. Les notícies d'abans (que_passa) no tenen res
// d'això: cosNoticia() torna null i la vista les pinta com sempre.

const escapa = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]);

/** Un text amb **paraules clau** a HTML: tot escapat, les clau dins de <strong class="clau">. */
// la foto de la notícia; si la de la font és un logo o la imatge genèrica de compartir, una altra que sigui una foto de debò
const GENERICA = /logo|default|placeholder|\/(og|share|social)[-_a-z]*\.(jpe?g|png|webp)/i;
export const fotoDe = (n) => {
	const una = n?.fotos?.find((f) => !GENERICA.test(f.url))?.url;
	return n?.imatge && !GENERICA.test(n.imatge) ? n.imatge : (una ?? n?.imatge ?? null);
};

export function resalta(text) {
	return String(text ?? '')
		.split(/\*\*(.+?)\*\*/g)
		.map((tros, i) => (i % 2 ? `<strong class="clau">${escapa(tros)}</strong>` : escapa(tros.replace(/\*\*/g, ''))))
		.join('');
}

const llista = (x) => (Array.isArray(x) ? x : x ? [x] : []).map((p) => String(p).trim()).filter(Boolean);

/** El gràfic, comprovat: null si no es pot dibuixar bé. Les barres es mesuren contra la més gran (mínim un 3 % perquè
 * es vegin); la part és un percentatge de 0 a 100. */
export function graficNet(g) {
	if (!g || typeof g !== 'object') return null;
	const titol = String(g.titol ?? '').trim();
	if (g.tipus === 'barres') {
		const barres = (Array.isArray(g.barres) ? g.barres : []).filter((b) => b && Number.isFinite(Number(b.valor)) && Number(b.valor) >= 0 && String(b.nom ?? '').trim());
		if (barres.length < 2 || barres.length > 5) return null;
		const max = Math.max(...barres.map((b) => Number(b.valor)));
		if (!(max > 0)) return null;
		return {
			tipus: 'barres',
			titol,
			barres: barres.map((b) => ({nom: String(b.nom).trim(), text: String(b.text ?? b.valor).trim(), pct: Math.max(3, (Number(b.valor) / max) * 100), destaca: !!b.destaca})),
		};
	}
	if (g.tipus === 'part') {
		const pct = Number(g.pct);
		if (!Number.isFinite(pct) || pct < 0 || pct > 100) return null;
		return {tipus: 'part', titol, pct, text: String(g.text ?? `${pct} %`).trim(), nom: String(g.nom ?? '').trim()};
	}
	return null;
}

export function graficHtml(g) {
	const net = graficNet(g);
	if (!net) return '';
	const cap = net.titol ? `<figcaption>${escapa(net.titol)}</figcaption>` : '';
	if (net.tipus === 'part') {
		return `<figure class="nt-grafic part" role="img" aria-label="${escapa(`${net.titol}: ${net.text} ${net.nom}`)}">${cap}
			<div class="nt-grafic-xifra"><b>${escapa(net.text)}</b>${net.nom ? `<span>${escapa(net.nom)}</span>` : ''}</div>
			<div class="nt-grafic-pista"><i style="width:${net.pct}%"></i></div></figure>`;
	}
	return `<figure class="nt-grafic barres" role="img" aria-label="${escapa(`${net.titol}: ${net.barres.map((b) => `${b.nom} ${b.text}`).join(', ')}`)}">${cap}
		${net.barres
			.map(
				(b) => `<div class="nt-grafic-fila${b.destaca ? ' destaca' : ''}"><div class="nt-grafic-noms"><span>${escapa(b.nom)}</span><b>${escapa(b.text)}</b></div><div class="nt-grafic-pista"><i style="width:${b.pct.toFixed(1)}%"></i></div></div>`,
			)
			.join('')}</figure>`;
}

/** Les parts noves d'una notícia, o null si és de les d'abans. */
export function cosNoticia(t) {
	const haPassat = llista(t?.que_ha_passat);
	if (!haPassat.length) return null;
	return {haPassat, potPassar: llista(t.que_pot_passar), aprendre: llista(t.aprendre), grafic: graficNet(t.grafic) ? t.grafic : null};
}

/** El cos sencer en HTML: Què ha passat, el gràfic, Què pot passar i, plegat, Per aprendre més. `ultimaHora` és l'HTML
 * de les actualitzacions (si n'hi ha), que va primer. */
export function cosHtml(t, ultimaHora = '') {
	const c = cosNoticia(t);
	if (!c) return '';
	const paras = (xs) => xs.map((p) => `<p>${resalta(p)}</p>`).join('');
	return `${ultimaHora}<section class="nt-part ha-passat-ara"><h3>${t.actualitzacions?.length ? 'Com va començar' : 'Què ha passat'}</h3>${paras(c.haPassat)}</section>
		${c.grafic ? graficHtml(c.grafic) : ''}
		${c.potPassar.length ? `<section class="nt-part pot-passar"><h3>Què pot passar</h3>${paras(c.potPassar)}</section>` : ''}
		${c.aprendre.length ? `<details class="nt-aprendre"><summary>Per aprendre més</summary><div>${paras(c.aprendre)}</div></details>` : ''}`;
}
