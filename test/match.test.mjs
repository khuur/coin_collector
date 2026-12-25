import test from 'node:test';
import assert from 'node:assert/strict';
import catalog from '../public/catalog.js';
import { PROMPT, alike, match, parse } from '../public/match.js';

const reply = (c, y, m, v = 'spominski') => `VRSTA: ${v}\nDRŽAVA: ${c}\nLETO: ${y}\nMOTIV: ${m}\nNAPISI: ?`;
const m = t => match(t, catalog);

test('vsak kovanec iz kataloga najde samega sebe', () => {
  for (const c of catalog) {
    const r = m(reply(c.c, c.y, c.t));
    assert.equal(r.candidates[0], c.id, c.t); assert.ok(r.confident, `${c.id} ${c.t}`);
  }
});
test('drugačen opis istega kovanca', () => {
  const r = m(reply('SI', 2022, 'Arhitekt Jože Plečnik, 150-letnica rojstva'));
  assert.deepEqual([r.candidates[0], r.confident], ['SI-2022-1', true]);
  assert.deepEqual([m(reply('SI', 2022, 'Plečnik')).candidates[0], m(reply('SI', 2022, 'Plečnik')).confident], ['SI-2022-1', true]);
  assert.equal(m('**Država:** Nemčija\n**Leto:** 2019\n**Motiv:** Bundesrat, 70 let').candidates[0], 'DE-2019-2');
  assert.equal(m('To je slovenski kovanec, Slovenija 2023, Josip Plemelj, matematik.').candidates[0], 'SI-2023-1');
  assert.equal(m('DRŽAVA: IT LETO: 2012 MOTIV: pesnik Giovanni Pascoli').candidates[0], 'IT-2012-1');
  assert.equal(m(reply('DE', 2023, 'Elbphilharmonie')).candidates[0], 'DE-2023-2'); // drugo ime, ki ga v naslovu ni
  assert.ok(alike('muster', 'mustra')); assert.ok(!alike('2023', '2024'));
});
test('ob dvomu odloči uporabnik', () => {
  const none = m(reply('SI', 2022, '?'));
  assert.equal(none.confident, false); assert.equal(none.candidates.length, 2);
  const joint = m(reply('?', 2022, '35 let programa Erasmus'));
  assert.equal(joint.confident, false); assert.ok(joint.candidates.length > 10);
  assert.ok(joint.candidates.every(id => id.includes('-2022-')));
  assert.equal(m(reply('SI', 2025, 'nekaj povsem drugega')).confident, false);
  assert.equal(m(reply('SI', 2004, 'Plečnik')).confident, false);
});
test('navaden kovanec, skupna stran, prazno', () => {
  assert.equal(m(reply('SI', 2007, 'Prešeren', 'navaden')).status, 'regular');
  assert.equal(m(reply('?', '?', '?', 'skupna stran')).status, 'common_side');
  assert.equal(m('živjo').status, 'none'); assert.equal(m('').status, 'none');
  assert.deepEqual(parse('DRŽAVA: Slovaška').countries, ['SK']);
});
test('primer iz navodila je veljaven odgovor', () => {
  const r = m(PROMPT.match(/```[^]*?```/)[0]);
  assert.deepEqual([r.candidates[0], r.confident], ['SI-2022-1', true]);
});
