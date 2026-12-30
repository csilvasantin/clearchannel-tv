import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import {
  CUOTA_SESION, CUOTA_DIA, esPeticionAnuncio, comprobarCuota, registrarUsoCuota,
  inventarAnuncioAleatorio, generarAnuncioDesdeTexto, renderPosterSvg, elegirUbicacionDestino,
} from '../comercial-creativo.mjs';
import { BIZ_ASSET_FILES } from '../server/biz-assets.mjs';

const require = createRequire(import.meta.url);
const PZ = require('../previos-zoom.js');

test('comercial-creativo.mjs está en BIZ_ASSET_FILES y comercial.mjs coloca 🎲 justo a la derecha del micro sin fetch/localStorage', () => {
  assert.ok(BIZ_ASSET_FILES.includes('comercial-creativo.mjs'));
  const com = readFileSync(new URL('../comercial.mjs', import.meta.url), 'utf8');
  assert.match(com, /id="commercial-mic"[^>]*>🎙️<\/button><button class="commercial-random" type="button" id="commercial-random"/);
  assert.ok(!/fetch\(|localStorage/.test(com), 'comercial.mjs mantiene el contrato sin fetch ni localStorage');
});

test('esPeticionAnuncio detecta peticiones de anuncio y aleatorias en ES y EN', () => {
  assert.deepEqual(esPeticionAnuncio('hazme un anuncio para Café Sol'), { pedir: true, aleatorio: false, texto: 'hazme un anuncio para Café Sol' });
  assert.deepEqual(esPeticionAnuncio('anuncio aleatorio'), { pedir: true, aleatorio: true, texto: 'anuncio aleatorio' });
  assert.deepEqual(esPeticionAnuncio('generate a random ad'), { pedir: true, aleatorio: true, texto: 'generate a random ad' });
  assert.deepEqual(esPeticionAnuncio('create an ad for Bistro Gràcia'), { pedir: true, aleatorio: false, texto: 'create an ad for Bistro Gràcia' });
  assert.equal(esPeticionAnuncio('prepara la propuesta').pedir, false);
});

test('cuota limita usos por sesión y por día y reinicia al cambiar de día', () => {
  const hoy = new Date('2026-12-30T14:00:00Z');
  const manana = new Date('2026-12-31T08:00:00Z');
  assert.equal(CUOTA_SESION, 12);
  assert.equal(CUOTA_DIA, 30);
  let st = { dia: '2026-12-30', diaUsos: 0, sesionUsos: 0 };
  for (let i = 0; i < 3; i++) st = registrarUsoCuota(st, hoy);
  assert.equal(comprobarCuota(st, hoy, { sesion: 3, dia: 10 }).permitido, false);
  assert.equal(comprobarCuota(st, hoy, { sesion: 3, dia: 10 }).motivo, 'sesion');
  const diaLleno = comprobarCuota({ dia: '2026-12-30', diaUsos: 30, sesionUsos: 1 }, hoy);
  assert.equal(diaLleno.permitido, false);
  assert.equal(diaLleno.motivo, 'dia');
  const diaNuevo = comprobarCuota({ dia: '2026-12-30', diaUsos: 30, sesionUsos: 1 }, manana);
  assert.equal(diaNuevo.permitido, true);
  assert.equal(diaNuevo.diaUsos, 0);
});

test('elegirUbicacionDestino prioriza Xpacios sin previo cuando no hay selección previa', () => {
  const ubs = [
    { id: 'con-1', name: 'Con previo', sinPrevio: false },
    { id: 'sin-1', name: 'CanalKiosk Gràcia', sinPrevio: true },
  ];
  const elegido = elegirUbicacionDestino({ ubicaciones: ubs, rand: () => 0 });
  assert.equal(elegido.id, 'sin-1');
  const fijo = elegirUbicacionDestino({ ubicacion: { id: 'fijo', name: 'Fijo' }, ubicaciones: ubs });
  assert.equal(fijo.id, 'fijo');
});

test('inventarAnuncioAleatorio y generarAnuncioDesdeTexto generan SVG válido en ES y EN marcado como DEMO a 0 €', () => {
  const ub = { id: 'kiosco-gracia-vila', name: 'CanalKiosk Gràcia', orientacion: 'vertical', sinPrevio: true };
  const aEs = inventarAnuncioAleatorio({ ubicacion: ub, lang: 'es', rand: () => 0 });
  assert.equal(aEs.demo, true);
  assert.equal(aEs.aleatorio, true);
  assert.equal(aEs.coste, '0 €');
  assert.match(aEs.poster, /^data:image\/svg\+xml;charset=utf-8,/);
  const svgEs = decodeURIComponent(aEs.poster.split(',')[1]);
  assert.match(svgEs, /DEMO · ALEATORIO/);
  assert.match(svgEs, /ADMIRITO CREATIVO/);
  assert.match(svgEs, /CanalKiosk Gràcia/);

  const aEn = generarAnuncioDesdeTexto('create an ad for Vela Coffee, morning roast 2x1', { ubicacion: { ...ub, orientacion: 'horizontal' }, lang: 'en', rand: () => 0.2 });
  assert.equal(aEn.demo, true);
  assert.equal(aEn.aleatorio, false);
  const svgEn = decodeURIComponent(aEn.poster.split(',')[1]);
  assert.match(svgEn, /DEMO · CREATIVE/);
  assert.match(svgEn, /viewBox="0 0 960 540"/);
  assert.match(svgEn, /Vela Coffee/);
  assert.ok(renderPosterSvg(aEn).startsWith('data:image/svg+xml;charset=utf-8,'));
});

test('previos-zoom.js soporta el nivel demo con etiquetas ES y EN y prioridad sobre circuito pendiente', () => {
  const poster = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
  const n = PZ.nivelPrevio({ demo: { poster, title: 'Tostadores (Demo)' }, circuito: 'pendiente' });
  assert.equal(n.nivel, 'demo');
  assert.equal(n.poster, poster);
  const htmlEs = PZ.tarjetaHtml({ id: 'k1', name: 'CanalKiosk Gràcia' }, n, { lang: 'es' });
  assert.match(htmlEs, /Demo · Creativo/);
  assert.doesNotMatch(htmlEs, /Cargando la programación…/);
  const htmlEn = PZ.tarjetaHtml({ id: 'k1', name: 'CanalKiosk Gràcia' }, n, { lang: 'en' });
  assert.match(htmlEn, /Demo · Creative/);
});
