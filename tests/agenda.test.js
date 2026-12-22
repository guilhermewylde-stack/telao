const { test, before, after } = require('node:test'); const assert = require('node:assert');
const { setup, until } = require('./util');
let t; before(async () => { t = await setup(); }); after(() => t.stop());
const ev = p => p.evaluate(() => loadAgenda(S.server.code).map(e => ({ id: e.id, title: e.title, del: !!e.del, r: Object.values(e.r).map(x => x.name + ':' + x.v).sort().join() })));

test('agenda: marcar, responder, editar, cancelar, lembrar e recusar falsificações', async () => {
  const [a, b, c] = await t.group('Ana', 'Bia', 'Caio');
  await c.evaluate(() => switchChannel('jogatina'));   // a agenda é do servidor todo, não do canal
  await b.click('#agendaBox'); await b.fill('#agTitle', 'Raide <b>'); await b.fill('#agGame', 'World of Warcraft'); await b.click('#agSave');
  for (const p of [a, c]) await until(p, () => document.querySelector('#agendaBox').textContent.includes('Raide <b>'));
  await c.click('#agendaBox'); await c.click('#agList [data-ans=t]'); await until(b, () => /Talvez: Caio/.test($('#agList').textContent));
  assert.equal(await c.locator('#agList [data-evdel]').count(), 0);   // Caio não é autor nem admin
  if (process.env.SHOTS) await b.screenshot({ path: process.env.SHOTS + '/agenda.png' });

  // Caio tenta alterar e cancelar a jogatina da Bia e responder por ela
  await c.evaluate(async () => {
    const code = S.server.code, e = loadAgenda(code)[0], u = e.uid;
    const x = { ...e, title: 'hackeado', at: Date.now() + 5 }, d = { ...e, del: 1, at: Date.now() + 6 }, y = { ...e, title: 'hackeado 2', at: Date.now() + 7 };
    await signEv(x, code); await signEv(d, code);
    const rs = { v: 'n', name: 'Bia', at: Date.now() + 9, k: keyStr() }; rs.s = await signObj(rsBody(e.id, u, rs, code));
    for (const f of [x, d, y, { ...e, r: { ...e.r, [u]: rs } }]) { S.regConn.send({ t: 'agenda', list: [f] }); }
  });
  await c.waitForTimeout(1500);
  for (const p of [a, b, c]) assert.deepEqual((await ev(p)).map(({ id, ...x }) => x), [{ title: 'Raide <b>', del: false, r: 'Bia:s,Caio:t' }]);

  // Editar para daqui a 10 min dispara o lembrete de quem respondeu; Ana não respondeu
  await b.click('#agList [data-evedit]'); await b.fill('#agTitle', 'Raide'); await b.evaluate(() => { $('#agWhen').value = localInput(Date.now() + 10.6 * 60e3); }); await b.click('#agSave');
  for (const p of [a, c]) await until(p, () => loadAgenda(S.server.code)[0].title === 'Raide');
  for (const p of [a, b, c]) await p.evaluate(() => { agTick(); agTick(); });
  const rem = p => p.evaluate(() => S.sysLines.filter(l => /Raide começa em \d+ min/.test(l.text)).length);
  assert.deepEqual([await rem(a), await rem(b), await rem(c)], [0, 1, 1]);
  const [ics] = await Promise.all([b.waitForEvent('download'), b.click('#agList [data-ics]')]);
  assert.match(require('fs').readFileSync(await ics.path(), 'utf8'), /DTSTART:\d{8}T\d{6}Z\r\n[\s\S]*SUMMARY:Raide \(World of Warcraft\)\r\n/);

  // quem chega depois recebe; a dona cancela e não volta
  const d = await t.person('Duda', await a.evaluate(() => '#' + inviteLink().split('#')[1])); await until(d, () => document.querySelector('#agendaBox').textContent.includes('Raide'));
  const old = await c.evaluate(() => loadAgenda(S.server.code));
  await a.click('#agendaBox'); await a.click('#agList [data-evdel]');
  for (const p of [b, c, d]) await until(p, () => loadAgenda(S.server.code)[0].del === 1 && $('#agendaBox').textContent.includes('Marcar'));
  await c.evaluate(l => S.regConn.send({ t: 'agenda', list: l }), old); await c.waitForTimeout(800);
  assert.ok((await ev(a))[0].del);
  assert.equal(new Set(await Promise.all([a, b, c, d].map(p => p.evaluate(() => agHash())))).size, 1);
  // troca de código leva as jogatinas de quem marcou
  assert.deepEqual(await b.evaluate(async () => { $('#agTitle').value = 'Final'; await saveEv(); await moveAgenda(S.server.code, 'novo-codigo'); const e = loadAgenda('novo-codigo').find(x => x.title === 'Final'); return [await verifyObj(evBody(e, 'novo-codigo'), e.s, keyJwk(e.k)), Object.keys(e.r).length]; }), [true, 1]);
  assert.deepEqual(t.errors, []);
});
