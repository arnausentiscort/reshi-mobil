// El camí del mes, compartit per l'ordinador i el mòbil: els passos, fets quilòmetres i posats sobre la carretera de la costa, des de
// Reus cap amunt. Les distàncies són aproximades, i compta 72 cm per pas (no en sabem la mida de debò).
const METRES_PAS = 0.72;
const CAMI = [
	['Reus', 0], ['Tarragona', 14], ['Altafulla', 26], ['Torredembarra', 29], ['El Vendrell', 42], ['Vilanova', 60], ['Sitges', 67], ['Gavà', 88], ['Barcelona', 106],
	['Mataró', 136], ['Girona', 206], ['Figueres', 244], ['La Jonquera', 265], ['Perpinyà', 300], ['Narbona', 364], ['Montpeller', 460],
];
export const aLloc = (nom) => (nom.startsWith('El ') ? `al ${nom.slice(3)}` : `a ${nom}`);
// on ha arribat (null si encara va cap a la primera), la parada que ve, les cinc que s'ensenyen i on és entre elles (0 = la primera, 4 = l'última)
export function camiDe(passos) {
	const km = (passos * METRES_PAS) / 1000;
	const on = CAMI.reduce((k, [, x], i) => (x <= km ? i : k), 0);
	const seguent = CAMI[on + 1] ?? null;
	const fi = Math.min(CAMI.length, Math.max(5, on + 2));
	return {km, lloc: on ? CAMI[on][0] : null, seguent, falten: seguent ? Math.max(1, seguent[1] - km) : 0, parades: CAMI.slice(fi - 5, fi), aqui: on - (fi - 5) + (seguent ? (km - CAMI[on][1]) / (seguent[1] - CAMI[on][1]) : 0)};
}

// quin dia de la setmana camina més, amb tots els dies que en sabem (el d'avui, que encara no s'ha acabat, no hi compta)
export const NOMS_DIA = ['diumenges', 'dilluns', 'dimarts', 'dimecres', 'dijous', 'divendres', 'dissabtes'];
export function perDies(dies, avui) {
	const amb = Object.keys(dies).filter((d) => d < avui && dies[d].passos != null);
	const files = [1, 2, 3, 4, 5, 6, 0].map((k) => {
		const seus = amb.filter((d) => new Date(`${d}T12:00`).getDay() === k).map((d) => dies[d].passos);
		return {k, n: seus.length, v: seus.length ? seus.reduce((t, x) => t + x, 0) / seus.length : 0};
	});
	if (amb.length < 14 || files.some((f) => f.n < 2)) return null; // amb menys, no diria res de cert
	const ordre = [...files].sort((x, y) => y.v - x.v);
	return {files, n: amb.length, mes: ordre[0], menys: ordre[6]};
}
