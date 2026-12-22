const { test, before, after } = require('node:test'); const assert = require('node:assert');
const { setup, until } = require('./util');
let t; before(async () => { t = await setup(); }); after(() => t.stop());
const say = async (p, txt) => { await p.fill('#chatInput', txt); await p.press('#chatInput', 'Enter'); };
const sees = (p, txt) => until(p, x => [...document.querySelectorAll('#msgs .t')].some(e => e.textContent === x), txt);
const texts = p => p.evaluate(() => loadHist().map(m => (m.nv ? '?' : '') + (m.del ? 'apagada' : m.text)));

test('mensagens forjadas no histórico ou ao vivo são recusadas', async () => {
  const [a, b] = await t.group('Ana', 'Bia');
  for (const p of [a, b]) await until(p, () => [...S.members.values()].every(m => m.uid));
  await say(a, 'original 😀'); await sees(b, 'original 😀');
  assert.equal(await b.evaluate(() => { const m = loadHist()[0]; return !!m.s && m.uid !== S.uid; }), true);
  // Resposta cujo trecho corta um emoji ao meio continua com assinatura válida
  await say(a, 'x'.repeat(119) + '😀 fim'); await until(b, () => loadHist().length === 2);
  await b.evaluate(() => startReply(loadHist()[1].id)); await say(b, 'respondi'); await sees(a, 'respondi');

  // Bia adultera tudo o que consegue e manda como histórico
  await b.evaluate(async () => {
    const o = loadHist()[0], ch = S.ch, mine = S.key.pub.x + '.' + S.key.pub.y, id = o.id.slice(0, 7);
    const list = [
      { ...o, text: 'adulterada', ed: Date.now() },                                   // edição com a assinatura antiga
      { ...o, id: id + 'nova1', text: 'forjada com assinatura copiada' },
      { ...o, text: '', del: 1 },                                                     // apagar sem assinatura
      { ...o, id: id + 'nova2', text: 'forjada sem assinatura', k: undefined, s: undefined },
    ];
    const f = { ...o, id: id + 'nova3', text: 'assinada pela Bia em nome da Ana', k: mine }; f.s = await signObj(msgBody(sanitizeMsg(f), ch)); list.push(f);
    const d = { ...o, text: '', del: 1, db: mine, da: Date.now(), ds: 'x' }; d.ds = await signObj(delBody(sanitizeMsg(d), ch)); list.push(d);   // Bia não é admin
    broadcast({ t: 'hist', ch, list });
    broadcast({ t: 'chat', ...f, id: id + 'nova4' });
    broadcast({ t: 'edit', mid: o.id, text: 'adulterada', ts: Date.now(), m: list[0] });
    broadcast({ t: 'del', mid: o.id, m: d });
  });
  await say(b, 'fim'); await sees(a, 'fim');
  const got = await texts(a);
  assert.equal(got[0], 'original 😀'); assert.deepEqual(got.filter(x => /forjada|adulterada|assinada|apagada/.test(x)), ['?forjada sem assinatura']);
  assert.equal(await a.locator('.msg .nv').count(), 1);

  // Edição e exclusão legítimas chegam a quem só vê pelo histórico
  await b.evaluate(() => startEdit(loadHist().find(m => m.text === 'fim').id)); await say(b, 'fim editado'); await sees(a, 'fim editado');
  await a.evaluate(() => deleteMsg(loadHist().find(m => m.text === 'respondi').id)); await until(b, () => loadHist().some(m => m.del));
  const hash = await a.evaluate(() => '#' + inviteLink().split('#')[1]);
  const c = await t.person('Caio', hash); await sees(c, 'fim editado');
  const cg = await texts(c); assert.ok(cg.includes('apagada') && cg.includes('original 😀') && !cg.includes('respondi'));
  assert.ok(!cg.some(x => x.startsWith('?') && !x.includes('forjada')), 'legítimas chegam verificadas: ' + cg);
  // mesma mensagem não vale em outro canal
  assert.equal(await c.evaluate(() => verifyMsg(loadHist()[0], 'jogatina')), false);
  assert.deepEqual(t.errors, []);
});
