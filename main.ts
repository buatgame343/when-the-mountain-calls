// Entry builder for the make.fun bounty "When the Mountain Calls".
//
// Run with Node 22, standard library only:  node main.ts
//
// It copies this entry's game/ and screenshots/ into /output (or into
// the directory named by argv[2], for local checks) and writes
// dossier.json there using the official kit in vendor/makefun-game.ts,
// unmodified. The copy is sorted and byte-for-byte, so two runs over
// the same entry produce identical output.

import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const here = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(process.argv[2] ?? "/output");

// Caps from the bounty gate: 160 KiB of dossier text, at most four
// screenshots of at most 256 KiB each, and the shared game caps.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

function listFiles(root: string): string[] {
  const found: string[] = [];
  const walk = (dir: string): void => {
    for (const name of readdirSync(dir).sort()) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) {
        walk(full);
      } else {
        found.push(full);
      }
    }
  };
  walk(root);
  return found;
}

function copyTree(name: string): number {
  const source = join(here, name);
  if (!existsSync(source)) {
    throw new Error("missing " + name + "/ next to main.ts");
  }
  let copied = 0;
  for (const file of listFiles(source)) {
    const target = join(outDir, name, relative(source, file));
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(file, target);
    copied++;
  }
  return copied;
}

mkdirSync(outDir, { recursive: true });
const gameFiles = copyTree("game");
const shotFiles = copyTree("screenshots");

const dossier = buildDossier(outDir, CAPS);
writeFileSync(join(outDir, "dossier.json"), dossier);

console.log(
  "copied " + gameFiles + " game file(s) and " + shotFiles +
    " screenshot(s); dossier.json is " + dossier.length + " bytes in " + outDir
);
