/* Cotizador Gary — cálculo de despacho Correos de Chile.
 *
 * Tarifas: Tarifario 2027 · Servicio Empresa CorreosChile (enero 2027, exentas de IVA),
 * "Paquetería Express Domicilio (B2C)" (2.1) y "Paquetería Express Sucursal (B2C)" (2.2).
 * Desde 2027 el precio depende de la RUTA, no de la ciudad. Origen: Valparaíso / Viña del Mar.
 *   - INTRA: misma ciudad (Gran Valparaíso: Valparaíso, Viña del Mar, Concón, Quilpué, Villa Alemana).
 *   - CERCA: de Copiapó a Puerto Montt (incluye Chiloé).
 *   - LEJOS: Arica a Antofagasta (incluye Calama), Coyhaique y Punta Arenas.
 * Rangos de peso (kg) hasta 1,5 · 3 · 6 · 10 · 15 y luego valor por kilo adicional.
 * Se cobra el mayor entre peso físico y volumétrico (largo×ancho×alto en cm / 4000).
 * Zonas secundarias: +20%. Máx. 50 kg físicos / 250 kg volumen por pieza.
 */
'use strict';

const Envio = (() => {
  const RANGOS = [1.5, 3, 6, 10, 15];
  // ruta: [hasta 1,5, 3, 6, 10, 15, kilo adicional]
  const TARIFAS_RUTA = {
    domicilio: { INTRA: [4236, 4385, 4898, 5367, 5700, 354], CERCA: [6163, 7636, 10546, 12104, 12697, 794], LEJOS: [11047, 17625, 33324, 49326, 53992, 2191] },
    sucursal: { INTRA: [4024, 4166, 4653, 5099, 5415, 336], CERCA: [5855, 7254, 10019, 11499, 12062, 754], LEJOS: [10495, 16744, 31658, 46860, 51292, 2081] },
  };
  // destinos que se eligen en la cotización → ruta desde Valparaíso/Viña
  const RUTA = {
    'Arica, Iquique': 'LEJOS', 'Antofagasta': 'LEJOS', 'Calama': 'LEJOS',
    'Copiapó': 'CERCA', 'La Serena, Coquimbo': 'CERCA',
    'Valparaíso, Viña del Mar': 'INTRA', 'Resto Región de Valparaíso': 'CERCA',
    'Santiago': 'CERCA', 'Rancagua, San Fernando': 'CERCA', 'Curicó, Talca, Chillán, Concepción, Los Ángeles': 'CERCA',
    'Temuco, Valdivia, Osorno': 'CERCA', 'Puerto Montt, Pto. Varas, Castro': 'CERCA',
    'Coyhaique': 'LEJOS', 'Punta Arenas': 'LEJOS',
  };
  const TARIFAS = { domicilio: {}, sucursal: {} };
  for (const sv of ['domicilio', 'sucursal']) for (const [dest, ruta] of Object.entries(RUTA)) TARIFAS[sv][dest] = TARIFAS_RUTA[sv][ruta];
  const rutaDe = destino => RUTA[destino] || '';
  const DESTINOS = Object.keys(RUTA);

  const sinTilde = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  /* Destino Correos según región (y comuna cuando la región tiene más de un destino). */
  function destinoDe(region, comuna) {
    const r = sinTilde(region), c = sinTilde(comuna);
    if (!r) return '';
    if (r.includes('arica') || r.includes('tarapaca')) return 'Arica, Iquique';
    if (r.includes('antofagasta')) return c.includes('calama') ? 'Calama' : 'Antofagasta';
    if (r.includes('atacama')) return 'Copiapó';
    if (r.includes('coquimbo')) return 'La Serena, Coquimbo';
    if (r.includes('valparaiso')) {
      const granValpo = ['valparaiso', 'vina del mar', 'vina', 'concon', 'quilpue', 'villa alemana'];
      return !c || granValpo.some(x => c.includes(x)) ? 'Valparaíso, Viña del Mar' : 'Resto Región de Valparaíso';
    }
    if (r.includes('metropolitana')) return 'Santiago';
    if (r.includes('higgins')) return 'Rancagua, San Fernando';
    if (r.includes('maule') || r.includes('nuble') || r.includes('biobio')) return 'Curicó, Talca, Chillán, Concepción, Los Ángeles';
    if (r.includes('araucania') || r.includes('los rios')) return 'Temuco, Valdivia, Osorno';
    if (r.includes('los lagos')) return c.includes('osorno') ? 'Temuco, Valdivia, Osorno' : 'Puerto Montt, Pto. Varas, Castro';
    if (r.includes('aysen')) return 'Coyhaique';
    if (r.includes('magallanes')) return 'Punta Arenas';
    return '';
  }

  /* Tarifa de UNA pieza. */
  function tarifa(servicio, destino, kg, secundaria) {
    const t = (TARIFAS[servicio] || {})[destino];
    if (!t) return null;
    let v;
    const i = RANGOS.findIndex(r => kg <= r + 1e-9);
    if (i >= 0) v = t[i];
    else v = t[4] + Math.ceil(kg - 15 - 1e-9) * t[5];
    return Math.round(v * (secundaria ? 1.2 : 1));
  }

  const volumetrico = c => (+c.largo * +c.ancho * +c.alto) / 4000;

  /* Cuántas banderas de una medida caben en una caja:
     1) la capacidad exacta que se haya indicado para esa medida; si no,
     2) estimación por m² de bandera que caben en la caja. */
  function capacidad(caja, medida, area, tabla) {
    const fila = (tabla || {})[medida];
    if (fila && +fila[caja.id] > 0) return { n: +fila[caja.id], estimada: false };
    if (+caja.capM2 > 0 && area > 0) return { n: Math.floor(+caja.capM2 / area), estimada: true };
    return { n: 0, estimada: true };
  }

  const r1 = x => Math.round(x * 10) / 10;
  /* Llena las cajas en orden con las banderas (las más grandes primero). Cada bandera ocupa 1/capacidad de la caja. */
  function repartir(piezas, lista, tabla) {
    const quedan = piezas.map(p => ({ ...p, q: p.cantidad })).sort((a, b) => b.area - a.area);
    const out = lista.map(caja => {
      let libre = 1; const lleva = [];
      for (const p of quedan) {
        if (!p.q) continue;
        const cap = capacidad(caja, p.medida, p.area, tabla).n; if (cap < 1) continue;
        const k = Math.min(p.q, Math.floor(libre * cap + 1e-9));
        if (k > 0) { lleva.push({ medida: p.medida, area: p.area, n: k, cap }); p.q -= k; libre -= k / cap; }
      }
      return { caja, lleva };
    });
    return { cajas: out.filter(c => c.lleva.length), sobran: quedan.reduce((s, p) => s + p.q, 0) };
  }

  /* Empaca TODO el pedido y elige la combinación de cajas más barata.
     piezas: [{ medida, area, cantidad }] · cajas: [{ id, nombre, largo, ancho, alto, pesoVacia, capM2 }] */
  function empacar(piezas, cajas, opts) {
    const { tabla, pesoM2 = 0.2, servicio, destino, secundaria } = opts;
    piezas = piezas.filter(p => p.cantidad > 0 && p.area > 0);
    if (!piezas.length || !cajas.length) return { cajas: [], costo: 0, avisos: [] };
    const avisos = [];
    let estimada = false;
    // fracción de cada caja que ocupa el pedido completo
    const fill = cajas.map(c => {
      let f = 0;
      for (const p of piezas) {
        const cap = capacidad(c, p.medida, p.area, tabla);
        if (cap.estimada) estimada = true;
        if (cap.n < 1) return Infinity;
        f += p.cantidad / cap.n;
      }
      return f;
    });
    // Reparte las banderas en las cajas (las más grandes primero) y calcula cada caja con su peso real.
    const precio = (combo) => {
      const lista = [];
      combo.filter(x => x.n > 0).forEach(x => { for (let k = 0; k < x.n; k++) lista.push(cajas[x.i]); });
      const rep = repartir(piezas, lista, tabla);
      if (rep.sobran) return null;
      let total = 0;
      const det = rep.cajas.map(({ caja: c, lleva }) => {
        const kgReal = (+c.pesoVacia || 0) + lleva.reduce((s, l) => s + l.n * l.area * pesoM2, 0);
        const kgVol = volumetrico(c), kg = Math.max(kgVol, kgReal);
        const v = tarifa(servicio, destino, kg, secundaria);
        total += v ?? 0;
        return { id: c.id, nombre: c.nombre, n: 1, kg: r1(kg), kgReal: r1(kgReal), kgVol: r1(kgVol), porVolumen: kgVol >= kgReal,
          medidas: `${c.largo}×${c.ancho}×${c.alto}`, lleva: lleva.map(l => ({ medida: l.medida, n: l.n, cap: l.cap })), unitario: v };
      });
      return { cajas: det, costo: total, nCajas: lista.length };
    };
    const candidatos = [];
    cajas.forEach((_, b) => {
      if (!isFinite(fill[b])) return;
      const nb = Math.floor(fill[b] + 1e-9), r = fill[b] - nb;
      for (let extra = 0; extra < 3; extra++) candidatos.push([{ i: b, n: Math.max(1, Math.ceil(fill[b] - 1e-9)) + extra }]);
      if (r > 1e-9) cajas.forEach((__, c) => {
        if (c === b || !isFinite(fill[c])) return;
        if (r * fill[c] / fill[b] <= 1 + 1e-9) candidatos.push([{ i: b, n: nb }, { i: c, n: 1 }]);
      });
    });
    let mejor = null;
    for (const c of candidatos) {
      const p = precio(c);
      if (p && (!mejor || p.costo < mejor.costo || (p.costo === mejor.costo && p.nCajas < mejor.nCajas))) mejor = p;
    }
    if (!mejor) {
      // Ninguna caja alcanza para alguna medida: una bandera por caja en la caja más grande.
      const g = cajas.reduce((a, c, i) => volumetrico(c) > volumetrico(cajas[a]) ? i : a, 0), c = cajas[g];
      avisos.push('Hay banderas que no caben en ninguna caja: se calculó una por caja en la más grande. Revisa las cajas.');
      const n = piezas.reduce((s, p) => s + p.cantidad, 0), kg = volumetrico(c), v = tarifa(servicio, destino, kg, secundaria);
      mejor = { cajas: [{ id: c.id, nombre: c.nombre, n, kg: r1(kg), unitario: v, lleva: [] }], costo: (v ?? 0) * n, nCajas: n };
    }
    if (estimada) avisos.push('Capacidad de cajas estimada por m²: confírmala en Configuración → Cajas.');
    return { ...mejor, avisos };
  }

  /* Costo con cajas puestas a mano: { idCaja: cantidad } */
  function precioManual(manual, cajas, opts) {
    const { servicio, destino, secundaria, tabla, pesoM2 = 0.2 } = opts;
    const piezas = (opts.piezas || []).filter(p => p.cantidad > 0 && p.area > 0);
    const lista = [];
    [...cajas].sort((a, b) => volumetrico(b) - volumetrico(a)).forEach(c => { for (let k = 0; k < (+manual[c.id] || 0); k++) lista.push(c); });
    const rep = repartir(piezas, lista, tabla);
    const vacias = lista.slice(rep.cajas.length).map(caja => ({ caja, lleva: [] }));
    let costo = 0;
    const det = rep.cajas.concat(vacias).map(({ caja: c, lleva }) => {
      const kgReal = (+c.pesoVacia || 0) + lleva.reduce((s, l) => s + l.n * l.area * pesoM2, 0);
      const kgVol = volumetrico(c), kg = Math.max(kgVol, kgReal);
      const v = tarifa(servicio, destino, kg, secundaria);
      costo += v ?? 0;
      return { id: c.id, nombre: c.nombre, n: 1, kg: r1(kg), kgReal: r1(kgReal), kgVol: r1(kgVol), porVolumen: kgVol >= kgReal,
        medidas: `${c.largo}×${c.ancho}×${c.alto}`, lleva: lleva.map(l => ({ medida: l.medida, n: l.n, cap: l.cap })), unitario: v };
    });
    const avisos = rep.sobran ? [`En esas cajas no caben ${rep.sobran} bandera${rep.sobran === 1 ? '' : 's'}.`] : [];
    return { cajas: det, costo, avisos };
  }

  return { DESTINOS, destinoDe, tarifa, empacar, precioManual, volumetrico, rutaDe };
})();
