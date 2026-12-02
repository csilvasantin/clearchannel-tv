import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

// Kioskos de prensa de Gràcia (Carlos, 2-dic-2026): subconjunto cerrado de CanalKiosk comprobado en OpenStreetMap.
const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const expert = readFileSync(new URL('../expert-commands.js', import.meta.url), 'utf8');
const start = app.indexOf('function normText');
const end = app.indexOf('function isAlcampoLocation');
const ctx = vm.createContext({ LOCATIONS: [] });
vm.runInContext(app.slice(start, end) + '\nthis.KIOSKOS_GRACIA_IDS = KIOSKOS_GRACIA_IDS;', ctx);

const ESPERADOS = ['kiosko-lesseps', 'bcn-kiosk-068', 'bcn-kiosk-005', 'bcn-kiosk-006', 'gracia',
  'canalkiosk-gracia', 'bcn-kiosk-016', 'bcn-kiosk-027', 'bcn-kiosk-026', 'jardinets'];
const kiosko = (id, extra = {}) => ({ id, name: id, kind: 'Quiosco de prensa · DOOH exterior', addr: 'Gràcia · Barcelona', coords: [2.15, 41.4], ...extra });

test('la lista de Gràcia es la comprobada, en orden de Lesseps a Jardinets, sin 064 ni 054', () => {
  assert.deepEqual([...ctx.KIOSKOS_GRACIA_IDS], ESPERADOS);
  assert.equal(ctx.KIOSKOS_GRACIA_IDS.includes('bcn-kiosk-064'), false);
  assert.equal(ctx.KIOSKOS_GRACIA_IDS.includes('bcn-kiosk-054'), false);
});

test('solo entran kioskos de la lista; 064 y 054 siguen en CanalKiosk pero no en Gràcia', () => {
  for (const id of ESPERADOS) assert.equal(ctx.isKioskoGraciaLocation(kiosko(id)), true, id);
  for (const id of ['bcn-kiosk-064', 'bcn-kiosk-054', 'bcn-kiosk-001']) {
    assert.equal(ctx.isKioskoLocation(kiosko(id)), true, id);
    assert.equal(ctx.isKioskoGraciaLocation(kiosko(id)), false, id);
  }
  // Un id de la lista que no sea kiosko (p. ej. otro Xpacio llamado «gracia») no entra.
  assert.equal(ctx.isKioskoGraciaLocation({ id: 'gracia', name: 'gracia', kind: 'Cafetería', addr: 'Barcelona' }), false);
});

test('el circuito kioskos_gracia está en el selector, los ámbitos, los textos y /demo dooh gracia', () => {
  assert.match(app, /'kioskos', 'kioskos_gracia'/);
  assert.match(app, /circuit_kioskos_gracia:'Kioskos de prensa · Gràcia'/);
  assert.match(app, /kioskoGraciaItems = kioskoItems\.filter\(isKioskoGraciaLocation\)/);
  assert.match(html, /value="kioskos_gracia"/);
  assert.match(expert, /id: 'gracia', circuit: 'kioskos_gracia'/);
});
