const { test, before, after } = require('node:test'); const assert = require('node:assert');
const { setup, until, sleep } = require('./util');
let t; before(async () => { t = await setup(); }); after(() => t.stop());

test('data no futuro não trava a configuração; lista não é reconstruída à toa', async () => {
  const [a, b] = await t.group('Ana', 'Bia');
  const uid = await a.evaluate(() => S.uid);
  await b.evaluate(async () => { S.server.name = 'Travado'; S.server.ts = 9e15; await signCfgInto(S.server); broadcast({ t: 'cfg', cfg: S.server }); healMesh(); });
  await sleep(6000);
  assert.equal(await a.evaluate(() => S.server.name), 'Teste');
  await a.evaluate(() => { S.server.name = 'Do dono'; return pushCfg(); });
  await until(b, () => S.server.name === 'Do dono');
  // relógio 30 min adiantado: a edição vale, e a próxima do dono também
  await b.evaluate(async () => { S.server.name = 'Adiantado'; S.server.ts = Date.now() + 18e5; await signCfgInto(S.server); broadcast({ t: 'cfg', cfg: S.server }); });
  await until(a, () => S.server.name === 'Adiantado');
  await a.evaluate(() => { S.server.name = 'Do dono 2'; return pushCfg(); });
  await until(b, () => S.server.name === 'Do dono 2');
  const n = await a.evaluate(() => new Promise(r => { let k = 0; new MutationObserver(l => k += l.length).observe(document.querySelector('#channels'), { childList: true }); setTimeout(() => r(k), 9000); }));
  assert.equal(n, 0, 'reconstruções da lista parada');
  await until(a, () => !!document.querySelector('.netSlot .net'));

  // link com dados de outra pessoa não troca minha identidade nem meu apelido
  const pack = await b.evaluate(() => packData());
  const a2 = await a.context().newPage(); const seen = []; a2.on('dialog', d => { seen.push(d.message()); d.accept(); });
  await a2.goto(t.url + '#import=' + pack); await until(a2, () => S.uid);
  assert.equal(await a2.evaluate(() => S.uid), uid); assert.equal(await a2.evaluate(() => S.name), 'Ana'); assert.equal(seen.length, 1);
  // navegador novo que recusa: nada entra
  const c = await t.person(''); c.answer = false;
  await c.goto(t.url + '?x#import=' + pack); await until(c, () => S.uid);
  assert.notEqual(await c.evaluate(() => S.uid), await b.evaluate(() => S.uid));
  assert.deepEqual(t.errors, []);
});
