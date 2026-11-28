// Takes the screenshots listed in shots.json: serves app/ with serve.ts, starts headless Edge (or Chrome) with a
// fresh profile so the sample household loads, sets each view's exact viewport through the DevTools protocol
// (a phone view is emulated as a mobile screen, since a headless window cannot be narrower than ~500 px), and
// saves a PNG; tools/to-jpeg.py then writes each as a JPEG under 256 KiB into screenshots/.
// Usage: node tools/shoot.mjs [path-to-browser.exe]
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const browserExe = process.argv[2] || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const port = 8191;
const debugPort = 9333;
const shots = JSON.parse(readFileSync(join(root, 'shots.json'), 'utf8'));
const raw = mkdtempSync(join(tmpdir(), 'copperjar-shots-'));
const profile = mkdtempSync(join(tmpdir(), 'copperjar-profile-'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const server = spawn(process.execPath, [join(root, 'serve.ts'), '--port', String(port)], { stdio: 'ignore' });
const browser = spawn(browserExe, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', `--user-data-dir=${profile}`,
  `--remote-debugging-port=${debugPort}`, 'about:blank',
], { stdio: 'ignore' });

// A minimal DevTools client: one WebSocket to the page target, numbered commands, awaited replies.
async function connect() {
  for (let i = 0; i < 50; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json();
      const page = list.find((t) => t.type === 'page');
      if (page) {
        const ws = new WebSocket(page.webSocketDebuggerUrl);
        await new Promise((ok, fail) => ((ws.onopen = ok), (ws.onerror = fail)));
        let id = 0;
        const waiting = new Map();
        ws.onmessage = (m) => {
          const msg = JSON.parse(m.data);
          if (msg.id && waiting.has(msg.id)) waiting.get(msg.id)(msg.result), waiting.delete(msg.id);
        };
        return (method, params = {}) =>
          new Promise((ok) => {
            waiting.set(++id, ok);
            ws.send(JSON.stringify({ id, method, params }));
          });
      }
    } catch {}
    await sleep(200);
  }
  throw new Error('browser did not start');
}

try {
  const send = await connect();
  await send('Page.enable');
  for (const s of shots) {
    const { width, height } = s.viewport;
    const mobile = width < 600;
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile, screenWidth: width, screenHeight: height });
    await send('Emulation.setTouchEmulationEnabled', { enabled: mobile });
    await send('Page.navigate', { url: `http://127.0.0.1:${port}/${s.path}` });
    await sleep(500);
    await send('Page.reload', { ignoreCache: true });
    await sleep(1800);
    const { data } = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width, height, scale: 1 } });
    writeFileSync(join(raw, s.file.replace(/\.\w+$/, '.png')), Buffer.from(data, 'base64'));
    console.log(s.file, `${width}x${height}`, mobile ? 'mobile' : 'desktop');
  }
  mkdirSync(join(root, 'screenshots'), { recursive: true });
  const conv = spawnSync('python', [join(root, 'tools', 'to-jpeg.py'), raw, join(root, 'screenshots')], { encoding: 'utf8' });
  console.log(conv.stdout, conv.stderr);
} finally {
  browser.kill();
  server.kill();
  await sleep(500);
  rmSync(profile, { recursive: true, force: true });
}
