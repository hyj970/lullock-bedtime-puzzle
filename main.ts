// Lullock hand-in: copy game/ and screenshots/ into the output directory and
// write /output/dossier.json with buildDossier from vendor/makefun-game.ts.
//
// Runs on Node 22 as TypeScript as-is, standard library only. Outside the
// grader, MAKEFUN_OUTPUT_DIR stands in for /output.

import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

// Caps from this bounty's gate: the dossier text cap, the screenshot caps and
// the game/ caps, exactly as the gate holds the entry to them.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
} as const;

// The repository root is the directory beside this file.
const REPO_ROOT = dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

// PNG starts with its 8-byte signature; JPEG starts with FF D8 FF.
function screenshotKind(full: string): 'png' | 'jpeg' | 'other' {
  const head = readFileSync(full).subarray(0, 8);
  if (
    head.length >= 8 &&
    head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47 &&
    head[4] === 0x0d && head[5] === 0x0a && head[6] === 0x1a && head[7] === 0x0a
  ) {
    return 'png';
  }
  if (head.length >= 3 && head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) {
    return 'jpeg';
  }
  return 'other';
}

// Report every refusal the input shows, so a failed hand-in says what is wrong.
function refusals(): string[] {
  const found: string[] = [];
  const gameDir = join(REPO_ROOT, 'game');
  const shotsDir = join(REPO_ROOT, 'screenshots');
  if (!existsSync(gameDir)) {
    found.push('missing game/ directory');
    return found;
  }
  const indexHtml = join(gameDir, 'index.html');
  if (!existsSync(indexHtml) || !statSync(indexHtml).isFile()) {
    found.push('missing game/index.html');
  }
  // Walk game/ once: count entries, sum bytes, check each path's UTF-8 length.
  let entries = 0;
  let bytes = 0;
  const walk = (dir: string): void => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      const rel = full.slice(gameDir.length + 1);
      entries += 1;
      if (Buffer.byteLength(rel, 'utf8') > CAPS.game_path_max_bytes) {
        found.push(`game path over cap (${CAPS.game_path_max_bytes} bytes): ${rel}`);
      }
      const st = statSync(full);
      if (st.isDirectory()) {
        walk(full);
      } else if (st.isFile()) {
        bytes += st.size;
      }
    }
  };
  walk(gameDir);
  if (entries > CAPS.game_max_files) {
    found.push(`game/ holds ${entries} entries, over the ${CAPS.game_max_files} cap`);
  }
  if (bytes > CAPS.game_max_bytes) {
    found.push(`game/ totals ${bytes} bytes, over the ${CAPS.game_max_bytes} cap`);
  }
  if (!existsSync(shotsDir)) {
    found.push('missing screenshots/ directory');
    return found;
  }
  const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.'));
  if (shots.length < 3 || shots.length > CAPS.screenshots.max) {
    found.push(`screenshots/ holds ${shots.length} images, need 3 to ${CAPS.screenshots.max}`);
  }
  for (const name of shots) {
    const full = join(shotsDir, name);
    const st = statSync(full);
    if (!st.isFile()) {
      found.push(`screenshot is not a regular file: ${name}`);
      continue;
    }
    if (
      !/^[A-Za-z0-9._-]+$/.test(name) ||
      name.length < 1 ||
      name.length > 128 ||
      name.startsWith('.') ||
      name.startsWith('-')
    ) {
      found.push(`bad screenshot name: ${name}`);
    }
    if (st.size > CAPS.screenshots.max_bytes) {
      found.push(`screenshot over the ${CAPS.screenshots.max_bytes} byte cap: ${name} (${st.size} bytes)`);
    }
    const kind = screenshotKind(full);
    if (kind === 'other') {
      found.push(`screenshot is neither PNG nor JPEG: ${name}`);
    }
  }
  return found;
}

function main(): void {
  mkdirSync(OUTPUT_DIR, { recursive: true });
  // A stale dossier from an earlier run must never survive a refused build.
  const dossierPath = join(OUTPUT_DIR, 'dossier.json');
  if (existsSync(dossierPath)) rmSync(dossierPath);
  cpSync(join(REPO_ROOT, 'game'), join(OUTPUT_DIR, 'game'), { recursive: true });
  cpSync(join(REPO_ROOT, 'screenshots'), join(OUTPUT_DIR, 'screenshots'), { recursive: true });
  let dossier: Uint8Array;
  try {
    dossier = buildDossier(OUTPUT_DIR, CAPS);
  } catch (err) {
    if (err instanceof DossierError) {
      for (const refusal of refusals()) console.error(`refusal: ${refusal}`);
      // Also surface the library's own wording, in case it names more.
      console.error(`buildDossier refused: ${err.message}`);
      process.exit(1);
    }
    throw err;
  }
  writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossier);
  console.log(`wrote ${join(OUTPUT_DIR, 'dossier.json')} (${dossier.length} bytes)`);
}

main();
