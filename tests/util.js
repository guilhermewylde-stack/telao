// Sobe o site e um servidor PeerJS locais e abre "pessoas" (perfis separados do navegador).
const http = require('http'), fs = require('fs'), path = require('path'), net = require('net');
const ROOT = path.join(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.mp4': 'video/mp4' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const freePort = () => new Promise(r => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });

// O app de verdade, só trocando os endereços externos pelos locais
function localIndex(peerPort) {
  return fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')
    .replace(/debug: 1,/, `debug: 0, host: '127.0.0.1', port: ${peerPort}, path: '/', secure: false,`)
    .replace(/iceServers: \[.*?\] \}/s, 'iceServers: [] }')
    .replace(/TURN_CREDENTIALS_URL: '[^']*'/, "TURN_CREDENTIALS_URL: ''")
    .replace(/TURN_API: '[^']*'/, "TURN_API: ''")
    .replace(/<link[^>]*fonts\.g[^>]*>/g, '');
}

async function setup(opts = {}) {
  const { chromium } = require('playwright');
  const [peerPort, webPort] = [await freePort(), await freePort()];
  require('peer').PeerServer({ port: peerPort, path: '/', host: '127.0.0.1' });
  const overrides = {};   // caminho -> texto (para simular uma versão nova, por exemplo)
  const web = http.createServer((q, r) => {
    let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
    if (p in overrides) { r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'text/plain' }); return r.end(overrides[p]); }
    if (p === '/index.html') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(localIndex(peerPort)); }
    fs.readFile(path.join(ROOT, p), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(d); });
  }).listen(webPort, '127.0.0.1');
  const url = `http://127.0.0.1:${webPort}/`;
  const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required', '--disable-features=WebRtcHideLocalIpsWithMdns'] });
  const errors = [];

  async function person(name, hash = '', ctxOpts = {}) {
    const ctx = await browser.newContext(ctxOpts);
    await ctx.addInitScript(n => { if (!localStorage['telao-name']) localStorage['telao-name'] = n; sessionStorage['telao-splash'] = '1'; }, name);
    const page = await ctx.newPage();
    page.dialogs = [];
    page.answer = true;   // resposta para confirm()
    page.on('dialog', d => { page.dialogs.push(d.message()); page.answer ? d.accept() : d.dismiss(); });
    page.on('pageerror', e => errors.push(name + ': ' + e.message));
    await page.goto(url + hash);
    if (hash.includes('s=')) await page.click('#acceptInvite');
    return page;
  }
  // Cria um servidor com a primeira pessoa e chama as outras pelo convite
  async function group(...names) {
    const [first, ...rest] = names;
    const a = await person(first);
    await a.waitForSelector('#createSrv'); await a.fill('#newSrvName', 'Teste'); await a.click('#createSrv');
    await until(a, () => S.regConn && S.regConn.open);
    const hash = await a.evaluate(() => '#' + inviteLink().split('#')[1]);
    const others = []; for (const n of rest) others.push(await person(n, hash));
    const all = [a, ...others];
    for (const p of all) await until(p, n => S.members.size === n, names.length);
    return all;
  }
  async function stop() { await browser.close(); web.close(); }
  return { person, group, stop, url, overrides, errors, browser };
}
const until = (page, fn, arg, timeout = 30000) => page.waitForFunction(fn, arg, { timeout, polling: 200 });
// Transmissão falsa (canvas animado), sem depender do seletor de tela
const fakeShare = page => page.evaluate(() => {
  const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const x = c.getContext('2d'); let i = 0;
  setInterval(() => { x.fillStyle = `hsl(${i++ % 360} 80% 50%)`; x.fillRect(0, 0, 1280, 720); }, 33);
  navigator.mediaDevices.getDisplayMedia = async () => c.captureStream(30);
  S.game.name = 'Minecraft';
  return startShare();
});
module.exports = { setup, until, sleep, fakeShare, ROOT };
