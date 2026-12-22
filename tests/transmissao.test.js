const { test, before, after } = require('node:test'); const assert = require('node:assert');
const { setup, until, fakeShare } = require('./util');
let t; before(async () => { t = await setup(); }); after(() => t.stop());
const playing = p => until(p, () => { const v = document.querySelector('#tiles .tile video'); return v && v.srcObject && v.srcObject.active && v.videoWidth > 0 && !document.querySelector('#tiles .wait'); });

test('transmissão volta sozinha quando a chamada ou a conexão cai', async () => {
  const [a, b] = await t.group('Ana', 'Bia');
  await fakeShare(b);
  await a.click('#liveStrip [data-watch]'); await playing(a);
  await b.evaluate(() => [...S.screenCalls.values()][0].close());
  await until(a, () => !!document.querySelector('#tiles .wait')); await playing(a);
  await a.evaluate(() => { for (const id of [...S.conns.keys()]) removeMember(id); });
  await until(a, () => S.watching.size === 1); await playing(a);
  await b.click('#shareBtn');
  await until(a, () => S.watching.size === 0 && !document.querySelector('#tiles .tile'));
  assert.deepEqual(t.errors, []);
});
