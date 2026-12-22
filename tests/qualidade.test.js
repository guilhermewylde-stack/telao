const { test, before, after } = require('node:test'); const assert = require('node:assert');
const { setup, until, fakeShare } = require('./util');
let t; before(async () => { t = await setup(); }); after(() => t.stop());
const enc = p => p.evaluate(() => { const e = [...S.screenCalls.values()][0].peerConnection.getSenders().find(s => s.track.kind === 'video').getParameters().encodings[0]; return { kbps: e.maxBitrate / 1000, step: e.scaleResolutionDownBy }; });

test('qualidade por espectador, diagnóstico e jogo mais baixo quando alguém fala', async () => {
  const [a, b] = await t.group('Ana', 'Bia');
  await fakeShare(a); await b.click('#liveStrip [data-watch]');
  await until(b, () => { const v = document.querySelector('#tiles video'); return v && v.videoHeight === 360; });
  let e = await enc(a); assert.equal(e.step, 2); assert.ok(e.kbps < 2000);
  await b.locator('#tiles .tile').hover(); await b.click('#tiles [data-act=fs]');
  await until(b, () => document.querySelector('#tiles video').videoHeight === 720); await b.evaluate(() => document.exitFullscreen());
  await until(a, () => [...S.wants.values()][0] < 400);

  // painel de quem assiste e de quem transmite
  await b.locator('#tiles .tile').hover(); await b.click('#tiles [data-act=diag]'); await until(b, () => / fps · .*Mbps/.test(document.querySelector('.diag').textContent));
  await a.evaluate(() => toggleDiag($('#localTile'))); await until(a, () => /Bia.* fps/.test(document.querySelector('.diag').textContent));
  if (process.env.SHOTS) await b.screenshot({ path: process.env.SHOTS + '/diag.png' });
  await a.evaluate(() => tellLimit([...S.screenCalls.keys()][0], 'cpu')); // simula o processador no limite
  assert.deepEqual(await a.evaluate(() => [
    verdictOut([{ n: 'X', s: { reason: 'cpu' } }]).fix, verdictOut([{ n: 'X', s: { reason: 'bandwidth' } }, { n: 'Y', s: { reason: 'none' } }]).lv,
    verdictIn({ loss: 9 }, '', 'A').fix, verdictIn({ loss: 0, drop: 0, rtt: 30 }, 'cpu', 'A').lv, verdictIn({ loss: 0, drop: 0, rtt: 30 }, '', 'A').lv]), ['cpu', 'y', 'cap', 'r', 'g']);
  await b.evaluate(() => diagFix(document.querySelector('#tiles .tile'), 'cap')); await until(a, () => [...S.wants.values()][0] <= 240);
  await a.evaluate(() => { S.qual = { res: '720', fps: 60, kbps: 0 }; lowerQual('cpu'); }); await until(a, () => S.qual.fps === 30);
  await a.evaluate(() => lowerQual('cpu')); await until(a, () => S.qual.res === '480');
  assert.deepEqual(await a.evaluate(() => [...shareUpload([['a', 5000], ['b', 1000], ['c', 5000]], 9000)]), [['b', 1000], ['a', 4000], ['c', 4000]]);

  // a voz falsa do navegador apita: o jogo abaixa e depois volta
  await b.click('#voiceBtn'); await a.click('#voiceBtn');
  await until(b, () => document.querySelector('#tiles video').volume < .6);
  await a.click('#muteBtn'); await until(b, () => document.querySelector('#tiles video').volume === 1);
  assert.deepEqual(t.errors, []);
});

test('teste de microfone e sensibilidade', async () => {
  const [a, b] = await t.group('Eva', 'Fred');
  await a.click('#settingsBtn'); await a.click('#micTestBtn');
  await until(a, () => micTest && micTest.st._gate === undefined && parseFloat($('#micLevel').style.width) > 20);
  assert.equal(await a.evaluate(() => S.inVoice), false);
  if (process.env.SHOTS) { await a.evaluate(() => { setGate(-35); $('#setGate').value = -35; showGate(); }); await until(a, () => micTest && micTest.st._gate); await a.locator('#micTestBtn').scrollIntoViewIfNeeded(); await a.screenshot({ path: process.env.SHOTS + '/mic.png' }); }
  await a.click('#settingsClose'); assert.equal(await a.evaluate(() => micTest), null);
  // limite impossível: ninguém ouve; limite baixo: ouve. Troca ao vivo, sem religar a chamada
  await a.evaluate(() => setGate(-30)); await a.click('#voiceBtn'); await b.click('#voiceBtn');
  await until(b, () => S.audioEls.size === 1); assert.equal(await a.evaluate(() => !!S.mic._gate), true);
  const loud = () => document.querySelector('.member.speaking:not([data-id="' + S.myId + '"])');
  await until(b, loud);
  await a.evaluate(() => setGate(0)); await b.waitForTimeout(1500);
  const quiet = await b.evaluate(async () => { let n = 0; for (let i = 0; i < 25; i++) { if (document.querySelector('.member.speaking:not([data-id="' + S.myId + '"])')) n++; await new Promise(r => setTimeout(r, 100)); } return n; });
  assert.equal(quiet, 0, 'abaixo do limite não passa som');
  await a.evaluate(() => setGate(-60)); await until(b, loud);
  assert.equal(await a.evaluate(() => !!S.mic._gate), false);
  assert.deepEqual(t.errors, []);
});
