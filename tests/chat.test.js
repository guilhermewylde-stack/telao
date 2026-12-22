const { test, before, after } = require('node:test'); const assert = require('node:assert');
const { setup, until } = require('./util');
let t; before(async () => { t = await setup(); }); after(() => t.stop());
const say = async (p, txt) => { await p.fill('#chatInput', txt); await p.press('#chatInput', 'Enter'); };
const sees = (p, txt) => until(p, x => [...document.querySelectorAll('#msgs .t')].some(e => e.textContent === x), txt);
const act = async (p, txt, sel) => { const m = p.locator('.msg', { hasText: txt }).last(); await m.hover(); await m.locator(sel).click(); };

test('responder, editar, apagar, imagem, histórico e não lidas', async () => {
  const [a, b, c] = await t.group('Ana', 'Bia', 'Caio');
  await until(b, () => [...S.members.values()].every(m => m.uid)); await until(a, () => [...S.members.values()].every(m => m.uid));
  await say(a, 'oi <b>gente</b>'); await sees(b, 'oi <b>gente</b>');
  await act(b, 'gente', '[data-reply]'); await say(b, 'resposta'); await sees(a, 'resposta');
  assert.match(await a.locator('.msg .quote').textContent(), /Ana oi <b>gente<\/b>/);
  // editar pela seta e apagar
  await b.press('#chatInput', 'ArrowUp'); assert.equal(await b.inputValue('#chatInput'), 'resposta');
  await say(b, 'corrigida'); await sees(a, 'corrigida'); await sees(c, 'corrigida');
  // Bia não consegue mexer na mensagem da Ana, nem mandando direto
  const mid = await a.evaluate(() => loadHist()[0].id);
  await b.evaluate(mid => { broadcast({ t: 'edit', mid, text: 'hackeado', ts: Date.now() }); broadcast({ t: 'del', mid }); }, mid);
  await b.waitForTimeout(800); assert.equal(await a.evaluate(() => loadHist()[0].text), 'oi <b>gente</b>');
  // a dona apaga a da Bia
  await act(a, 'corrigida', '[data-del]'); await until(b, () => !!document.querySelector('.msg .gone')); await until(c, () => !!document.querySelector('.msg .gone'));

  // imagem colada
  await a.evaluate(async () => {
    const k = document.createElement('canvas'); k.width = 2400; k.height = 1200; const x = k.getContext('2d'); x.fillStyle = 'teal'; x.fillRect(0, 0, 2400, 1200); x.fillStyle = 'gold'; x.fillRect(300, 300, 900, 500);
    const blob = await new Promise(r => k.toBlob(r)); const dt = new DataTransfer(); dt.items.add(new File([blob], 'a.png', { type: 'image/png' }));
    $('#chatInput').dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
  });
  await until(a, () => !!document.querySelector('#compBar img')); await a.press('#chatInput', 'Enter');
  for (const p of [a, b, c]) await until(p, () => { const i = document.querySelector('.msg .pic'); return i && i.naturalWidth === 1600; });

  // quem chega depois recebe o histórico e a imagem
  const hash = await a.evaluate(() => '#' + inviteLink().split('#')[1]);
  const d = await t.person('Duda', hash); await until(d, () => { const i = document.querySelector('.msg .pic'); return i && i.naturalWidth === 1600; });
  assert.equal(await d.evaluate(() => loadHist().filter(m => m.del).length), 1);

  // não lidas: Caio vai para outro canal, Ana fala no Geral
  await c.evaluate(() => switchChannel('jogatina')); await until(a, () => S.members.size === 3);
  assert.equal(await c.locator('.chan.unread').count(), 0);
  await say(a, 'novidade'); await until(c, () => !!document.querySelector('.chan.unread[data-ch=geral]'));
  await c.evaluate(() => switchChannel('geral')); await sees(c, 'novidade');
  await c.waitForTimeout(6000); await c.evaluate(() => switchChannel('afk')); await c.waitForTimeout(6000);
  assert.equal(await c.locator('.chan.unread').count(), 0);
  // chat fechado conta as não vistas
  await b.click('#chatToggle'); await say(a, 'psiu'); await until(b, () => $('#chatBadge').textContent === '1'); await b.click('#chatToggle'); assert.equal(await b.textContent('#chatBadge'), '');
  assert.deepEqual(t.errors, []);
});

test('volume acima de 100% fica salvo por pessoa', async () => {
  const [a, b] = await t.group('Eva', 'Fred');
  await a.click('#voiceBtn'); await b.click('#voiceBtn'); await until(a, () => S.audioEls.size === 1 && [...S.members.values()].every(m => m.uid));
  await a.evaluate(() => { audioCtx(); }); await until(a, () => actx.state === 'running');
  const st = await a.evaluate(() => { const id = [...S.audioEls.keys()][0], el = S.audioEls.get(id); setVol(id, 1.8); const alto = [el.muted, gains.get(id).gain.gain.value]; setVol(id, .4); const baixo = [el.muted, el.volume, gains.size]; setVol(id, 1.8); S.deaf = true; applyMute(); const surdo = [el.muted, gains.get(id).gain.gain.value]; S.deaf = false; applyMute(); return { alto, baixo, surdo }; });
  assert.ok(st.alto[0] && Math.abs(st.alto[1] - 1.8) < .01); assert.deepEqual(st.baixo, [false, .4, 0]); assert.deepEqual(st.surdo, [true, 0]);
  await a.reload(); await until(a, () => S.members.size === 2 && [...S.members.values()].every(m => m.uid));
  assert.equal(await a.evaluate(() => volOf([...S.members.keys()].find(i => i !== S.myId))), 1.8);
  assert.deepEqual(t.errors, []);
});
