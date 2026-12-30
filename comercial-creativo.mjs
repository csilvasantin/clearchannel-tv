// Admirito Creativo para Comercial (admira.biz · 30-dic-2026).
// Genera copy + pieza visual DOOH en SVG local (coste 0 €, sin APIs de pago, sin cargos ni correos)
// y publica un previo demo en el mapa y la ficha del Xpacio. Incluye tope por sesión y por día.

export const CUOTA_SESION = 12;
export const CUOTA_DIA = 30;
export const CLAVE_CUOTA = 'admira_biz_creativo_cuota_v1';
export const CLAVE_PREVIOS = 'admira_biz_previos_demo_v1';
export const MAX_PREVIOS_GUARDADOS = 20;

const esc = s => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const diaMadrid = (d = new Date()) => {
  try { return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid' }).format(d); }
  catch { return d.toISOString().slice(0, 10); }
};

// ── Detección de intención creativa en texto / dictado / nube ───────────────────────────────────────
const RE_RANDOM = /\b(random|aleatori[oa]s?|al\s+azar|sorpr[eé]ndeme|suerte|cualquiera)\b/i;
const RE_ANUNCIO = /\b(anuncio|creatividad|creativ[oa]|spot|cartel|p[oó]ster|poster|pieza\s+publicitaria|publica(?:r)?\s+(?:un\s+)?(?:anuncio|previo)|genera(?:me|r)?\s+(?:un|una|el)?\s*(?:anuncio|spot|cartel|pieza|previo)|hazme\s+(?:un|una)\s+(?:anuncio|spot|cartel)|create\s+(?:an?\s+)?ad|generate\s+(?:an?\s+)?ad|make\s+(?:an?\s+)?ad|random\s+ad)\b/i;

export function esPeticionAnuncio(texto) {
  const limpio = String(texto || '').trim();
  if (!limpio) return { pedir: false, aleatorio: false, texto: '' };
  const aleatorio = RE_RANDOM.test(limpio);
  const pedir = aleatorio || RE_ANUNCIO.test(limpio);
  return { pedir, aleatorio, texto: limpio };
}

// ── Cuota por sesión y por día (protección de gasto) ────────────────────────────────────────────────
let sesionUsosMem = 0;

export function comprobarCuota(estado, ahora = new Date(), limites = { sesion: CUOTA_SESION, dia: CUOTA_DIA }) {
  const hoy = diaMadrid(ahora);
  const diaUsos = estado && estado.dia === hoy ? Math.max(0, Number(estado.diaUsos) || 0) : 0;
  const sesionUsos = Math.max(0, Number(estado && estado.sesionUsos) || 0);
  const maxS = Math.max(1, Number(limites.sesion) || CUOTA_SESION);
  const maxD = Math.max(1, Number(limites.dia) || CUOTA_DIA);
  const permitido = sesionUsos < maxS && diaUsos < maxD;
  const motivo = sesionUsos >= maxS ? 'sesion' : diaUsos >= maxD ? 'dia' : null;
  return {
    permitido, motivo, dia: hoy,
    sesionUsos, diaUsos,
    maxSesion: maxS, maxDia: maxD,
    restantesSesion: Math.max(0, maxS - sesionUsos),
    restantesDia: Math.max(0, maxD - diaUsos),
  };
}

export function registrarUsoCuota(estado, ahora = new Date()) {
  const hoy = diaMadrid(ahora);
  const diaUsos = estado && estado.dia === hoy ? Math.max(0, Number(estado.diaUsos) || 0) + 1 : 1;
  const sesionUsos = Math.max(0, Number(estado && estado.sesionUsos) || 0) + 1;
  return { dia: hoy, diaUsos, sesionUsos };
}

function leerCuotaStorage() {
  const hoy = diaMadrid();
  try {
    const raw = typeof globalThis.localStorage !== 'undefined' ? globalThis.localStorage.getItem(CLAVE_CUOTA) : null;
    const j = raw ? JSON.parse(raw) : null;
    const diaUsos = j && j.dia === hoy ? Math.max(0, Number(j.diaUsos) || 0) : 0;
    return { dia: hoy, diaUsos, sesionUsos: sesionUsosMem };
  } catch {
    return { dia: hoy, diaUsos: 0, sesionUsos: sesionUsosMem };
  }
}

export function estadoCuota(ahora = new Date()) {
  return comprobarCuota(leerCuotaStorage(), ahora);
}

export function consumirCuota(ahora = new Date()) {
  const actual = leerCuotaStorage();
  const check = comprobarCuota(actual, ahora);
  if (!check.permitido) return { ok: false, cuota: check };
  const sig = registrarUsoCuota(actual, ahora);
  sesionUsosMem = sig.sesionUsos;
  try {
    if (typeof globalThis.localStorage !== 'undefined') {
      globalThis.localStorage.setItem(CLAVE_CUOTA, JSON.stringify({ dia: sig.dia, diaUsos: sig.diaUsos }));
    }
  } catch {}
  return { ok: true, cuota: comprobarCuota(sig, ahora) };
}

// ── Temas visuales DOOH (paleta + motivo vectorial) ─────────────────────────────────────────────────
const TEMAS = {
  cafe: { bg1: '#23130b', bg2: '#5c2c16', accent: '#f5b971', ink: '#fff8ee', badge: '#3d1c0d', icono: 'cafe' },
  cultura: { bg1: '#140c2b', bg2: '#3b1d72', accent: '#ff7ad9', ink: '#faf5ff', badge: '#26114d', icono: 'estrella' },
  movilidad: { bg1: '#051e28', bg2: '#0c5b6e', accent: '#5ef2d6', ink: '#eefefe', badge: '#073542', icono: 'rayo' },
  fresco: { bg1: '#0b2416', bg2: '#1d6b3d', accent: '#a8ff78', ink: '#f2fff5', badge: '#123e24', icono: 'hoja' },
  moda: { bg1: '#260b1c', bg2: '#7a1945', accent: '#ffd166', ink: '#fff5f9', badge: '#470f29', icono: 'diamante' },
  tech: { bg1: '#081229', bg2: '#193b8a', accent: '#64d2ff', ink: '#f0f7ff', badge: '#0f2354', icono: 'onda' },
  gastro: { bg1: '#2a0f0a', bg2: '#8f2d14', accent: '#ffcf56', ink: '#fff7f0', badge: '#541a0c', icono: 'sol' },
};

const CATALOGO_RANDOM = [
  {
    tema: 'cafe',
    es: { advertiser: 'Tostadores de la Vila', product: 'Café de especialidad', headline: 'Tu mañana huele a café recién molido', subline: '2×1 en flat white y croissant artesanal hasta las 11h', cta: 'A 2 minutos · Pasa hoy', audience: 'Vecinos, oficinas y paseantes del barrio (22–55 años)', objective: 'Atraer tráfico matinal con oferta 2×1 en pantallas DOOH cercanas' },
    en: { advertiser: 'Vila Specialty Roasters', product: 'Specialty coffee', headline: 'Your morning starts with fresh roast', subline: '2-for-1 flat white & artisan croissant until 11 AM', cta: '2 min away · Drop in today', audience: 'Local residents, offices and morning commuters (22–55)', objective: 'Drive morning foot traffic with a 2-for-1 DOOH neighborhood offer' },
  },
  {
    tema: 'movilidad',
    es: { advertiser: 'BiciVolt Urbana', product: 'Bici eléctrica urbana', headline: 'Cruza la ciudad en silencio', subline: 'Primera semana de suscripción gratis · Sin emisiones', cta: 'Reserva tu prueba hoy', audience: 'Urbanitas y profesionales en movimiento (25–50 años)', objective: 'Captar pruebas gratuitas de bicicleta eléctrica en vía pública' },
    en: { advertiser: 'BiciVolt Urban', product: 'Urban e-bike', headline: 'Glide across the city in silence', subline: 'First week free · Zero emissions · Pick up nearby', cta: 'Book your test ride today', audience: 'City commuters and active professionals (25–50)', objective: 'Generate local e-bike test rides via street-level DOOH' },
  },
  {
    tema: 'cultura',
    es: { advertiser: 'Cine Verdi · Ciclo Noche', product: 'Estreno en versión original', headline: 'Esta noche el cine se vive en pantalla grande', subline: 'Sesiones VOSE 20:30 y 22:45 · Entradas con descuento local', cta: 'Últimas butacas disponibles', audience: 'Amantes del cine y cultura urbana (20–60 años)', objective: 'Llenar sesiones nocturnas con anuncio de proximidad en el barrio' },
    en: { advertiser: 'Verdi Cinema · Late Reel', product: 'Original-version premiere', headline: 'Tonight belongs to the big screen', subline: 'VOSE screenings 8:30 & 10:45 PM · Local pass discount', cta: 'Last seats available now', audience: 'Film lovers and neighborhood culture seekers (20–60)', objective: 'Boost evening ticket sales with hyper-local DOOH' },
  },
  {
    tema: 'fresco',
    es: { advertiser: 'Mercat Fresc Km0', product: 'Cesta de temporada', headline: 'Del campo a tu mesa en el mismo día', subline: 'Fruta y verdura ecológica recogida esta mañana', cta: '15 % dto. en tu primera cesta', audience: 'Familias y compradores de proximidad (28–65 años)', objective: 'Impulsar compras de producto fresco de cercanía' },
    en: { advertiser: 'Km0 Fresh Market', product: 'Seasonal farm box', headline: 'Picked at dawn, on your table tonight', subline: 'Organic local fruit & greens harvested this morning', cta: '15% off your first basket', audience: 'Local households and conscious shoppers (28–65)', objective: 'Drive local organic grocery visits from nearby screens' },
  },
  {
    tema: 'gastro',
    es: { advertiser: 'Gelateria Sol & Pistacchio', product: 'Helado artesanal italiano', headline: 'Pistacho de Bronte recién mantecado', subline: 'Cono doble al precio de sencillo toda la tarde', cta: 'En la esquina · Ven a probarlo', audience: 'Familias, jóvenes y visitantes de paseo (16–55 años)', objective: 'Convertir paseantes en visitas impulsivas durante la tarde' },
    en: { advertiser: 'Sol & Pistacchio Gelato', product: 'Artisan Italian gelato', headline: 'Freshly churned Bronte pistachio', subline: 'Double scoop for the price of one all afternoon', cta: 'Right around the corner', audience: 'Strollers, families and neighborhood visitors (16–55)', objective: 'Trigger afternoon impulse visits with vivid DOOH creative' },
  },
  {
    tema: 'moda',
    es: { advertiser: 'Atelier Nord · Cápsula', product: 'Colección de invierno', headline: 'Diseño honesto hecho para durar', subline: 'Prendas de lana reciclada · Edición limitada en tienda', cta: 'Descubre la cápsula hoy', audience: 'Compradores de moda sostenible (25–50 años)', objective: 'Dar notoriedad al lanzamiento de temporada en tienda física' },
    en: { advertiser: 'Atelier Nord · Capsule', product: 'Winter collection', headline: 'Honest design built to last', subline: 'Recycled wool essentials · Limited in-store edition', cta: 'Explore the capsule today', audience: 'Sustainable fashion shoppers (25–50)', objective: 'Build awareness for the seasonal in-store drop' },
  },
  {
    tema: 'tech',
    es: { advertiser: 'Sonido Claro Studio', product: 'Auriculares espaciales', headline: 'Escucha solo lo que importa', subline: 'Cancelación activa adaptativa · 36 h de batería', cta: 'Pruébalos en tienda', audience: 'Profesionales, creadores y aficionados a la tecnología (20–45 años)', objective: 'Generar demostraciones de producto en puntos de venta cercanos' },
    en: { advertiser: 'ClearSound Studio', product: 'Spatial headphones', headline: 'Hear only what matters', subline: 'Adaptive noise cancellation · 36-hour battery life', cta: 'Try them in store today', audience: 'Tech enthusiasts, creators and commuters (20–45)', objective: 'Drive in-store audio demos through nearby DOOH screens' },
  },
  {
    tema: 'gastro',
    es: { advertiser: 'Obrador Masa Viva', product: 'Pan de masa madre', headline: 'Horneado lento, corteza crujiente', subline: 'Hogazas recién salidas cada hora · Harinas molidas a la piedra', cta: 'Llévate tu hogaza caliente', audience: 'Vecinos y amantes de la panadería artesanal (25–65 años)', objective: 'Aumentar las visitas diarias al obrador del barrio' },
    en: { advertiser: 'Masa Viva Bakery', product: 'Sourdough bread', headline: 'Slow-fermented, warm crust every hour', subline: 'Stone-milled organic loaves straight from the oven', cta: 'Grab a warm loaf nearby', audience: 'Neighborhood regulars and artisan food lovers (25–65)', objective: 'Increase daily bakery footfall with local DOOH' },
  },
];

function temaDesdeTexto(texto) {
  const s = String(texto || '').toLowerCase();
  if (/caf[eé]|coffee|desayuno|breakfast|tostad|croissant/.test(s)) return 'cafe';
  if (/cine|teatro|libro|m[uú]sica|concierto|expo|arte|culture|cinema|music/.test(s)) return 'cultura';
  if (/bici|patinete|el[eé]ctric|coche|moto|movilidad|bike|ev|scooter/.test(s)) return 'movilidad';
  if (/eco|bio|fruta|verdura|mercado|flor|planta|farmacia|salud|fresh|organic|market/.test(s)) return 'fresco';
  if (/moda|ropa|zapatilla|sneaker|tienda|joya|gafa|fashion|shoe|watch/.test(s)) return 'moda';
  if (/tech|m[oó]vil|app|ia|robot|auricular|ordenador|phone|gadget|audio/.test(s)) return 'tech';
  return 'gastro';
}

function partirLineas(texto, maxChars, maxLineas) {
  const palabras = String(texto || '').trim().split(/\s+/).filter(Boolean);
  const lineas = [];
  let actual = '';
  for (const p of palabras) {
    const cand = actual ? actual + ' ' + p : p;
    if (cand.length <= maxChars) actual = cand;
    else {
      if (actual) lineas.push(actual);
      actual = p.slice(0, maxChars);
      if (lineas.length >= maxLineas - 1) break;
    }
  }
  if (actual && lineas.length < maxLineas) lineas.push(actual);
  return lineas.slice(0, maxLineas);
}

function motivoSvg(icono, accent, cx, cy, r) {
  switch (icono) {
    case 'cafe':
      return `<g transform="translate(${cx},${cy})" opacity="0.92">
        <circle r="${r}" fill="${accent}" opacity="0.14"/>
        <rect x="${-r * 0.45}" y="${-r * 0.2}" width="${r * 0.85}" height="${r * 0.7}" rx="14" fill="${accent}"/>
        <path d="M ${r * 0.4} ${-r * 0.05} C ${r * 0.72} ${-r * 0.05} ${r * 0.72} ${r * 0.35} ${r * 0.4} ${r * 0.35}" fill="none" stroke="${accent}" stroke-width="10" stroke-linecap="round"/>
        <path d="M ${-r * 0.2} ${-r * 0.36} Q ${-r * 0.3} ${-r * 0.56} ${-r * 0.12} ${-r * 0.7}" fill="none" stroke="${accent}" stroke-width="6" stroke-linecap="round" opacity="0.8"/>
        <path d="M ${r * 0.08} ${-r * 0.36} Q ${-r * 0.02} ${-r * 0.58} ${r * 0.16} ${-r * 0.72}" fill="none" stroke="${accent}" stroke-width="6" stroke-linecap="round" opacity="0.8"/>
      </g>`;
    case 'rayo':
      return `<g transform="translate(${cx},${cy})">
        <circle r="${r}" fill="${accent}" opacity="0.14"/>
        <polygon points="${r * 0.08},${-r * 0.68} ${-r * 0.42},${r * 0.06} ${-r * 0.02},${r * 0.06} ${-r * 0.14},${r * 0.68} ${r * 0.44},${-r * 0.08} ${r * 0.02},${-r * 0.08}" fill="${accent}"/>
      </g>`;
    case 'hoja':
      return `<g transform="translate(${cx},${cy})">
        <circle r="${r}" fill="${accent}" opacity="0.14"/>
        <path d="M ${-r * 0.45} ${r * 0.42} C ${-r * 0.52} ${-r * 0.36} ${r * 0.16} ${-r * 0.62} ${r * 0.52} ${-r * 0.48} C ${r * 0.46} ${r * 0.18} ${r * 0.06} ${r * 0.54} ${-r * 0.45} ${r * 0.42} Z" fill="${accent}"/>
        <path d="M ${-r * 0.45} ${r * 0.42} L ${r * 0.25} ${-r * 0.22}" stroke="#0b2416" stroke-width="7" stroke-linecap="round"/>
      </g>`;
    case 'diamante':
      return `<g transform="translate(${cx},${cy})">
        <circle r="${r}" fill="${accent}" opacity="0.14"/>
        <polygon points="0,${-r * 0.66} ${r * 0.58},0 0,${r * 0.66} ${-r * 0.58},0" fill="${accent}" opacity="0.92"/>
        <polygon points="0,${-r * 0.36} ${r * 0.3},0 0,${r * 0.36} ${-r * 0.3},0" fill="#fff5f9" opacity="0.45"/>
      </g>`;
    case 'onda':
      return `<g transform="translate(${cx},${cy})">
        <circle r="${r}" fill="${accent}" opacity="0.13"/>
        <circle r="${r * 0.68}" fill="none" stroke="${accent}" stroke-width="8" opacity="0.5"/>
        <circle r="${r * 0.42}" fill="none" stroke="${accent}" stroke-width="9" opacity="0.8"/>
        <circle r="${r * 0.18}" fill="${accent}"/>
      </g>`;
    case 'estrella':
      return `<g transform="translate(${cx},${cy})">
        <circle r="${r}" fill="${accent}" opacity="0.14"/>
        <polygon points="0,${-r * 0.66} ${r * 0.18},${-r * 0.18} ${r * 0.66},0 ${r * 0.18},${r * 0.18} 0,${r * 0.66} ${-r * 0.18},${r * 0.18} ${-r * 0.66},0 ${-r * 0.18},${-r * 0.18}" fill="${accent}"/>
      </g>`;
    default:
      return `<g transform="translate(${cx},${cy})">
        <circle r="${r}" fill="${accent}" opacity="0.16"/>
        <circle r="${r * 0.56}" fill="${accent}"/>
        <circle r="${r * 0.78}" fill="none" stroke="${accent}" stroke-width="6" stroke-dasharray="16 14" opacity="0.7"/>
      </g>`;
  }
}

// Renderiza la pieza publicitaria DOOH en SVG (9:16 vertical o 16:9 horizontal) como data:image/svg+xml.
export function renderPosterSvg(anuncio) {
  const vertical = anuncio.orientacion !== 'horizontal';
  const W = vertical ? 540 : 960;
  const H = vertical ? 960 : 540;
  const t = TEMAS[anuncio.tema] || TEMAS.cafe;
  const en = anuncio.lang === 'en';
  const demoTag = anuncio.aleatorio
    ? (en ? 'DEMO · RANDOM' : 'DEMO · ALEATORIO')
    : (en ? 'DEMO · CREATIVE' : 'DEMO · CREATIVO');
  const creativoTag = en ? 'ADMIRITO CREATIVE' : 'ADMIRITO CREATIVO';
  const pieDemo = en ? 'DEMO PREVIEW · NO CHARGE' : 'PREVIO DEMO · SIN COSTE';

  const headLines = partirLineas(anuncio.headline || anuncio.product || anuncio.advertiser, vertical ? 17 : 26, 3);
  const subLines = partirLineas(anuncio.subline || '', vertical ? 30 : 48, 2);
  const locName = anuncio.ubicacion && anuncio.ubicacion.name ? String(anuncio.ubicacion.name).slice(0, 34) : '';

  const headSize = vertical ? 48 : 44;
  const headY0 = vertical ? 430 : 196;
  const headGap = vertical ? 58 : 54;
  const subY0 = headY0 + headLines.length * headGap + (vertical ? 18 : 12);
  const padX = vertical ? 40 : 52;

  const headSvg = headLines.map((l, i) =>
    `<text x="${padX}" y="${headY0 + i * headGap}" fill="${t.ink}" font-family="system-ui,-apple-system,Segoe UI,sans-serif" font-size="${headSize}" font-weight="800" letter-spacing="-0.8">${esc(l)}</text>`
  ).join('');
  const subSvg = subLines.map((l, i) =>
    `<text x="${padX}" y="${subY0 + i * 32}" fill="${t.ink}" opacity="0.88" font-family="system-ui,-apple-system,Segoe UI,sans-serif" font-size="24" font-weight="500">${esc(l)}</text>`
  ).join('');

  const motivo = vertical
    ? motivoSvg(t.icono, t.accent, W - 122, 240, 108)
    : motivoSvg(t.icono, t.accent, W - 165, 255, 118);

  const ctaY = vertical ? H - 156 : H - 124;
  const ctaW = vertical ? W - padX * 2 : 470;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${t.bg1}"/>
      <stop offset="100%" stop-color="${t.bg2}"/>
    </linearGradient>
    <radialGradient id="glow" cx="80%" cy="22%" r="60%">
      <stop offset="0%" stop-color="${t.accent}" stop-opacity="0.34"/>
      <stop offset="100%" stop-color="${t.accent}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <rect width="${W}" height="${H}" fill="url(#glow)"/>
  <circle cx="${vertical ? 60 : 80}" cy="${H - 40}" r="${vertical ? 210 : 170}" fill="${t.accent}" opacity="0.07"/>
  ${motivo}
  <rect x="${padX}" y="34" width="${vertical ? 206 : 210}" height="34" rx="17" fill="${t.badge}" stroke="${t.accent}" stroke-opacity="0.7" stroke-width="1.5"/>
  <circle cx="${padX + 18}" cy="51" r="5" fill="${t.accent}"/>
  <text x="${padX + 32}" y="56" fill="${t.accent}" font-family="ui-monospace,Menlo,monospace" font-size="14" font-weight="700" letter-spacing="1.2">${esc(demoTag)}</text>
  <text x="${W - padX}" y="56" text-anchor="end" fill="${t.ink}" opacity="0.72" font-family="ui-monospace,Menlo,monospace" font-size="13" font-weight="700" letter-spacing="1.1">${esc(creativoTag)}</text>
  <rect x="${padX}" y="${vertical ? 116 : 96}" width="${Math.min(W - padX * 2, Math.max(190, String(anuncio.advertiser || '').length * 14 + 44))}" height="42" rx="10" fill="${t.accent}"/>
  <text x="${padX + 18}" y="${vertical ? 143 : 123}" fill="#0c1118" font-family="system-ui,-apple-system,Segoe UI,sans-serif" font-size="20" font-weight="800">${esc(String(anuncio.advertiser || '').slice(0, 30))}</text>
  ${headSvg}
  ${subSvg}
  <rect x="${padX}" y="${ctaY}" width="${ctaW}" height="62" rx="14" fill="${t.accent}"/>
  <text x="${padX + 24}" y="${ctaY + 39}" fill="#0c1118" font-family="system-ui,-apple-system,Segoe UI,sans-serif" font-size="22" font-weight="800">${esc(String(anuncio.cta || '').slice(0, 36))}</text>
  <line x1="${padX}" y1="${H - 64}" x2="${W - padX}" y2="${H - 64}" stroke="${t.ink}" stroke-opacity="0.2" stroke-width="1"/>
  <text x="${padX}" y="${H - 34}" fill="${t.ink}" opacity="0.78" font-family="system-ui,-apple-system,Segoe UI,sans-serif" font-size="16" font-weight="600">${esc(locName || 'admira.biz')}</text>
  <text x="${W - padX}" y="${H - 34}" text-anchor="end" fill="${t.accent}" opacity="0.88" font-family="ui-monospace,Menlo,monospace" font-size="13" font-weight="700">${esc(pieDemo)}</text>
</svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

// Elige ubicación destino: la seleccionada si existe; si no, una del mapa priorizando las que aún no tienen previo.
export function elegirUbicacionDestino({ ubicacion, ubicaciones = [], rand = Math.random } = {}) {
  if (ubicacion && ubicacion.id) return ubicacion;
  const lista = Array.isArray(ubicaciones) ? ubicaciones.filter(u => u && u.id) : [];
  if (!lista.length) return null;
  const sinPrevio = lista.filter(u => u.sinPrevio);
  const pool = sinPrevio.length ? sinPrevio : lista;
  const idx = Math.floor(Math.max(0, Math.min(0.999999, Number(rand()) || 0)) * pool.length);
  return pool[idx] || pool[0];
}

// Genera un anuncio aleatorio completo (copy + pieza DOOH) listo para publicar como previo demo.
export function inventarAnuncioAleatorio({ ubicacion, ubicaciones = [], lang = 'es', rand = Math.random, evitarTema = '' } = {}) {
  const destino = elegirUbicacionDestino({ ubicacion, ubicaciones, rand });
  const en = lang === 'en';
  const pool = evitarTema ? CATALOGO_RANDOM.filter(c => c.tema !== evitarTema) : CATALOGO_RANDOM;
  const fuente = pool.length ? pool : CATALOGO_RANDOM;
  const idx = Math.floor(Math.max(0, Math.min(0.999999, Number(rand()) || 0)) * fuente.length);
  const base = fuente[idx] || fuente[0];
  const tx = en ? base.en : base.es;
  const orientacion = destino && destino.orientacion === 'horizontal' ? 'horizontal' : 'vertical';
  const anuncio = {
    id: 'demo-' + Date.now().toString(36) + '-' + Math.floor((Number(rand()) || 0) * 1e4).toString(36),
    aleatorio: true,
    demo: true,
    lang: en ? 'en' : 'es',
    tema: base.tema,
    advertiser: tx.advertiser,
    product: tx.product,
    headline: tx.headline,
    subline: tx.subline,
    cta: tx.cta,
    audience: tx.audience,
    objective: tx.objective,
    orientacion,
    ubicacion: destino ? { id: destino.id, name: destino.name || destino.id, addr: destino.addr || '' } : null,
    generador: en ? 'Admirito Creative · local DOOH' : 'Admirito Creativo · DOOH local',
    coste: '0 €',
    creadoEn: new Date().toISOString(),
  };
  anuncio.title = `${anuncio.advertiser} — ${anuncio.headline} (${en ? 'Demo · Random' : 'Demo · Aleatorio'})`;
  anuncio.poster = renderPosterSvg(anuncio);
  return anuncio;
}

// Genera un anuncio a partir de una petición escrita o dictada por la persona.
export function generarAnuncioDesdeTexto(texto, { ubicacion, ubicaciones = [], lang = 'es', rand = Math.random } = {}) {
  const limpio = String(texto || '').trim();
  const det = esPeticionAnuncio(limpio);
  if (!limpio || (det.aleatorio && limpio.split(/\s+/).length <= 5)) {
    return inventarAnuncioAleatorio({ ubicacion, ubicaciones, lang, rand });
  }
  const en = lang === 'en';
  const destino = elegirUbicacionDestino({ ubicacion, ubicaciones, rand });
  // Extraer anunciante si dice «para X» / «de X» / «for X».
  const mMarca = limpio.match(/(?:\b(?:para|de|for)\s+)([A-ZÁÉÍÓÚÑ0-9][^,.!?;:]{1,42})/i);
  const sinPrefijo = limpio
    .replace(/^(?:hazme|genera(?:me)?|crea(?:me)?|prepara(?:me)?|ponme|quiero|create|generate|make)\s+(?:un|una|el|la|an?)?\s*(?:anuncio|creatividad|spot|cartel|pieza|ad|creative)\s*(?:para|de|sobre|for|about)?\s*/i, '')
    .trim();
  const partes = sinPrefijo.split(/[,.:;·—–-]+/).map(s => s.trim()).filter(Boolean);
  const advertiser = (mMarca ? mMarca[1].split(/\b(?:con|sobre|de oferta|with|about)\b/i)[0].trim() : partes[0] || (destino && destino.name) || (en ? 'Local Brand' : 'Marca Local')).slice(0, 42);
  const headline = (partes[1] || sinPrefijo || (en ? 'Discover it nearby today' : 'Descúbrelo hoy muy cerca')).slice(0, 72);
  const subline = (partes[2] || (destino && destino.name ? (en ? `Now showing on ${destino.name}` : `Ahora en ${destino.name}`) : (en ? 'Instant DOOH creative by Admirito' : 'Creatividad DOOH al instante por Admirito'))).slice(0, 96);
  const cta = en ? 'Visit us today · Demo' : 'Ven a vernos hoy · Demo';
  const tema = temaDesdeTexto(limpio);
  const orientacion = destino && destino.orientacion === 'horizontal' ? 'horizontal' : 'vertical';
  const anuncio = {
    id: 'demo-' + Date.now().toString(36) + '-' + Math.floor((Number(rand()) || 0) * 1e4).toString(36),
    aleatorio: false,
    demo: true,
    lang: en ? 'en' : 'es',
    tema,
    advertiser,
    product: headline,
    headline,
    subline,
    cta,
    audience: en ? 'Nearby street audience & local shoppers (20–60)' : 'Público de proximidad y viandantes de la zona (20–60 años)',
    objective: limpio.slice(0, 240),
    orientacion,
    ubicacion: destino ? { id: destino.id, name: destino.name || destino.id, addr: destino.addr || '' } : null,
    generador: en ? 'Admirito Creative · local DOOH' : 'Admirito Creativo · DOOH local',
    coste: '0 €',
    creadoEn: new Date().toISOString(),
  };
  anuncio.title = `${anuncio.advertiser} — ${anuncio.headline} (${en ? 'Demo · Creative' : 'Demo · Creativo'})`;
  anuncio.poster = renderPosterSvg(anuncio);
  return anuncio;
}
