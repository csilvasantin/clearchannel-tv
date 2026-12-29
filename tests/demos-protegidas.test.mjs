// Demos protegidas de admira.biz (Carlos, 29-12-2026).
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../_worker.js';
import { esRutaDemoProtegida, COOKIE_DEMOS } from '../server/demos-protegidas.mjs';

const pair = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const jwk = await crypto.subtle.exportKey('jwk', pair.publicKey);
const b64u = (buf) => Buffer.from(buf).toString('base64url');
async function idToken(claims) {
  const h = b64u(JSON.stringify({ alg: 'RS256', kid: 'k1', typ: 'JWT' }));
  const p = b64u(JSON.stringify(claims));
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', pair.privateKey, new TextEncoder().encode(h + '.' + p));
  return h + '.' + p + '.' + b64u(sig);
}
class FakeRewriter { on() { return this; } transform(r) { return r; } }
globalThis.HTMLRewriter = FakeRewriter;
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  if (String(url).startsWith('https://www.googleapis.com/oauth2/v3/certs')) {
    return new Response(JSON.stringify({ keys: [{ kty: 'RSA', kid: 'k1', n: jwk.n, e: jwk.e }] }), { headers: { 'cache-control': 'max-age=3600' } });
  }
  return realFetch(url, init);
};
const assets = { ASSETS: { fetch: async (req) => new Response('<html>DEMO</html>', { headers: { 'content-type': 'text/html; charset=utf-8' } }) } };
const base = { aud: '861856772040-e1ri6kpu6maagtb6crdfbb923hsaalgb.apps.googleusercontent.com', iss: 'https://accounts.google.com', sub: '1', email: 'alguien@example.com', email_verified: true, exp: Math.floor(Date.now() / 1000) + 3600 };

test('rutas de demo reconocidas', () => {
  for (const p of ['/demo', '/demo/', '/demo/index.html', '/demo/demo.mjs', '/bugito', '/bugito.html', '/bugito.mjs', '/bugito-objetivos.json', '/api/bugito/launch']) assert.equal(esRutaDemoProtegida(p), true, p);
  for (const p of ['/', '/bugito-xpacios-ui.mjs', '/bugito-xpacios.css', '/bugito-super.js', '/detail', '/api/bugito/status', '/demos']) assert.equal(esRutaDemoProtegida(p), false, p);
});

test('sin sesión las demos responden 401 y no entregan el contenido', async () => {
  for (const p of ['/demo/', '/demo', '/bugito.html', '/bugito', '/demo/demo.mjs']) {
    const r = await worker.fetch(new Request('https://www.admira.biz' + p, { headers: { Accept: 'text/html' } }), assets, {});
    assert.equal(r.status, 401, p);
    assert.doesNotMatch(await r.text(), /DEMO</, p);
    assert.match(r.headers.get('x-robots-tag') || '', /noindex/, p);
  }
  const l = await worker.fetch(new Request('https://www.admira.biz/api/bugito/launch', { method: 'POST' }), assets, {});
  assert.equal(l.status, 401);
});

test('canje del token: válido deja cookie; con cookie la demo se entrega con noindex', async () => {
  const token = await idToken(base);
  const c = await worker.fetch(new Request('https://www.admira.biz/api/demos-acceso', { method: 'POST', headers: { Authorization: 'Bearer ' + token, Origin: 'https://www.admira.biz' } }), assets, {});
  assert.equal(c.status, 200);
  const set = c.headers.get('set-cookie') || '';
  assert.match(set, new RegExp('^' + COOKIE_DEMOS + '='));
  assert.match(set, /HttpOnly/);
  const r = await worker.fetch(new Request('https://www.admira.biz/demo/', { headers: { Accept: 'text/html', Cookie: COOKIE_DEMOS + '=' + token } }), assets, {});
  assert.equal(r.status, 200);
  assert.match(r.headers.get('x-robots-tag') || '', /noindex/);
});

test('token manipulado, de otra audiencia o caducado no abre las demos', async () => {
  const good = await idToken(base);
  const bad = [good.slice(0, -4) + 'AAAA', await idToken({ ...base, aud: 'otro' }), await idToken({ ...base, exp: Math.floor(Date.now() / 1000) - 10 })];
  for (const t of bad) {
    const c = await worker.fetch(new Request('https://www.admira.biz/api/demos-acceso', { method: 'POST', headers: { Authorization: 'Bearer ' + t } }), assets, {});
    assert.equal(c.status, 401);
    const r = await worker.fetch(new Request('https://www.admira.biz/bugito.html', { headers: { Accept: 'text/html', Cookie: COOKIE_DEMOS + '=' + t } }), assets, {});
    assert.equal(r.status, 401);
  }
});

test('la portada sigue pública', async () => {
  const r = await worker.fetch(new Request('https://www.admira.biz/', { headers: { Accept: 'text/html' } }), assets, {});
  assert.equal(r.status, 200);
});
