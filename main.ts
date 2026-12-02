// Sunpatch Garden — the hand-in program (Node 22, standard library only).
// It copies game/ and screenshots/ from beside this file to /output and
// writes /output/dossier.json, the summary the judge reads, with the
// vendored make.fun library.
//
// Serve the game locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import {
  closeSync, cpSync, existsSync, lstatSync, mkdirSync, openSync, readSync,
  readdirSync, rmSync, writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import {
  DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError,
} from './vendor/makefun-game.ts';

// The scorer's own caps: only text_max_bytes shapes the bytes; the others
// refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB; more than 993 files in game/ or 48 MiB of game files, in
// all, or a path under game/ over 1000 bytes).
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const here = fileURLToPath(new URL('.', import.meta.url));

function outDir() {
  return process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
}

// Empty the output directory's entries without removing the directory
// itself, so a re-run never mixes an old hand-in with the new one.
function clearEntries(dir) {
  mkdirSync(dir, { recursive: true });
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

function copyEntry() {
  const out = outDir();
  clearEntries(out);
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  }
  return out;
}

// Every refusal buildDossier would make, one line each, so a local run
// names the problem instead of failing silently on the first one.
function refusalLines(out) {
  const found = [];
  const maxShots = Math.min(CAPS.screenshots.max, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(CAPS.screenshots.max_bytes, DOSSIER_MAX_BYTES);
  const indexPath = join(out, 'game', 'index.html');
  if (!existsSync(indexPath)) {
    found.push('dossier: game/index.html is missing (the page a browser opens, at game/\'s root)');
  }
  const shotsDir = join(out, 'screenshots');
  if (!existsSync(shotsDir)) {
    found.push('dossier: screenshots/ is missing or not a directory');
  } else {
    const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort();
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image');
    if (shots.length > maxShots) {
      found.push(`dossier cap: screenshots/ has ${shots.length} files (max ${maxShots})`);
    }
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const path = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        found.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      }
      if (lstatSync(path).size > maxShotBytes) {
        found.push(`dossier cap: screenshots/${name} is ${lstatSync(path).size} bytes (max ${maxShotBytes})`);
      }
      const head = Buffer.alloc(8);
      const fd = openSync(path, 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      if (!head.equals(png) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
      }
    }
  }
  return found;
}

const out = copyEntry();
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, CAPS));
  console.log(`Sunpatch Garden handed in: ${out}/dossier.json`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  const lines = refusalLines(out);
  if (lines.length > 0) {
    console.error(`main.ts: no dossier.json written: buildDossier refuses this entry (${lines.length} reason${lines.length === 1 ? '' : 's'}):`);
    for (const line of lines) console.error(`  ${line}`);
  }
  console.error(`(buildDossier stopped at the first it met: ${err.message})`);
  process.exitCode = 1;
}
