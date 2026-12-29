// Demos protegidas de admira.biz (Carlos, 29-12-2026: «hay que proteger todas las demos» ·
// «si todas las demos detrás del login y fuera de sitemaps»).
//
// /demo (Demo global · Sneakers Store) y /bugito (banco de pruebas de Bugito), con sus ficheros propios,
// solo se entregan con sesión de Google. El login de admira.biz guarda el ID token de Google en
// localStorage, que el servidor no ve al navegar; por eso la página de acceso canjea ese token (o uno
// nuevo del botón de Google) en POST /api/demos-acceso, que lo verifica con Google y deja una cookie
// HttpOnly __Host-biz_demos con el mismo token. En cada petición protegida se comprueba la cookie:
// firma RS256 con las claves públicas de Google, audiencia, emisor, caducidad y email verificado, y la
// misma política que el login del sitio (sesión de demo o cuenta registrada).
import { GOOGLE_CLIENT_IDS, sessionFromClaims, registroFromClaims } from './demo-session.mjs';

export const COOKIE_DEMOS = '__Host-biz_demos';
export const ACCESO_PATH = '/api/demos-acceso';
const CERTS_URL = 'https://www.googleapis.com/oauth2/v3/certs';

const RUTAS_EXACTAS = new Set(['/demo', '/demo/', '/demo/index.html', '/demo/demo.mjs', '/demo/demo.css',
  '/bugito', '/bugito/', '/bugito.html', '/bugito.mjs', '/bugito.css', '/bugito-core.mjs', '/bugito-objetivos.json',
  '/api/bugito/launch']);
const PREFIJOS = ['/demo/'];

export function esRutaDemoProtegida(pathname) {
  let p = String(pathname || '/');
  try { p = decodeURIComponent(p); } catch (_) { /* se evalúa tal cual */ }
  p = p.replace(/\/{2,}/g, '/').toLowerCase();
  if (RUTAS_EXACTAS.has(p)) return true;
  return PREFIJOS.some((pre) => p.startsWith(pre));
}

const b64url = (s) => {
  const t = s.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(t + '='.repeat((4 - (t.length % 4)) % 4));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
};
const jsonPart = (s) => JSON.parse(new TextDecoder().decode(b64url(s)));

let certsCache = { keys: null, until: 0 };
async function clavesGoogle(fetcher, now) {
  if (certsCache.keys && certsCache.until > now) return certsCache.keys;
  const r = await fetcher(CERTS_URL, { signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error('certs_unavailable');
  const d = await r.json();
  const keys = new Map();
  for (const k of d.keys || []) {
    if (k.kty !== 'RSA' || !k.n || !k.e) continue;
    keys.set(k.kid, await crypto.subtle.importKey('jwk', { kty: 'RSA', n: k.n, e: k.e, alg: 'RS256', ext: true },
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']));
  }
  const cc = r.headers.get('cache-control') || '';
  const maxAge = Number((/max-age=(\d+)/.exec(cc) || [])[1] || 3600);
  certsCache = { keys, until: now + Math.max(300, maxAge) * 1000 };
  return keys;
}

/** Claims verificados del ID token de Google, o null. */
export async function verificarIdToken(token, fetcher = fetch, now = Date.now()) {
  if (typeof token !== 'string' || token.length > 8192) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  let head, claims;
  try { head = jsonPart(parts[0]); claims = jsonPart(parts[1]); } catch (_) { return null; }
  if (!head || head.alg !== 'RS256') return null;
  let keys;
  try { keys = await clavesGoogle(fetcher, now); } catch (_) { return null; }
  const key = keys.get(head.kid);
  if (!key) return null;
  let ok = false;
  try {
    ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64url(parts[2]), new TextEncoder().encode(parts[0] + '.' + parts[1]));
  } catch (_) { return null; }
  if (!ok) return null;
  if (!GOOGLE_CLIENT_IDS.has(claims.aud)) return null;
  if (!['accounts.google.com', 'https://accounts.google.com'].includes(claims.iss)) return null;
  if (!claims.sub || !Number.isFinite(Number(claims.exp)) || Number(claims.exp) * 1000 <= now) return null;
  if (![true, 'true'].includes(claims.email_verified)) return null;
  return claims;
}

/** Sesión admitida por el login de admira.biz (demo o cuenta registrada), o null. */
export function sesionAdmitida(claims, now = Date.now()) {
  return sessionFromClaims(claims, now) || registroFromClaims(claims, now);
}

function cookie(request, name) {
  return (request.headers.get('Cookie') || '').split(';').map((v) => v.trim()).find((v) => v.startsWith(name + '='))?.slice(name.length + 1) || '';
}

export async function sesionDemo(request, fetcher = fetch, now = Date.now()) {
  const token = cookie(request, COOKIE_DEMOS);
  if (!token) return null;
  const claims = await verificarIdToken(token, fetcher, now);
  return claims ? sesionAdmitida(claims, now) : null;
}

const PRIVADO = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow', 'Referrer-Policy': 'strict-origin-when-cross-origin' };

export async function handleAccesoDemos(request, fetcher = fetch, now = Date.now()) {
  const json = (body, status, extra = {}) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...PRIVADO, ...extra } });
  if (request.method === 'DELETE') {
    return json({ ok: true }, 200, { 'Set-Cookie': COOKIE_DEMOS + '=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax' });
  }
  if (request.method !== 'POST') return json({ ok: false, error: 'method_not_allowed' }, 405);
  const origin = request.headers.get('Origin');
  if (origin && origin !== new URL(request.url).origin) return json({ ok: false, error: 'origin_forbidden' }, 403);
  const token = (request.headers.get('Authorization') || '').match(/^Bearer ([^\s]+)$/)?.[1];
  if (!token) return json({ ok: false, error: 'sign_in_required' }, 401);
  const claims = await verificarIdToken(token, fetcher, now);
  if (!claims || !sesionAdmitida(claims, now)) return json({ ok: false, error: 'unauthorized' }, 401);
  const maxAge = Math.max(60, Math.floor(Number(claims.exp) - now / 1000));
  return json({ ok: true }, 200, { 'Set-Cookie': COOKIE_DEMOS + '=' + token + '; Path=/; Max-Age=' + maxAge + '; HttpOnly; Secure; SameSite=Lax' });
}

export function paginaAccesoDemos(url) {
  const volver = url.pathname + url.search;
  const html = `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex, nofollow"><title>admira.biz · acceso a las demos</title>
<style>html,body{margin:0;min-height:100%;background:#0b0f14;color:#e6edf5;font:15px/1.5 system-ui,sans-serif}main{max-width:420px;margin:12vh auto;padding:24px;border:1px solid #223049;border-radius:14px;background:#111823}h1{font-size:20px;margin:0 0 8px}p{color:#9fb0c3}#g{margin-top:16px;min-height:44px}</style>
</head><body><main>
<h1>Demo protegida</h1>
<p>Las demos de admira.biz piden iniciar sesión con Google. Tras entrar vuelves a la misma página.</p>
<div id="g"></div><p id="estado" role="status"></p>
<noscript><p>Activa JavaScript para entrar con Google.</p></noscript>
</main>
<script>
(function () {
  var VOLVER = ${JSON.stringify(volver).replace(/</g, '\\u003c')};
  var CLIENT = /(^|\\.)admira\\.biz$/i.test(location.hostname) ? '861856772040-e1ri6kpu6maagtb6crdfbb923hsaalgb.apps.googleusercontent.com' : '861856772040-quq6ut76k4mqj3fdq87h6g6caht3nm4l.apps.googleusercontent.com';
  var estado = document.getElementById('estado');
  function canjear(token) {
    return fetch('/api/demos-acceso', { method: 'POST', headers: { Authorization: 'Bearer ' + token }, credentials: 'same-origin', cache: 'no-store' })
      .then(function (r) { if (r.ok) { location.replace(VOLVER); return true; } estado.textContent = 'Esta cuenta no tiene acceso a las demos.'; return false; });
  }
  try {
    var o = JSON.parse(localStorage.getItem('omnip-bo-gtoken') || 'null');
    if (o && o.token) { canjear(o.token); }
  } catch (_) {}
  var s = document.createElement('script');
  s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
  s.onload = function () {
    google.accounts.id.initialize({ client_id: CLIENT, callback: function (resp) {
      if (!resp || !resp.credential) return;
      try { localStorage.setItem('omnip-bo-gtoken', JSON.stringify({ token: resp.credential })); } catch (_) {}
      canjear(resp.credential);
    } });
    google.accounts.id.renderButton(document.getElementById('g'), { theme: 'filled_blue', size: 'large', text: 'signin_with' });
  };
  document.head.appendChild(s);
})();
</script></body></html>`;
  return new Response(html, { status: 401, headers: { 'Content-Type': 'text/html; charset=utf-8', ...PRIVADO,
    'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline' https://accounts.google.com; style-src 'self' 'unsafe-inline' https://accounts.google.com; frame-src https://accounts.google.com; connect-src 'self' https://accounts.google.com; img-src 'self' data: https:; frame-ancestors 'self'; base-uri 'none'" } });
}

/** Respuesta si la ruta es una demo sin sesión; null si debe seguir. */
export async function guardaDemos(request, fetcher = fetch) {
  const url = new URL(request.url);
  if (!esRutaDemoProtegida(url.pathname)) return null;
  if (await sesionDemo(request, fetcher)) return null;
  const pagina = request.method === 'GET' || request.method === 'HEAD';
  const acepta = request.headers.get('Accept') || '';
  if (pagina && (acepta.includes('text/html') || /\/$|\.html$|^\/(demo|bugito)\/?$/.test(url.pathname))) return paginaAccesoDemos(url);
  return new Response('Inicia sesión para ver las demos.\n', { status: 401, headers: { 'Content-Type': 'text/plain; charset=utf-8', ...PRIVADO } });
}

export function conNoindex(response) {
  const headers = new Headers(response.headers);
  headers.set('X-Robots-Tag', 'noindex, nofollow');
  headers.set('Cache-Control', 'private, no-cache');
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
