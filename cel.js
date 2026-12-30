// El cel de Reshi: el de debò, ara mateix, sobre Barcelona. Ho calcula tot aquí (sense xarxa): on és el sol, a quina hora surt i
// es pon, la lluna amb la seva fase i les estrelles més brillants que hi ha cap al sud. Ho fan servir l'ordinador i el mòbil.
//   astres(data)                     -> sol, lluna, sortida i posta del dia
//   colorsDelCel(altura del sol)     -> els tres colors del cel (dalt, mig, horitzó) i el de la llum
//   pintarCel(llenç, opcions)        -> el pinta (WebGL per al cel, un segon llenç per a les estrelles i la lluna)

const LLOC = {lat: 41.39, lon: 2.17};
const R = Math.PI / 180;
const {sin, cos, tan, asin, atan2, PI} = Math;
const mod = (x, m) => ((x % m) + m) % m;
const dies2000 = (d) => d.getTime() / 864e5 + 2440587.5 - 2451545;

// de coordenades del cel (ascensió i declinació, en graus) a l'horitzó: altura i azimut (0 = nord, 90 = est)
const aHoritzo = (ra, dec, n) => {
	const H = (mod(18.697374558 + 24.06570982441908 * n, 24) * 15 + LLOC.lon - ra) * R;
	const f = LLOC.lat * R;
	const d = dec * R;
	return {alt: asin(sin(f) * sin(d) + cos(f) * cos(d) * cos(H)) / R, az: mod(atan2(-sin(H), tan(d) * cos(f) - sin(f) * cos(H)) / R, 360)};
};
const ecliptica = (lon, lat, n) => {
	const e = (23.439 - 4e-7 * n) * R;
	const l = lon * R;
	const b = lat * R;
	return {ra: mod(atan2(sin(l) * cos(e) - tan(b) * sin(e), cos(l)) / R, 360), dec: asin(sin(b) * cos(e) + cos(b) * sin(e) * sin(l)) / R};
};
const lonSol = (n) => {
	const g = (357.528 + 0.9856003 * n) * R;
	return mod(280.46 + 0.9856474 * n + 1.915 * sin(g) + 0.02 * sin(2 * g), 360);
};
export const sol = (data) => {
	const n = dies2000(data);
	const p = ecliptica(lonSol(n), 0, n);
	return aHoritzo(p.ra, p.dec, n);
};
export const lluna = (data) => {
	const n = dies2000(data);
	const M = (134.963 + 13.064993 * n) * R;
	const F = (93.272 + 13.22935 * n) * R;
	const D = (297.85 + 12.190749 * n) * R;
	const Ms = (357.528 + 0.9856003 * n) * R;
	const lon = 218.316 + 13.176396 * n + 6.289 * sin(M) + 1.274 * sin(2 * D - M) + 0.658 * sin(2 * D) + 0.214 * sin(2 * M) - 0.186 * sin(Ms) - 0.114 * sin(2 * F);
	const p = ecliptica(lon, 5.128 * sin(F), n);
	const fase = mod(lon - lonSol(n), 360); // 0 nova, 90 quart creixent, 180 plena
	return {...aHoritzo(p.ra, p.dec, n), fase, llum: (1 - cos(fase * R)) / 2};
};
const NOMS_FASE = ['Lluna nova', 'Lluna creixent', 'Quart creixent', 'Lluna gibosa creixent', 'Lluna plena', 'Lluna gibosa minvant', 'Quart minvant', 'Lluna minvant'];
export const nomFase = (fase) => NOMS_FASE[Math.floor(mod(fase + 22.5, 360) / 45)];

let memoria = null;
// la sortida i la posta del dia (el centre del sol a 0,83 graus sota l'horitzó)
export const astres = (data) => {
	const clau = data.toDateString();
	if (memoria?.clau !== clau) {
		const mig = new Date(data.getFullYear(), data.getMonth(), data.getDate());
		let surt = null;
		let pon = null;
		let abans = sol(mig).alt;
		for (let m = 2; m <= 1440; m += 2) {
			const t = new Date(mig.getTime() + m * 6e4);
			const a = sol(t).alt;
			if (abans < -0.83 && a >= -0.83) surt = t;
			if (abans >= -0.83 && a < -0.83) pon = t;
			abans = a;
		}
		memoria = {clau, surt, pon};
	}
	return {sol: sol(data), lluna: lluna(data), surt: memoria.surt, pon: memoria.pon};
};

// --- els colors, segons on és el sol: [altura, dalt, mig, horitzó, llum del voltant del sol, quanta] ---
const CLAUS = [
	[-18, '#04060d', '#090d19', '#131828', '#1b2136', 0],
	[-12, '#060a17', '#0e152b', '#262b45', '#4a3f5c', 0.12],
	[-6, '#0b1631', '#27315a', '#8d5a58', '#e07a45', 0.55],
	[-2, '#152a55', '#4f5784', '#d08a5e', '#ffa45c', 0.95],
	[3, '#1d447b', '#6484b0', '#e6b988', '#ffc27a', 0.8],
	[12, '#1d528f', '#5389bd', '#bcd0db', '#fff0d2', 0.35],
	[35, '#184f8f', '#3f82bf', '#a3c8de', '#fff8e8', 0.22],
];
const lineal = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);
const aHex = (c) => `#${c.map((x) => Math.round(255 * Math.min(1, Math.max(0, x)) ** (1 / 2.2)).toString(16).padStart(2, '0')).join('')}`;
const entre = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
export const colorsDelCel = (alt, exposicio = 1) => {
	const i = Math.max(0, Math.min(CLAUS.length - 2, CLAUS.findIndex((c) => alt < c[0]) - 1 + (alt >= CLAUS.at(-1)[0] ? CLAUS.length : 0)));
	const [a, b] = [CLAUS[i], CLAUS[i + 1]];
	const t = Math.min(1, Math.max(0, (alt - a[0]) / (b[0] - a[0])));
	const e = 1 - (1 - exposicio) * Math.min(1, Math.max(0, (alt + 6) / 10)); // el mode fosc abaixa el dia, no la nit
	const c = (k) => entre(lineal(a[k]), lineal(b[k]), t).map((x) => x * e);
	return {dalt: c(1), mig: c(2), baix: c(3), llum: c(4), quanta: a[5] + (b[5] - a[5]) * t};
};
export const colorsCss = (alt, exposicio) => {
	const c = colorsDelCel(alt, exposicio);
	return {dalt: aHex(c.dalt), mig: aHex(c.mig), baix: aHex(c.baix)};
};

// --- les estrelles: [nom, ascensió (h), declinació (graus), magnitud]. Les més brillants que es veuen des d'aquí. ---
const ESTRELLES = [
	['Sírius', 6.752, -16.72, -1.46], ['Arcturus', 14.261, 19.18, -0.05], ['Vega', 18.616, 38.78, 0.03], ['Capella', 5.278, 46.0, 0.08], ['Rigel', 5.242, -8.2, 0.13],
	['Proció', 7.655, 5.22, 0.34], ['Betelgeuse', 5.919, 7.41, 0.5], ['Altair', 19.846, 8.87, 0.77], ['Aldebaran', 4.599, 16.51, 0.86], ['Antares', 16.49, -26.43, 1.06],
	['Espiga', 13.42, -11.16, 0.97], ['Pòl·lux', 7.755, 28.03, 1.14], ['Fomalhaut', 22.961, -29.62, 1.16], ['Deneb', 20.69, 45.28, 1.25], ['Règul', 10.139, 11.97, 1.4],
	['Adhara', 6.977, -28.97, 1.5], ['Càstor', 7.577, 31.89, 1.58], ['Bellatrix', 5.419, 6.35, 1.64], ['Elnath', 5.438, 28.61, 1.65], ['Alnilam', 5.604, -1.2, 1.69],
	['Alnitak', 5.679, -1.94, 1.74], ['Mintaka', 5.533, -0.3, 2.23], ['Saiph', 5.796, -9.67, 2.06], ['Mirfak', 3.405, 49.86, 1.79], ['Wezen', 7.14, -26.39, 1.84],
	['Alhena', 6.629, 16.4, 1.92], ['Mirzam', 6.378, -17.96, 1.98], ['Alfard', 9.46, -8.66, 1.98], ['Hamal', 2.12, 23.46, 2.0], ['Diphda', 0.726, -17.99, 2.02],
	['Menkalinan', 5.992, 44.95, 1.9], ['Mirach', 1.162, 35.62, 2.05], ['Alpheratz', 0.14, 29.09, 2.06], ['Algol', 3.136, 40.96, 2.12], ['Almach', 2.065, 42.33, 2.17],
	['Denèbola', 11.818, 14.57, 2.13], ['Algieba', 10.333, 19.84, 2.2], ['Rasalhague', 17.582, 12.56, 2.07], ['Alphecca', 15.578, 26.71, 2.23], ['Nunki', 18.921, -26.3, 2.05],
	['Kaus Australis', 18.403, -34.38, 1.85], ['Shaula', 17.56, -37.1, 1.62], ['Sadr', 20.37, 40.26, 2.23], ['Enif', 21.736, 9.88, 2.39], ['Scheat', 23.063, 28.08, 2.42],
	['Markab', 23.079, 15.21, 2.48], ['Algenib', 0.22, 15.18, 2.84], ['Menkar', 3.038, 4.09, 2.53], ['Alcíone', 3.791, 24.11, 2.87], ['Arneb', 5.546, -17.82, 2.58],
	['Nihal', 5.471, -20.76, 2.84], ['Aludra', 7.402, -29.3, 2.45], ['Furud', 6.338, -30.06, 3.02], ['Gomeisa', 7.453, 8.29, 2.9], ['Tejat', 6.383, 22.51, 2.88],
	['Mebsuta', 6.732, 25.13, 2.98], ['Zeta Tauri', 5.627, 21.14, 3.0], ['Meissa', 5.585, 9.93, 3.39], ['Hatsya', 5.591, -5.91, 2.77], ['Cursa', 5.131, -5.09, 2.79],
	['Zaurak', 3.967, -13.51, 2.95], ['Sheratan', 1.911, 20.81, 2.64], ['Ruchbah', 1.43, 60.24, 2.68], ['Zosma', 11.235, 20.52, 2.56], ['Porrima', 12.694, -1.45, 2.74],
	['Vindemiatrix', 13.036, 10.96, 2.83], ['Izar', 14.75, 27.07, 2.37], ['Muphrid', 13.911, 18.4, 2.68], ['Zubeneschamali', 15.283, -9.38, 2.61], ['Zubenelgenubi', 14.848, -16.04, 2.75],
	['Dschubba', 16.006, -22.62, 2.32], ['Acrab', 16.091, -19.81, 2.62], ['Unukalhai', 15.738, 6.43, 2.63], ['Kornephoros', 16.504, 21.49, 2.77], ['Sabik', 17.173, -15.72, 2.43],
	['Tarazed', 19.771, 10.61, 2.72], ['Albireo', 19.512, 27.96, 3.05], ['Aljanah', 20.77, 33.97, 2.48], ['Deneb Algedi', 21.784, -16.13, 2.87], ['Sadalsuud', 21.526, -5.57, 2.9],
	['Sadalmelik', 22.096, -0.32, 2.95], ['Gienah', 12.263, -17.54, 2.59], ['Kraz', 12.573, -23.4, 2.65], ['Algorab', 12.498, -16.52, 2.94], ['Alkaid', 13.792, 49.31, 1.86],
	['Cor Caroli', 12.934, 38.32, 2.89], ['Naos', 8.06, -40.0, 2.25], ['Suhail', 9.133, -43.43, 2.21], ['Sulafat', 18.982, 32.69, 3.24], ['Sheliak', 18.835, 33.36, 3.5],
	['Mu Leonis', 9.879, 26.01, 3.88], ['Adhafera', 10.278, 23.42, 3.44], ['Eta Leonis', 10.122, 16.76, 3.5], ['Rasalas', 9.764, 23.77, 2.97], ['Homam', 22.691, 10.83, 3.4],
	['Matar', 22.717, 30.22, 2.94], ['Atik', 3.902, 31.88, 2.86], ['Epsilon Persei', 3.964, 40.01, 2.89], ['Delta Persei', 3.715, 47.79, 3.0], ['Iota Aurigae', 4.95, 33.17, 2.69],
	['Mahasim', 5.995, 37.21, 2.65], ['Ain', 4.477, 19.18, 3.53], ['Theta Tauri', 4.478, 15.87, 3.4], ['Gamma Tauri', 4.33, 15.63, 3.65], ['Delta Tauri', 4.382, 17.54, 3.77],
];
// les línies d'unes quantes constel·lacions, per als noms d'aquí sobre (surten en passar-hi el ratolí)
const FIGURES = {
	Orió: [['Betelgeuse', 'Bellatrix'], ['Betelgeuse', 'Alnitak'], ['Bellatrix', 'Mintaka'], ['Mintaka', 'Alnilam'], ['Alnilam', 'Alnitak'], ['Alnitak', 'Saiph'], ['Mintaka', 'Rigel'], ['Rigel', 'Saiph'], ['Betelgeuse', 'Meissa'], ['Meissa', 'Bellatrix']],
	Taure: [['Aldebaran', 'Theta Tauri'], ['Theta Tauri', 'Gamma Tauri'], ['Gamma Tauri', 'Delta Tauri'], ['Delta Tauri', 'Ain'], ['Ain', 'Elnath'], ['Aldebaran', 'Zeta Tauri']],
	Bessons: [['Càstor', 'Pòl·lux'], ['Càstor', 'Mebsuta'], ['Mebsuta', 'Tejat'], ['Pòl·lux', 'Alhena']],
	'Ca Major': [['Sírius', 'Mirzam'], ['Sírius', 'Wezen'], ['Wezen', 'Adhara'], ['Wezen', 'Aludra']],
	'Ca Menor': [['Proció', 'Gomeisa']],
	Cotxer: [['Capella', 'Menkalinan'], ['Menkalinan', 'Mahasim'], ['Mahasim', 'Elnath'], ['Elnath', 'Iota Aurigae'], ['Iota Aurigae', 'Capella']],
	Lleó: [['Règul', 'Eta Leonis'], ['Eta Leonis', 'Algieba'], ['Algieba', 'Adhafera'], ['Adhafera', 'Mu Leonis'], ['Mu Leonis', 'Rasalas'], ['Algieba', 'Zosma'], ['Zosma', 'Denèbola']],
	Pegàs: [['Markab', 'Scheat'], ['Scheat', 'Alpheratz'], ['Alpheratz', 'Algenib'], ['Algenib', 'Markab'], ['Markab', 'Homam'], ['Homam', 'Enif'], ['Scheat', 'Matar']],
	Cigne: [['Deneb', 'Sadr'], ['Sadr', 'Albireo'], ['Sadr', 'Aljanah']],
	Lira: [['Vega', 'Sheliak'], ['Sheliak', 'Sulafat'], ['Sulafat', 'Vega']],
	Àguila: [['Altair', 'Tarazed']],
	Escorpí: [['Acrab', 'Dschubba'], ['Dschubba', 'Antares']],
	Perseu: [['Mirfak', 'Delta Persei'], ['Delta Persei', 'Epsilon Persei'], ['Epsilon Persei', 'Atik'], ['Mirfak', 'Algol']],
	Andròmeda: [['Alpheratz', 'Mirach'], ['Mirach', 'Almach']],
	Corb: [['Gienah', 'Kraz'], ['Kraz', 'Algorab'], ['Algorab', 'Gienah']],
	Llebre: [['Arneb', 'Nihal']],
	Bover: [['Arcturus', 'Izar'], ['Arcturus', 'Muphrid']],
};

// el tros de cel que es pinta: 200 graus al voltant del sud (cap al mar)
const VISTA = 200;
const xDe = (az, ample) => ample / 2 + ((mod(az - 180 + 180, 360) - 180) / VISTA) * ample;

const VERTEX = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FRAGMENT = `precision highp float;
uniform vec2 mida;uniform float hor;uniform float mar;uniform vec3 dalt,mig,baix,llum,fons;uniform float quanta;uniform vec2 font;uniform vec4 plata;uniform float disc;uniform float px;
float azar(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float soroll(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(azar(i),azar(i+vec2(1,0)),f.x),mix(azar(i+vec2(0,1)),azar(i+vec2(1,1)),f.x),f.y);}
vec3 cel(vec2 u){
 float a=clamp(u.y,0.,1.);
 vec3 c=mix(baix,mig,smoothstep(0.,.42,pow(a,.72)));
 c=mix(c,dalt,smoothstep(.22,1.05,a));
 float dx=(u.x-font.x);
 c+=llum*quanta*exp(-dx*dx*7.)*exp(-a*5.2)*.62;
 float dy=(u.y-max(font.y,0.))*.62;float d=sqrt(dx*dx*2.2+dy*dy);
 c+=llum*quanta*exp(-d*9.)*.5;
 vec2 m=vec2((u.x-plata.x)*mida.x,(u.y-plata.y)*mida.y*(1.-hor))/px;
 c+=vec3(.62,.7,.9)*plata.w*(exp(-length(m)/90.)*.10+exp(-length(m)/26.)*.10);
 return c;}
void main(){
 vec2 u=gl_FragCoord.xy/mida;vec3 c;
 if(u.y>=hor){float a=(u.y-hor)/(1.-hor);c=cel(vec2(u.x,a));
  if(disc>.5){float r=length(vec2((u.x-font.x)*mida.x,(a-font.y)*mida.y*(1.-hor)))/px;c=mix(c,llum*1.5+.25,smoothstep(17.,15.6,r));c+=llum*exp(-max(r-16.,0.)/38.)*.35;}
 }else{
  float p=(hor-u.y)/max(hor-mar,.001);
  float ona=soroll(vec2(u.x*mida.x/px/(38.+p*90.),(hor-u.y)*mida.y/px/(1.6+p*7.)));
  float ona2=soroll(vec2(u.x*mida.x/px/13.+7.,(hor-u.y)*mida.y/px/(1.1+p*3.)));
  c=cel(vec2(u.x+(ona-.5)*.03,p*.5+ona*.10))*(.50+.16*ona);
  float w=.012+p*.055;
  float cami=exp(-pow((u.x-font.x)/w,2.))*smoothstep(.46,.86,ona2*.65+ona*.45)*quanta*step(0.,font.y+.02);
  c+=llum*cami*.55*(1.-p);
  float cl=exp(-pow((u.x-plata.x)/(w*.8),2.))*smoothstep(.46,.86,ona2*.65+ona*.45)*plata.w;
  c+=vec3(.7,.78,.95)*cl*.30*(1.-p);
  c=mix(c,fons,smoothstep(.05,1.,p));
 }
 c=pow(max(c,0.),vec3(1./2.2));
 c+=(azar(gl_FragCoord.xy)+azar(gl_FragCoord.xy+17.3)-1.)/255.;
 gl_FragColor=vec4(c,1.);}`;

const programa = (gl) => {
	const fer = (tipus, codi) => {
		const s = gl.createShader(tipus);
		gl.shaderSource(s, codi);
		gl.compileShader(s);
		return s;
	};
	const p = gl.createProgram();
	gl.attachShader(p, fer(gl.VERTEX_SHADER, VERTEX));
	gl.attachShader(p, fer(gl.FRAGMENT_SHADER, FRAGMENT));
	gl.linkProgram(p);
	if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
	gl.useProgram(p);
	gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
	const a = gl.getAttribLocation(p, 'p');
	gl.enableVertexAttribArray(a);
	gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
	return p;
};

// Pinta el cel. fons: el llenç del cel; estels: el de sobre (estrelles i lluna). opcions: {data, horitzo: on és la ratlla (0-1,
// des de dalt), marge: els píxels de cada costat de la línia del dia, exposicio, fonsPagina: '#rrggbb', figura: la constel·lació
// encesa}. Torna els punts que es poden assenyalar: [{nom, x, y, figura}].
export const pintarCel = (fons, estels, {data, horitzo = 0.8, marge = 0, exposicio = 1, fonsPagina = '#0b0c0f', figura = null, evita = null, llunaX = null}) => {
	const px = Math.min(window.devicePixelRatio || 1, 2);
	const W = fons.clientWidth;
	const H = fons.clientHeight;
	if (!W || !H) return [];
	const s = sol(data);
	const m = lluna(data);
	const c = colorsDelCel(s.alt, exposicio);
	const yDe = (alt) => alt / 72; // de l'horitzó a dalt de tot: 72 graus
	const t = (data.getHours() + data.getMinutes() / 60) / 24;
	const xSol = (marge + t * (W - 2 * marge)) / W;
	// la lluna, sempre a la seva alçada; si cau darrere del text (evita), s'aparta
	let yLl = H * horitzo * (1 - yDe(m.alt));
	const xNat = Math.max(64, Math.min(W - 64, xDe(m.az, W))); // mai tallada per la vora
	const darrere = evita && xNat > evita.x - 60 && xNat < evita.x + evita.w + 60 && yLl > evita.y - 40 && yLl < evita.y + evita.h + 40;
	const capCosta = darrere && evita.x + evita.w + 170 < W; // al mòbil no hi cap: baixa just a sota del text
	const xLl = capCosta ? evita.x + evita.w + 120 : darrere && llunaX != null ? llunaX : xNat;
	if (darrere && !capCosta) yLl = Math.min(evita.y + evita.h + 34, H * horitzo - 18);
	const llumLluna = m.alt > 0 ? m.llum * Math.min(1, Math.max(0, (-s.alt - 1) / 8)) : 0;
	for (const l of [fons, estels]) {
		l.width = Math.round(W * px);
		l.height = Math.round(H * px);
	}
	const gl = (fons._gl ??= fons.getContext('webgl', {alpha: false, antialias: false, preserveDrawingBuffer: true}));
	const p = gl && (fons._p ??= programa(gl));
	if (p) {
		gl.viewport(0, 0, fons.width, fons.height);
		const u = (nom) => gl.getUniformLocation(p, nom);
		gl.uniform2f(u('mida'), fons.width, fons.height);
		gl.uniform1f(u('hor'), 1 - horitzo);
		gl.uniform1f(u('mar'), 0);
		for (const k of ['dalt', 'mig', 'baix', 'llum']) gl.uniform3fv(u(k), c[k]);
		gl.uniform3fv(u('fons'), lineal(fonsPagina));
		gl.uniform1f(u('quanta'), c.quanta);
		gl.uniform2f(u('font'), xSol, yDe(s.alt));
		gl.uniform4f(u('plata'), xLl / W, 1 - yLl / (H * horitzo), 0, llumLluna);
		gl.uniform1f(u('disc'), s.alt > -0.8 ? 1 : 0);
		gl.uniform1f(u('px'), px);
		gl.drawArrays(gl.TRIANGLES, 0, 3);
	} else {
		const cc = colorsCss(s.alt, exposicio);
		fons.style.background = `linear-gradient(${cc.dalt}, ${cc.mig} ${horitzo * 55}%, ${cc.baix} ${horitzo * 100}%, ${fonsPagina})`;
	}

	// les estrelles surten quan el sol ja és 4 graus avall, primer les més brillants
	const g = estels.getContext('2d');
	g.setTransform(px, 0, 0, px, 0, 0);
	g.clearRect(0, 0, W, H);
	const n = dies2000(data);
	const yH = H * horitzo;
	const punts = [];
	const per = {};
	for (const [nom, ra, dec, mag] of ESTRELLES) {
		const v = Math.min(1, Math.max(0, (-s.alt - 5 - mag * 1.3) / 5));
		if (!v) continue;
		const h = aHoritzo(ra * 15, dec, n);
		if (h.alt < 1.5 || h.alt > 74) continue;
		const x = xDe(h.az, W);
		const y = yH - yDe(h.alt) * yH;
		if (x < 0 || x > W) continue;
		if (evita && x > evita.x - 8 && x < evita.x + evita.w + 8 && y > evita.y - 4 && y < evita.y + evita.h + 4) continue; // cap estrella sota les lletres
		per[nom] = {nom, x, y, mag, v: v * Math.min(1, h.alt / 12)};
		punts.push(per[nom]);
	}
	for (const [nom, linies] of Object.entries(FIGURES)) {
		for (const e of linies.flat()) if (per[e]) per[e].figura ??= nom;
		if (nom !== figura) continue;
		g.strokeStyle = 'rgba(255,255,255,.38)';
		g.lineWidth = 1;
		g.beginPath();
		for (const [a, b] of linies) {
			if (!per[a] || !per[b]) continue;
			g.moveTo(per[a].x, per[a].y);
			g.lineTo(per[b].x, per[b].y);
		}
		g.stroke();
	}
	const calidesa = {Betelgeuse: '255,214,186', Aldebaran: '255,218,190', Antares: '255,204,178', Arcturus: '255,224,196', 'Pòl·lux': '255,232,210', Rigel: '206,222,255', Sírius: '222,233,255', Vega: '216,228,255'};
	for (const e of punts) {
		const r = Math.max(0.55, 1.75 - e.mag * 0.36);
		const rgb = calidesa[e.nom] ?? '238,242,255';
		const a = e.v * Math.min(1, 1.08 - e.mag * 0.13);
		if (e.mag < 1.7) {
			const halo = g.createRadialGradient(e.x, e.y, 0, e.x, e.y, r * 6);
			halo.addColorStop(0, `rgba(${rgb},${0.3 * a})`);
			halo.addColorStop(1, `rgba(${rgb},0)`);
			g.fillStyle = halo;
			g.fillRect(e.x - r * 6, e.y - r * 6, r * 12, r * 12);
		}
		g.fillStyle = `rgba(${rgb},${a})`;
		g.beginPath();
		g.arc(e.x, e.y, r, 0, 2 * PI);
		g.fill();
	}
	// la lluna, amb la seva fase
	const xl = xLl;
	if (m.alt > -1 && m.alt < 74 && xl > -20 && xl < W + 20) {
		const yl = yLl;
		const r = 13;
		const v = Math.min(1, Math.max(0.25, (-s.alt + 6) / 12));
		g.save();
		g.beginPath();
		g.rect(0, 0, W, yH);
		g.clip();
		g.translate(xl, yl);
		g.rotate((-(90 - LLOC.lat) * R * sin((m.az - 180) * R)) / 1.4);
		g.fillStyle = `rgba(255,255,255,${0.05 * v})`;
		g.beginPath();
		g.arc(0, 0, r, 0, 2 * PI);
		g.fill();
		const creix = m.fase < 180;
		const k = cos(m.fase * R);
		g.fillStyle = `rgba(247,243,232,${v})`;
		g.beginPath();
		g.arc(0, 0, r, -PI / 2, PI / 2, !creix);
		g.ellipse(0, 0, Math.abs(k) * r, r, 0, PI / 2, -PI / 2, creix ? k > 0 : k <= 0);
		g.fill();
		g.clip();
		g.fillStyle = `rgba(120,118,125,${0.2 * v})`;
		for (const [a, b, q] of [[-4, -3, 4], [2.5, -5, 3], [4.5, 1, 3.2], [-2, 5, 2.4]]) {
			g.beginPath();
			g.arc(a, b, q, 0, 2 * PI);
			g.fill();
		}
		g.restore();
		punts.push({nom: `${nomFase(m.fase)}, ${Math.round(m.llum * 100)} %`, x: xl, y: yl, mag: -5, v: 1});
	}
	return punts;
};
