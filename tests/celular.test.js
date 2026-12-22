const { test, before, after } = require('node:test'); const assert = require('node:assert');
const { setup, until, fakeShare } = require('./util');
let t; before(async () => { t = await setup(); }); after(() => t.stop());

test('celular: abas, assistir e conversar sem rolagem lateral', async () => {
  const a = await t.person('Ana'); await a.fill('#newSrvName', 'Resenha'); await a.click('#createSrv'); await until(a, () => S.regConn && S.regConn.open);
  const hash = await a.evaluate(() => '#' + inviteLink().split('#')[1]);
  const { devices } = require('playwright');
  const m = await t.person('Bia', hash, devices['iPhone 13']); await until(m, () => S.members.size === 2);
  const shot = n => process.env.SHOTS && m.screenshot({ path: `${process.env.SHOTS}/${n}.png` });
  const fits = async () => assert.equal(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight), true, 'cabe na tela');
  await fits(); await shot('canais');
  await fakeShare(a); await until(m, () => $('#liveBadge').textContent === '1');
  await m.tap('#mobTabs [data-pane=stage]'); assert.equal(await m.locator('#shareBtn').isVisible(), false); await m.tap('#liveStrip [data-watch]');
  await until(m, () => { const v = document.querySelector('#tiles video'); return v && v.videoWidth > 0; });
  assert.ok(await m.evaluate(() => document.querySelector('#tiles .tile').offsetWidth) > 340); await fits(); await shot('telas');
  await a.fill('#chatInput', 'fala Bia'); await a.press('#chatInput', 'Enter'); await until(m, () => $('#chatBadge2').textContent === '1');
  await m.tap('#mobTabs [data-pane=chat]'); await m.fill('#chatInput', 'opa'); await m.press('#chatInput', 'Enter');
  await until(a, () => document.querySelectorAll('.msg').length === 2);
  await m.locator('.msg', { hasText: 'fala Bia' }).tap(); await fits(); await shot('chat');
  assert.equal(await m.locator('.msg.sel .acts').isVisible(), true);
  assert.deepEqual(t.errors, []);
});
