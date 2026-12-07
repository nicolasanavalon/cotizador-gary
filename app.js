/* Cotizador Gary — v0.1
 * Todo vive en el navegador por ahora (localStorage). La capa `Store` está aislada
 * para cambiarla después por la nube sin tocar el resto.
 */
'use strict';

/* ---------------- Datos base ---------------- */
const IVA = 0.19;
const MARGENES_RAPIDOS = [20, 30, 40, 50];

const TIPOS_DEF = [
  'Pabellón nacional (estrellas) 1/Faz',
  'Pabellón nacional (estrellas) 2/Faz',
  'Bandera normal (uniones) 1/Faz',
  'Bandera con aplicación',
  'Bandera sublimada 2/Faz',
  'GMF',
  'GMT',
  'Cuadra',
  'Bandera especial (c/estrellas, Magallanes, Viña, etc.)',
];
const MATERIALES_DEF = ['Raso', 'Bistrech', 'Microperforado', 'Oxford', 'Raquelado'];
const VAINAS = ['Huincha poliéster y argollas', 'Vaina de lona', 'Vaina de lona con driza incorporada', 'Vaina de lona con ojetillos'];
const PRODUCTOS = ['Bandera', 'Bandera de escritorio', 'Mantel', 'Asta de escritorio', 'Otro'];
const DESCUENTOS_RAPIDOS = [5, 10, 15];
const ICONO_CAMION = '<svg viewBox="0 0 48 48" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h24v20H4z"/><path d="M28 19h8l7 7v6h-15z"/><circle cx="13" cy="35" r="4"/><circle cx="35" cy="35" r="4"/></svg>';
const ICONO_BANDERA = '<svg viewBox="0 0 48 48" width="38" height="38" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 44V5"/><path d="M11 7c6-3 11 3 17 0s9-2 12 0v18c-3-2-6-3-12 0s-11-3-17 0"/></svg>';
const CONDICIONES_PAGO = [
  'Crédito a 7 días', 'Crédito a 15 días', 'Crédito a 30 días', 'Transferencia anticipada',
  '50% anticipo y 50% contra entrega', '100% contra entrega',
];
const REGIONES = ['Arica y Parinacota', 'Tarapacá', 'Antofagasta', 'Atacama', 'Coquimbo', 'Valparaíso',
  'Metropolitana', "O'Higgins", 'Maule', 'Ñuble', 'Biobío', 'La Araucanía', 'Los Ríos', 'Los Lagos',
  'Aysén', 'Magallanes'];
/* Feriados nacionales (para contar días hábiles). */
const FERIADOS = new Set([
  '2026-01-01', '2026-04-03', '2026-04-04', '2026-05-01', '2026-05-21', '2026-06-21', '2026-06-29', '2026-07-16',
  '2026-08-15', '2026-09-18', '2026-09-19', '2026-10-12', '2026-10-31', '2026-11-01', '2026-12-08', '2026-12-25',
  '2027-01-01', '2027-03-26', '2027-03-27', '2027-05-01', '2027-05-21', '2027-06-21', '2027-06-28', '2027-07-16',
  '2027-08-15', '2027-09-18', '2027-09-19', '2027-10-11', '2027-10-31', '2027-11-01', '2027-12-08', '2027-12-25',
]);

/* Tarifario mano de obra 2025 (confección) → columna "Armado" de la tabla de componentes. */
const MEDIDAS_TARIFARIO = [
  ['Banderas regulares', [['0,30 x 0,20', 500], ['0,60 x 0,40', 1000], ['0,76 x 0,61', 1430], ['0,80 x 0,54', 1100],
    ['1,00 x 0,66', 1240], ['1,20 x 0,80', 1320], ['1,22 x 1,00', 2080], ['1,28 x 0,84', 1320], ['1,50 x 1,00', 1760],
    ['1,70 x 1,12', 2160], ['1,80 x 1,20', 2160], ['2,10 x 1,40', 2200], ['2,25 x 1,50', 2420], ['2,55 x 1,70', 2420],
    ['2,70 x 1,80', 2620], ['3,00 x 2,00', 3300], ['3,55 x 2,33', 4000], ['4,00 x 2,66', 4840], ['4,50 x 3,00', 5445],
    ['5,00 x 3,33', 5800], ['6,00 x 4,00', 6200], ['7,00 x 4,66', 9500], ['8,00 x 5,33', 13290]]],
  ['Banderas monumentales', [['12,00 x 8,00', 60000], ['13,00 x 8,67', 85000], ['14,00 x 9,33', 90000], ['15,00 x 10,00', 95000],
    ['16,00 x 10,67', 105000], ['17,00 x 11,33', 120000], ['18,00 x 12,00', 135000]]],
];
/* La tela se calcula con fórmula (una columna por tela); el resto se escribe por medida. */
const COMP_COLS = [['armado', 'Armado'], ['varios', 'Varios']];
const TELAS_DEF = [{ nombre: 'Bistrech', precio: 730 }, { nombre: 'Raso', precio: 0 }, { nombre: 'Microperforado', precio: 0 }, { nombre: 'Oxford', precio: 0 }];
const FORMULA_TELA_DEF = { divisor: 1.4, factor: 1.2 };
const SUBLIMADO_DEF = { precio: 2800, caras: 2 };
const HUINCHA_DEF = { precio: 350, extra: 0.10 };
/* Cantidad de argollas por medida (Tabla Confección del taller, may-25). */
/* Tarifado de corte (Producción operarios, valores revisados). Medidas con el número mayor primero. */
const CORTADO_DEF = { tabla: [
  ['0,30 x 0,20', 400], ['0,60 x 0,40', 700], ['0,70 x 0,50', 1000], ['0,76 x 0,61', 700], ['0,80 x 0,70', 800],
  ['0,90 x 0,40', 1000], ['1,20 x 0,80', 800], ['1,22 x 1,00', 900], ['1,50 x 1,00', 1000], ['1,80 x 1,20', 1000],
  ['2,00 x 1,40', 1100], ['2,10 x 1,40', 1100], ['2,25 x 1,50', 1100], ['2,25 x 1,70', 1100], ['2,40 x 1,60', 1100],
  ['2,45 x 0,70', 1100], ['2,45 x 0,90', 1100], ['2,55 x 1,70', 1100], ['3,00 x 2,00', 1200], ['4,50 x 3,00', 1300],
  ['5,00 x 3,33', 1400], ['6,00 x 4,00', 1680], ['18,00 x 12,00', 18000]] };
const ARGOLLAS_DEF = { precio: 200, tabla: [
  ['0,30 x 0,20', 3], ['0,60 x 0,40', 3], ['0,76 x 0,61', 3], ['0,80 x 0,54', 3], ['0,90 x 0,60', 3], ['1,00 x 0,66', 3],
  ['1,20 x 0,80', 3], ['1,28 x 0,84', 3], ['1,50 x 1,00', 3], ['1,70 x 1,12', 4], ['1,80 x 1,20', 4], ['2,10 x 1,40', 4],
  ['2,25 x 1,50', 4], ['2,55 x 1,70', 4], ['3,00 x 2,00', 5], ['4,00 x 2,66', 6], ['4,50 x 3,00', 6], ['5,00 x 3,33', 6],
  ['6,00 x 4,00', 7], ['8,00 x 5,33', 8], ['10,00 x 7,50', 10], ['11,00 x 7,33', 10], ['13,50 x 9,00', 13], ['18,00 x 12,00', 14]] };
const COMPONENTES_DEF = {
  medidas: MEDIDAS_TARIFARIO.flatMap(([grupo, ms]) => ms.map(([medida, confeccion]) => ({ medida, grupo, confeccion }))),
  valores: {},
};
const CAJAS_DEF = [   // cajas reales del taller (capM2 = estimación hasta tener las capacidades)
  { id: 'chica', nombre: 'Caja chica', largo: 30.5, ancho: 25.5, alto: 20, pesoVacia: 0.2, capM2: 12 },
  { id: 'mediana', nombre: 'Caja mediana', largo: 40, ancho: 30, alto: 30, pesoVacia: 0.35, capM2: 29 },
  { id: 'grande', nombre: 'Caja grande', largo: 42, ancho: 36, alto: 32, pesoVacia: 0.4, capM2: 38 },
];
const CONFIG_DEF = {
  empresa: 'Taller Gary', rutEmpresa: '', giro: 'Confección de banderas', dirEmpresa: '',
  fonoEmpresa: '', mailEmpresa: '', lema: '', banco: '', cuentaCte: '', contactos: '', web: '',
  condPago: '', plazo: '', validez: '', garantia: '',
  cajas: CAJAS_DEF, capacidad: {}, pesoM2: 0.2, cajasEjemplo: true,
  componentes: COMPONENTES_DEF,
  margenDef: 40, redondeo: 100, nextCot: 1, nextOt: 1,
  tipos: TIPOS_DEF, materiales: MATERIALES_DEF,
};

/* Matriz de EJEMPLO: costo ≈ área × $/m² del material × factor del tipo + base. */
function matrizEjemplo() {
  const medidas = ['0,90 x 0,60', '1,35 x 0,90', '1,50 x 1,00', '1,80 x 1,20', '2,25 x 1,50', '3,00 x 2,00'];
  const m2 = { 'Raso': 6500, 'Bistrech': 4200, 'Microperforado': 5200, 'Oxford': 5600, 'Raquelado': 4800 };
  const tipos = [
    [TIPOS_DEF[0], ['Raso', 'Bistrech', 'Oxford'], 1.6, 3500],
    [TIPOS_DEF[1], ['Raso', 'Bistrech', 'Oxford'], 2.6, 5000],
    [TIPOS_DEF[2], ['Raso', 'Bistrech', 'Oxford'], 1.3, 2500],
    [TIPOS_DEF[3], ['Raso', 'Oxford'], 2.2, 6000],
    [TIPOS_DEF[4], ['Bistrech', 'Microperforado', 'Raquelado'], 1.8, 2000],
    [TIPOS_DEF[5], ['Bistrech', 'Oxford'], 1.5, 3000],
    [TIPOS_DEF[6], ['Bistrech', 'Oxford'], 1.5, 3000],
    [TIPOS_DEF[7], ['Raso', 'Bistrech'], 1.4, 2500],
    [TIPOS_DEF[8], ['Raso', 'Bistrech'], 2.4, 6000],
  ];
  const rows = [];
  for (const [tipo, mats, f, base] of tipos)
    for (const mat of mats)
      for (const med of medidas)
        rows.push({ id: uid(), tipo, material: mat, medida: med,
          costo: Math.round((areaDe(med) * m2[mat] * f + base) / 10) * 10 });
  return rows;
}

/* ---------------- Utilidades ---------------- */
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const clp = n => '$ ' + Math.round(n || 0).toLocaleString('es-CL');
const pct = n => (isFinite(n) ? Math.round(n * 100).toLocaleString('es-CL') : '0') + '%';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = v => { const n = parseFloat(String(v).replace(/\./g, '').replace(',', '.')); return isFinite(n) ? n : 0; };
const hoy = () => new Date().toISOString().slice(0, 10);
const fechaCL = iso => iso ? iso.slice(0, 10).split('-').reverse().join('-') : '';
/* RUT: formatea a 12.345.678-9 y valida dígito verificador */
function limpiaRut(v) { return String(v || '').toUpperCase().replace(/[^0-9K]/g, '').replace(/K(?=.)/g, ''); }
function formatRut(v) {
  const r = limpiaRut(v); if (r.length < 2) return r;
  const cuerpo = r.slice(0, -1), dv = r.slice(-1);
  return cuerpo.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + '-' + dv;
}
function rutValido(v) {
  const r = limpiaRut(v); if (r.length < 2) return false;
  const cuerpo = r.slice(0, -1), dv = r.slice(-1);
  if (!/^\d+$/.test(cuerpo)) return false;
  let s = 0, m = 2;
  for (let i = cuerpo.length - 1; i >= 0; i--) { s += +cuerpo[i] * m; m = m === 7 ? 2 : m + 1; }
  const esperado = 11 - (s % 11);
  return dv === (esperado === 11 ? '0' : esperado === 10 ? 'K' : String(esperado));
}
/* Fechas */
const isoDe = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const fechaDe = iso => { const [y, m, d] = String(iso || hoy()).slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d); };
function sumarDiasHabiles(iso, n) {
  const d = fechaDe(iso); let k = 0;
  while (k < n) { d.setDate(d.getDate() + 1); const dw = d.getDay(); if (dw !== 0 && dw !== 6 && !FERIADOS.has(isoDe(d))) k++; }
  return isoDe(d);
}
function sumarDias(iso, n) { const d = fechaDe(iso); d.setDate(d.getDate() + n); return isoDe(d); }
const DIAS_SEM = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const fechaLarga = iso => `${DIAS_SEM[fechaDe(iso).getDay()]} ${fechaCL(iso)}`;
function esNumero(v) { return v !== '' && v != null && isFinite(+v); }
function textoPlazo(c, desde) {
  if (!esNumero(c.plazo)) return c.plazo || '';
  return `${+c.plazo} días hábiles (${fechaCL(sumarDiasHabiles(desde || c.fecha, +c.plazo))})`;
}
function textoValidez(c) {
  if (!esNumero(c.validez)) return c.validez || '';
  return `${+c.validez} días hábiles (hasta el ${fechaCL(sumarDiasHabiles(c.fecha, +c.validez))})`;
}

function areaDe(medida) {
  const m = String(medida).replace(/,/g, '.').match(/([\d.]+)\s*[x×*]\s*([\d.]+)/i);
  return m ? parseFloat(m[1]) * parseFloat(m[2]) : 0;
}
function normMedida(s) {
  const m = String(s).replace(/,/g, '.').match(/([\d.]+)\s*[x×*]\s*([\d.]+)/i);
  if (!m) return String(s).trim();
  const f = v => v.toFixed(2).replace('.', ',');
  const a = parseFloat(m[1]), b = parseFloat(m[2]);
  return `${f(Math.max(a, b))} x ${f(Math.min(a, b))}`;   // siempre la medida mayor primero
}
const miles = n => (+n ? Math.round(+n).toLocaleString('es-CL') : '');
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2600);
}

/* ---------------- Almacenamiento ---------------- */
const Store = {
  get(k, def) {
    try { const v = localStorage.getItem('cg_' + k); return v == null ? def : JSON.parse(v); }
    catch (e) { return def; }
  },
  set(k, v) {
    const txt = JSON.stringify(v);
    try { localStorage.setItem('cg_' + k, txt); return; } catch (e) { /* espacio lleno */ }
    // El navegador (sobre todo Safari) da poco espacio: se liberan las imágenes en caché
    // (están en la nube y se vuelven a bajar solas) y se reintenta.
    liberarCacheImagenes();
    try { localStorage.setItem('cg_' + k, txt); }
    catch (e) {   // con nube es solo una copia local: no se avisa
      let conNube = true; try { conNube = !!NUBE_URL; } catch (_) {}
      if (!conNube) toast('No se pudo guardar en este navegador (espacio lleno)');
    }
  },
};
function liberarCacheImagenes() {
  try {
    const borrar = [];
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('cg_img_')) borrar.push(k); }
    borrar.forEach(k => localStorage.removeItem(k));
  } catch (_) {}
}

let CFG = Object.assign({}, CONFIG_DEF, Store.get('config', {}));
// Migración: las condiciones antiguas eran texto; ahora plazo/validez son números y por defecto van en blanco.
if (CFG.condPago === '50% al aceptar la cotización, 50% contra entrega') CFG.condPago = '';
if (!esNumero(CFG.plazo)) CFG.plazo = '';
if (!esNumero(CFG.validez)) CFG.validez = '';
let MATRIZ = Store.get('matriz', null);
let MATRIZ_EJEMPLO = Store.get('matrizEjemplo', true);
if (!MATRIZ) { MATRIZ = matrizEjemplo(); MATRIZ_EJEMPLO = true; Store.set('matriz', MATRIZ); Store.set('matrizEjemplo', true); }
let COTS = Store.get('cotizaciones', []);
let OTS = Store.get('ots', []);
let D = Store.get('borrador', null) || nuevoBorrador();
if (!D.id) {
  if (D.condPago === '50% al aceptar la cotización, 50% contra entrega') D.condPago = '';
  if (!esNumero(D.plazo)) D.plazo = '';
  if (!esNumero(D.validez)) D.validez = '';
}

/* Migración: Poliéster -> Bistrech y medidas con la mayor primero */
(function migrar() {
  const mat = m => m === 'Poliéster' ? 'Bistrech' : m;
  const fix = x => { if (!x) return; if (x.material) x.material = mat(x.material); if (x.medida) x.medida = normMedida(x.medida); };
  CFG.materiales = [...new Set((CFG.materiales || MATERIALES_DEF).map(mat))];
  MATRIZ.forEach(fix);
  [D, ...COTS, ...OTS].forEach(c => (c.items || []).forEach(fix));
  Store.set('config', CFG); Store.set('matriz', MATRIZ); Store.set('cotizaciones', COTS);
  Store.set('ots', OTS); Store.set('borrador', D);
})();

const saveCfg = () => Store.set('config', CFG);
const saveMatriz = () => { Store.set('matriz', MATRIZ); Store.set('matrizEjemplo', MATRIZ_EJEMPLO); };
const saveCots = () => Store.set('cotizaciones', COTS);
const saveOts = () => Store.set('ots', OTS);
const saveDraft = () => Store.set('borrador', D);

/* ---------------- Nube (Google Sheets vía Apps Script) ---------------- */
const NUBE_URL = window.__NUBE_URL__ ||
  'https://script.google.com/macros/s/AKfycbzBANnMMcT3isEE8EJPwIbduOYacMxLan9E8pp_MYiv7AblOEDqx2oHGoSr7WJiWeb4Cg/exec';
const nubeActiva = () => !!NUBE_URL;
function estadoNube(txt, tipo) { const el = $('#nube'); if (el) { el.textContent = txt; el.className = 'nube ' + tipo; } }
let cambios = 0;   // cuenta los guardados; sirve para descartar lecturas que quedaron viejas
async function api(accion, datos = {}) {
  if (accion !== 'cargar') cambios++;
  estadoNube(accion === 'cargar' ? 'Actualizando…' : 'Guardando…', 'sync');
  const espera = ms => new Promise(r => setTimeout(r, ms));
  let j;
  for (let intento = 1; ; intento++) {
    let r;
    try {
      r = await fetch(NUBE_URL, { method: 'POST', redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ ...datos, accion }) });
      j = await r.json();
    } catch (e) {
      // Leer se puede reintentar sin riesgo; un guardado no (podría haber quedado hecho).
      if (accion === 'cargar' && intento < 3) { await espera(2000 * intento); continue; }
      estadoNube('Sin conexión', 'off'); throw new Error('sin conexión con el servidor');
    }
    // "Ocupado" = el servidor no alcanzó a hacer nada: se puede reintentar siempre.
    if (j && j.error && /ocupado/i.test(j.error) && intento < 4) { await espera(1500 * intento); continue; }
    break;
  }
  if (!j.ok) { estadoNube('Error', 'off'); throw new Error(j.error || 'error del servidor'); }
  estadoNube('● En línea', 'on');
  return j;
}
let subiendoMatriz = null, timerMatriz = null, cargando = null;
/* Trae todo desde la nube y actualiza la copia local. */
function cargarNube() {
  if (!nubeActiva()) return Promise.resolve(false);
  if (cargando) return cargando;
  cargando = (async () => {
    try {
      const antes = cambios;
      const j = await api('cargar');
      if (timerMatriz || subiendoMatriz || timerComp) return false;   // hay cambios sin subir: no pisarlos
      if (cambios !== antes) { setTimeout(actualizar, 300); return false; }   // llegó vieja: pedir de nuevo
      const cfg = j.config || {};
      if (!Object.keys(cfg).length) {
        // Primera conexión: la nube está vacía, se sube la configuración y la matriz de este equipo.
        Object.assign(CFG, { nextCot: 1, nextOt: 1 });     // la numeración en la nube parte de cero
        await api('guardarConfig', { config: CFG });
      } else {
        CFG = Object.assign({}, CONFIG_DEF, cfg);
        MATRIZ_EJEMPLO = !!cfg.matrizEjemplo;
      }
      if (!(j.matriz || []).length) await api('guardarMatriz', { matriz: MATRIZ, ejemplo: MATRIZ_EJEMPLO });
      else MATRIZ = j.matriz.map(r => ({ ...r, medida: normMedida(r.medida) }));
      const orden = (a, b) => String(b.fecha || '').localeCompare(String(a.fecha || '')) || (+b.numero || 0) - (+a.numero || 0);
      COTS = (j.cotizaciones || []).sort(orden);
      OTS = (j.ots || []).sort(orden);
      Store.set('config', CFG); saveMatriz(); saveCots(); saveOts();
      return true;
    } catch (e) { toast('No se pudo actualizar: ' + e.message); return false; }
    finally { cargando = null; }
  })();
  return cargando;
}
function subirMatriz() {
  if (!nubeActiva()) return;
  clearTimeout(timerMatriz);
  timerMatriz = setTimeout(async () => {
    timerMatriz = null;
    const p = subiendoMatriz = api('guardarMatriz', { matriz: MATRIZ, ejemplo: MATRIZ_EJEMPLO });
    try { await p; } catch (e) { toast('No se pudo guardar la matriz: ' + e.message); }
    finally { if (subiendoMatriz === p) subiendoMatriz = null; }
  }, 1200);
}
async function subirConfig(parcial) {
  if (!nubeActiva()) return;
  await api('guardarConfig', { config: parcial });
}
/* ---------------- Imágenes de productos ---------------- */
const IMGS = new Map();
function imgDe(id) {
  if (!id) return null;
  if (IMGS.has(id)) return IMGS.get(id);
  try { const v = localStorage.getItem('cg_img_' + id); if (v) { IMGS.set(id, v); return v; } } catch (_) {}
  return null;
}
function guardarImgLocal(id, data) {
  IMGS.set(id, data);   // en memoria siempre; en el navegador solo si hay espacio
  try { localStorage.setItem('cg_img_' + id, data); }
  catch (_) { liberarCacheImagenes(); try { localStorage.setItem('cg_img_' + id, data); } catch (__) {} }
}
/* Trae desde la nube las imágenes que este equipo todavía no tiene. */
async function asegurarImagenes(items) {
  const faltan = [...new Set((items || []).map(i => i.imagen).filter(Boolean))].filter(id => !imgDe(id));
  if (!faltan.length || !nubeActiva()) return false;
  try {
    const j = await api('leerImagenes', { ids: faltan });
    Object.entries(j.imagenes || {}).forEach(([id, data]) => guardarImgLocal(id, data));
    return true;
  } catch (e) { return false; }
}
/* Convierte lo que se suba (foto, PNG, SVG o PDF) en un JPEG liviano (máx. 900 px). */
const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
let cargaPdfJs = null;
function cargarPdfJs() {
  if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  if (!cargaPdfJs) cargaPdfJs = new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = PDFJS + 'pdf.min.js';
    s.onload = () => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.js'; res(window.pdfjsLib); };
    s.onerror = () => { cargaPdfJs = null; rej(new Error('no se pudo cargar el lector de PDF')); };
    document.head.appendChild(s);
  });
  return cargaPdfJs;
}
const MAX_IMG = 900;
function lienzo(w, h) {
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(w)); cv.height = Math.max(1, Math.round(h));
  const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
  return [cv, g];
}
/* Primera página del PDF (sirve también para .ai de Illustrator guardados con compatibilidad PDF). */
async function pdfALienzo(file) {
  const lib = await cargarPdfJs();
  const doc = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const pag = await doc.getPage(1);
  const v1 = pag.getViewport({ scale: 1 });
  // alta resolución: si el diseño ocupa solo parte de la página, después del recorte sigue nítido
  const vp = pag.getViewport({ scale: 2800 / Math.max(v1.width, v1.height) });
  const [cv, g] = lienzo(vp.width, vp.height);
  await pag.render({ canvasContext: g, viewport: vp }).promise;
  return cv;
}
function imagenALienzo(file, esSvg) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      let w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
      if (!w || !h) { w = 1200; h = 800; }                 // SVG sin tamaño declarado
      if (esSvg) { const k = (MAX_IMG * 1.5) / Math.max(w, h); w *= k; h *= k; }   // vectorial: se dibuja nítido
      const [cv, g] = lienzo(w, h);
      g.drawImage(img, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(url); res(cv);
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('no se pudo leer el archivo')); };
    img.src = url;
  });
}
/* Quita bordes blancos (típico en PDF y SVG con margen). */
function recortarBlanco(cv) {
  const g = cv.getContext('2d'), { width: w, height: h } = cv;
  const px = g.getImageData(0, 0, w, h).data;
  const blanco = i => px[i] > 244 && px[i + 1] > 244 && px[i + 2] > 244;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) {
    if (!blanco((y * w + x) * 4)) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  if (x1 < 0) return cv;                                   // todo blanco: se deja igual
  const m = 6; x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m); x1 = Math.min(w - 1, x1 + m); y1 = Math.min(h - 1, y1 + m);
  if (x1 - x0 > w * 0.97 && y1 - y0 > h * 0.97) return cv;
  const [out, go] = lienzo(x1 - x0 + 1, y1 - y0 + 1);
  go.drawImage(cv, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
  return out;
}
async function comprimirImagen(file) {
  const nombre = (file.name || '').toLowerCase();
  const esPdf = file.type === 'application/pdf' || /\.(pdf|ai)$/.test(nombre);
  const esSvg = file.type === 'image/svg+xml' || nombre.endsWith('.svg');
  let cv = esPdf ? await pdfALienzo(file) : await imagenALienzo(file, esSvg);
  if (esPdf || esSvg) cv = recortarBlanco(cv);
  const k = Math.min(1, MAX_IMG / Math.max(cv.width, cv.height));
  const [fin, g] = lienzo(cv.width * k, cv.height * k);
  g.drawImage(cv, 0, 0, fin.width, fin.height);
  return fin.toDataURL('image/jpeg', 0.82);
}
/* Miniatura liviana para la biblioteca (máx. 260 px). */
function miniatura(dataUrl) {
  return new Promise(res => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 260 / Math.max(img.width, img.height));
      const [cv, g] = lienzo(img.width * k, img.height * k);
      g.drawImage(img, 0, 0, cv.width, cv.height); res(cv.toDataURL('image/jpeg', 0.75));
    };
    img.onerror = () => res(null); img.src = dataUrl;
  });
}
async function subirImagen(it, file) {
  let data;
  toast('Procesando ' + (/\.(pdf|ai)$/i.test(file.name) ? 'PDF' : 'imagen') + '…');
  try { data = await comprimirImagen(file); }
  catch (e) { toast('No se pudo leer el archivo (' + e.message + '). Formatos: JPG, PNG, SVG o PDF.'); return; }
  const id = 'img' + uid(), thumb = await miniatura(data), thumbId = thumb ? 'th' + id : null;
  const nombreArchivo = (file.name || '').replace(/\.[^.]+$/, '');
  let sig = null;
  if (thumb) {
    try {
      sig = await firmaImagen(thumb);
      const rep = await buscarRepetida(sig, [it.titulo || tituloAuto(it) || nombreArchivo]);
      if (rep) {   // misma imagen ya guardada: no se duplica
        it.imagen = rep.i; registrarEnBiblioteca(rep.i, it);
        await asegurarImagenes([it]); renderItems();
        toast('Esa imagen ya estaba en la biblioteca: se usó la misma'); return;
      }
    } catch (_) {}
  }
  guardarImgLocal(id, data); if (thumb) guardarImgLocal(thumbId, thumb);
  it.imagen = id; renderItems();
  registrarEnBiblioteca(id, it, thumbId, nombreArchivo, sig?.h);
  if (nubeActiva()) {
    try {
      if (thumb) await api('guardarImagen', { id: thumbId, data: thumb });
      await api('guardarImagen', { id, data }); toast('Imagen guardada en la biblioteca');
    }
    catch (e) {
      toast(/desconocida/i.test(e.message) ? 'Falta actualizar el servidor para guardar imágenes en la nube (la imagen quedó solo en este equipo)'
        : 'No se pudo subir la imagen: ' + e.message);
    }
  }
}

/* ---------- Biblioteca de imágenes (en la nube, en Config 'biblioteca') ----------
   Cada entrada: { i: id imagen, t: id miniatura, n: [nombres de producto con que se usó], u: usos, f: última fecha } */
const normTxt = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
/* Abreviaturas que se usan en el taller → palabra completa (para que "Pab. Nac" calce con "Pabellón Nacional"). */
const SINONIMOS = { pab: 'pabellon', nac: 'nacional', gall: 'gallardete', ecritorio: 'escritorio', escr: 'escritorio', inst: 'institucional', bom: 'bomberos' };
const palabras = s => normTxt(s).split(/[^a-z0-9ñ]+/).map(w => SINONIMOS[w] || w).filter(w => w.length >= 4);
/* La biblioteca se guarda en la nube repartida en trozos (Config: bibPartes, bib0, bib1…) porque cada
   celda de la planilla admite como máximo 50.000 caracteres. */
function biblioteca() {
  if (!Array.isArray(CFG.biblioteca) || CFG._bibPartesLeidas !== CFG.bibPartes) {
    let arr = [];
    if (+CFG.bibPartes > 0) for (let i = 0; i < +CFG.bibPartes; i++) arr = arr.concat(Array.isArray(CFG['bib' + i]) ? CFG['bib' + i] : []);
    if (Array.isArray(CFG.biblioteca)) {   // formato antiguo / entradas locales aún no subidas
      const ids = new Set(arr.map(e => e.i)); for (const e of CFG.biblioteca) if (!ids.has(e.i)) arr.push(e);
    }
    CFG.biblioteca = arr; CFG._bibPartesLeidas = CFG.bibPartes;
  }
  // aprende también de las cotizaciones ya guardadas
  const ya = new Set(CFG.biblioteca.flatMap(e => [e.i, ...(e.a || [])]));
  for (const c of COTS) for (const x of (c.items || [])) if (x.imagen && !ya.has(x.imagen)) {
    ya.add(x.imagen);
    CFG.biblioteca.push({ i: x.imagen, t: null, n: [x.titulo || tituloAuto(normalizarItem({ ...x }))].filter(Boolean), c: [c.cliente?.nombre].filter(Boolean), u: 1, f: c.fecha || hoy() });
  }
  return CFG.biblioteca;
}
function subirBiblioteca() {
  const bib = biblioteca(), partes = [];
  let actual = [], largo = 2;
  for (const e of bib) {
    const l = JSON.stringify(e).length + 1;
    if (largo + l > 35000 && actual.length) { partes.push(actual); actual = []; largo = 2; }
    actual.push(e); largo += l;
  }
  if (actual.length) partes.push(actual);
  const cfg = { bibPartes: partes.length, biblioteca: null };
  partes.forEach((p, i) => { cfg['bib' + i] = p; CFG['bib' + i] = p; });
  CFG.bibPartes = partes.length; CFG._bibPartesLeidas = partes.length;
  saveCfg(); subirConfig(cfg).catch(() => {});
}
function registrarEnBiblioteca(id, it, thumbId, extra, hash) {
  const bib = biblioteca(); let e = bib.find(x => x.i === id || (x.a || []).includes(id));
  if (!e) { e = { i: id, t: thumbId || null, n: [], c: [], u: 0, f: hoy() }; bib.push(e); }
  if (thumbId) e.t = thumbId;
  if (hash) e.h = hash;
  const nombre = (it.titulo || tituloAuto(it) || extra || '').trim().slice(0, 60);
  if (nombre && !e.n.some(x => normTxt(x) === normTxt(nombre))) e.n = [nombre, ...e.n].slice(0, 4);
  const cli = (D.cliente?.nombre || '').trim().slice(0, 60);
  e.c = e.c || [];
  if (cli && !e.c.some(x => normTxt(x) === normTxt(cli))) e.c = [cli, ...e.c].slice(0, 4);
  e.u = (+e.u || 0) + 1; e.f = hoy();
  subirBiblioteca();
}
/* ---------- Imágenes repetidas ----------
   Firma visual de la miniatura (sin bordes): hash de diferencias 9×8, colores 8×8 y grises 48×48.
   Dos imágenes son la misma si se ven casi iguales; si solo se parecen (ej. el mismo logo con otro
   nombre, "Puerto Talca" / "Puerto Tepual"), además deben calzar los nombres del producto. */
const FIRMAS = new Map();
function firmaImagen(src) {
  if (FIRMAS.has(src)) return FIRMAS.get(src);
  const p = new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const w = img.naturalWidth, h = img.naturalHeight, cv = document.createElement('canvas');
      cv.width = w; cv.height = h; const g = cv.getContext('2d'); g.drawImage(img, 0, 0);
      const px = g.getImageData(0, 0, w, h).data, b = [px[0], px[1], px[2]];
      let x0 = w, y0 = h, x1 = -1, y1 = -1;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (Math.abs(px[i] - b[0]) + Math.abs(px[i + 1] - b[1]) + Math.abs(px[i + 2] - b[2]) > 60) {
          if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        }
      }
      if (x1 < 0 || (x1 - x0 + 1) * (y1 - y0 + 1) < w * h * 0.2) { x0 = 0; y0 = 0; x1 = w; y1 = h; } else { x1++; y1++; }
      const grilla = (gc, gf) => {
        const out = [];
        for (let r = 0; r < gf; r++) for (let c = 0; c < gc; c++) {
          const a = x0 + Math.floor((x1 - x0) * c / gc), bb = x0 + Math.floor((x1 - x0) * (c + 1) / gc);
          const t = y0 + Math.floor((y1 - y0) * r / gf), u = y0 + Math.floor((y1 - y0) * (r + 1) / gf);
          let s0 = 0, s1 = 0, s2 = 0, n = 0;
          for (let y = t; y < Math.max(u, t + 1); y++) for (let x = a; x < Math.max(bb, a + 1); x++) {
            const i = (y * w + x) * 4; s0 += px[i]; s1 += px[i + 1]; s2 += px[i + 2]; n++;
          }
          out.push([s0 / n, s1 / n, s2 / n]);
        }
        return out;
      };
      const gris = p => .299 * p[0] + .587 * p[1] + .114 * p[2];
      const d = grilla(9, 8).map(gris); let bits = '';
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) bits += d[r * 9 + c] < d[r * 9 + c + 1] ? '1' : '0';
      let hx = ''; for (let k = 0; k < 64; k += 4) hx += parseInt(bits.slice(k, k + 4), 2).toString(16);
      res({ h: hx, col: grilla(8, 8).flat(), fino: grilla(48, 48).map(gris) });
    };
    img.onerror = () => rej(new Error('imagen ilegible'));
    img.src = src;
  });
  FIRMAS.set(src, p); p.catch(() => FIRMAS.delete(src));
  return p;
}
function distHash(a, b) {
  let n = 0;
  for (let k = 0; k < 16; k++) { let x = parseInt(a[k], 16) ^ parseInt(b[k], 16); while (x) { n += x & 1; x >>= 1; } }
  return n;
}
const GENERICAS_PRODUCTO = new Set('gallardete gallardetes insignia estandarte escritorio doble raso bistrech oxford flecos cordon dorado driza mastil madera especial modelo'.split(' '));
const clavesNombre = ns => new Set(ns.flatMap(palabras).filter(w => !GENERICAS.has(w) && !GENERICAS_PRODUCTO.has(w)));
function mismaImagen(sa, sb, na, nb) {
  const dh = distHash(sa.h, sb.h);
  if (dh > 18) return false;
  let dc = 0; for (let k = 0; k < sa.col.length; k++) dc += Math.abs(sa.col[k] - sb.col[k]);
  if (dc / sa.col.length > 10.5) return false;
  let dif = 0; for (let k = 0; k < sa.fino.length; k++) if (Math.abs(sa.fino[k] - sb.fino[k]) > 60) dif++;
  if (dh <= 14 && dif / sa.fino.length * 100 <= 3) return true;
  const ka = [...clavesNombre(na)], kb = [...clavesNombre(nb)];
  return ka.some(x => kb.some(y => x.startsWith(y) || y.startsWith(x)));
}
const srcEntrada = e => imgDe(e.t) || imgDe(e.i);
/* Busca en la biblioteca una imagen igual a la firma dada. */
async function buscarRepetida(sig, nombres, excluir) {
  const cand = biblioteca().filter(e => e !== excluir && e.h && distHash(e.h, sig.h) <= 18);
  if (!cand.length) return null;
  await asegurarImagenes(cand.map(e => ({ imagen: e.t || e.i })));
  for (const e of cand) {
    const src = srcEntrada(e); if (!src) continue;
    try { if (mismaImagen(sig, await firmaImagen(src), nombres, e.n || [])) return e; } catch (_) {}
  }
  return null;
}
function fusionarEntradas(a, b) {   // b se junta en a
  const unir = (x, y, max) => { const out = [...(x || [])]; for (const v of y || []) if (!out.some(o => normTxt(o) === normTxt(v))) out.push(v); return out.slice(0, max); };
  a.n = unir(a.n, b.n, 8); a.c = unir(a.c, b.c, 10);
  a.u = (+a.u || 0) + (+b.u || 0); if (String(b.f || '') > String(a.f || '')) a.f = b.f;
  if (!a.o && b.o) a.o = b.o;
  a.a = [...new Set([...(a.a || []), b.i, ...(b.a || [])])].filter(x => x !== a.i);
}
/* Calcula la firma de las imágenes que no la tienen y junta las repetidas. Devuelve true si cambió algo. */
async function depurarBiblioteca() {
  const bib = biblioteca(); let cambio = false;
  for (const e of bib.filter(x => !x.h && srcEntrada(x))) {
    try {
      const sig = await firmaImagen(srcEntrada(e)); e.h = sig.h; cambio = true;
      const otra = await buscarRepetida(sig, e.n || [], e);
      if (otra && bib.includes(otra)) {
        const [queda, sale] = (+otra.u || 0) >= (+e.u || 0) ? [otra, e] : [e, otra];
        fusionarEntradas(queda, sale); bib.splice(bib.indexOf(sale), 1);
      }
    } catch (_) {}
  }
  if (cambio) subirBiblioteca();
  return cambio;
}
/* Palabras que no distinguen a un cliente (si no, "Municipalidad" sugeriría todas las municipalidades). */
const GENERICAS = new Set(('municipalidad ilustre corporacion municipal servicio region regional comuna chile sociedad limitada ltda empresa ' +
  'gobierno ministerio departamento direccion provincial nacional publica publico educacion salud deporte deportes colegio liceo escuela ' +
  'universidad compania club fundacion asociacion centro general bandera banderas institucional').split(' '));
const palabrasCliente = s => palabras(s).filter(w => !GENERICAS.has(w));
let GAL = null;
async function abrirGaleria(it) {
  GAL = { it, cargadas: 0 };
  $('#galBuscar').value = it.titulo || tituloAuto(it) || '';
  $('#galCliente').textContent = D.cliente?.nombre ? `Cliente: ${D.cliente.nombre}` : '';
  $('#dlgGaleria').showModal();
  renderGaleria();
  cargarMiniaturas();
}
/* Trae las miniaturas por tandas, empezando por las que se ven primero. */
async function cargarMiniaturas() {
  const orden = ordenGaleria().flat();
  const faltan = orden.filter(e => !imgDe(e.t) && !imgDe(e.i));
  for (let i = 0; i < faltan.length && $('#dlgGaleria').open; i += 30) {
    await asegurarImagenes(faltan.slice(i, i + 30).map(e => ({ imagen: e.t || e.i })));
    if ($('#dlgGaleria').open) renderGaleria();
  }
  if ($('#dlgGaleria').open && await depurarBiblioteca()) renderGaleria();
}
function puntaje(e, pq, pc) {
  let s = 0;
  const nom = e.n.flatMap(palabras), cli = (e.c || []).flatMap(palabrasCliente);
  const pega = (a, b) => a.some(w => b.some(p => w.startsWith(p) || p.startsWith(w)));
  if (pq.length && pega(nom, pq)) s += 2;                       // nombre del producto (lo que se escribe pesa más)
  if (pc.length && pega(cli, pc)) s += 1;                       // mismo cliente (suma; sola pesa menos que el nombre)
  if (pc.length && pega(nom, pc)) s += 3;                       // el nombre menciona al cliente (ej. "Bandera Osorno")
  return s;
}
function ordenGaleria() {
  const q = $('#galBuscar').value, pq = palabras(q).filter(w => !/^banderas?$/.test(w)), pc = palabrasCliente(D.cliente?.nombre || ''), bib = biblioteca();
  const conPuntaje = bib.map(e => ({ e, p: puntaje(e, pq, pc) }));
  const sug = conPuntaje.filter(x => x.p > 0).sort((a, b) => (b.p - a.p) || (b.e.u - a.e.u)).slice(0, 24).map(x => x.e);
  const resto = bib.filter(e => !sug.includes(e));
  const frec = resto.filter(e => e.u >= 2).sort((a, b) => (b.u - a.u) || String(b.f).localeCompare(String(a.f)));
  const poco = resto.filter(e => e.u < 2).sort((a, b) => String(b.f).localeCompare(String(a.f)));
  return [sug, frec, poco];
}
function renderGaleria() {
  const q = $('#galBuscar').value, bib = biblioteca();
  const [sug, frec, poco] = ordenGaleria();
  const tarjeta = e => { const src = imgDe(e.t) || imgDe(e.i);
    const sub = [(e.c || [])[0], e.o ? 'OT ' + e.o : ''].filter(Boolean).join(' · ');
    return `<button type="button" class="gal-item" data-gal="${esc(e.i)}" title="${esc([...e.n, ...(e.c || [])].join(' · '))}">
      ${src ? `<img src="${src}" alt="" loading="lazy">` : `<span class="gal-vacia">${ICONO_BANDERA}</span>`}
      <span class="gal-nom">${esc(e.n[0] || 'Sin nombre')}</span>${sub ? `<span class="gal-cli">${esc(sub)}</span>` : ''}
      <span class="gal-usos">${e.u} uso${e.u === 1 ? '' : 's'}</span></button>`; };
  const sec = (tit, arr, extra = '') => arr.length ? `<h3>${tit} <small>${arr.length}</small>${extra}</h3><div class="gal-grid">${arr.map(tarjeta).join('')}</div>` : '';
  const motivo = [q.trim() ? `“${esc(q)}”` : '', D.cliente?.nombre ? esc(D.cliente.nombre) : ''].filter(Boolean).join(' y ');
  $('#galCuerpo').innerHTML = !bib.length ? '<p class="empty">Todavía no hay imágenes. Sube la primera: queda guardada en la nube para las próximas cotizaciones.</p>'
    : (sug.length ? '' : `<p class="hint">Sin sugerencias para ${motivo || 'este producto'}.</p>`) +
      sec(`Sugeridas${motivo ? ' para ' + motivo : ''}`, sug) + sec('De uso frecuente', frec) + sec('De uso poco frecuente', poco);
}
$('#galBuscar').addEventListener('input', renderGaleria);
$('#galCerrar').onclick = () => $('#dlgGaleria').close();
$('#galSubir').onclick = () => { const it = GAL.it; $('#dlgGaleria').close(); document.querySelector(`.item[data-id="${it.id}"] [data-file]`)?.click(); };
$('#galCuerpo').addEventListener('click', async e => {
  const id = e.target.closest('[data-gal]')?.dataset.gal; if (!id) return;
  const it = GAL.it; it.imagen = id; registrarEnBiblioteca(id, it);
  $('#dlgGaleria').close(); await asegurarImagenes([it]); renderItems();
});

const vistaActual = () => $('.view.active')?.id.replace('view-', '');
function refrescarVista() {
  const v = vistaActual();
  if (v === 'cotizaciones') renderCotizaciones();
  if (v === 'ots') renderOts();
  if (v === 'panel') renderPanel();
  if (v === 'facturas' && !$('#dlgForm').open) renderFacturas();
  if (v === 'matriz' && !$('#tablaMatriz').contains(document.activeElement)) renderMatriz();
  if (v === 'matriz' && !$('#view-matriz').contains(document.activeElement) && !timerComp) renderComp();
  if (v === 'config' && !$('#view-config').contains(document.activeElement)) renderConfig();
  if (v === 'cotizar' && !$('#items').contains(document.activeElement)) renderItems();
}
async function actualizar() { if (await cargarNube()) refrescarVista(); }
function conBoton(btn, fn) {
  return async (...a) => {
    if (btn.disabled) return;
    btn.disabled = true;
    try { return await fn(...a); } finally { btn.disabled = false; }
  };
}

function nuevoBorrador() {
  return {
    id: null, numero: null, fecha: hoy(),
    cliente: { nombre: '', rut: '', contacto: '', telefono: '', email: '', direccion: '', comuna: '', region: '' },
    condPago: CFG.condPago, plazo: CFG.plazo, validez: CFG.validez, garantia: CFG.garantia || '', obs: '',
    items: [nuevoItem()],
    despacho: { modo: 'domicilio', destino: '', secundaria: false, mostrar: 'incluido', manual: null,
      costo: 0, cobro: 0, cobroManual: false, nota: '' },
  };
}
function nuevoItem(libre = false) {
  return { id: uid(), producto: 'Bandera', productoOtro: '', tipo: '', material: '', materialOtro: '', medida: '', medidaOtra: '',
    vaina: '', descripcion: '', titulo: '', metodo: 'tradicional', costoManual: false, cantidad: 1, costo: 0, margen: +CFG.margenDef || 40, obs: '' };
}

/* ---------------- Cálculos ---------------- */
function precioUnitario(costo, margenPct) {
  const m = margenPct / 100;
  if (m >= 1 || costo <= 0) return 0;
  const r = Math.max(1, +CFG.redondeo || 1);
  return Math.ceil(costo / (1 - m) / r) * r;   // margen sobre precio de venta
}
const esTrad = it => it.metodo === 'tradicional';
const esManual = it => it.metodo === 'manual';     // costo escrito a mano (productos comprados terminados, banderas importadas…)
const esMatriz = it => !esTrad(it) && !esManual(it);
function calcItem(it) {
  const costoU = +it.costo || 0, cant = +it.cantidad || 0;
  const precioU = precioUnitario(costoU, +it.margen || 0);   // margen sobre la venta en ambos métodos
  const venta = precioU * cant, costo = costoU * cant, margen = venta - costo;
  return { costoU, cant, precioU, venta, costo, margen, margenPct: venta ? margen / venta : 0 };
}
function calcTotales(d) {
  const lineas = d.items.map(it => ({ it, k: calcItem(it) }));
  let venta = 0, costo = 0;
  for (const l of lineas) { venta += l.k.venta; costo += l.k.costo; }
  const desp = d.despacho || {};
  const sinDesp = desp.modo === 'retiro';
  let despCobro = sinDesp ? 0 : (+desp.cobro || 0);
  const despCosto = sinDesp ? 0 : (+desp.costo || 0);
  // El despacho nunca va como ítem: su cobro se reparte en los precios, proporcional a cada línea.
  const incluido = despCobro > 0 && venta > 0;
  let subtotal;
  if (incluido) {
    for (const l of lineas) {
      const extra = despCobro * l.k.venta / venta;
      l.precioDoc = l.k.cant ? Math.round((l.k.venta + extra) / l.k.cant) : 0;
      l.totalDoc = l.precioDoc * l.k.cant;
    }
    subtotal = lineas.reduce((s, l) => s + l.totalDoc, 0);
    despCobro = subtotal - venta;
  } else {
    for (const l of lineas) { l.precioDoc = l.k.precioU; l.totalDoc = l.k.venta; }
    subtotal = venta;
  }
  // Descuento sobre el precio de venta: baja el neto (y el margen), no los costos.
  const pctDesc = Math.min(100, Math.max(0, +d.descuento || 0));
  const descuento = Math.round(subtotal * pctDesc / 100);
  const neto = subtotal - descuento;
  const iva = Math.round(neto * IVA);
  const costoTot = costo + despCosto, margen = neto - costoTot;
  return { lineas, ventaProductos: venta, costoProductos: costo, despCobro, despCosto,
    despIncluido: incluido, despEnLinea: false, subtotal, pctDesc, descuento,
    margenSinDesc: subtotal ? (subtotal - costoTot) / subtotal : 0,
    neto, iva, bruto: neto + iva, costo: costoTot, margen, margenPct: neto ? margen / neto : 0 };
}
const totalesGuardables = d => { const { lineas, ...t } = calcTotales(d); return t; };
const numDoc = c => c.numero ? c.numero + (c.version ? '-' + c.version : '') : '';

/* ---------------- Despacho (Correos) ---------------- */
function destinoEfectivo(d) { return d.despacho.destino || Envio.destinoDe(d.cliente.region, d.cliente.comuna); }
function piezasEnvio(d) {
  return d.items.map(normalizarItem).filter(i => medidaEf(i) && areaDe(medidaEf(i)) > 0 && +i.cantidad > 0)
    .map(i => ({ medida: medidaEf(i), area: areaDe(medidaEf(i)), cantidad: +i.cantidad }));
}
/* Recalcula el costo del despacho de la cotización en edición. */
function actualizarDespacho() {
  const ds = D.despacho;
  ds.calc = null;
  if (ds.modo === 'domicilio' || ds.modo === 'sucursal') {
    const destino = destinoEfectivo(D);
    const opts = { tabla: CFG.capacidad, pesoM2: +CFG.pesoM2 || 0.2, servicio: ds.modo, destino, secundaria: !!ds.secundaria };
    if (!destino) { ds.calc = { error: 'Elige la región del cliente o el destino Correos.' }; ds.costo = 0; }
    else {
      const r = ds.manual ? Envio.precioManual(ds.manual, CFG.cajas, { ...opts, piezas: piezasEnvio(D) }) : Envio.empacar(piezasEnvio(D), CFG.cajas, opts);
      ds.calc = { ...r, destino, servicio: ds.modo };
      ds.costo = r.costo;
    }
  } else if (ds.modo === 'retiro') {
    ds.costo = 0;
  }
  ds.cobro = ds.costo; ds.cobroManual = false;   // al cliente se le cobra lo que cuesta (repartido en los precios)
}
function renderDespacho() {
  const ds = D.despacho, correos = ds.modo === 'domicilio' || ds.modo === 'sucursal';
  $$('[data-solo-correos]').forEach(e => e.style.display = correos ? '' : 'none');
  $('#despManualBox').style.display = ds.modo === 'manual' ? '' : 'none';
  if (document.activeElement !== $('#despCosto')) $('#despCosto').value = miles(ds.costo);
  const auto = Envio.destinoDe(D.cliente.region, D.cliente.comuna);
  $('#despDestino').innerHTML = `<option value="">${auto ? `Automático: ${esc(auto)} (${Envio.rutaDe(auto)})` : 'Automático (elige región)'}</option>` +
    Envio.DESTINOS.map(x => opt(x, ds.destino, `${x} (${Envio.rutaDe(x)})`)).join('');
  const c = ds.calc, el = $('#despCalc');
  if (!correos || !c) { el.innerHTML = ''; return; }
  if (c.error) { el.innerHTML = `<div class="warn-txt">${esc(c.error)}</div>`; return; }
  const kgTxt = v => String(v).replace('.', ',');
  const cajas = c.cajas.length ? c.cajas.map(x => x.lleva ? `<div class="caja-det">
      <div class="cd-top"><b>${esc(x.nombre)}</b> <small>${esc(x.medidas || '')} cm</small><b class="v">${clp(x.unitario)}</b></div>
      <div>${x.lleva.length ? x.lleva.map(l => `${l.n} de ${esc(l.medida.replace(/ x /, '×'))} <small>(caben ${l.cap})</small>`).join(' + ') +
        ` → <b>ocupa ${Math.round(x.lleva.reduce((s, l) => s + l.n / l.cap, 0) * 100)} %</b>` : '<small>vacía</small>'}</div>
      <div><small>Cobra ${kgTxt(x.kg)} kg ${x.porVolumen ? `por volumen (peso real ${kgTxt(x.kgReal)} kg)` : `por peso real (volumen ${kgTxt(x.kgVol)} kg)`}</small></div></div>`
      : `<span class="caja">${x.n} × ${esc(x.nombre)} <small>(${kgTxt(x.kg)} kg)</small> · <b>${clp(x.unitario)}</b> c/u</span>`).join('')
    : '<span class="hint">Sin banderas con medida para despachar.</span>';
  const caps = CFG.cajas.map(b => `${esc(b.nombre.replace(/^Caja /, ''))} ${String(+b.capM2 || 0).replace('.', ',')} m²`).join(', ');
  const man = CFG.cajas.map(b => `<label>${esc(b.nombre)} <input type="number" min="0" data-caja="${b.id}" value="${ds.manual ? (+ds.manual[b.id] || 0) : (c.cajas.find(x => x.id === b.id)?.n || 0)}"></label>`).join('');
  el.innerHTML = `<div class="cajas-lista">${cajas}<div class="caja-tot">Total Correos <b>${clp(c.costo)}</b></div></div>
    <p class="hint como"><b>Caben</b> = m² de bandera que admite la caja (${caps}) ÷ m² de la bandera.
      <b>Kg cobrado</b> = el mayor entre peso real (${String(+CFG.pesoM2 || 0.2).replace('.', ',')} kg/m² + caja) y volumen (largo × ancho × alto ÷ 4.000).</p>
    ${c.avisos.map(a => `<div class="warn-txt">${esc(a)}</div>`).join('')}
    <div class="manual">${ds.manual ? 'Cajas a mano:' : 'Ajustar cajas:'} ${man}
      ${ds.manual ? '<a href="#" class="mini" data-caja-auto>volver a cálculo automático</a>' : ''}</div>`;
}
/* Cotizaciones antiguas: "ítem libre" pasa a producto "Otro"; Wincha → Huincha. */
function normalizarItem(it) {
  if (it.libre) { it.producto = 'Otro'; it.productoOtro = it.productoOtro || it.descripcion || ''; delete it.libre; }
  if (!it.producto) it.producto = 'Bandera';
  if (it.vaina === 'Wincha poliéster y argollas') it.vaina = 'Huincha poliéster y argollas';
  return it;
}
const esBandera = it => (it.producto || 'Bandera') === 'Bandera';
const productoEf = it => it.producto === 'Otro' ? (it.productoOtro || '') : (it.producto || 'Bandera');
const materialEf = it => it.material === 'Otro' ? (it.materialOtro || '') : (it.material || '');
const medidaEf = it => it.medida === 'Otra' ? normMedida(it.medidaOtra || '') : (it.medida || '');
function tituloAuto(it) {
  if (!esBandera(it)) return productoEf(it);
  return String(it.tipo || '').replace(/\s*\d\/Faz/i, '').replace(/\s*\(.*?\)/, '').trim();
}
function actualizarTituloAuto(it) {
  if (!it.titulo || it.titulo === it._tituloAuto) { it.titulo = tituloAuto(it); it._tituloAuto = it.titulo; }
}
function materialDoc(it) {
  const faz = esBandera(it) && /2\/Faz/i.test(it.tipo) ? ' doble faz' : '';
  return materialEf(it) + (materialEf(it) ? faz : '');
}
function descItem(it) {
  normalizarItem(it);
  return [esBandera(it) ? it.tipo : productoEf(it), materialEf(it), medidaEf(it) ? medidaEf(it) + ' m' : ''].filter(Boolean).join(' · ');
}

/* ---------------- Navegación ---------------- */
function mostrar(view) {
  document.body.dataset.vista = view;   // las listas y el panel usan todo el ancho de la pantalla
  $$('.topbar [data-view]').forEach(b => b.classList.toggle('active', b.dataset.view === view));
  $('#btnAjustes')?.classList.toggle('active', view === 'matriz' || view === 'config');
  $('#ajustes')?.classList.remove('abierto');
  $$('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + view));
  if (view === 'cotizaciones') renderCotizaciones();
  if (view === 'panel') renderPanel();
  if (view === 'facturas') renderFacturas();
  if (view === 'produccion') renderProduccion();
  if (view === 'ots') renderOts();
  if (view === 'matriz') { renderMatriz(); renderComp(); }
  if (view === 'config') renderConfig();
  window.scrollTo(0, 0);
  if (view !== 'cotizar') actualizar();
}
$('#btnInicio').onclick = e => { e.preventDefault(); FILTRO_COT = ''; FILTRO_EXTRA = null; mostrar('panel'); };
$$('.topbar [data-view]').forEach(b => b.onclick = () => {
  // los filtros que pone el panel son solo para esa vista: al entrar por el menú la lista parte limpia
  if (b.dataset.view === 'cotizaciones') { FILTRO_COT = ''; FILTRO_EXTRA = null; }
  if (b.dataset.view === 'facturas' && typeof FILTRO_FACT !== 'undefined') FILTRO_FACT = '';
  mostrar(b.dataset.view);
});

/* ---------------- Editor de cotización ---------------- */
function chipsHtml(valor, attr) {
  const esRapido = MARGENES_RAPIDOS.includes(+valor);
  return MARGENES_RAPIDOS.map(m =>
    `<button type="button" class="chip ${+valor === m ? 'active' : ''}" ${attr}="${m}">${m}%</button>`).join('') +
    `<span class="chip-input ${esRapido ? '' : 'active'}">otro <input type="number" min="0" max="95" step="0.5" ${attr}-manual value="${esRapido ? '' : esc(valor)}" placeholder="—">%</span>`;
}

function renderEditor() {
  $('#cotTitulo').textContent = D.numero ? `Cotización N° ${numDoc(D)}${D.version ? ' (actualizada)' : ''}` : 'Nueva cotización';
  $$('[data-c]').forEach(i => i.value = D.cliente[i.dataset.c] || '');
  marcarRut($('[data-c="rut"]'));
  llenarCondPago($('[data-d="condPago"]'), D.condPago);
  $$('[data-d]').forEach(i => i.value = D[i.dataset.d] || '');
  const ds = D.despacho;
  if (!ds.modo) ds.modo = 'manual';            // cotizaciones antiguas: monto a mano
  if (!ds.mostrar) ds.mostrar = 'linea';
  $('#despModo').value = ds.modo;
  $('#despSecundaria').checked = !!ds.secundaria;
  renderFechas();
  renderChipsGlobal();
  renderItems();
}
function renderFechas() {
  $('#fechaPlazo').textContent = esNumero(D.plazo) ? '→ ' + fechaLarga(sumarDiasHabiles(D.fecha, +D.plazo)) : '';
  $('#fechaValidez').textContent = esNumero(D.validez) ? '→ hasta ' + fechaLarga(sumarDiasHabiles(D.fecha, +D.validez)) : '';
}
function renderChipsGlobal() {
  const ms = [...new Set(D.items.map(i => +i.margen))];
  $('#chipsGlobal').innerHTML = chipsHtml(ms.length === 1 ? ms[0] : '', 'data-mg');
}

function opcionesTipo() { return CFG.tipos; }
function opcionesMaterial(tipo) {
  const set = new Set(MATRIZ.filter(r => r.tipo === tipo).map(r => r.material));
  return CFG.materiales.filter(m => set.has(m)).concat([...set].filter(m => !CFG.materiales.includes(m)));
}
function opcionesMedida(tipo, mat) {
  return MATRIZ.filter(r => r.tipo === tipo && r.material === mat)
    .sort((a, b) => areaDe(a.medida) - areaDe(b.medida)).map(r => r.medida);
}
/* REGLA DE NEGOCIO (no cambiar sin consultar): si una medida NO está en la tabla de costos,
   se toma la medida MÁS CERCANA EN m² que sí tenga costo y se escala por la proporción de m².
   Ej.: 3,00 x 2,00 = 6 m² cuesta $10.000 → 6,00 x 4,00 = 24 m² → 24/6 = 4 → $40.000. */
function estimarPorM2(medida, filas) {
  const a = areaDe(medida); if (!a) return null;
  const exacta = filas.find(f => f.medida === medida && +f.costo > 0);
  if (exacta) return { costo: +exacta.costo, estimado: false };
  const cands = filas.filter(f => +f.costo > 0 && areaDe(f.medida) > 0);
  if (!cands.length) return null;
  const ref = cands.reduce((m, f) => Math.abs(areaDe(f.medida) - a) < Math.abs(areaDe(m.medida) - a) ? f : m);
  const factor = a / areaDe(ref.medida);
  return { costo: Math.round(+ref.costo * factor), estimado: true, ref: ref.medida, costoRef: +ref.costo, factor };
}
/* Para ARGOLLAS y CORTADO (decisión del dueño): medida que no está → se interpola entre la medida
   de abajo y la de arriba según los m². Fuera del rango del cuadro, se usa estimarPorM2. */
function interpolarPorM2(medida, filas) {
  const a = areaDe(medida); if (!a) return null;
  const exacta = filas.find(f => f.medida === medida && +f.costo > 0);
  if (exacta) return { costo: +exacta.costo, estimado: false };
  const v = filas.filter(f => +f.costo > 0 && areaDe(f.medida) > 0).map(f => ({ ...f, a: areaDe(f.medida) }));
  const abajo = v.filter(f => f.a <= a).sort((x, y) => y.a - x.a)[0];
  const arriba = v.filter(f => f.a >= a).sort((x, y) => x.a - y.a)[0];
  if (!abajo || !arriba) { const r = estimarPorM2(medida, filas); return r && { ...r, modo: 'proporcion' }; }
  if (abajo.a === arriba.a) return { costo: (+abajo.costo + +arriba.costo) / 2, estimado: true, modo: 'interpolado', abajo: abajo.medida, arriba: arriba.medida };
  const t = (a - abajo.a) / (arriba.a - abajo.a);
  return { costo: +abajo.costo + (+arriba.costo - +abajo.costo) * t, estimado: true, modo: 'interpolado',
    abajo: abajo.medida, arriba: arriba.medida, vAbajo: +abajo.costo, vArriba: +arriba.costo };
}
const fmtFactor = f => f.toLocaleString('es-CL', { maximumFractionDigits: 2 });
/* Costo de un producto según la matriz (exacto o estimado por m²). null si no hay con qué calcular. */
/* Desglose del costo de un producto según la tabla de costos por componentes
   (tipo de bandera + tela + medida). Tela, sublimado y huincha: fórmula (sirven para cualquier medida);
   argollas y cortado: cuadro con interpolación; armado y varios: tabla, y si la medida no está, regla de m². */
const DESGLOSE_COLS = [['tela', 'Tela'], ['sublimado', 'Sublimado'], ['huincha', 'Huincha'], ['argollas', 'Argollas'],
  ['cortado', 'Cortado'], ['armado', 'Armado'], ['varios', 'Varios']];
function valorTablaMedida(tipo, medida, col) {
  const cd = compData(), m = cd.medidas.find(x => x.medida === medida);
  if (m) return { v: compValor(tipo, m, col), est: false };
  const r = estimarPorM2(medida, cd.medidas.map(x => ({ medida: x.medida, costo: compValor(tipo, x, col) })));
  return r ? { v: r.costo, est: r.estimado, ref: r.ref } : { v: 0, est: false };
}
function desgloseMatriz(it) {
  if (!esBandera(it) || !it.tipo) return null;
  const med = medidaEf(it); if (!med || !areaDe(med)) return null;
  const tela = it.material && it.material !== 'Otro' ? it.material : '';
  const conPrecio = compTelas().some(t => t.nombre === tela && +t.precio > 0);
  const sub = llevaSublimado(it.tipo), arg = cantidadArgollas(med), cor = infoCortado(med);
  const arm = valorTablaMedida(it.tipo, med, 'armado'), var_ = valorTablaMedida(it.tipo, med, 'varios');
  const filas = {
    tela: { v: costoTela(tela, med), det: tela ? (conPrecio ? tela : `${tela}: sin precio en la matriz`) : 'elige la tela' },
    sublimado: { v: sub ? costoSublimado(med) : 0, det: sub ? '' : 'este tipo no lleva' },
    huincha: { v: costoHuincha(med) },
    argollas: { v: costoArgollas(med), det: `${arg.n} u.`, est: arg.estimado },
    cortado: { v: cor.costo, est: cor.estimado },
    armado: { v: arm.v, est: arm.est },
    varios: { v: var_.v, est: var_.est },
  };
  const total = Object.values(filas).reduce((s, f) => s + (+f.v || 0), 0);
  return { filas, total, estimado: Object.values(filas).some(f => f.est) };
}
function costoInfo(it) { const d = desgloseMatriz(it); return d ? { costo: d.total, estimado: d.estimado } : null; }
function costoMatriz(it) { const c = costoInfo(it); return c ? c.costo : null; }
const opt = (v, sel, label) => `<option value="${esc(v)}" ${v === sel ? 'selected' : ''}>${esc(label ?? v)}</option>`;

function opcionesMaterialItem(it) {
  const deMatriz = esBandera(it) ? compTelas().filter(t => +t.precio > 0).map(t => t.nombre) : [];
  const todos = [...new Set(compTelas().map(t => t.nombre).concat(CFG.materiales))];
  return { deMatriz, resto: todos.filter(m => !deMatriz.includes(m)) };
}
function opcionesMedidaItem(it) {
  const tabla = compData().medidas.map(m => m.medida);
  return esBandera(it) ? { deMatriz: tabla, resto: [] } : { deMatriz: [], resto: tabla };
}
function selectGrupos(campo, valor, deMatriz, resto, otro, extra = '') {
  const g = (lbl, arr) => arr.length ? `<optgroup label="${lbl}">${arr.map(x => opt(x, valor)).join('')}</optgroup>` : '';
  const conocido = !valor || valor === otro || deMatriz.includes(valor) || resto.includes(valor);
  return `<select data-f="${campo}" ${extra}><option value="">Elegir…</option>
    ${deMatriz.length ? g('Con costo en la matriz', deMatriz) + g('Otros', resto) : resto.map(x => opt(x, valor)).join('')}
    ${conocido ? '' : opt(valor, valor)}<option value="${otro}" ${valor === otro ? 'selected' : ''}>${otro}… (escribir)</option></select>`;
}
function renderItems() {
  $('#items').innerHTML = D.items.map((it, i) => {
    normalizarItem(it);
    const band = esBandera(it), foto = imgDe(it.imagen), cm = costoMatriz(it);
    const mats = opcionesMaterialItem(it), meds = opcionesMedidaItem(it);
    const ci = costoInfo(it);
    const notaCosto = cm != null
      ? (it.costoManual && +it.costo !== cm ? `✎ editado · <a href="#" data-act="matriz">usar matriz (${clp(cm)})</a>`
        : ci.estimado ? '<span class="estim">de la matriz · incluye valores estimados por m²</span>' : 'de la matriz de costos')
      : (band && !it.tipo ? 'elige tipo, tela y medida' : 'pincha para escribirlo');
    return `<div class="item ${foto ? 'con-foto' : 'sin-foto'}" data-id="${it.id}">
      ${foto ? `<img class="item-fondo" src="${foto}" alt="">` : ''}
      <div class="item-head">
        <span class="item-num">${i + 1}</span>
        <input class="item-nombre" data-f="titulo" value="${esc(it.titulo)}" placeholder="Nombre del producto (ej: Pabellón Nacional)">
        <span class="item-acc">
          <input type="file" accept="image/*,.svg,image/svg+xml,.pdf,application/pdf,.ai" data-file hidden>
          ${foto ? '<button class="btn sm ghost" data-act="img">Cambiar imagen</button>'
            : `<button class="sin-img" data-act="img" title="Agregar imagen">${ICONO_BANDERA}<span>Sin imagen</span><b>＋ Agregar</b></button>`}
          ${it.imagen ? '<button class="btn sm ghost" data-act="sinimg">Quitar imagen</button>' : ''}
          <button class="btn sm ghost" data-act="dup">Duplicar</button>
          <button class="btn sm ghost danger" data-act="del">Quitar</button></span>
      </div>
      <div class="item-def">
        <label>Producto
          <select data-f="producto">${PRODUCTOS.map(p => opt(p, it.producto)).join('')}</select>
          ${it.producto === 'Otro' ? `<input data-f="productoOtro" value="${esc(it.productoOtro)}" placeholder="¿Qué producto? (ej: mástil 6 m)">` : ''}</label>
        <label class="${band ? '' : 'no-aplica'}">Tipo de bandera
          ${band ? `<select data-f="tipo"><option value="">Elegir…</option>${opcionesTipo().map(t => opt(t, it.tipo)).join('')}</select>
            ${!it.tipo ? '<small class="nota">Elige el tipo para traer el costo de la matriz</small>' : ''}`
          : `<select disabled><option>No aplica</option></select><small class="nota">Solo se llena cuando el producto es “Bandera”</small>`}</label>
        <label>Material
          ${selectGrupos('material', it.material, mats.deMatriz, mats.resto, 'Otro')}
          ${it.material === 'Otro' ? `<input data-f="materialOtro" value="${esc(it.materialOtro)}" placeholder="¿Qué material?">` : ''}</label>
        <label>Medida (m)
          ${selectGrupos('medida', it.medida, meds.deMatriz, meds.resto, 'Otra')}
          ${it.medida === 'Otra' ? `<input data-f="medidaOtra" value="${esc(it.medidaOtra)}" placeholder="Ej: 1,50 x 1,00">` : ''}</label>
        <label>Terminación
          <select data-f="vaina"><option value="">Elegir…</option>${VAINAS.concat(it.vaina && !VAINAS.includes(it.vaina) ? [it.vaina] : []).map(v => opt(v, it.vaina)).join('')}</select></label>
      </div>
      <div class="item-precio">
        <label>Cantidad<input type="number" min="0" data-f="cantidad" value="${esc(it.cantidad)}"></label>
        <label>Costo unit. neto
          <span class="metodo" role="group"><button type="button" class="${esMatriz(it) ? 'on' : ''}" data-metodo="matriz">Matriz</button><button type="button" class="${esTrad(it) ? 'on' : ''}" data-metodo="tradicional">Tradicional</button><button type="button" class="${esManual(it) ? 'on' : ''}" data-metodo="manual">A mano</button></span>
          ${esManual(it)
            ? `<span class="costo-mano"><span>$</span><input data-money data-f="costo" inputmode="numeric" value="${miles(it.costo)}" placeholder="Escribe el costo"></span>
               <small class="nota">costo unitario escrito a mano (ej. producto comprado terminado)</small>`
            : esTrad(it)
            ? `<button type="button" class="costo-btn trad" data-act="trad" title="Costeo tradicional (como el Excel)">${+it.costo ? `<b>${clp(it.costo)}</b><span>costeo ▸</span>` : '<b class="vacio">Costear</b><span>abrir ▸</span>'}</button>
               <small class="nota">${+it.costo ? 'costeo tradicional (Excel)' : 'pincha para calcular como en el Excel'}</small>`
            : `<button type="button" class="costo-btn" data-act="desglose" title="Ver y editar el desglose"><b>${clp(it.costo)}</b><span>desglose ▸</span></button><small class="nota">${notaCosto}</small>`}</label>
        <div class="item-margen"><span class="lbl">Margen</span><span class="chips">${chipsHtml(it.margen, 'data-m')}</span></div>
      </div>
      <div class="item-res" data-res></div>
      <div class="item-desc">
        <textarea data-f="obs" rows="2" placeholder="Descripción para el cliente (sale en la cotización y en la OT): diseño, colores, escudo, flecos, etc.">${esc(it.obs)}</textarea>
      </div>
    </div>`;
  }).join('') || '<div class="empty">Sin productos. Agrega uno.</div>';
  recalc();
}

function recalc() {
  actualizarDespacho();
  renderDespacho();
  for (const it of D.items) {
    const el = $(`.item[data-id="${it.id}"] [data-res]`); if (!el) continue;
    const c = calcItem(it);
    el.innerHTML = `
      <div class="stat"><small>Costo unit.</small><b>${clp(c.costoU)}</b></div>
      <div class="stat"><small>Precio unit. neto</small><b>${clp(c.precioU)}</b></div>
      <div class="stat ${c.precioU - c.costoU < 0 ? 'bad' : 'hl'}"><small>Margen unit.</small><b>${clp(c.precioU - c.costoU)}</b></div>
      <div class="stat"><small>Total neto</small><b>${clp(c.venta)}</b></div>
      <div class="stat"><small>Costo total</small><b>${clp(c.costo)}</b></div>
      <div class="stat ${c.margen < 0 ? 'bad' : 'hl'}"><small>Margen</small><b>${clp(c.margen)} · ${pct(c.margenPct)}</b></div>`;
  }
  const t = calcTotales(D);
  renderDescuento(t);
  $('#totales').innerHTML = `
    <div class="stat"><small>Productos (neto)</small><b>${clp(t.ventaProductos)}</b></div>
    <div class="stat"><small>${t.despIncluido ? 'Despacho (incluido en precios)' : 'Despacho cobrado'}</small><b>${clp(t.despCobro)}</b></div>
    <div class="stat"><small>${t.descuento ? `Total neto (con −${pct(t.pctDesc / 100)})` : 'Total neto'}</small><b>${clp(t.neto)}</b></div>
    <div class="stat"><small>IVA 19%</small><b>${clp(t.iva)}</b></div>
    <div class="stat big"><small>Total bruto (cliente paga)</small><b>${clp(t.bruto)}</b></div>
    <div class="stat"><small>Costo total (incl. despacho)</small><b>${clp(t.costo)}</b></div>
    <div class="stat ${t.margen < 0 ? 'bad' : 'hl'}"><small>Margen total</small><b>${clp(t.margen)}</b></div>
    <div class="stat ${t.margen < 0 ? 'bad' : 'hl'}"><small>Margen total %</small><b>${pct(t.margenPct)}</b></div>`;
  saveDraft();
}

function renderDescuento(t) {
  const v = +D.descuento || 0, rapido = DESCUENTOS_RAPIDOS.includes(v);
  const box = $('#chipsDesc');
  if (!box.contains(document.activeElement)) {
    box.innerHTML = `<button type="button" class="chip ${!v ? 'active' : ''}" data-desc="0">Sin descuento</button>` +
      DESCUENTOS_RAPIDOS.map(x => `<button type="button" class="chip ${v === x ? 'active' : ''}" data-desc="${x}">${x}%</button>`).join('') +
      `<span class="chip-input ${v && !rapido ? 'active' : ''}">otro <input type="number" min="0" max="90" step="0.5" data-desc-manual value="${v && !rapido ? v : ''}" placeholder="—">%</span>`;
  }
  $('#descInfo').innerHTML = t.descuento
    ? `−${clp(t.descuento)} · margen baja de <b>${pct(t.margenSinDesc)}</b> a <b class="${t.margen < 0 ? 'neg' : ''}">${pct(t.margenPct)}</b>` : '';
}
$('#chipsDesc').addEventListener('click', e => {
  if (e.target.dataset.desc == null) return;
  D.descuento = +e.target.dataset.desc; $('#chipsDesc').innerHTML = ''; recalc();
});
$('#chipsDesc').addEventListener('input', e => {
  if (!e.target.hasAttribute('data-desc-manual')) return;
  D.descuento = Math.min(90, Math.max(0, num(e.target.value)));
  $$('#chipsDesc .chip').forEach(c => c.classList.remove('active'));
  e.target.parentElement.classList.toggle('active', e.target.value !== '');
  recalc();
});

const itemDe = el => D.items.find(i => i.id === el.closest('.item')?.dataset.id);

/* ---------- Cuadro de desglose del costo unitario ---------- */
let DC = null;
function abrirDesglose(it) {
  const dm = desgloseMatriz(it);
  const vals = {}, info = {};
  for (const [k] of DESGLOSE_COLS) {
    vals[k] = it.desglose && it.desglose[k] != null ? +it.desglose[k] : (dm ? +dm.filas[k].v || 0 : 0);
    info[k] = dm ? dm.filas[k] : {};
  }
  const suma = Object.values(vals).reduce((s, v) => s + v, 0);
  const ajuste = it.desglose ? (+it.desglose.ajuste || 0) : (+it.costo || 0) - suma;
  DC = { it, vals, info, ajuste: Math.round(ajuste), matriz: dm ? dm.total : null };
  $('#dcTitulo').textContent = it.titulo || tituloAuto(it) || 'Producto';
  $('#dcSub').textContent = [esBandera(it) ? it.tipo : productoEf(it), materialEf(it), medidaEf(it)].filter(Boolean).join(' · ') || '';
  $('#dcMatriz').style.display = dm ? '' : 'none';
  $('#dcMatriz').textContent = dm ? `Volver a la matriz (${clp(dm.total)})` : '';
  renderDesglose();
  $('#dlgCosto').showModal();
}
function renderDesglose(soloTotal) {
  const suma = Object.values(DC.vals).reduce((s, v) => s + v, 0);
  const total = suma + DC.ajuste;
  if (!soloTotal) {
    $('#dcFilas').innerHTML = DESGLOSE_COLS.map(([k, l]) => {
      const inf = DC.info[k] || {};
      const cambiado = DC.matriz != null && inf.v != null && Math.round(+inf.v) !== Math.round(DC.vals[k]);
      return `<tr><th>${l}${inf.det ? `<small>${esc(inf.det)}</small>` : ''}${inf.est ? '<small class="estim">calculado (la medida no está en la tabla)</small>' : ''}
        ${cambiado ? `<small class="cambio">matriz: ${clp(inf.v)}</small>` : ''}</th>
        <td><input data-money inputmode="numeric" data-dc="${k}" value="${miles(DC.vals[k])}" placeholder="0"></td></tr>`;
    }).join('') + `<tr class="ajuste" ${DC.ajuste ? '' : 'hidden'}><th>Ajuste manual<small>diferencia al editar el total</small></th><td class="num">${DC.ajuste < 0 ? '−' : ''}${clp(Math.abs(DC.ajuste))}</td></tr>`;
  } else {
    const fila = $('#dcFilas tr.ajuste');
    fila.hidden = !DC.ajuste; fila.querySelector('td').textContent = (DC.ajuste < 0 ? '−' : '') + clp(Math.abs(DC.ajuste));
  }
  if (document.activeElement !== $('#dcTotal')) $('#dcTotal').value = miles(total) || '0';
}
$('#dcFilas').addEventListener('input', e => {
  const k = e.target.dataset.dc; if (!k) return;
  DC.vals[k] = num(e.target.value); renderDesglose(true);
});
$('#dcTotal').addEventListener('input', e => {
  const suma = Object.values(DC.vals).reduce((s, v) => s + v, 0);
  DC.ajuste = num(e.target.value) - suma; renderDesglose(true);
});
$('#dcCancelar').onclick = () => $('#dlgCosto').close();
$('#dcAplicar').onclick = () => {
  const it = DC.it, suma = Object.values(DC.vals).reduce((s, v) => s + v, 0), total = suma + DC.ajuste;
  it.costo = total;
  it.desglose = { ...DC.vals, ajuste: DC.ajuste };
  it.costoManual = DC.matriz == null || Math.round(total) !== Math.round(DC.matriz) || DC.ajuste !== 0
    || DESGLOSE_COLS.some(([k]) => Math.round(+(DC.info[k]?.v || 0)) !== Math.round(DC.vals[k]));
  if (!it.costoManual) it.desglose = null;
  $('#dlgCosto').close(); renderItems();
};
$('#dcMatriz').onclick = () => {
  const it = DC.it; it.costo = DC.matriz; it.costoManual = false; it.desglose = null;
  $('#dlgCosto').close(); renderItems();
};

/* ---------- Costeo TRADICIONAL (réplica del Excel "COSTO BISTRECH" del taller) ---------- */
const TRAD_DEF = { tela: 730, vaina: 250, argolla: 200, armado: 2500, sublimado: 2500,
  cortado: 0.20, feston: 0.20, limpieza: 0.05, embolsado: 0.05, flete: 0.20, finan: 0.07, imprev: 0.07, recargo: 50 };
const tradDef = () => ({ ...TRAD_DEF, ...(CFG.tradDef || {}) });
/* filas: [clave, etiqueta, tipo]  tipo 'mult' = cant × costo · 'pct' = % del costo de armado · 'arm' = armado */
const TRAD_FILAS = [['tela', 'Tela', 'mult'], ['crea', 'Crea', 'mult'], ['extra', 'Extra tela', 'mult'], ['vaina', 'Vaina', 'mult'],
  ['argollas', 'Argollas', 'mult'], ['armado', 'Armado', 'arm'], ['cortado', 'Cortado', 'pct'], ['feston', 'Festón', 'pct'],
  ['limpieza', 'Limpieza', 'pct'], ['embolsado', 'Embolsado', 'pct'], ['sublimado', 'Sublimado', 'mult']];
function dimsDe(medida) {
  const m = String(medida || '').replace(/,/g, '.').match(/([\d.]+)\s*[x×*]\s*([\d.]+)/i);
  if (!m) return null;
  const a = parseFloat(m[1]), b = parseFloat(m[2]);
  return { mayor: Math.max(a, b), menor: Math.min(a, b) };
}
/* Medida para el costeo: la del producto o, si no se eligió, la que aparezca escrita en el nombre o
   la descripción (ej. "Bandera 1,50 x 1,00", "150x100 cm"). */
function medidaDeTexto(txt) {
  const m = String(txt || '').replace(/(\d),(\d)/g, '$1.$2').match(/(\d+(?:\.\d+)?)\s*(?:m(?:ts?)?\.?)?\s*[x×*]\s*(\d+(?:\.\d+)?)\s*(cm|mts?|m)?\b/i);
  if (!m) return '';
  let a = parseFloat(m[1]), b = parseFloat(m[2]);
  if (/cm/i.test(m[3] || '') || (a >= 20 && b >= 20)) { a /= 100; b /= 100; }   // en centímetros
  if (!(a > 0 && b > 0) || a > 30 || b > 30) return '';
  return normMedida(`${a}x${b}`);
}
const medidaTrad = it => medidaEf(it) || medidaDeTexto([it.titulo, it.descripcion, it.obs].join(' '));
/* Cambia la medida de un costeo: actualiza tela, vaina y argollas si seguían con el valor automático
   (lo que se haya editado a mano se respeta). */
function ajustarMedidaTrad(t, it, medida) {
  const antes = tradDefaults(it, t.medida || ''), nuevo = tradDefaults(it, medida);
  const auto = k => !t[k] || (t[k].f || '') === (antes[k].f || '') && (t[k].f || Math.abs((+t[k].cant || 0) - (+antes[k].cant || 0)) < 0.005);
  for (const k of ['tela', 'vaina', 'argollas']) if (auto(k)) { t[k] = { ...t[k], cant: nuevo[k].cant, f: nuevo[k].f }; }
  t.medida = medida;
}
function tradDefaults(it, medida) {
  if (medida === undefined) medida = medidaTrad(it);
  const td = tradDef(), dm = dimsDe(medida) || { mayor: 0, menor: 0 };
  const dfaz = /2\/Faz/i.test(it.tipo || '');
  const precioTela = +(compTelas().find(t => t.nombre === it.material)?.precio) || td.tela;
  const telaCant = dm.mayor * dm.menor / 1.4 * 1.2;          // Excel: ((largo × alto) / 1,4) × 1,2
  const extra = dfaz ? telaCant : 0;
  const r2 = x => Math.round(x * 100) / 100;
  const n = x => String(r2(x)).replace('.', ',');
  return {
    tela: { cant: telaCant, f: `=(${n(dm.mayor)}*${n(dm.menor)})/1,4*1,2`, costo: precioTela },
    crea: { cant: dfaz ? 0 : telaCant / 12, f: dfaz ? null : '=tela/12', costo: precioTela },
    extra: { cant: extra, f: dfaz ? '=tela' : null, costo: precioTela },
    vaina: { cant: r2(dm.menor * 2 + 0.1), costo: td.vaina },
    argollas: { cant: medida ? cantidadArgollas(medida).n : 0, costo: td.argolla },
    armado: { cant: 1, costo: td.armado },
    cortado: { cant: td.cortado }, feston: { cant: dfaz ? 0 : td.feston }, limpieza: { cant: td.limpieza }, embolsado: { cant: td.embolsado },
    sublimado: { cant: extra * 2, f: '=extra*2', costo: td.sublimado },
    flete: td.flete, finan: td.finan, imprev: td.imprev, medida,
  };
}
function calcTrad(t) {
  const armado = (+t.armado.costo || 0) * (+t.armado.cant || 0);
  const pu = {};
  for (const [k, , tipo] of TRAD_FILAS) {
    pu[k] = tipo === 'arm' ? armado : tipo === 'pct' ? (+t.armado.costo || 0) * (+t[k].cant || 0) : (+t[k].cant || 0) * (+t[k].costo || 0);
  }
  const subA = Object.values(pu).reduce((s, v) => s + v, 0);
  const flete = subA * (+t.flete || 0), finan = subA * (+t.finan || 0), imprev = subA * (+t.imprev || 0);
  const subB = flete + finan + imprev;
  return { pu, subA, flete, finan, imprev, subB, total: subA + subB };
}
/* Fórmulas tipo Excel en la columna Cantidad: números con coma decimal, + − × ÷ y paréntesis,
   y nombres de otras filas (tela, crea, extra, vaina, argollas, armado, sublimado). Ej.: =(1,5*1)/1,4*1,2 · =tela/12 */
function evalCant(expr, ctx) {
  let s = String(expr).trim().replace(/^=/, '').replace(/\s+/g, '').replace(/(\d),(\d)/g, '$1.$2').replace(/×/g, '*').replace(/([\d)])x(?=[\d(])/gi, '$1*').replace(/÷/g, '/');
  s = s.replace(/[a-záéíóúñ_]+/gi, w => {
    const k = normTxt(w).replace('extratela', 'extra');
    if (k in ctx) return '(' + ctx[k] + ')';
    throw new Error(`No reconozco "${w}". Usa números o: ${Object.keys(ctx).join(', ')}`);
  });
  if (!s || !/^[\d.+\-*/()]+$/.test(s)) throw new Error('Fórmula no válida');
  const v = Function('"use strict";return (' + s + ')')();
  if (!isFinite(v)) throw new Error('La fórmula no da un número');
  return v;
}
/* Recalcula en orden las filas que tienen fórmula; devuelve las filas con error. */
function recalcFormulas(t) {
  const ctx = {}, errores = {};
  for (const [k, , tipo] of TRAD_FILAS) {
    if (tipo === 'pct') continue;
    if (t[k].f) { try { t[k].cant = evalCant(t[k].f, ctx); } catch (e) { errores[k] = e.message; } }
    ctx[k] = +t[k].cant || 0;
  }
  return errores;
}
let TR = null;
function abrirTrad(it) {
  TR = { it, t: JSON.parse(JSON.stringify(it.trad || tradDefaults(it))), errores: {} };
  const med = medidaTrad(it);
  if (TR.t.medida === undefined) TR.t.medida = it.trad ? (dimsDe(medidaEf(it)) ? medidaEf(it) : '') : med;   // costeos antiguos
  if (med && med !== TR.t.medida) ajustarMedidaTrad(TR.t, it, med);   // la medida del producto cambió
  TR.errores = recalcFormulas(TR.t);
  $('#trTitulo').textContent = it.titulo || tituloAuto(it) || 'Producto';
  $('#trSub').textContent = [esBandera(it) ? it.tipo : productoEf(it), materialEf(it), (+it.cantidad || 0) + ' u.'].filter(Boolean).join(' · ');
  $('#trMedida').value = TR.t.medida || '';
  avisoMedidaTrad();
  renderTrad();
  $('#dlgTrad').showModal();
}
const fmtCant = v => (Math.round((+v || 0) * 100) / 100).toLocaleString('es-CL', { maximumFractionDigits: 2 });
const fmtPct = v => (Math.round((+v || 0) * 1000) / 10).toLocaleString('es-CL', { maximumFractionDigits: 1 });
function renderTrad(soloNumeros) {
  const t = TR.t, c = calcTrad(t);
  if (!soloNumeros) {
    $('#trFilas').innerHTML = TRAD_FILAS.map(([k, l, tipo]) => {
      const f = t[k];
      const cant = tipo === 'pct' ? `<input class="pct" data-tr="${k}" data-c="cant" value="${fmtPct(f.cant)}" inputmode="decimal"><span>%</span>`
        : `<span class="fx-wrap"><i class="fx" title="Tiene fórmula: pincha para verla" ${f.f ? '' : 'hidden'}>ƒx</i><input class="cant ${f.f ? 'con-fx' : ''} ${TR.errores[k] ? 'err' : ''}" data-tr="${k}" data-c="cant"
            value="${fmtCant(f.cant)}" title="${esc(TR.errores[k] || (f.f ? 'Fórmula: ' + f.f : 'Puedes escribir una fórmula, ej: =(1,5*1)/1,4*1,2'))}"></span>`;
      const costo = tipo === 'pct' ? `<span class="ref" data-ref="${k}"></span>` : `<input data-money data-tr="${k}" data-c="costo" value="${miles(f.costo)}" inputmode="numeric">`;
      return `<tr><th>${l}${k === 'tela' && materialEf(TR.it) ? ` <small>${esc(materialEf(TR.it))}</small>` : ''}</th><td>${cant}</td><td>${costo}</td><td class="pu" data-pu="${k}"></td></tr>`;
    }).join('') +
      `<tr class="sub"><th>Subtotal A</th><td></td><td></td><td class="pu" id="trSubA"></td></tr>` +
      [['flete', 'Flete'], ['finan', 'Costo financiero'], ['imprev', 'Imprevisto']].map(([k, l]) =>
        `<tr><th>${l}</th><td><input class="pct" data-trp="${k}" value="${fmtPct(t[k])}" inputmode="decimal"><span>%</span></td><td></td><td class="pu" data-pu="${k}"></td></tr>`).join('') +
      `<tr class="sub"><th>Subtotal B</th><td></td><td></td><td class="pu" id="trSubB"></td></tr>`;
  }
  for (const [k] of TRAD_FILAS) $(`#trFilas [data-pu="${k}"]`).textContent = clp(c.pu[k]);
  for (const k of ['cortado', 'feston', 'limpieza', 'embolsado']) $(`#trFilas [data-ref="${k}"]`).textContent = clp(c.pu[k]);
  for (const k of ['flete', 'finan', 'imprev']) $(`#trFilas [data-pu="${k}"]`).textContent = clp(c[k]);
  $('#trSubA').textContent = clp(c.subA); $('#trSubB').textContent = clp(c.subB);
  $('#trTotal').textContent = clp(c.total);
}
const numDec = v => { const n = parseFloat(String(v).replace(/\./g, '').replace(',', '.')); return isFinite(n) ? n : 0; };
$('#dlgTrad').addEventListener('input', e => {
  if (!TR) return;
  const el = e.target;
  if (el.dataset.tr) {
    const f = TR.t[el.dataset.tr];
    if (el.dataset.c === 'costo') f.costo = num(el.value);
    else if (el.classList.contains('pct')) f.cant = numDec(el.value) / 100;
    else return;                       // cantidad (puede ser fórmula): se procesa al salir de la celda
  } else if (el.dataset.trp) TR.t[el.dataset.trp] = numDec(el.value) / 100;
  else return;
  renderTrad(true);
});
/* Cantidad: al entrar se ve la fórmula; al salir se calcula y se muestra el resultado */
$('#dlgTrad').addEventListener('focusin', e => {
  const el = e.target; if (!el.matches('input.cant')) return;
  const f = TR.t[el.dataset.tr]; el.value = f.f || fmtCant(f.cant); el.select();
});
$('#dlgTrad').addEventListener('focusout', e => {
  const el = e.target; if (!el.matches('input.cant') || !TR) return;
  const f = TR.t[el.dataset.tr], v = el.value.trim();
  if (v.startsWith('=')) f.f = v;                  // fórmula
  else { f.f = null; f.cant = numDec(v); }        // número: reemplaza la fórmula
  TR.errores = recalcFormulas(TR.t);
  if (TR.errores[el.dataset.tr]) toast(TR.errores[el.dataset.tr]);
  refrescarCants(); renderTrad(true);
});
/* Actualiza las celdas de cantidad sin redibujar la tabla (para no perder el foco al pasar de una a otra). */
function refrescarCants() {
  $$('#trFilas input.cant').forEach(inp => {
    const k = inp.dataset.tr, f = TR.t[k];
    if (document.activeElement !== inp) inp.value = fmtCant(f.cant);
    inp.classList.toggle('con-fx', !!f.f); inp.classList.toggle('err', !!TR.errores[k]);
    inp.title = TR.errores[k] || (f.f ? 'Fórmula: ' + f.f : 'Puedes escribir una fórmula, ej: =(1,5*1)/1,4*1,2');
    const icon = inp.parentElement.querySelector('.fx');
    if (icon) icon.hidden = !f.f;
  });
}
$('#dlgTrad').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input.cant')) { e.preventDefault(); e.target.blur(); } });
$('#trCancelar').onclick = () => $('#dlgTrad').close();
$('#trDefecto').onclick = () => { TR.t = tradDefaults(TR.it, TR.t.medida || medidaTrad(TR.it)); TR.errores = recalcFormulas(TR.t); renderTrad(); };
$('#trGuardarDef').onclick = () => {
  const t = TR.t;
  CFG.tradDef = { tela: t.tela.costo, vaina: t.vaina.costo, argolla: t.argollas.costo, armado: t.armado.costo, sublimado: t.sublimado.costo,
    cortado: t.cortado.cant, limpieza: t.limpieza.cant, embolsado: t.embolsado.cant, flete: t.flete, finan: t.finan, imprev: t.imprev, recargo: tradDef().recargo };
  saveCfg(); subirConfig({ tradDef: CFG.tradDef }).then(() => toast('Valores por defecto guardados'), err => toast('No se pudo guardar: ' + err.message));
  if (!nubeActiva()) toast('Valores por defecto guardados');
};
function avisoMedidaTrad() {
  const falta = !dimsDe(TR.t.medida);
  $('#trMedida').classList.toggle('err', falta);
  $('#trMedidaAviso').textContent = falta ? 'Escribe la medida (ej. 1,50 x 1,00) para calcular tela, vaina y argollas' : '';
}
$('#trMedida').addEventListener('change', e => {
  const m = dimsDe(e.target.value) ? normMedida(e.target.value) : '';
  e.target.value = m || e.target.value;
  ajustarMedidaTrad(TR.t, TR.it, m); TR.errores = recalcFormulas(TR.t); avisoMedidaTrad(); renderTrad();
});
$('#trAplicar').onclick = () => {
  const it = TR.it, c = calcTrad(TR.t);
  if (TR.t.medida && TR.t.medida !== medidaEf(it)) {   // la medida escrita en el costeo pasa al producto
    if (compData().medidas.some(m => m.medida === TR.t.medida)) { it.medida = TR.t.medida; it.medidaOtra = ''; }
    else { it.medida = 'Otra'; it.medidaOtra = TR.t.medida; }
  }
  it.trad = TR.t; it.costo = Math.round(c.total); it.costoManual = false; it.desglose = null;
  $('#dlgTrad').close(); renderItems();
};

const CAMPOS_DEF = ['producto', 'tipo', 'material', 'medida'];
$('#items').addEventListener('change', e => {
  if (e.target.matches('[data-file]')) {
    const it = itemDe(e.target), file = e.target.files[0];
    if (it && file) subirImagen(it, file);
    return;
  }
  const it = itemDe(e.target); const f = e.target.dataset.f; if (!it || !f) return;
  if (f === 'vaina') { it.vaina = e.target.value; saveDraft(); return; }
  if (f === 'medidaOtra') {
    it.medidaOtra = normMedida(e.target.value); recosteoTrad(it);
    const cm = costoMatriz(it); if (cm != null && esMatriz(it)) { it.costo = cm; it.costoManual = false; it.desglose = null; }
    renderItems(); return;
  }
  if (!CAMPOS_DEF.includes(f)) return;
  it[f] = e.target.value;
  if (f === 'producto') {
    if (!esBandera(it)) { it.tipo = ''; if (esTrad(it) && !it.trad) it.metodo = 'manual'; }
    actualizarTituloAuto(it);
  }
  if (f === 'tipo') {
    if (!it.material) it.material = compTelas().find(t => +t.precio > 0)?.nombre || '';   // por defecto la tela con precio (Bistrech)
    actualizarTituloAuto(it);
  }
  if (f === 'medida' && it.medida !== 'Otra') recosteoTrad(it);
  const cm = costoMatriz(it);
  if (cm != null && esMatriz(it)) { it.costo = cm; it.costoManual = false; it.desglose = null; }
  renderItems();
});
function recosteoTrad(it) {
  if (!esTrad(it) || !it.trad) return;
  const m = medidaTrad(it); if (!m || m === it.trad.medida) return;
  ajustarMedidaTrad(it.trad, it, m); recalcFormulas(it.trad);
  it.costo = Math.round(calcTrad(it.trad).total);
  toast('Costeo actualizado a la medida ' + m);
}
$('#items').addEventListener('input', e => {
  const it = itemDe(e.target); if (!it) return;
  const f = e.target.dataset.f;
  if (f === 'cantidad') { it.cantidad = num(e.target.value); recalc(); }
  else if (f === 'costo') { it.costo = num(e.target.value); it.costoManual = true; recalc(); }
  else if (f === 'productoOtro') {
    it.productoOtro = e.target.value;
    const antes = it.titulo; actualizarTituloAuto(it);
    if (it.titulo !== antes) e.target.closest('.item').querySelector('.item-nombre').value = it.titulo;
    saveDraft();
  }
  else if (f === 'materialOtro') { it.materialOtro = e.target.value; saveDraft(); }
  else if (f === 'medidaOtra') { it.medidaOtra = e.target.value; saveDraft(); }
  else if (f === 'descripcion' || f === 'obs' || f === 'titulo') { it[f] = e.target.value; saveDraft(); }
  else if (e.target.hasAttribute('data-m-manual')) {
    it.margen = num(e.target.value);
    const box = e.target.closest('.item-margen');
    $$('.chip', box).forEach(c => c.classList.toggle('active', +c.dataset.m === it.margen && e.target.value === ''));
    e.target.parentElement.classList.toggle('active', e.target.value !== '');
    renderChipsGlobal(); recalc();
  }
});
$('#items').addEventListener('click', e => {
  const it = itemDe(e.target); if (!it) return;
  if (e.target.dataset.m) { it.margen = +e.target.dataset.m; renderItems(); renderChipsGlobal(); }
  const met = e.target.closest('[data-metodo]')?.dataset.metodo;
  if (met && met !== (it.metodo || 'matriz')) {
    it.metodo = met;
    if (met === 'tradicional') { it.costo = it.trad ? Math.round(calcTrad(it.trad).total) : 0; }
    else if (met === 'manual') { it.costoManual = true; it.desglose = null; }   // parte con el costo que tenía
    else { const cm = costoMatriz(it); it.costo = cm ?? 0; it.costoManual = false; it.desglose = null; }
    renderItems(); return;
  }
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (act === 'del') { D.items = D.items.filter(x => x !== it); renderItems(); renderChipsGlobal(); }
  if (act === 'dup') { const i = D.items.indexOf(it); D.items.splice(i + 1, 0, { ...it, id: uid() }); renderItems(); }
  if (act === 'img') abrirGaleria(it);
  if (act === 'sinimg') { it.imagen = null; renderItems(); }
  if (act === 'matriz') { e.preventDefault(); it.costo = costoMatriz(it) ?? it.costo; it.costoManual = false; it.desglose = null; renderItems(); }
  if (act === 'desglose') abrirDesglose(it);
  if (act === 'trad') abrirTrad(it);
});
$('#chipsGlobal').addEventListener('click', e => {
  if (!e.target.dataset.mg) return;
  D.items.forEach(i => i.margen = +e.target.dataset.mg); renderChipsGlobal(); renderItems();
});
$('#chipsGlobal').addEventListener('change', e => {
  if (!e.target.hasAttribute('data-mg-manual') || e.target.value === '') return;
  D.items.forEach(i => i.margen = num(e.target.value)); renderChipsGlobal(); renderItems();
});

$('#btnAddItem').onclick = () => { D.items.push(nuevoItem()); renderItems(); };
$$('[data-c]').forEach(i => i.oninput = () => { D.cliente[i.dataset.c] = i.value; saveDraft();
  if (i.dataset.c === 'comuna') recalc(); });
$$('[data-d]').forEach(i => i.oninput = () => { D[i.dataset.d] = i.value; saveDraft(); renderFechas(); });
$('#selRegion').innerHTML = '<option value="">Elegir…</option>' + REGIONES.map(r => `<option>${esc(r)}</option>`).join('');
$('#selRegion').onchange = e => { D.cliente.region = e.target.value; recalc(); };

/* Montos: separador de miles mientras se escribe */
document.addEventListener('input', e => {
  if (!e.target.matches('[data-money]')) return;
  const inp = e.target, antes = inp.value, pos = inp.selectionStart ?? antes.length;
  const sig = antes.slice(0, pos).replace(/\D/g, '').replace(/^0+(?=\d)/, '').length;
  const dig = antes.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
  inp.value = dig ? (+dig).toLocaleString('es-CL') : '';
  let p = 0, k = 0; while (p < inp.value.length && k < sig) { if (/\d/.test(inp.value[p])) k++; p++; }
  try { inp.setSelectionRange(p, p); } catch (_) {}
}, true);

/* RUT: se formatea solo mientras se escribe (antes que los demás handlers) */
function marcarRut(inp) {
  const msg = inp.parentElement.querySelector('.rut-msg'); if (!msg) return;
  const v = inp.value; const ok = rutValido(v);
  msg.textContent = !v || limpiaRut(v).length < 8 ? '' : ok ? '✓ RUT válido' : '✗ Dígito verificador no calza';
  msg.className = 'rut-msg ' + (ok ? 'ok' : 'bad');
}
document.addEventListener('input', e => {
  if (!e.target.matches('[data-rut]')) return;
  const inp = e.target, antes = inp.value, pos = inp.selectionStart;
  const sig = limpiaRut(antes.slice(0, pos)).length;
  inp.value = formatRut(antes);
  let p = 0, k = 0; while (p < inp.value.length && k < sig) { if (/[0-9K]/.test(inp.value[p])) k++; p++; }
  try { inp.setSelectionRange(p, p); } catch (_) {}
  marcarRut(inp);
}, true);
$('#despCosto').oninput = e => { D.despacho.costo = num(e.target.value); recalc(); };
$('#despModo').onchange = e => { D.despacho.modo = e.target.value; D.despacho.cobroManual = false; recalc(); };
$('#despDestino').onchange = e => { D.despacho.destino = e.target.value; recalc(); };
$('#despSecundaria').onchange = e => { D.despacho.secundaria = e.target.checked; recalc(); };
$('#despCalc').addEventListener('change', e => {
  const id = e.target.dataset.caja; if (!id) return;
  const m = {}; $$('#despCalc [data-caja]').forEach(i => m[i.dataset.caja] = Math.max(0, num(i.value)));
  D.despacho.manual = m; recalc();
});
$('#despCalc').addEventListener('click', e => {
  if (!e.target.hasAttribute('data-caja-auto')) return;
  e.preventDefault(); D.despacho.manual = null; recalc();
});

$('#btnNueva').onclick = () => {
  if (D.items.some(i => i.costo) && !D.id && !confirm('¿Descartar la cotización que estás armando?')) return;
  D = nuevoBorrador(); renderEditor(); toast('Nueva cotización');
};

function validar() {
  if (!D.cliente.nombre.trim()) { toast('Falta el nombre del cliente'); $('[data-c="nombre"]').focus(); return false; }
  const items = D.items.filter(i => +i.cantidad > 0);
  if (!items.length) { toast('Agrega al menos un producto con cantidad'); return false; }
  const sinPrecio = items.find(i => !calcItem(i).precioU);
  if (sinPrecio) { toast('Hay un producto sin costo: revisa tipo, material y medida'); return false; }
  return true;
}
const firmaCot = c => JSON.stringify([c.cliente, c.idExterno || '', c.items, c.condPago, c.plazo, c.validez, c.garantia, c.obs, +c.descuento || 0,
  { ...c.despacho, calc: undefined }]);
async function guardarCotizacion(opciones = {}) {
  if (!validar()) return null;
  const snap = JSON.parse(JSON.stringify(D));
  snap.items = snap.items.filter(i => +i.cantidad > 0);
  snap.totales = totalesGuardables(snap);
  snap.actualizado = new Date().toISOString();
  if (!D.id) {
    Object.assign(snap, { id: uid(), numero: null, estado: 'Borrador', fecha: hoy() });
  } else {
    const prev = COTS.find(c => c.id === D.id);
    snap.estado = prev?.estado || D.estado || 'Borrador';
    if (prev?.otNumero) snap.otNumero = prev.otNumero;
    // lo que se registra desde las listas (envío, aprobación, factura, pagos) no se pisa al guardar el editor
    for (const k of CAMPOS_CICLO) if (prev && prev[k] !== undefined) snap[k] = prev[k];
    // Si ya se le había enviado el PDF al cliente y cambió algo, pasa a ser versión "actualizada" (N°-1, N°-2…)
    if (prev?.pdf && firmaCot(prev) !== firmaCot(snap)) { snap.version = (+prev.version || 0) + 1; snap.pdf = false; }
  }
  if (opciones.pdf) snap.pdf = true;
  try {
    if (nubeActiva()) Object.assign(snap, (await api('guardarCot', { cot: snap })).cot);
    else if (!snap.numero) { snap.numero = +CFG.nextCot || 1; CFG.nextCot = snap.numero + 1; saveCfg(); }
  } catch (e) { toast('No se pudo guardar: ' + e.message); return null; }
  const i = COTS.findIndex(c => c.id === snap.id);
  if (i >= 0) COTS[i] = snap; else COTS.unshift(snap);
  saveCots();
  D = JSON.parse(JSON.stringify(snap)); saveDraft();
  renderEditor();
  toast(`Cotización N° ${numDoc(snap)} guardada`);
  return snap;
}
$('#btnGuardar').onclick = conBoton($('#btnGuardar'), guardarCotizacion);
$$('[data-pdf]').forEach(b => b.onclick = conBoton(b, async () => {
  const c = await guardarCotizacion({ pdf: true });
  if (c) { if ($('#dlgVista').open) $('#dlgVista').close(); imprimirCotizacion(c); }
}));

/* ---------------- Documentos imprimibles ---------------- */
function encabezado(titulo, numero, fecha) {
  return `<div class="doc-head">
    <div class="doc-emp"><img class="doc-logo" src="logo.png" alt="${esc(CFG.empresa)}"><b>${esc(CFG.empresa)}</b>
      ${CFG.giro ? `<div>${esc(CFG.giro)}</div>` : ''}
      ${CFG.rutEmpresa ? `<div>RUT ${esc(CFG.rutEmpresa)}</div>` : ''}
      ${CFG.dirEmpresa ? `<div>${esc(CFG.dirEmpresa)}</div>` : ''}
      <div>${[CFG.fonoEmpresa, CFG.mailEmpresa].filter(Boolean).map(esc).join(' · ')}</div></div>
    <div class="doc-box"><div class="t">${titulo}</div><div class="n">N° ${numero}</div><div>${fechaCL(fecha)}</div></div>
  </div>`;
}
function bloqueCliente(c) {
  return `<div class="doc-meta">
    <div><span>Cliente:</span> <b>${esc(c.nombre)}</b></div>
    <div><span>RUT:</span> ${esc(c.rut)}</div>
    <div><span>Contacto:</span> ${esc(c.contacto)}</div>
    <div><span>Teléfono / email:</span> ${esc([c.telefono, c.email].filter(Boolean).join(' · '))}</div>
    <div style="grid-column:1/-1"><span>Dirección de despacho:</span> ${esc([c.direccion, c.comuna, c.region ? 'Región ' + c.region : ''].filter(Boolean).join(', '))}</div>
  </div>`;
}
/* ---------- Cuadro de costos en Excel: una columna por producto (como el Excel del taller) ---------- */
const EXCELJS = 'https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js';
const XLS_FILAS = [['tela', 'Tela'], ['crea', 'Crea'], ['extra', 'Extra tela'], ['vaina', 'Vaina'], ['huincha', 'Huincha'],
  ['argollas', 'Argollas'], ['armado', 'Armado'], ['cortado', 'Cortado'], ['feston', 'Festón'], ['limpieza', 'Limpieza'],
  ['embolsado', 'Embolsado'], ['sublimado', 'Sublimado'], ['varios', 'Varios'], ['ajuste', 'Ajuste manual'], ['mano', 'Costo a mano']];
function colXls(n) { let s = ''; for (n++; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + (n - 1) % 26) + s; return s; }
/* Qué tiene cada producto en cada fila: { k: { cant, costo, total, f, pct } } */
function filasCostoXls(it) {
  const out = {};
  if (esTrad(it) && it.trad) {
    const t = it.trad, c = calcTrad(t);
    for (const [k, , tipo] of TRAD_FILAS) {
      const pct = tipo === 'pct';
      out[k] = { cant: +t[k].cant || 0, costo: pct ? +t.armado.costo || 0 : +t[k].costo || 0, total: c.pu[k], f: pct ? null : t[k].f, pct };
    }
    out._trad = { flete: +t.flete || 0, finan: +t.finan || 0, imprev: +t.imprev || 0, c };
  } else if (esMatriz(it) && desgloseMatriz(it)) {
    const dm = desgloseMatriz(it), vals = it.desglose || null;
    let suma = 0;
    for (const [k, fi] of Object.entries(dm.filas)) {
      const v = Math.round(vals && vals[k] != null ? +vals[k] : +fi.v || 0); suma += v;
      if (v) out[k] = { total: v, cant: k === 'argollas' ? cantidadArgollas(medidaEf(it)).n : null };
    }
    const aj = Math.round(+it.costo || 0) - suma; if (aj) out.ajuste = { total: aj };
  } else out.mano = { total: Math.round(+it.costo || 0) };
  return out;
}
async function descargarCostosExcel() {
  const items = D.items.filter(it => +it.cantidad > 0 || +it.costo > 0);
  if (!items.length) { toast('No hay productos para exportar'); return; }
  toast('Armando el Excel…');
  let ExcelJS;
  try { ExcelJS = await cargarScript(EXCELJS, 'ExcelJS'); } catch (e) { toast('No se pudo generar el Excel (' + e.message + ')'); return; }
  const wb = new ExcelJS.Workbook(), ws = wb.addWorksheet('Costos', { views: [{ state: 'frozen', xSplit: 1, ySplit: 5 }] });
  const datos = items.map(it => ({ it, f: filasCostoXls(it), k: calcItem(it) }));
  const usadas = XLS_FILAS.filter(([k]) => datos.some(x => x.f[k]));
  const hayTrad = datos.some(x => x.f._trad);
  const DINERO = '"$"#,##0', CANT = '#,##0.00', PCT = '0%';
  const oro = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFB08930' } }, crema = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF7EFDD' } };
  const gris = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF2F2F2' } }, negro = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1D1D1F' } };
  const borde = { top: { style: 'thin', color: { argb: 'FFDDDDDD' } }, bottom: { style: 'thin', color: { argb: 'FFDDDDDD' } }, left: { style: 'thin', color: { argb: 'FFDDDDDD' } }, right: { style: 'thin', color: { argb: 'FFDDDDDD' } } };
  ws.getColumn(1).width = 26;
  const c0 = j => 1 + j * 3;                     // columna "Cant." del producto j (0-based → A=0)
  const celda = (fila, col) => ws.getCell(fila, col + 1);
  const ref = (fila, col) => colXls(col) + fila;
  // encabezado
  ws.getCell('A1').value = `Costos · Cotización N° ${D.numero ? numDoc(D) : 'borrador'} · ${D.cliente?.nombre || ''}`;
  ws.getCell('A1').font = { bold: true, size: 14 };
  ws.getCell('A2').value = `Fecha ${fechaCL(D.fecha || hoy())} · Banderas Gary`; ws.getCell('A2').font = { color: { argb: 'FF777777' } };
  ws.getCell('A5').value = 'Concepto';
  datos.forEach(({ it }, j) => {
    const c = c0(j);
    ws.mergeCells(3, c + 1, 3, c + 3); ws.mergeCells(4, c + 1, 4, c + 3);
    celda(3, c).value = (it.titulo || tituloAuto(it) || productoEf(it) || 'Producto ' + (j + 1));
    celda(4, c).value = [medidaEf(it), esBandera(it) ? it.tipo : productoEf(it), esTrad(it) ? 'Tradicional' : esManual(it) ? 'Costo a mano' : 'Matriz'].filter(Boolean).join(' · ');
    celda(3, c).font = { bold: true, color: { argb: 'FFFFFFFF' } }; celda(3, c).fill = oro; celda(3, c).alignment = { horizontal: 'center', wrapText: true };
    celda(4, c).font = { size: 9, color: { argb: 'FF555555' } }; celda(4, c).alignment = { horizontal: 'center', wrapText: true };
    ['Cant.', 'Costo', 'Total'].forEach((h, i) => { const x = celda(5, c + i); x.value = h; });
    ws.getColumn(c + 1).width = 9; ws.getColumn(c + 2).width = 11; ws.getColumn(c + 3).width = 13;
  });
  const nCols = c0(datos.length);                // columna TOTAL general
  celda(3, nCols).value = 'TOTAL'; celda(3, nCols).fill = negro; celda(3, nCols).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  celda(3, nCols).alignment = { horizontal: 'center' }; ws.getColumn(nCols + 1).width = 15;
  ws.getRow(3).height = 30;
  ws.getRow(5).eachCell(x => { x.font = { bold: true, color: { argb: 'FFFFFFFF' } }; x.fill = negro; x.alignment = { horizontal: 'center' }; });
  // filas de componentes
  let r = 6; const filaDe = {};
  for (const [k, lbl] of usadas) {
    filaDe[k] = r; ws.getCell(r, 1).value = lbl; r++;
  }
  const r0 = 6, r1 = r - 1;
  const conv = (expr, j, ctxFila) => {   // fórmula del cuadro → fórmula Excel
    let e = String(expr).trim().replace(/^=/, '').replace(/\s+/g, '').replace(/(\d),(\d)/g, '$1.$2').replace(/×/g, '*').replace(/([\d)])x(?=[\d(])/gi, '$1*').replace(/÷/g, '/');
    let ok = true;
    e = e.replace(/[a-záéíóúñ_]+/gi, w => { const k = normTxt(w).replace('extratela', 'extra'); if (filaDe[k]) return ref(filaDe[k], c0(j)); ok = false; return w; });
    return ok && /^[A-Z0-9.+\-*/()]+$/.test(e) ? e : null;
  };
  datos.forEach(({ f }, j) => {
    const c = c0(j);
    for (const [k] of usadas) {
      const v = f[k]; if (!v) continue; const fila = filaDe[k];
      if (f._trad) {
        const cc = celda(fila, c), ck = celda(fila, c + 1), ct = celda(fila, c + 2);
        const fx = v.f ? conv(v.f, j) : null;
        cc.value = fx ? { formula: fx, result: v.cant } : v.cant; cc.numFmt = v.pct ? PCT : CANT;
        ck.value = v.pct ? { formula: ref(filaDe.armado, c + 1), result: v.costo } : v.costo; ck.numFmt = DINERO;
        ct.value = { formula: `${ref(fila, c)}*${ref(fila, c + 1)}`, result: v.total }; ct.numFmt = DINERO;
      } else {
        if (v.cant != null) { celda(fila, c).value = v.cant; celda(fila, c).numFmt = CANT; }
        celda(fila, c + 2).value = v.total; celda(fila, c + 2).numFmt = DINERO;
      }
    }
  });
  // subtotales y costo unitario
  const filaTot = (lbl, estilo) => { const fila = r++; ws.getCell(fila, 1).value = lbl; ws.getRow(fila).font = { bold: !!estilo }; if (estilo) for (let cc = 0; cc <= nCols; cc++) celda(fila, cc).fill = estilo; return fila; };
  const fA = filaTot('Subtotal A', gris);
  let fFl, fFi, fIm, fB;
  if (hayTrad) { fFl = filaTot('Flete'); fFi = filaTot('Costo financiero'); fIm = filaTot('Imprevisto'); fB = filaTot('Subtotal B', gris); }
  const fCU = filaTot(hayTrad ? 'COSTO UNITARIO (A + B)' : 'COSTO UNITARIO', crema);
  r++;
  const fM = filaTot('Margen sobre la venta'), fP = filaTot('Precio neto unitario', crema), fMU = filaTot('Margen unitario');
  const fQ = filaTot('Cantidad'), fTN = filaTot('Total neto', crema), fCT = filaTot('Costo total'), fMT = filaTot('Margen total', crema);
  const red = Math.max(1, +CFG.redondeo || 1);
  datos.forEach(({ it, f, k }, j) => {
    const t = c0(j) + 2, T = fila => ref(fila, t);
    const sub = f._trad ? f._trad.c.subA : r1 >= r0 ? usadas.reduce((s, [kk]) => s + (f[kk]?.total || 0), 0) : 0;
    celda(fA, t).value = r1 >= r0 ? { formula: `SUM(${T(r0)}:${T(r1)})`, result: sub } : 0;
    if (f._trad) {
      const tr = f._trad, c = c0(j);
      [[fFl, tr.flete, tr.c.flete], [fFi, tr.finan, tr.c.finan], [fIm, tr.imprev, tr.c.imprev]].forEach(([fila, p, v]) => {
        celda(fila, c).value = p; celda(fila, c).numFmt = PCT;
        celda(fila, t).value = { formula: `${ref(fila, c)}*${T(fA)}`, result: v };
      });
      celda(fB, t).value = { formula: `SUM(${T(fFl)}:${T(fIm)})`, result: tr.c.subB };
      celda(fCU, t).value = { formula: `${T(fA)}+${T(fB)}`, result: tr.c.total };
    } else celda(fCU, t).value = { formula: T(fA), result: sub };
    const cu = `ROUND(${T(fCU)},0)`;
    celda(fM, t).value = (+it.margen || 0) / 100; celda(fM, t).numFmt = PCT;
    celda(fP, t).value = { formula: `IF(${T(fCU)}>0,CEILING(${cu}/(1-${T(fM)}),${red}),0)`, result: k.precioU };
    celda(fMU, t).value = { formula: `${T(fP)}-${cu}`, result: k.precioU - k.costoU };
    celda(fQ, t).value = k.cant; celda(fQ, t).numFmt = '#,##0';
    celda(fTN, t).value = { formula: `${T(fP)}*${T(fQ)}`, result: k.venta };
    celda(fCT, t).value = { formula: `${cu}*${T(fQ)}`, result: k.costo };
    celda(fMT, t).value = { formula: `${T(fTN)}-${T(fCT)}`, result: k.margen };
    for (const fila of [fA, fFl, fFi, fIm, fB, fCU, fP, fMU, fTN, fCT, fMT]) if (fila) celda(fila, t).numFmt = DINERO;
  });
  // columna TOTAL: suma de todos los productos
  const sumaFila = (fila, v) => { celda(fila, nCols).value = { formula: datos.map((_, j) => ref(fila, c0(j) + 2)).join('+'), result: v }; celda(fila, nCols).numFmt = DINERO; };
  const tot = datos.reduce((a, x) => ({ v: a.v + x.k.venta, c: a.c + x.k.costo }), { v: 0, c: 0 });
  sumaFila(fTN, tot.v); sumaFila(fCT, tot.c); sumaFila(fMT, tot.v - tot.c);
  celda(fM, nCols).value = { formula: `IF(${ref(fTN, nCols)}>0,${ref(fMT, nCols)}/${ref(fTN, nCols)},0)`, result: tot.v ? (tot.v - tot.c) / tot.v : 0 }; celda(fM, nCols).numFmt = PCT;
  for (let fila = 5; fila < r; fila++) for (let cc = 0; cc <= nCols; cc++) { const x = celda(fila, cc); if (fila === fM - 1) continue; x.border = borde; }
  for (let fila = 3; fila <= 4; fila++) for (let cc = 1; cc <= nCols; cc++) celda(fila, cc).border = borde;
  ws.getRow(fCU).font = { bold: true, size: 12 };
  const buf = await wb.xlsx.writeBuffer();
  const nombre = `Costos cotización ${D.numero ? numDoc(D) : 'borrador'} - ${D.cliente?.nombre || 'cliente'}`.replace(/[\\/:*?"<>|]+/g, '-') + '.xlsx';
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  a.download = nombre; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.parentNode && a.parentNode.removeChild(a); }, 1500);
  toast('Excel descargado: ' + nombre);
}
$$('[data-costos-xls]').forEach(b => b.onclick = conBoton(b, descargarCostosExcel));

/* ---------- Descargar PDF (sin pasar por imprimir) ---------- */
const HTML2PDF = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
function cargarScript(url, global) {
  if (window[global]) return Promise.resolve(window[global]);
  return new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = url;
    s.onload = () => res(window[global]); s.onerror = () => rej(new Error('sin conexión para generar el archivo'));
    document.head.appendChild(s);
  });
}
/* html2canvas no entiende la máscara CSS del fondo difuminado: se pinta el difuminado en la imagen misma. */
async function aplanarFondos(raiz) {
  for (const img of $$('img.fondo', raiz)) {
    if (!img.complete) await new Promise(r => { img.onload = img.onerror = r; });
    const w = img.offsetWidth, h = img.offsetHeight; if (!w || !h || !img.naturalWidth) continue;
    const k = 2, cv = document.createElement('canvas'); cv.width = w * k; cv.height = h * k;
    const g = cv.getContext('2d');
    const z = Math.max(cv.width / img.naturalWidth, cv.height / img.naturalHeight);
    const dw = img.naturalWidth * z, dh = img.naturalHeight * z;
    g.drawImage(img, (cv.width - dw) / 2, (cv.height - dh) / 2, dw, dh);
    g.globalCompositeOperation = 'destination-in';
    g.save(); g.translate(cv.width, cv.height / 2); g.scale(cv.width, cv.height * 1.2);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(.35, 'rgba(0,0,0,1)'); gr.addColorStop(.62, 'rgba(0,0,0,.5)'); gr.addColorStop(.92, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(-1, -1, 2, 2); g.restore();
    await new Promise(r => { img.onload = img.onerror = r; img.src = cv.toDataURL('image/png'); });
    img.style.webkitMaskImage = 'none'; img.style.maskImage = 'none'; img.style.objectFit = 'fill';
  }
}
async function descargarPdf(html, nombre) {
  toast('Generando PDF…');
  let lib;
  try { lib = await cargarScript(HTML2PDF, 'html2pdf'); }
  catch (e) { toast('No se pudo generar el PDF (' + e.message + '). Se abre para imprimir.'); return imprimir(html, nombre); }
  const fuera = document.createElement('div'), hoja = document.createElement('div');
  fuera.className = 'pdf-fuera'; hoja.className = 'pdf-render';
  hoja.innerHTML = html; fuera.appendChild(hoja); document.body.appendChild(fuera);
  try {
    await Promise.all($$('img', hoja).map(img => img.complete ? null : new Promise(r => { img.onload = img.onerror = r; })));
    await aplanarFondos(hoja);
    const archivo = nombre.replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ').trim() + '.pdf';
    await lib().set({
      margin: [10, 10, 10, 10], filename: archivo,
      image: { type: 'jpeg', quality: 0.95 },
      html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff', scrollX: 0, scrollY: 0 },
      jsPDF: { unit: 'mm', format: 'letter', orientation: 'portrait' },
      pagebreak: { mode: ['css', 'legacy'], avoid: ['tr', '.cot-cierre', '.cot-bottom', '.cot-info'] },
    }).from(hoja).save();
    toast('PDF descargado: ' + archivo);
  } catch (e) { toast('No se pudo generar el PDF: ' + e.message); }
  finally {
    fuera.parentNode && fuera.parentNode.removeChild(fuera);
    // si la librería deja su capa encima de la página, se saca para que nunca quede "pegada"
    document.querySelectorAll('.html2pdf__overlay').forEach(el => el.parentNode && el.parentNode.removeChild(el));
  }
}
async function imprimir(html, titulo) {
  $('#print').innerHTML = html;
  await Promise.all($$('#print img').map(img => img.complete ? null : new Promise(r => { img.onload = img.onerror = r; })));
  const prev = document.title; document.title = titulo;
  setTimeout(() => { window.print(); document.title = prev; }, 50);
}
/* Texto para el cliente: une saltos de línea sueltos y, si viene TODO EN MAYÚSCULAS,
   lo deja como oración (primera letra en mayúscula). Lo guardado no se modifica. */
function textoCliente(s) {
  s = String(s || '').replace(/\r/g, '').replace(/([^\n])\n(?!\n)/g, '$1 ').replace(/[ \t]{2,}/g, ' ').replace(/\s+([,.;:])/g, '$1').trim();
  const letras = s.replace(/[^A-Za-zÁÉÍÓÚÑÜáéíóúñü]/g, '');
  const mayus = letras.replace(/[^A-ZÁÉÍÓÚÑÜ]/g, '').length;
  if (letras.length >= 8 && mayus / letras.length > 0.6) {
    s = s.toLowerCase().replace(/(^|[.!?]\s+|\n\s*)([a-záéíóúñü])/g, (m, a, b) => a + b.toUpperCase());
    const nombres = (CFG.materiales || []).concat(['Bistrech', 'Trevira', 'Chile', 'Schoenstatt']);
    for (const n of nombres) s = s.replace(new RegExp('(^|[^a-záéíóúñü])' + n.toLowerCase() + '(?![a-záéíóúñü])', 'g'), (m, a) => a + n);
  }
  return s;
}
/* ed = true: vista previa editable (se pincha el texto y se cambia; se guarda en la cotización). */
function htmlCotizacion(c, ed = false) {
  const t = calcTotales(c);
  const cl = c.cliente || {};
  const br = s => esc(s).replace(/\n/g, '<br>');
  const E = (ruta, val, ph, multi) => `<span class="ed${multi ? ' multi' : ''}" contenteditable="plaintext-only" spellcheck="false" data-e="${ruta}" data-ph="${esc(ph)}">${esc(val || '')}</span>`;
  const medidaDoc = m => esc(String(m || '').replace(/\s*x\s*/i, ' × '));
  const filas = t.lineas.map((l, i) => {
    const it = normalizarItem(l.it), titulo = it.titulo || tituloAuto(it);
    return `<tr>
      <td class="n">${i + 1}</td>
      <td class="desc con-img">${imgDe(it.imagen) ? `<img class="fondo" src="${imgDe(it.imagen)}" alt="">`
        : `<div class="fondo vacio">${ICONO_BANDERA}<span>Sin imagen</span></div>`}
        <div class="txt">${ed ? `<div class="tit">${E('item:' + it.id + ':titulo', titulo, 'Nombre del producto')}</div>
          <div class="det">${E('item:' + it.id + ':obs', it.obs, '+ descripción', true)}</div>`
          : `<div class="tit">${esc(titulo)}</div>${it.obs ? `<div class="det">${br(textoCliente(it.obs))}</div>` : ''}`}</div></td>
      <td class="c">${medidaDoc(medidaEf(it))}</td>
      <td class="c">${l.k.cant}</td>
      <td class="m">${clp(l.precioDoc)}</td>
      <td class="m b">${clp(l.totalDoc)}</td></tr>`;
  }).join('');
  const d = c.despacho || {};
  const destino = d.calc?.destino || d.destino || Envio.destinoDe(cl.region, cl.comuna) || '';
  const via = d.modo === 'sucursal' ? 'Correos de Chile, retiro en sucursal' : d.modo === 'domicilio' ? 'Correos de Chile a domicilio' : (d.nota || 'Despacho');
  const filaDesp = t.despEnLinea ? `<tr>
      <td class="n">${t.lineas.length + 1}</td>
      <td class="desc"><div class="tit">Despacho</div><div class="det">${esc(d.nota || via)}${destino && !d.nota ? ' · ' + esc(destino) : ''}</div></td>
      <td class="c"></td><td class="c">1</td><td class="c"></td>
      <td class="m">${clp(t.despCobro)}</td><td class="m b">${clp(t.despCobro)}</td></tr>` : '';
  const textoDesp = d.modo === 'retiro' ? 'Retiro en nuestro taller (Viña del Mar)'
    : d.modo === 'sucursal' ? 'Gratis · retiro en sucursal Correos de Chile'
    : d.modo === 'domicilio' ? 'Gratis · a domicilio' : 'Gratis';
  // en el documento solo los días hábiles (la fecha calculada se ve en el editor)
  const plazo = esNumero(c.plazo) ? `${+c.plazo} días hábiles` : esc(c.plazo || '');
  const validez = esNumero(c.validez) ? `${+c.validez} días hábiles` : esc(c.validez || '');
  const fila = (k, v) => v ? `<div class="kv"><span>${k}</span><b>${v}</b></div>` : '';
  const filaE = (k, ruta, val, ph) => ed ? `<div class="kv"><span>${k}</span><b>${E(ruta, val, ph || '+ agregar')}</b></div>` : fila(k, esc(val));
  const contactos = String(CFG.contactos || '').split('\n').map(s => s.trim()).filter(Boolean);
  const num = c.numero ? numDoc(c) : '<span class="borrador">borrador</span>';
  return `<div class="cot">
    <header class="cot-top">
      <div class="cot-brand"><img src="logo.png" alt="Gary">
        ${CFG.lema ? `<div class="cot-lema">${br(CFG.lema)}</div>` : ''}</div>
      <div class="cot-titulo">
        <div class="cot-tag">Cotización</div>
        <div class="cot-nro">N° ${num}</div>
        ${c.version ? '<div class="cot-act">Versión actualizada</div>' : ''}
        <div class="cot-fecha">${fechaCL(c.fecha)}</div>
      </div>
    </header>

    <section class="cot-info">
      <div class="cot-card">
        <h5>Cliente</h5>
        <div class="cot-cliente">${ed ? E('cliente.nombre', cl.nombre, 'Nombre o razón social') : esc(cl.nombre)}</div>
        ${filaE('ID cotización', 'idExterno', c.idExterno)}
        ${filaE('RUT', 'cliente.rut', cl.rut)}
        ${filaE('Atención', 'cliente.contacto', cl.contacto)}
        ${filaE('Teléfono', 'cliente.telefono', cl.telefono)}
        ${filaE('Email', 'cliente.email', cl.email)}
        ${ed ? filaE('Dirección', 'cliente.direccion', cl.direccion) + filaE('Comuna', 'cliente.comuna', cl.comuna) + fila('Región', esc(cl.region || '—'))
          : fila('Dirección', esc([cl.direccion, cl.comuna, cl.region ? 'Región ' + cl.region : ''].filter(Boolean).join(', ')))}
      </div>
      <div class="cot-card">
        <h5>Condiciones comerciales</h5>
        ${fila('Condición de pago', esc(c.condPago))}
        ${fila('Plazo de entrega', plazo)}
        ${fila('Validez de la oferta', validez)}
        ${filaE('Garantía de confección', 'garantia', c.garantia)}
        ${fila('Despacho', esc(textoDesp))}
      </div>
    </section>

    <p class="cot-intro">Gracias por considerarnos para esta compra. A continuación le hacemos llegar nuestra propuesta:</p>

    <table class="cot-items">
      <thead><tr><th class="n">#</th><th>Descripción</th><th class="c">Medida (m)</th><th class="c">Cant.</th>
<th class="m">P. unitario</th><th class="m">Total neto</th></tr></thead>
      <tbody>${filas}${filaDesp}</tbody>
    </table>

    ${t.lineas.some(l => l.it.imagen) ? '<p class="cot-ref">Imágenes referenciales.</p>' : ''}
    <section class="cot-bottom">
      <div class="cot-notas">
        ${ed ? `<div class="cot-nota">${E('obs', c.obs, '+ nota destacada al pie (opcional)', true)}</div>`
          : c.obs ? `<div class="cot-nota">${br(textoCliente(c.obs))}</div>` : ''}
        ${d.modo !== 'retiro' ? `<div class="cot-gratis">${ICONO_CAMION}<span><b>Despacho gratis</b>${d.modo === 'sucursal' ? ' · retiro en sucursal Correos' : ' a domicilio'}</span></div>` : ''}
        <p class="cot-acepta">Para aceptar esta cotización, responda este correo o envíe su orden de compra indicando el N° ${c.numero ? numDoc(c) : 'de cotización'}.</p>
      </div>
      <table class="cot-tot">
        ${t.descuento ? `<tr><td>Subtotal</td><td>${clp(t.subtotal)}</td></tr>
        <tr class="dcto"><td>Descuento ${pct(t.pctDesc / 100)}</td><td>−${clp(t.descuento)}</td></tr>` : ''}
        <tr><td>Total neto</td><td>${clp(t.neto)}</td></tr>
        <tr><td>IVA 19%</td><td>${clp(t.iva)}</td></tr>
        <tr class="final"><td>Total</td><td>${clp(t.bruto)}</td></tr>
      </table>
    </section>

    <div class="cot-cierre">
    <section class="cot-pago">
      <div>
        <h5>Datos para transferencia</h5>
        ${CFG.empresa ? `<div class="fuerte">${esc(CFG.empresa)}</div>` : ''}
        ${fila('RUT', esc(CFG.rutEmpresa))}
        ${fila('Banco', esc(CFG.banco))}
        ${fila('Cuenta corriente', esc(CFG.cuentaCte))}
        ${fila('Email', esc(CFG.mailEmpresa))}
      </div>
      <div>
        <h5>Contactos</h5>
        ${contactos.map(x => `<div class="fuerte">${esc(x)}</div>`).join('')}
        ${CFG.fonoEmpresa ? `<div>${esc(CFG.fonoEmpresa)}</div>` : ''}
        ${CFG.mailEmpresa ? `<div>${esc(CFG.mailEmpresa)}</div>` : ''}
      </div>
      <div class="cot-sellos">
        <img src="sello-chilecompra.png" alt="Proveedores del Estado – ChileCompra" class="cc">
        <img src="sello-mujer.png" alt="Sello Empresa Mujer" class="sm">
      </div>
    </section>

    <footer class="cot-foot">
      <img src="logo-compacto.png" alt="">
      <div>${esc(CFG.empresa)}${CFG.dirEmpresa ? ' · ' + esc(CFG.dirEmpresa) : ''}${CFG.web ? ` · <span class="web">${esc(CFG.web)}</span>` : ''}</div>
    </footer>
    </div>
  </div>`;
}
async function imprimirCotizacion(c) {
  await asegurarImagenes(c.items);
  await descargarPdf(htmlCotizacion(c), `Cotización ${numDoc(c)}${c.version ? ' (actualizada)' : ''} - ${c.cliente.nombre || 'cliente'} - Banderas Gary`);
}

/* Vista previa: muestra la cotización tal como la recibe el cliente, sin guardar. */
function copiaParaVista() {
  const c = JSON.parse(JSON.stringify(D));
  c.items = c.items.filter(i => +i.cantidad > 0 && calcItem(i).precioU);
  if (!c.numero) c.fecha = hoy();
  return c;
}
/* Muestra la cotización limpia (como la recibe el cliente) o en modo edición. */
function pintarVista(editar) {
  $('#vistaDoc').innerHTML = htmlCotizacion(copiaParaVista(), editar);
  $('#dlgVista').classList.toggle('editando', editar);
  $('#btnVistaEditar').textContent = editar ? '✓ Listo' : '✎ Editar';
  $('#btnVistaEditar').classList.toggle('primary', editar); $('#btnVistaEditar').classList.toggle('ghost', !editar);
  $('#vistaTitulo').textContent = editar ? 'Editando: pincha un texto para cambiarlo' : 'Así la ve el cliente';
  if ($('#dlgVista').open) ajustarVista();
}
async function verCotizacion() {
  await asegurarImagenes(D.items);
  if (!copiaParaVista().items.length) { toast('Agrega al menos un producto con costo para ver la cotización'); return; }
  pintarVista(false);
  VISTA_EDITADA = false;
  $('#dlgVista').showModal();
  ajustarVista();
  $('.vista-papel').scrollTop = 0;
}
/* En pantallas chicas, achica la hoja para que se vea completa (como un PDF). */
function ajustarVista() {
  const doc = $('#vistaDoc'), papel = $('.vista-papel');
  doc.style.zoom = 1;
  const disponible = papel.clientWidth - parseFloat(getComputedStyle(papel).paddingLeft) * 2;
  doc.style.zoom = Math.min(1, disponible / doc.offsetWidth);
}
window.addEventListener('resize', () => { if ($('#dlgVista').open) ajustarVista(); });
$$('[data-ver]').forEach(b => b.onclick = verCotizacion);
$('#btnVistaCerrar').onclick = () => $('#dlgVista').close();
$('#btnVistaEditar').onclick = () => { pintarVista(!$('#dlgVista').classList.contains('editando')); $('.vista-papel').scrollTop = 0; };
/* Lo que se edita en la vista previa queda en la cotización (y en el formulario). */
let VISTA_EDITADA = false;
$('#vistaDoc').addEventListener('input', e => {
  const el = e.target.closest('[data-e]'); if (!el) return;
  const ruta = el.dataset.e, v = el.innerText.replace(/\u00a0/g, ' ').replace(/\n+$/, '');
  const multi = el.classList.contains('multi'), val = multi ? v : v.replace(/\n/g, ' ');
  if (ruta.startsWith('item:')) {
    const [, id, campo] = ruta.split(':'), it = D.items.find(x => x.id === id);
    if (it) { it[campo] = campo === 'titulo' ? val.trim() : val; if (campo === 'titulo') it._tituloAuto = null; }
  } else if (ruta.startsWith('cliente.')) D.cliente[ruta.slice(8)] = val.trim();
  else D[ruta] = multi ? val : val.trim();
  VISTA_EDITADA = true; saveDraft();
});
$('#vistaDoc').addEventListener('keydown', e => {
  const el = e.target.closest('[data-e]');
  if (el && e.key === 'Enter' && !el.classList.contains('multi')) { e.preventDefault(); el.blur(); }
});
$('#vistaDoc').addEventListener('focusout', e => {
  const el = e.target.closest('[data-e="cliente.rut"]');
  if (el && D.cliente.rut) { D.cliente.rut = formatRut(D.cliente.rut); el.textContent = D.cliente.rut; }
});
$('#dlgVista').addEventListener('close', () => { if (VISTA_EDITADA) { renderEditor(); VISTA_EDITADA = false; } });
const otEntrega = o => o.entrega || (esNumero(o.plazo) ? sumarDiasHabiles(o.fecha, +o.plazo) : '');
const caja = v => `<span class="box ${v ? 'on' : ''}">${v ? '✓' : ''}</span>`;
function htmlOt(o) {
  const cl = o.cliente || {};
  const items = (o.items || []).map(x => normalizarItem(x));
  const unidades = items.reduce((s, i) => s + (+i.cantidad || 0), 0);
  const envio = o.envio || {};
  const viaEnvio = envio.modo === 'retiro' ? 'Retira en taller'
    : envio.modo === 'sucursal' ? 'Correos de Chile · retiro en sucursal'
    : envio.modo === 'domicilio' ? 'Correos de Chile · a domicilio' : envio.modo === 'manual' ? 'Otro transporte' : '';
  const ent = otEntrega(o);
  const filas = items.map((it, i) => {
    const foto = imgDe(it.imagen);
    const nombre = it.titulo || tituloAuto(it) || productoEf(it);
    const subtipo = esBandera(it) ? (it.tipo || '') : productoEf(it);
    return `<article class="ot-item">
      <div class="ot-foto">${foto ? `<img src="${foto}" alt="">` : `<div class="vacia">${ICONO_BANDERA}<span>Sin imagen</span></div>`}</div>
      <div class="ot-body">
        <div class="ot-tit"><span class="n">${i + 1}</span><b>${esc(nombre)}</b><span class="cant">${+it.cantidad || 0} <small>u.</small></span></div>
        ${subtipo && subtipo !== nombre ? `<div class="ot-sub">${esc(subtipo)}</div>` : ''}
        <div class="ot-specs">
          <div><small>Medida (m)</small><b>${esc(medidaEf(it).replace(/\s*x\s*/i, ' × ')) || '—'}</b></div>
          <div><small>Tela</small><b>${esc(materialEf(it)) || '—'}</b></div>
          <div><small>D/Faz</small>${caja(it.dfaz)}</div>
          <div><small>Aplicado</small>${caja(it.aplicado)}</div>
          <div class="term"><small>Terminación</small><b>${esc(it.vaina || '—')}</b></div>
        </div>
        ${it.obs ? `<div class="ot-det">${esc(textoCliente(it.obs))}</div>` : ''}
        ${it.notaTaller ? `<div class="ot-nota">⚠ ${esc(it.notaTaller)}</div>` : ''}
      </div>
    </article>`;
  }).join('');
  return `<div class="ot">
    <header class="ot-top">
      <div class="ot-brand"><img src="logo-compacto.png" alt="Gary"><div><b>Orden de trabajo</b><span>Uso interno · taller</span></div></div>
      <div class="ot-num"><small>OT N°</small><b>${esc(o.numero ?? '—')}</b></div>
    </header>
    <div class="ot-fechas">
      <div><small>Fecha OT</small><b>${fechaCL(o.fecha)}</b></div>
      <div class="entrega"><small>Entrega</small><b>${ent ? fechaLarga(ent) : 'Por definir'}</b></div>
      <div><small>Cotización</small><b>${esc(o.cotDoc || o.cotNumero || '—')}</b></div>
      <div><small>Orden de compra</small><b>${esc(o.oc || '—')}</b></div>
      <div><small>ID</small><b>${esc(o.idInterno || 's/n')}</b></div>
    </div>
    <section class="ot-info">
      <div class="ot-card">
        <h5>Cliente</h5>
        <div class="nom">${esc(cl.nombre)}</div>
        ${cl.contacto ? `<div><span>Contacto</span>${esc(cl.contacto)}</div>` : ''}
        ${cl.telefono ? `<div><span>Teléfono</span>${esc(cl.telefono)}</div>` : ''}
        ${cl.email ? `<div><span>Email</span>${esc(cl.email)}</div>` : ''}
      </div>
      <div class="ot-card">
        <h5>Despacho</h5>
        ${envio.modo === 'retiro' ? '<div class="dir">RETIRA EN TALLER</div>'
          : `<div class="dir">${esc(cl.direccion || 'Sin dirección')}</div>
             <div><span>Ciudad</span>${esc(cl.comuna)}</div><div><span>Región</span>${esc(cl.region)}</div>`}
        ${viaEnvio && envio.modo !== 'retiro' ? `<div><span>Envío</span>${esc(viaEnvio)}${envio.cajas ? ' · ' + esc(envio.cajas) : ''}</div>` : ''}
      </div>
    </section>
    <div class="ot-resumen">${items.length} producto${items.length === 1 ? '' : 's'} · <b>${unidades} unidad${unidades === 1 ? '' : 'es'}</b></div>
    <section class="ot-items">${filas}</section>
    ${items.some(i => i.imagen) ? '<p class="ot-ref">Imágenes referenciales</p>' : ''}
    <section class="ot-pie">
      <div class="ot-obs"><h5>Observaciones del taller</h5>${o.obsTaller ? `<p>${esc(o.obsTaller).replace(/\n/g, '<br>')}</p>` : '<div class="lineas"></div>'}</div>
    </section>
  </div>`;
}
async function imprimirOt(o) {
  await asegurarImagenes(o.items);
  await descargarPdf(htmlOt(o), `OT ${o.numero} - ${o.cliente?.nombre || ''}`);
}

/* ---------------- Editor de OT ---------------- */
let OT_ED = null;
async function abrirOt(o) {
  OT_ED = JSON.parse(JSON.stringify(o));
  OT_ED.entrega = otEntrega(OT_ED);
  (OT_ED.items || []).forEach(it => {
    normalizarItem(it);
    if (it.dfaz === undefined) it.dfaz = /2\/Faz/i.test(it.tipo || '') || /doble faz|d\/faz/i.test(it.obs || '');
    if (it.aplicado === undefined) it.aplicado = /aplicaci/i.test(it.tipo || '');
  });
  $('#otTitulo').textContent = `OT N° ${OT_ED.numero} · ${OT_ED.cliente?.nombre || ''}`;
  $('#otEntrega').value = OT_ED.entrega || '';
  $('#otEstado').innerHTML = ESTADOS_OT.map(s => opt(s, OT_ED.estado)).join('');
  $('#otOc').value = OT_ED.oc || ''; $('#otIdInt').value = OT_ED.idInterno || ''; $('#otObs').value = OT_ED.obsTaller || '';
  $('#otItems').innerHTML = OT_ED.items.map((it, i) => `<div class="ot-ed-item" data-i="${i}">
      <b>${i + 1}. ${esc(it.titulo || tituloAuto(it) || productoEf(it))}</b>
      <label class="check"><input type="checkbox" data-k="dfaz" ${it.dfaz ? 'checked' : ''}> Doble faz</label>
      <label class="check"><input type="checkbox" data-k="aplicado" ${it.aplicado ? 'checked' : ''}> Aplicado</label>
      <input data-k="notaTaller" value="${esc(it.notaTaller || '')}" placeholder="Nota para el taller (ej: ESPEJO)">
    </div>`).join('');
  $('#dlgOt').showModal();
  await asegurarImagenes(OT_ED.items);
  vistaOt();
}
function vistaOt() {
  $('#otDoc').innerHTML = htmlOt(OT_ED);
  const doc = $('#otDoc'), papel = $('#dlgOt .vista-papel');
  doc.style.zoom = 1; doc.style.zoom = Math.min(1, (papel.clientWidth - 24) / doc.offsetWidth);
}
$('#dlgOt').addEventListener('input', e => {
  if (!OT_ED) return;
  const t = e.target;
  if (t.id === 'otEntrega') OT_ED.entrega = t.value;
  else if (t.id === 'otEstado') OT_ED.estado = t.value;
  else if (t.id === 'otOc') OT_ED.oc = t.value;
  else if (t.id === 'otIdInt') OT_ED.idInterno = t.value;
  else if (t.id === 'otObs') OT_ED.obsTaller = t.value;
  else if (t.dataset.k) {
    const it = OT_ED.items[+t.closest('.ot-ed-item').dataset.i];
    it[t.dataset.k] = t.type === 'checkbox' ? t.checked : t.value;
  } else return;
  vistaOt();
});
$('#dlgOt').addEventListener('change', e => { if (e.target.id === 'otEstado') { OT_ED.estado = e.target.value; vistaOt(); } });
async function guardarOtEd() {
  try { if (nubeActiva()) await api('guardarOt', { ot: OT_ED }); }
  catch (err) { toast('No se pudo guardar: ' + err.message); return false; }
  const k = OTS.findIndex(x => x.id === OT_ED.id);
  if (k >= 0) OTS[k] = JSON.parse(JSON.stringify(OT_ED));
  saveOts(); renderOts(); toast(`OT ${OT_ED.numero} guardada`);
  return true;
}
$('#btnOtCerrar').onclick = () => $('#dlgOt').close();
$('#btnOtGuardar').onclick = conBoton($('#btnOtGuardar'), guardarOtEd);
$('#btnOtPdf').onclick = conBoton($('#btnOtPdf'), async () => { if (await guardarOtEd()) { $('#dlgOt').close(); imprimirOt(OTS.find(x => x.id === OT_ED.id)); } });
window.addEventListener('resize', () => { if ($('#dlgOt').open) vistaOt(); });

/* ---------------- Lista de cotizaciones ---------------- */
let FILTRO_COT = '', FILTRO_EXTRA = null;
function renderCotizaciones() {
  const q = ($('#buscaCot').value || '').toLowerCase();
  const conEstado = COTS.map(c => ({ c, e: estadoCot(c) }));
  const cuenta = e => conEstado.filter(x => x.e === e).length;
  $('#filtrosCot').innerHTML = [['', 'Todas', COTS.length], ...ESTADOS_COT.map(e => [e, e === 'Enviada' ? 'Enviadas' : e === 'Borrador' ? 'Borradores' : e + 's', cuenta(e)])]
    .map(([v, l, n]) => `<button type="button" class="chip ${FILTRO_COT === v ? 'active' : ''}" data-filtro="${v}">${l} <small>${n}</small></button>`).join('');
  $('#filtroExtra').innerHTML = FILTRO_EXTRA ? `<span class="filtro-extra">Filtro del panel: <b>${esc(FILTRO_EXTRA.etiqueta || FILTRO_EXTRA.valor)}</b>
    <button type="button" data-quitar-extra title="Quitar filtro">✕</button></span>` : '';
  const rows = conEstado.filter(({ c, e }) => (!FILTRO_COT || e === FILTRO_COT) && coincideExtra(c, FILTRO_EXTRA) &&
    (!q || String(c.numero).toLowerCase().includes(q) || (c.cliente.nombre || '').toLowerCase().includes(q)));
  if (!rows.length) { $('#tablaCot').innerHTML = `<tr><td class="empty">${COTS.length ? 'Sin resultados.' : 'Aún no hay cotizaciones guardadas.'}</td></tr>`; return; }
  $('#tablaCot').innerHTML = `<thead><tr><th>ID</th><th>ID MP</th><th>Fecha</th><th>Cliente</th><th class="num">Neto</th><th class="num">Margen %</th><th class="num">Margen $</th><th>Estado</th><th></th></tr></thead><tbody>` +
    rows.map(({ c, e }) => { const t = c.totales || {}; const ot = OTS.find(o => o.cotId === c.id); const fe = estadoFactura(c);
      const paso = e === 'Borrador' ? '<button class="btn sm" data-a="enviada">✉ Enviada</button>'
        : e === 'Enviada' ? '<button class="btn sm ok" data-a="aprobar">Aprobar</button> <button class="btn sm ghost" data-a="rechazar">Rechazar</button>' : '';
      const sub = e === 'Aprobada' ? `${ot ? `<small class="muted">OT ${esc(ot.numero)} · ${esc(ot.estado)}</small><br>` : ''}<a href="#" class="paso-fact ${fe.clase}" data-a="facturacion">${esc(fe.texto)}</a>`
        : e === 'Enviada' && c.fechaEnvio ? `<small class="muted">enviada ${fechaCL(c.fechaEnvio)}</small>` : '';
      return `<tr data-id="${c.id}"><td><b>${esc(numDoc(c))}</b>${c.demo ? ' <span class="badge Ejemplo">ejemplo</span>' : ''}</td><td><small>${esc(c.idExterno || '—')}</small></td>
      <td>${fechaCL(c.fecha)}</td><td>${esc(c.cliente.nombre)}</td>
      <td class="num">${clp(t.neto)}</td><td class="num"><b>${pct(t.margenPct)}</b></td><td class="num">${clp(t.margen)}</td>
      <td class="est-cel"><span class="badge ${e}">${e}</span>${sub ? '<br>' + sub : ''}</td>
      <td class="acc">
        <button class="btn sm" data-a="abrir">Abrir</button>
        <button class="btn sm" data-a="pdf">PDF</button>
        ${paso}
        <button class="btn sm ghost" data-a="duplicar">Duplicar</button>
        <button class="btn sm ghost danger" data-a="borrar">Borrar</button></td></tr>`; }).join('') + '</tbody>';
}
$('#filtrosCot').addEventListener('click', e => { const b = e.target.closest('[data-filtro]'); if (!b) return; FILTRO_COT = b.dataset.filtro; renderCotizaciones(); });
$('#filtroExtra').addEventListener('click', e => { if (e.target.closest('[data-quitar-extra]')) { FILTRO_EXTRA = null; renderCotizaciones(); } });
$('#buscaCot').oninput = renderCotizaciones;
$('#tablaCot').addEventListener('click', async e => {
  const a = e.target.dataset.a; if (!a) return;
  if (a === 'facturacion') { e.preventDefault(); mostrar('facturas'); return; }
  if (a === 'enviada' || a === 'aprobar' || a === 'rechazar') { pasoCot(a, e.target.closest('tr').dataset.id); return; }
  if (['borrar'].includes(a)) {
    if (e.target.disabled) return;
    e.target.disabled = true;
    try { await accionCot(a, e.target.closest('tr').dataset.id); }
    catch (err) { toast('No se pudo completar: ' + err.message); }
    finally { e.target.disabled = false; }
    return;
  }
  const c = COTS.find(x => x.id === e.target.closest('tr').dataset.id); if (!c) return;
  if (a === 'abrir') {
    D = JSON.parse(JSON.stringify(c)); saveDraft(); renderEditor(); mostrar('cotizar');
    asegurarImagenes(D.items).then(ok => { if (ok) renderItems(); });
  }
  if (a === 'pdf') imprimirCotizacion(c);
  if (a === 'duplicar') {
    D = JSON.parse(JSON.stringify(c)); Object.assign(D, { id: null, numero: null, fecha: hoy() });
    D.items.forEach(i => i.id = uid()); saveDraft(); renderEditor(); mostrar('cotizar'); toast('Copia lista para editar');
  }
});
async function accionCot(a, id) {
  const c = COTS.find(x => x.id === id); if (!c) return;
  if (a === 'rechazar') {
    const cot = { ...c, estado: 'Rechazada' };
    if (nubeActiva()) await api('guardarCot', { cot });
    c.estado = 'Rechazada';
  }
  if (a === 'borrar') {
    if (!confirm(`¿Borrar la cotización N° ${c.numero}? No se puede deshacer.`)) return;
    if (nubeActiva()) await api('borrarCot', { id: c.id });
    COTS = COTS.filter(x => x !== c);
  }
  if (a === 'aprobar') {
    let ot = OTS.find(o => o.cotId === c.id);
    if (!ot) ot = otDesdeCot(c);
    if (nubeActiva()) {
      await api('guardarCot', { cot: c });     // guarda N° OC y fecha de aprobación antes de aprobar
      const j = await api('aprobar', { id: c.id, ot });
      Object.assign(c, j.cot); ot = j.ot;
    } else {
      if (!ot.numero) { ot.numero = +CFG.nextOt || 1; CFG.nextOt = ot.numero + 1; saveCfg(); }
      c.estado = 'Aprobada'; c.otNumero = ot.numero;
    }
    const k = OTS.findIndex(o => o.id === ot.id);
    if (k >= 0) OTS[k] = ot; else OTS.unshift(ot);
    saveOts();
    toast(`Cotización ${c.numero} aprobada → OT N° ${ot.numero} creada`);
  }
  saveCots(); renderCotizaciones();
}
function otDesdeCot(c, fecha) {
  fecha = fecha || hoy();
  return { id: uid(), numero: null, fecha, cotId: c.id, cotNumero: c.numero, cotDoc: numDoc(c),
        cliente: { ...c.cliente }, plazo: c.plazo, obs: c.obs,
        entrega: esNumero(c.plazo) ? sumarDiasHabiles(fecha, +c.plazo) : '', oc: c.oc || '', idInterno: c.idExterno || '', obsTaller: '',
        envio: { modo: c.despacho?.modo || '', destino: c.despacho?.calc?.destino || '',
          cajas: (c.despacho?.calc?.cajas || []).map(x => `${x.n} × ${x.nombre}`).join(' + ') },
        despacho: [c.despacho.nota, [c.cliente.direccion, c.cliente.comuna, c.cliente.region].filter(Boolean).join(', ')].filter(Boolean).join(' — '),
        items: c.items.map(x => normalizarItem({ ...x })).map(({ producto, productoOtro, tipo, material, materialOtro, medida, medidaOtra, vaina, titulo, cantidad, obs, imagen }) =>
          ({ producto, productoOtro, tipo, material, materialOtro, medida, medidaOtra, vaina, titulo, cantidad, obs, imagen,
            dfaz: /2\/Faz/i.test(tipo || '') || /doble faz|d\/faz/i.test(obs || ''), aplicado: /aplicaci/i.test(tipo || ''), notaTaller: '' })),
        estado: 'Pendiente' };
}

/* ---------------- Órdenes de trabajo ---------------- */
const ESTADOS_OT = ['Pendiente', 'En producción', 'Terminada', 'Despachada', 'Entregada'];
function renderOts() {
  if (!OTS.length) { $('#tablaOt').innerHTML = '<tr><td class="empty">Aún no hay OTs. Se crean solas al aprobar una cotización.</td></tr>'; return; }
  $('#tablaOt').innerHTML = `<thead><tr><th>OT</th><th>ID interna</th><th>OC</th><th>Fecha</th><th>Entrega</th><th>Cliente</th><th class="num">Prod.</th><th class="num">Neto</th><th class="num">Margen $</th><th>Estado</th><th></th></tr></thead><tbody>` +
    OTS.map(o => `<tr data-id="${o.id}" class="${otAtrasada(o) ? 'atrasada' : ''}"><td><b>${esc(o.numero)}</b>${o.demo ? ' <span class="badge Ejemplo">ejemplo</span>' : ''}</td><td>${esc(o.cotDoc || o.cotNumero || '')}</td>
      <td><small>${esc(o.oc || COTS.find(c => c.id === o.cotId)?.oc || '—')}</small></td><td>${fechaCL(o.fecha)}</td><td><b>${otEntrega(o) ? fechaCL(otEntrega(o)) : '—'}</b>${otAtrasada(o) ? '<br><small class="atraso">atrasada</small>' : ''}</td><td>${esc(o.cliente.nombre)}</td><td class="num">${o.items.reduce((s, i) => s + (+i.cantidad || 0), 0)}</td>${(t => `<td class="num">${t ? clp(t.neto) : '—'}</td><td class="num">${t ? clp(t.margen) : '—'}</td>`)(COTS.find(c => c.id === o.cotId)?.totales)}
      <td><select data-a="estado">${ESTADOS_OT.map(s => opt(s, o.estado)).join('')}</select></td>
      <td class="acc"><button class="btn sm" data-a="abrir">Abrir</button> <button class="btn sm" data-a="pdf">PDF</button>
        <button class="btn sm ghost danger" data-a="borrar">Borrar</button></td></tr>`).join('') + '</tbody>';
}
$('#tablaOt').addEventListener('click', async e => {
  const a = e.target.dataset.a; const o = OTS.find(x => x.id === e.target.closest('tr')?.dataset.id); if (!o) return;
  if (a === 'pdf') imprimirOt(o);
  if (a === 'abrir') abrirOt(o);
  if (a === 'borrar' && confirm(`¿Borrar la OT N° ${o.numero}?`)) {
    try { if (nubeActiva()) await api('borrarOt', { id: o.id }); }
    catch (err) { toast('No se pudo borrar: ' + err.message); return; }
    OTS = OTS.filter(x => x !== o); saveOts(); renderOts();
  }
});
$('#tablaOt').addEventListener('change', async e => {
  if (e.target.dataset.a !== 'estado') return;
  const o = OTS.find(x => x.id === e.target.closest('tr').dataset.id); const antes = o.estado;
  o.estado = e.target.value; marcarFechaOt(o);
  try { if (nubeActiva()) await api('guardarOt', { ot: o }); saveOts(); toast(`OT ${o.numero}: ${o.estado}`); }
  catch (err) { o.estado = antes; e.target.value = antes; toast('No se pudo guardar: ' + err.message); }
});

/* ---------------- Costos por componentes ---------------- */
let COMP_TIPO = null, timerComp = null;
const compData = () => { if (!CFG.componentes || !CFG.componentes.medidas) CFG.componentes = JSON.parse(JSON.stringify(COMPONENTES_DEF)); return CFG.componentes; };
function compValor(tipo, m, col) {
  const v = compData().valores?.[tipo]?.[m.medida]?.[col];
  return v != null ? +v : (col === 'armado' ? +m.confeccion || 0 : 0);
}
const compTelas = () => { const cd = compData(); if (!cd.telas) cd.telas = JSON.parse(JSON.stringify(TELAS_DEF)); return cd.telas; };
const compFormula = () => { const cd = compData(); if (!cd.formulaTela) cd.formulaTela = { ...FORMULA_TELA_DEF }; return cd.formulaTela; };
let COMP_TELA = 'Bistrech';
/* Tela = (lado mayor ÷ 1,4) × 1,2 × precio de la tela.  Ej. 1,50 x 1,00 con Bistrech $730 → 1,50/1,4×1,2×730 = $939 */
function costoTela(nombreTela, medida) {
  const t = compTelas().find(x => x.nombre === nombreTela); if (!t) return 0;
  const m = String(medida).replace(/,/g, '.').match(/([\d.]+)\s*[x×*]\s*([\d.]+)/i); if (!m) return 0;
  const mayor = Math.max(parseFloat(m[1]), parseFloat(m[2]));
  const f = compFormula();
  return Math.round(mayor / (+f.divisor || 1) * (+f.factor || 0) * (+t.precio || 0));
}
/* Cantidad de tela (m) = lado mayor ÷ 1,4 × 1,2 */
function cantidadTela(medida) {
  const m = String(medida).replace(/,/g, '.').match(/([\d.]+)\s*[x×*]\s*([\d.]+)/i); if (!m) return 0;
  const f = compFormula();
  return Math.max(parseFloat(m[1]), parseFloat(m[2])) / (+f.divisor || 1) * (+f.factor || 0);
}
const compSub = () => { const cd = compData(); if (!cd.sublimado) cd.sublimado = { ...SUBLIMADO_DEF }; return cd.sublimado; };
const llevaSublimado = tipo => !(compData().sinSublimado || {})[tipo];
/* Sublimado = cantidad de tela × 2 × precio sublimado ($2.800).  Ej. 1,50 x 1,00 → 1,50/1,4×1,2 × 2 × 2.800 = $7.200 */
function costoSublimado(medida) { const s = compSub(); return Math.round(cantidadTela(medida) * (+s.caras || 0) * (+s.precio || 0)); }
const compHui = () => { const cd = compData(); if (!cd.huincha) cd.huincha = { ...HUINCHA_DEF }; return cd.huincha; };
/* Huincha = (lado menor + 0,10 m) × precio por metro ($350).  Ej. 1,50 x 1,00 → 1,10 × 350 = $385 */
function costoHuincha(medida) {
  const m = String(medida).replace(/,/g, '.').match(/([\d.]+)\s*[x×*]\s*([\d.]+)/i); if (!m) return 0;
  const h = compHui();
  return Math.round((Math.min(parseFloat(m[1]), parseFloat(m[2])) + (+h.extra || 0)) * (+h.precio || 0));
}
const compArg = () => { const cd = compData(); if (!cd.argollas) cd.argollas = JSON.parse(JSON.stringify(ARGOLLAS_DEF)); return cd.argollas; };
/* Cantidad de argollas: la del cuadro; si la medida no está, misma regla de m² (más cercana, proporción) redondeada al entero. */
function cantidadArgollas(medida) {
  const r = interpolarPorM2(normMedida(medida), compArg().tabla.map(([md, n]) => ({ medida: md, costo: n })));
  if (!r) return { n: 0 };
  return { ...r, n: Math.round(r.costo) };
}
function costoArgollas(medida) { return cantidadArgollas(medida).n * (+compArg().precio || 0); }
const compCor = () => { const cd = compData(); if (!cd.cortado) cd.cortado = JSON.parse(JSON.stringify(CORTADO_DEF)); return cd.cortado; };
/* Cortado: valor del tarifado; si la medida no está, misma regla de m² que el armado (más cercana, proporción). */
function infoCortado(medida) {
  const r = interpolarPorM2(normMedida(medida), compCor().tabla.map(([md, v]) => ({ medida: md, costo: v })));
  return r ? { ...r, costo: Math.round(r.costo) } : { costo: 0 };
}
function compTotal(tipo, m, tela = COMP_TELA) {
  return costoTela(tela, m.medida) + (llevaSublimado(tipo) ? costoSublimado(m.medida) : 0) + costoHuincha(m.medida) + costoArgollas(m.medida) + infoCortado(m.medida).costo
    + COMP_COLS.reduce((s, [k]) => s + compValor(tipo, m, k), 0);
}
/* Costo por componentes de cualquier medida (misma regla: si no está, se estima por m² desde la más cercana). */
function costoComponentes(tipo, medida, tela = COMP_TELA) {
  return estimarPorM2(normMedida(medida), compData().medidas.map(m => ({ medida: m.medida, costo: compTotal(tipo, m, tela) })));
}
function renderCompCalc() {
  const v = $('#compCalcIn').value.trim(), out = $('#compCalcOut');
  if (!v) { out.innerHTML = ''; return; }
  const med = normMedida(v), r = costoComponentes(COMP_TIPO, med);
  if (!areaDe(med)) { out.innerHTML = '<span class="warn-txt">Escribe la medida como 6 x 4</span>'; return; }
  out.innerHTML = !r ? 'Sin costos para calcular' : r.estimado
    ? `<b>${esc(med)}</b> = ${fmtFactor(areaDe(med))} m² → no está en la tabla. Más cercana: <b>${esc(r.ref)}</b> (${fmtFactor(areaDe(r.ref))} m², ${clp(r.costoRef)}) × ${fmtFactor(r.factor)} = <b class="res">${clp(r.costo)}</b>`
    : `<b>${esc(med)}</b> está en la tabla: <b class="res">${clp(r.costo)}</b>`;
}
const origenEst = (r, exacto) => !r.estimado ? exacto
  : r.modo === 'interpolado' ? `Interpolado entre ${r.abajo} y ${r.arriba}` : `Proporción de m² desde ${r.ref}`;
function celdaArg(medida) {
  const a = cantidadArgollas(medida), c = costoArgollas(medida);
  return `<span class="cant ${a.estimado ? 'est' : ''}" title="${esc(origenEst(a, 'Según tabla de confección'))}">${a.n} u.${a.estimado ? '*' : ''}</span>${c ? ' · ' + clp(c) : ''}`;
}
function celdaCor(medida) {
  const c = infoCortado(medida);
  return `<span class="${c.estimado ? 'est' : ''}" title="${esc(origenEst(c, 'Según tarifado de corte'))}">${clp(c.costo)}${c.estimado ? '*' : ''}</span>`;
}
function renderComp() {
  const cd = compData();
  if (!COMP_TIPO || !CFG.tipos.includes(COMP_TIPO)) COMP_TIPO = CFG.tipos[0];
  $('#compTipos').innerHTML = CFG.tipos.map(t => `<button class="chip ${t === COMP_TIPO ? 'active' : ''}" data-tipo="${esc(t)}">${esc(t)}</button>`).join('');
  const telas = compTelas(), f = compFormula();
  if (!telas.some(t => t.nombre === COMP_TELA)) COMP_TELA = telas[0].nombre;
  $('#compTelaTotal').innerHTML = telas.map(t => `<button class="chip ${t.nombre === COMP_TELA ? 'active' : ''}" data-tela="${esc(t.nombre)}">${esc(t.nombre)}</button>`).join('');
  if (document.activeElement !== $('#compDiv')) $('#compDiv').value = String(f.divisor).replace('.', ',');
  if (document.activeElement !== $('#compFac')) $('#compFac').value = String(f.factor).replace('.', ',');
  const sub = llevaSublimado(COMP_TIPO);
  if (document.activeElement !== $('#compHuiExtra')) $('#compHuiExtra').value = String(compHui().extra).replace('.', ',');
  $('#compLlevaSub').checked = sub;
  let grupo = '';
  const filas = cd.medidas.map((m, i) => {
    const cab = m.grupo !== grupo ? (grupo = m.grupo, `<tr class="grupo"><td colspan="${COMP_COLS.length + telas.length + 6}">${esc(m.grupo)}</td></tr>`) : '';
    return cab + `<tr data-i="${i}"><td class="med">${esc(m.medida.replace(' x ', ' × '))}</td>
      ${telas.map(t => `<td class="num tela ${t.nombre === COMP_TELA ? 'sel' : ''}" data-tela-celda="${esc(t.nombre)}">${costoTela(t.nombre, m.medida) ? clp(costoTela(t.nombre, m.medida)) : '<span class="cero">—</span>'}</td>`).join('')}
      <td class="num calc ${sub ? '' : 'off'}" data-sub-celda>${sub ? clp(costoSublimado(m.medida)) : '<span class="cero">no lleva</span>'}</td>
      <td class="num calc" data-hui-celda>${clp(costoHuincha(m.medida))}</td>
      <td class="num calc arg" data-arg-celda>${celdaArg(m.medida)}</td>
      <td class="num calc arg" data-cor-celda>${celdaCor(m.medida)}</td>
      ${COMP_COLS.map(([k]) => { const v = compValor(COMP_TIPO, m, k);
        return `<td class="num"><input data-money inputmode="numeric" data-col="${k}" value="${v ? miles(v) : ''}" placeholder="0"></td>`; }).join('')}
      <td class="num tot">${clp(compTotal(COMP_TIPO, m))}</td></tr>`;
  }).join('');
  renderCompCalc();
  $('#tablaComp').innerHTML = `<thead>
    <tr class="precios"><th rowspan="2">Medida (m)</th>
      ${telas.map((t, i) => `<th class="num tela ${t.nombre === COMP_TELA ? 'sel' : ''}"><span class="lbl-precio">precio</span><input data-money inputmode="numeric" data-precio-tela="${i}" value="${miles(t.precio)}" placeholder="0"></th>`).join('')}
      <th class="num calc"><span class="lbl-precio">precio</span><input data-money inputmode="numeric" id="compSubPrecio" value="${miles(compSub().precio)}"></th>
      <th class="num calc"><span class="lbl-precio">precio metro</span><input data-money inputmode="numeric" id="compHuiPrecio" value="${miles(compHui().precio)}"></th>
      <th class="num calc"><span class="lbl-precio">precio argolla</span><input data-money inputmode="numeric" id="compArgPrecio" value="${miles(compArg().precio)}" placeholder="0"></th>
      <th class="num calc"><span class="lbl-precio">tarifado</span><span class="lbl-precio">de corte</span></th>
      ${COMP_COLS.map(([, l]) => `<th class="num" rowspan="2">${l}</th>`).join('')}<th class="num" rowspan="2">Costo total<br><small>con ${esc(COMP_TELA)}</small></th></tr>
    <tr>${telas.map(t => `<th class="num tela ${t.nombre === COMP_TELA ? 'sel' : ''}">Tela ${esc(t.nombre)}</th>`).join('')}<th class="num calc">Sublimado</th><th class="num calc">Huincha</th><th class="num calc">Argollas</th><th class="num calc">Cortado</th></tr>
  </thead><tbody>${filas}</tbody>`;
}
function subirComp() {
  clearTimeout(timerComp);
  timerComp = setTimeout(() => {
    timerComp = null; saveCfg();
    subirConfig({ componentes: CFG.componentes }).then(() => toast('Tabla guardada'), err => toast('No se pudo guardar: ' + err.message));
  }, 900);
}
$('#compCalcIn').addEventListener('input', renderCompCalc);
$('#compHuiExtra').addEventListener('input', e => {
  const v = parseFloat(String(e.target.value).replace(',', '.')); if (!(v >= 0)) return;
  compHui().extra = v; refrescarTelas();
});
$('#compLlevaSub').addEventListener('change', e => {
  const cd = compData(); cd.sinSublimado = cd.sinSublimado || {};
  if (e.target.checked) delete cd.sinSublimado[COMP_TIPO]; else cd.sinSublimado[COMP_TIPO] = true;
  renderComp(); subirComp();
});
$('#compTelaTotal').addEventListener('click', e => { if (!e.target.dataset.tela) return; COMP_TELA = e.target.dataset.tela; renderComp(); });
/* precio de cada tela (fila de arriba) y parámetros de la fórmula: recalculan toda la tabla */
function refrescarTelas() {
  $$('#tablaComp tbody tr[data-i]').forEach(tr => {
    const m = compData().medidas[+tr.dataset.i];
    tr.querySelectorAll('[data-tela-celda]').forEach(td => { const v = costoTela(td.dataset.telaCelda, m.medida); td.innerHTML = v ? clp(v) : '<span class="cero">—</span>'; });
    const th = tr.querySelector('[data-hui-celda]'); if (th) th.textContent = clp(costoHuincha(m.medida));
    const ta = tr.querySelector('[data-arg-celda]'); if (ta) ta.innerHTML = celdaArg(m.medida);
    const tc = tr.querySelector('[data-cor-celda]'); if (tc) tc.innerHTML = celdaCor(m.medida);
    const ts = tr.querySelector('[data-sub-celda]');
    if (ts) ts.innerHTML = llevaSublimado(COMP_TIPO) ? clp(costoSublimado(m.medida)) : '<span class="cero">no lleva</span>';
    tr.querySelector('.tot').textContent = clp(compTotal(COMP_TIPO, m));
  });
  renderCompCalc(); subirComp();
}
$('#tablaComp').addEventListener('input', e => {
  if (e.target.id === 'compSubPrecio') { compSub().precio = num(e.target.value); refrescarTelas(); return; }
  if (e.target.id === 'compHuiPrecio') { compHui().precio = num(e.target.value); refrescarTelas(); return; }
  if (e.target.id === 'compArgPrecio') { compArg().precio = num(e.target.value); refrescarTelas(); return; }
  if (e.target.dataset.precioTela == null) return;
  compTelas()[+e.target.dataset.precioTela].precio = num(e.target.value);
  refrescarTelas();
});
['#compDiv', '#compFac'].forEach(s => $(s).addEventListener('input', e => {
  const v = parseFloat(String(e.target.value).replace(',', '.')); if (!(v > 0)) return;
  compFormula()[s === '#compDiv' ? 'divisor' : 'factor'] = v; refrescarTelas();
}));
$('#compTipos').addEventListener('click', e => { if (!e.target.dataset.tipo) return; COMP_TIPO = e.target.dataset.tipo; renderComp(); });
$('#tablaComp').addEventListener('input', e => {
  const col = e.target.dataset.col; if (!col) return;
  const tr = e.target.closest('tr'), m = compData().medidas[+tr.dataset.i];
  const vals = compData().valores;
  vals[COMP_TIPO] = vals[COMP_TIPO] || {};
  vals[COMP_TIPO][m.medida] = vals[COMP_TIPO][m.medida] || {};
  vals[COMP_TIPO][m.medida][col] = num(e.target.value);
  tr.querySelector('.tot').textContent = clp(compTotal(COMP_TIPO, m));
  renderCompCalc();
  subirComp();
});
$('#matrizSub').addEventListener('click', e => {
  const sub = e.target.dataset.sub; if (!sub) return;
  $$('#matrizSub button').forEach(b => b.classList.toggle('active', b === e.target));
  $('#subComp').style.display = sub === 'comp' ? '' : 'none';
  $('#subAnt').style.display = sub === 'ant' ? '' : 'none';
  if (sub === 'comp') renderComp(); else renderMatriz();
});

/* ---------------- Matriz de costos ---------------- */
function renderMatriz() {
  const f = $('#filtroTipo');
  const actual = f.value;
  f.innerHTML = `<option value="">Todos los tipos</option>` + CFG.tipos.map(t => opt(t, actual)).join('');
  $('#avisoEjemplo').style.display = MATRIZ_EJEMPLO ? '' : 'none';
  const rows = MATRIZ.filter(r => !f.value || r.tipo === f.value)
    .sort((a, b) => CFG.tipos.indexOf(a.tipo) - CFG.tipos.indexOf(b.tipo) || a.material.localeCompare(b.material) || areaDe(a.medida) - areaDe(b.medida));
  $('#tablaMatriz').innerHTML = `<thead><tr><th>Tipo</th><th>Material</th><th>Medida (largo x ancho, m)</th><th class="num">Costo neto</th><th></th></tr></thead><tbody>` +
    (rows.map(r => `<tr data-id="${r.id}">
      <td><select data-k="tipo">${CFG.tipos.concat(CFG.tipos.includes(r.tipo) ? [] : [r.tipo]).map(t => opt(t, r.tipo)).join('')}</select></td>
      <td><select data-k="material">${CFG.materiales.concat(CFG.materiales.includes(r.material) ? [] : [r.material]).map(m => opt(m, r.material)).join('')}</select></td>
      <td><input data-k="medida" value="${esc(r.medida)}"></td>
      <td class="num"><input class="costo" data-money inputmode="numeric" data-k="costo" value="${miles(r.costo)}"></td>
      <td class="acc"><button class="btn sm ghost danger" data-a="del">✕</button></td></tr>`).join('') ||
      '<tr><td colspan="5" class="empty">No hay filas para este tipo.</td></tr>') + '</tbody>';
}
$('#filtroTipo').onchange = renderMatriz;
function tocarMatriz() { MATRIZ_EJEMPLO = false; saveMatriz(); $('#avisoEjemplo').style.display = 'none'; subirMatriz(); }
$('#tablaMatriz').addEventListener('change', e => {
  const k = e.target.dataset.k; const r = MATRIZ.find(x => x.id === e.target.closest('tr')?.dataset.id); if (!k || !r) return;
  r[k] = k === 'costo' ? num(e.target.value) : k === 'medida' ? normMedida(e.target.value) : e.target.value;
  if (k === 'medida') e.target.value = r.medida;
  tocarMatriz();
});
$('#tablaMatriz').addEventListener('click', e => {
  if (e.target.dataset.a !== 'del') return;
  const id = e.target.closest('tr').dataset.id; MATRIZ = MATRIZ.filter(r => r.id !== id); tocarMatriz(); renderMatriz();
});
$('#btnAddFila').onclick = () => {
  MATRIZ.push({ id: uid(), tipo: $('#filtroTipo').value || CFG.tipos[0], material: CFG.materiales[0], medida: '1,80 x 1,20', costo: 0 });
  tocarMatriz(); renderMatriz();
  const ins = $$('#tablaMatriz input[data-k="medida"]'); ins.at(-1)?.focus();
};
$('#btnPegar').onclick = () => { $('#txtPegar').value = ''; $('#dlgPegar').showModal(); };
$('#btnPegarCancelar').onclick = () => $('#dlgPegar').close();
$('#btnPegarOk').onclick = () => {
  const lineas = $('#txtPegar').value.split(/\r?\n/).map(l => l.split('\t').map(s => s.trim())).filter(c => c.length >= 4 && c[0]);
  const nuevas = []; const malas = [];
  for (const c of lineas) {
    const costo = num(String(c[3]).replace(/[$\s]/g, ''));
    if (!costo || !areaDe(c[2])) { malas.push(c.join(' | ')); continue; }
    nuevas.push({ id: uid(), tipo: c[0], material: c[1], medida: normMedida(c[2]), costo });
  }
  if (!nuevas.length) { alert('No se reconoció ninguna fila. Revisa que sean 4 columnas: Tipo, Material, Medida, Costo.'); return; }
  if ($('#chkReemplazar').checked) MATRIZ = [];
  for (const n of nuevas) {
    const ex = MATRIZ.find(r => r.tipo === n.tipo && r.material === n.material && r.medida === n.medida);
    if (ex) ex.costo = n.costo; else MATRIZ.push(n);
    if (!CFG.tipos.includes(n.tipo)) CFG.tipos.push(n.tipo);
    if (!CFG.materiales.includes(n.material)) CFG.materiales.push(n.material);
  }
  saveCfg(); tocarMatriz(); $('#dlgPegar').close(); renderMatriz();
  subirConfig({ tipos: CFG.tipos, materiales: CFG.materiales }).catch(err => toast('No se pudo guardar: ' + err.message));
  toast(`${nuevas.length} filas importadas` + (malas.length ? ` · ${malas.length} ignoradas` : ''));
};

/* ---------------- Configuración ---------------- */
function llenarCondPago(sel, valor) {
  const ops = CONDICIONES_PAGO.concat(valor && !CONDICIONES_PAGO.includes(valor) ? [valor] : []);
  sel.innerHTML = '<option value="">Elegir…</option>' + ops.map(o => opt(o, valor)).join('');
}
function renderConfig() {
  llenarCondPago($('[data-cfg="condPago"]'), CFG.condPago); $$('[data-cfg]').forEach(i => i.value = CFG[i.dataset.cfg] ?? '');
  renderCajas();
}
function renderCajas() {
  $('#avisoCajas').style.display = CFG.cajasEjemplo ? '' : 'none';
  const cajas = CFG.cajas || [];
  $('#tablaCajas').innerHTML = `<thead><tr><th>Caja</th><th class="num">Largo cm</th><th class="num">Ancho cm</th><th class="num">Alto cm</th>
    <th class="num">Peso caja kg</th><th class="num">m² de bandera que caben</th><th class="num">Peso vol. kg</th></tr></thead><tbody>` +
    cajas.map(c => `<tr data-caja="${c.id}"><td><input data-k="nombre" value="${esc(c.nombre)}"></td>
      ${['largo', 'ancho', 'alto', 'pesoVacia', 'capM2'].map(k => `<td class="num"><input class="n" type="number" min="0" step="any" data-k="${k}" value="${esc(c[k])}"></td>`).join('')}
      <td class="num">${String(Math.round(Envio.volumetrico(c) * 10) / 10).replace('.', ',')}</td></tr>`).join('') + '</tbody>';
  const medidas = [...new Set(MATRIZ.map(r => r.medida).concat(Object.keys(CFG.capacidad || {})))]
    .sort((a, b) => areaDe(a) - areaDe(b));
  $('#tablaCapacidad').innerHTML = `<thead><tr><th>Medida (m)</th>${cajas.map(c => `<th class="num">${esc(c.nombre)}</th>`).join('')}</tr></thead><tbody>` +
    medidas.map(m => `<tr data-medida="${esc(m)}"><td>${esc(m)}</td>${cajas.map(c => {
      const v = (CFG.capacidad[m] || {})[c.id];
      const est = c.capM2 > 0 ? Math.floor(c.capM2 / areaDe(m)) : '';
      return `<td class="num"><input class="n" type="number" min="0" data-cap="${c.id}" value="${v ?? ''}" placeholder="≈${est}"></td>`;
    }).join('')}</tr>`).join('') + '</tbody>';
}
function guardarCajas() {
  CFG.cajasEjemplo = false; saveCfg(); renderCajas(); recalc();
  subirConfig({ cajas: CFG.cajas, capacidad: CFG.capacidad, cajasEjemplo: false })
    .then(() => toast('Guardado'), err => toast('No se pudo guardar: ' + err.message));
}
$('#tablaCajas').addEventListener('change', e => {
  const k = e.target.dataset.k, c = CFG.cajas.find(x => x.id === e.target.closest('tr')?.dataset.caja); if (!k || !c) return;
  c[k] = k === 'nombre' ? e.target.value : (parseFloat(String(e.target.value).replace(',', '.')) || 0);
  guardarCajas();
});
$('#tablaCapacidad').addEventListener('change', e => {
  const id = e.target.dataset.cap, m = e.target.closest('tr')?.dataset.medida; if (!id || !m) return;
  CFG.capacidad = CFG.capacidad || {};
  const fila = CFG.capacidad[m] = CFG.capacidad[m] || {};
  if (e.target.value === '') delete fila[id]; else fila[id] = Math.max(0, Math.floor(num(e.target.value)));
  if (!Object.keys(fila).length) delete CFG.capacidad[m];
  guardarCajas();
});
$$('[data-cfg]').forEach(i => i.onchange = () => {
  const k = i.dataset.cfg;
  CFG[k] = (k === 'plazo' || k === 'validez') ? (i.value === '' ? '' : num(i.value))
    : k === 'pesoM2' ? (parseFloat(String(i.value).replace(',', '.')) || 0)
    : i.type === 'number' || k === 'redondeo' ? num(i.value) : i.value;
  saveCfg();
  if (k === 'redondeo') recalc();
  subirConfig({ [k]: CFG[k] }).then(() => toast('Guardado'), err => toast('No se pudo guardar: ' + err.message));
  if (!nubeActiva()) toast('Guardado');
});
$('#btnExport').onclick = () => {
  const blob = new Blob([JSON.stringify({ config: CFG, matriz: MATRIZ, matrizEjemplo: MATRIZ_EJEMPLO, cotizaciones: COTS, ots: OTS }, null, 1)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `respaldo-cotizador-${hoy()}.json`; a.click();
};
$('#fileImport').onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  try {
    const j = JSON.parse(await f.text());
    if (!confirm('Esto REEMPLAZA todos los datos (de todos los usuarios) por los del respaldo. ¿Seguir?')) return;
    CFG = Object.assign({}, CONFIG_DEF, j.config); MATRIZ = j.matriz || []; MATRIZ_EJEMPLO = !!j.matrizEjemplo;
    COTS = j.cotizaciones || []; OTS = j.ots || [];
    if (nubeActiva()) await api('restaurar', { config: CFG, matriz: MATRIZ, ejemplo: MATRIZ_EJEMPLO, cotizaciones: COTS, ots: OTS });
    saveCfg(); saveMatriz(); saveCots(); saveOts(); renderConfig(); toast('Respaldo restaurado');
  } catch (err) { alert('El archivo no es un respaldo válido.'); }
  e.target.value = '';
};

/* ---------------- Inicio ---------------- */
renderEditor();
asegurarImagenes(D.items).then(ok => { if (ok) renderItems(); });
if (nubeActiva()) {
  actualizar();
  // Mantener sincronizado: al volver a la pestaña y cada 60 s.
  document.addEventListener('visibilitychange', () => { if (!document.hidden) actualizar(); });
  setInterval(() => { if (!document.hidden) actualizar(); }, 60000);
} else {
  estadoNube('Solo este equipo', 'local');
}
