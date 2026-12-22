const { test, before, after } = require('node:test'); const assert = require('node:assert'); const fs = require('fs');
const { setup, until, fakeShare } = require('./util');
let t; before(async () => { t = await setup(); }); after(() => t.stop());
// Abre o clipe num <video> e mede: duração, tamanho, som, e se dá para pular para o meio
const probe = p => p.evaluate(async () => {
  const v = $('#clipVideo'); if (v.readyState < 1) await new Promise((ok, no) => { v.onloadedmetadata = ok; v.onerror = () => no(new Error('não abre')); });
  v.muted = true; v.currentTime = v.duration - 1.5; await new Promise(ok => { v.onseeked = ok; });
  await v.play(); await new Promise(ok => { v.onended = ok; });
  const buf = await (await fetch(v.src)).arrayBuffer(); const au = await new OfflineAudioContext(1, 1, 48000).decodeAudioData(buf).then(a => a.duration, () => 0);
  return { dur: v.duration, w: v.videoWidth, h: v.videoHeight, end: v.currentTime, au, err: v.error && v.error.message };
});

test('clipe dos últimos segundos: quem transmite e quem assiste', async () => {
  const [a, b] = await t.group('Ana', 'Bia');
  for (const p of [a, b]) await p.evaluate(() => { clipSecs = 6; });
  await fakeShare(a);
  await a.evaluate(() => { const c = audioCtx(), o = c.createOscillator(), d = c.createMediaStreamDestination(); o.connect(d); o.start(); S.screen.addTrack(d.stream.getAudioTracks()[0]); });   // som do jogo
  await b.click('#liveStrip [data-watch]'); await until(b, () => document.querySelector('#tiles video').videoWidth > 0);
  // desligado: pergunta; recusar não liga
  b.answer = false; await b.locator('#tiles .tile').hover(); await b.click('#tiles [data-act=clip]'); assert.equal(await b.evaluate(() => S.clips), false);
  b.answer = true; await b.click('#tiles [data-act=clip]');
  await until(b, () => S.clips && document.querySelector('[data-act=clip].rec'));
  await until(b, () => document.querySelector('#tiles video').videoHeight === 720);   // com clipes ligados não recebe miniatura
  const check = async p => {
    await p.waitForTimeout(12000);
    const mem = await p.evaluate(() => { const c = [...clipRecs][0], L = c.buf.blocks; return [clipRecs.size, L[L.length - 1].t - L[0].t]; });
    assert.equal(mem[0], 1); assert.ok(mem[1] < 11500, 'descarta o que é velho: ' + mem[1]);
    if (p === a) await p.press('body', 'Alt+c'); else { await p.locator('#tiles .tile').hover(); await p.click('#tiles [data-act=clip]'); }
    await p.waitForSelector('#clipVideo', { state: 'visible' });
    const r = await probe(p);
    assert.ok(r.dur >= 5.9 && r.dur < 10, 'duração ' + r.dur); assert.equal(r.h, 720); assert.ok(Math.abs(r.au - r.dur) < .6, 'som ' + r.au); assert.ok(Math.abs(r.end - r.dur) < .3); assert.equal(r.err, null);
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#clipSave')]);
    assert.match(dl.suggestedFilename(), /^telao-ana-minecraft-\d{4}-\d\d-\d\d-\d\dh\d\dm\d\d\.webm$/); assert.ok(fs.statSync(await dl.path()).size > 20000);
    if (process.env.SHOTS && p === b) await p.screenshot({ path: process.env.SHOTS + '/clipe.png' });
    await p.click('#clipClose'); await p.evaluate(() => setClips(false)); assert.equal(await p.evaluate(() => clipRecs.size), 0);
  };
  // Um de cada vez: os dois juntos saturam uma máquina sem placa de vídeo
  await check(b);
  await a.evaluate(() => setClips(true)); await check(a);
  await until(a, () => S.sysLines.some(l => l.text.includes('Bia salvou um clipe')));
  assert.deepEqual(t.errors, []);
});
