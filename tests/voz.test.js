const { test, before, after } = require('node:test'); const assert = require('node:assert');
const { setup, until } = require('./util');
let t; before(async () => { t = await setup(); }); after(() => t.stop());
const hears = (p, n) => until(p, n => S.audioEls.size === n && [...S.audioEls.values()].every(e => e.srcObject && e.srcObject.active), n);

test('voz continua funcionando ao trocar de canal e depois de uma queda', async () => {
  const [a, b, c] = await t.group('Ana', 'Bia', 'Caio');
  for (const p of [a, b, c]) await p.click('#voiceBtn');
  for (const p of [a, b, c]) await hears(p, 2);
  await a.click('#muteBtn');
  await a.evaluate(() => switchChannel('jogatina'));
  await b.evaluate(() => switchChannel('jogatina'));
  await hears(a, 1); await hears(b, 1); await hears(c, 0);
  assert.equal(await a.evaluate(() => S.muted), true, 'trocar de canal não pode desmutar');
  assert.equal(await b.evaluate(() => S.muted), false);
  await a.evaluate(() => { for (const id of [...S.conns.keys()]) removeMember(id); });   // queda
  await until(a, () => S.members.size === 2); await hears(a, 1); await hears(b, 1);
  await b.evaluate(() => { S.adminMuted = true; S.muted = true; applyMute(); switchChannel('geral'); });
  await hears(b, 1); await hears(c, 1);
  assert.equal(await b.evaluate(() => micLive()), false, 'silêncio do admin vale no outro canal');
  assert.deepEqual(t.errors, []);
});
