// Harbor Derby — hand-in program (Node 22, standard library only).
//
// The entry is plain static files: game/ is the playable soccer game and
// screenshots/ holds its renders. This program copies both into the output
// directory and writes /output/dossier.json with the kit's vendored library,
// which is the summary the judge reads. Run it locally as:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output. The program
// is deterministic: two runs over the same repository write byte-identical
// output, because it only copies files and derives the dossier from them.

import { existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { copyFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DossierError,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the scorer enforces: the dossier text is capped at 160 KiB, at
// most 4 screenshots of at most 256 KiB each, game/ at most 993 entries and
// 48 MiB, and no path under game/ longer than 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(from: string, to: string): number {
  mkdirSync(to, { recursive: true });
  let copied = 0;
  for (const entry of readdirSync(from, { withFileTypes: true })) {
    const src = join(from, entry.name);
    const dst = join(to, entry.name);
    if (entry.isDirectory()) {
      copied += copyTree(src, dst);
    } else if (entry.isFile()) {
      copyFileSync(src, dst);
      copied += 1;
    } else {
      throw new Error(`refusing to copy non-file ${src}`);
    }
  }
  return copied;
}

function main(): void {
  const gameSrc = join(repoRoot, 'game');
  const shotsSrc = join(repoRoot, 'screenshots');
  if (!existsSync(gameSrc) || !statSync(gameSrc).isDirectory()) {
    throw new Error('game/ is missing: the repository must hold the game');
  }
  if (!existsSync(shotsSrc) || !statSync(shotsSrc).isDirectory()) {
    throw new Error('screenshots/ is missing: the repository must hold them');
  }
  mkdirSync(outDir, { recursive: true });
  const gameFiles = copyTree(gameSrc, join(outDir, 'game'));
  const shotFiles = copyTree(shotsSrc, join(outDir, 'screenshots'));

  let dossier: Uint8Array;
  try {
    dossier = buildDossier(outDir, caps);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: dossier refused: ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(
    `main.ts: handed in ${gameFiles} game files and ${shotFiles} screenshots; ` +
      `dossier.json is ${dossier.length} bytes.`,
  );
}

main();
