// Fotos do mascote num Edge/Chrome sem janela (Node 22+, sem dependências).
//   node ferramentas/foto.mjs pose lie-top saida.png          foto parada de uma pose
//   node ferramentas/foto.mjs rever gravacao.json saida.png   12 quadros de uma gravação
//   node ferramentas/foto.mjs testar saida.json               move o mouse, aperta G e guarda o arquivo
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = resolve(fileURLToPath(new URL('..', import.meta.url)));
const NAVEGADOR = [
  process.env.NAVEGADOR,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
].find((p) => p && existsSync(p));
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

const [modo, entrada, saida] = process.argv.slice(2);

const servidor = createServer((req, res) => {
  const arquivo = join(RAIZ, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!arquivo.startsWith(RAIZ + sep) || !existsSync(arquivo)) { res.writeHead(404).end(); return; }
  const tipo = { '.js': 'text/javascript', '.html': 'text/html', '.png': 'image/png' }[extname(arquivo)];
  res.writeHead(200, { 'content-type': `${tipo || 'text/plain'}; charset=utf-8` }).end(readFileSync(arquivo));
});
await new Promise((r) => servidor.listen(0, '127.0.0.1', r));

const perfil = mkdtempSync(join(tmpdir(), 'catsnake-'));
const navegador = spawn(NAVEGADOR, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`, 'about:blank']);
const porta = await new Promise((r) => navegador.stderr.on('data', (d) => {
  const m = String(d).match(/ws:\/\/127\.0\.0\.1:(\d+)\//);
  if (m) r(m[1]);
}));
const abas = await (await fetch(`http://127.0.0.1:${porta}/json/list`)).json();
const ws = new WebSocket(abas.find((a) => a.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => { ws.onopen = r; });
let id = 0;
const pendentes = new Map();
ws.onmessage = ({ data }) => { const m = JSON.parse(data); pendentes.get(m.id)?.(m); };
const cdp = (method, params = {}) => new Promise((ok, erro) => {
  pendentes.set(++id, (m) => (m.error ? erro(new Error(m.error.message)) : ok(m.result)));
  ws.send(JSON.stringify({ id, method, params }));
});
const js = async (expression) => {
  const r = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description);
  return r.result.value;
};

await cdp('Emulation.setDeviceMetricsOverride', { width: 1000, height: 700, deviceScaleFactor: 1, mobile: false });
await cdp('Page.navigate', { url: `http://127.0.0.1:${servidor.address().port}/index.html` });
await espera(1500);

async function foto(arquivo, largura, altura) {
  const r = await cdp('Page.captureScreenshot', {
    captureBeyondViewport: true,
    clip: { x: 0, y: 0, width: largura, height: altura, scale: 1 },
  });
  writeFileSync(arquivo, Buffer.from(r.data, 'base64'));
}

if (modo === 'pose') {
  await js(`document.body.innerHTML = '<cat-snake static pose="${entrada}" style="width:1000px"></cat-snake>';
            document.body.style.display = 'block'; document.body.style.minHeight = '0'; null`);
  await espera(200);
  const altura = await js(`Math.ceil(document.querySelector('cat-snake').getBoundingClientRect().height)`);
  await foto(saida, 1000, altura);
} else if (modo === 'rever') {
  const { quadros } = JSON.parse(readFileSync(entrada, 'utf8'));
  const n = Math.min(12, quadros.length);
  const escolhidos = Array.from({ length: n }, (_, i) => quadros[Math.round(i * (quadros.length - 1) / Math.max(1, n - 1))]);
  await js(`{
    document.body.innerHTML = '';
    document.body.style.cssText = 'display:grid;grid-template-columns:repeat(3,400px);margin:0;min-height:0';
    for (const q of ${JSON.stringify(escolhidos)}) {
      const caixa = document.createElement('div');
      caixa.style.cssText = 'border:1px solid #ccc;padding:30px 10px;position:relative;font:12px monospace';
      caixa.innerHTML = '<cat-snake static style="width:380px"></cat-snake>';
      const g = caixa.firstChild;
      g.setAttribute('pose', q.pose); g.setAttribute('facing', q.facing);
      document.body.append(caixa);
      g.snake.pts = q.pontos; g.snake.draw(); g.snake.head.setAttribute('transform', q.cabeca);
      if (q.mouseSvg) g.root.insertAdjacentHTML('beforeend', '<circle r="5" fill="#06f" cx="' + q.mouseSvg[0] + '" cy="' + q.mouseSvg[1] + '"/>');
      caixa.insertAdjacentHTML('afterbegin', '<b style="position:absolute;top:4px;left:6px">' + (q.t - ${quadros[0].t}) + ' ms</b>');
    }
  }`);
  await espera(200);
  await foto(saida, 1206, await js('document.body.scrollHeight'));
} else if (modo === 'testar') {
  await js(`window.__salvo = null;
    HTMLAnchorElement.prototype.click = function () { fetch(this.href).then((r) => r.text()).then((x) => { window.__salvo = x; }); }; null`);
  for (let i = 0; i < 60; i++) {
    await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 100 + i * 14, y: 300 });
    await espera(50);
  }
  await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'g', text: 'g' });
  await espera(500);
  writeFileSync(entrada, await js('window.__salvo'));
}

ws.close();
navegador.kill();
servidor.close();
