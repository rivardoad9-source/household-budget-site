// Copper Jar — a household budget site, handed in for make.fun's best-household-budget-site bounty.
// Node 22, standard library only. The site is app/ (static ES modules + one stylesheet, no build step, no network).
// This program copies app/ and screenshots/ to the output folder and writes dossier.json with the kit's library.
//
// Local run:  MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Refuse early, with a plain message, what the gate would refuse later: 3 or 4 JPEG/PNG screenshots of at most
// 256 KiB each, and an app/index.html to open.
const shots = existsSync(join(here, 'screenshots'))
  ? readdirSync(join(here, 'screenshots')).filter((f) => /^[A-Za-z0-9][\w.-]*\.(png|jpe?g)$/i.test(f))
  : [];
if (shots.length < 3 || shots.length > 4) throw new Error(`screenshots/ needs 3 or 4 images, found ${shots.length}`);
for (const f of shots) {
  const size = statSync(join(here, 'screenshots', f)).size;
  if (size > 262144) throw new Error(`screenshots/${f} is ${size} bytes, over 256 KiB`);
}
if (!existsSync(join(here, 'app', 'index.html'))) throw new Error('app/index.html is missing');

mkdirSync(out, { recursive: true });
cpSync(join(here, 'app'), join(out, 'app'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
  }),
);
