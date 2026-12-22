const { test, before, after } = require('node:test'); const assert = require('node:assert'); const fs = require('fs'), path = require('path');
const { setup, until, fakeShare, ROOT } = require('./util');
let t; before(async () => { t = await setup(); }); after(() => t.stop());

test('version.json acompanha APP_VERSION', () => {
  const v = +/const APP_VERSION = (\d+)/.exec(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'))[1];
  assert.equal(JSON.parse(fs.readFileSync(path.join(ROOT, 'version.json'))).v, v);
});
test('api/turn: exige mesma origem e chave', async () => {
  const h = require('../api/turn.js');
  const call = async headers => { let out; const res = { setHeader() {}, status(s) { this.s = s; return this; }, json(b) { out = [this.s, b]; } }; await h({ headers }, res); return out; };
  delete process.env.METERED_API_KEY;
  assert.equal((await call({}))[0], 403); assert.equal((await call({ 'sec-fetch-site': 'same-origin' }))[0], 503);
  process.env.METERED_API_KEY = 'x'; const f = global.fetch; global.fetch = async () => ({ ok: true, json: async () => [{ urls: 'turn:x' }] });
  assert.deepEqual(await call({ 'sec-fetch-site': 'same-origin' }), [200, [{ urls: 'turn:x' }]]); global.fetch = f;
});
test('identidade precisa de prova; atualizar volta para a voz; codec e limite de upload', async () => {
  const [a, b] = await t.group('Ana', 'Bia');
  await until(b, () => document.querySelector('#channels .roleTag.owner'));
  // Bia finge ser a dona usando a chave pública dela
  const pub = await a.evaluate(() => S.key.pub), bia = await b.evaluate(() => S.uid);
  await b.evaluate(async pub => { const real = S.key.pub; S.key.pub = pub; S.uid = await uidOf(pub); broadcast(helloMsg()); }, pub);
  await a.waitForTimeout(1500);
  assert.equal(await a.evaluate(() => [...S.members].find(([i]) => i !== S.myId)[1].uid), bia, 'uid sem prova é recusado');
  assert.equal(await a.evaluate(() => document.querySelectorAll('#channels .roleTag.owner').length), 1);
  await b.reload(); await until(b, () => S.members.size === 2);

  // versão nova publicada
  await b.click('#voiceBtn'); await until(b, () => S.inVoice); await b.click('#muteBtn');
  t.overrides['/version.json'] = '{"v":99}';
  await b.evaluate(() => { verChecked = 0; return checkVersion(); });
  await b.click('#updNow'); await b.waitForEvent('load');
  await until(b, () => S.inVoice && S.muted && S.members.size === 2);

  // codec: usa o escolhido; limite de upload divide
  await until(a, () => S.members.size === 2);
  await a.evaluate(() => { S.codec = 'vp9'; S.upMbps = 5; });
  await b.evaluate(() => { S.adapt = false; });
  await fakeShare(a); await b.click('#liveStrip [data-watch]');
  await until(a, () => S.encInfo.startsWith('VP9'));
  await until(a, () => { const c = [...S.screenCalls.values()][0]; const s = c.peerConnection.getSenders().find(s => s.track.kind === 'video'); return s.getParameters().encodings[0].maxBitrate === 4500000; });
  await a.evaluate(() => { $('#setCodec').value = 'h264'; $('#setCodec').onchange(); });
  await until(b, () => { const w = [...S.watching.values()][0]; return w && w.call && w.ok === w.call; });
  console.log('codec com H.264 pedido:', await a.evaluate(async () => { await new Promise(r => setTimeout(r, 5000)); return S.encInfo; }));
  assert.deepEqual(t.errors, []);
});
