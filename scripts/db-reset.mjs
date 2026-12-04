#!/usr/bin/env node
/**
 * Deletes the local PGlite data directory so the next start re-migrates and
 * re-seeds the demo data. Stop `npm run dev` first: PGlite is single-process.
 *
 * Safety (destructive path from CLI input): the target must resolve inside the
 * project root, be a direct child named `.data*`, and contain a `pglite`
 * folder (ownership evidence) or not exist at all.
 */
import { existsSync, realpathSync, rmSync } from "node:fs";
import path from "node:path";

const root = realpathSync(process.cwd());
const flag = process.argv.indexOf("--data-dir");
const requested = flag > -1 ? process.argv[flag + 1] : process.env.DATA_DIR || ".data";
const target = path.resolve(root, requested);

function refuse(reason) {
  console.error(`[db:reset] refusing to delete "${target}": ${reason}`);
  process.exit(1);
}

if (path.dirname(target) !== root) refuse("must be a direct child of the project root");
if (!path.basename(target).startsWith(".data")) refuse("directory name must start with .data");

if (!existsSync(target)) {
  console.log(`[db:reset] ${requested} does not exist — nothing to delete.`);
  process.exit(0);
}
const real = realpathSync(target);
if (path.dirname(real) !== root) refuse("resolves (symlink) outside the project root");
if (!existsSync(path.join(real, "pglite")) && !existsSync(path.join(real, "uploads"))) {
  refuse("does not look like an Ocean Pulse data directory (no pglite/ or uploads/)");
}

rmSync(real, { recursive: true, force: true });
console.log(`[db:reset] deleted ${requested}. The next start migrates and seeds demo data.`);
