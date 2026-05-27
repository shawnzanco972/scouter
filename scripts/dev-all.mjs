#!/usr/bin/env node
/**
 * Run Scouter (Next.js) and the bundled Paperclip control plane together.
 *
 * - Scouter on :3000  (next dev)
 * - Paperclip on :3100 (pnpm dev inside ./paperclip/)
 *
 * stdout/stderr from both are prefixed and color-coded.
 */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "..");
const paperclipDir = resolve(repoRoot, "paperclip");

const COLORS = {
  scouter: "\x1b[36m", // cyan
  paperclip: "\x1b[35m", // magenta
  reset: "\x1b[0m",
};

function prefix(name, color, line) {
  return `${color}[${name}]${COLORS.reset} ${line}`;
}

function pipe(name, color, stream) {
  let buffer = "";
  stream.on("data", (chunk) => {
    buffer += chunk.toString();
    let idx;
    while ((idx = buffer.indexOf("\n")) !== -1) {
      const line = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 1);
      if (line.trim()) console.log(prefix(name, color, line));
    }
  });
  stream.on("end", () => {
    if (buffer.trim()) console.log(prefix(name, color, buffer));
  });
}

function startChild(name, color, cmd, args, cwd) {
  const child = spawn(cmd, args, {
    cwd,
    env: process.env,
    shell: process.platform === "win32",
  });
  pipe(name, color, child.stdout);
  pipe(name, color, child.stderr);
  child.on("exit", (code) => {
    console.log(prefix(name, color, `exited with code ${code}`));
    // If one process dies, kill the other for a clean shutdown.
    process.exit(code ?? 1);
  });
  return child;
}

const scouter = startChild(
  "scouter",
  COLORS.scouter,
  "npm",
  ["run", "dev"],
  repoRoot,
);

let paperclip = null;
if (existsSync(resolve(paperclipDir, "package.json"))) {
  paperclip = startChild(
    "paperclip",
    COLORS.paperclip,
    "pnpm",
    ["dev"],
    paperclipDir,
  );
} else {
  console.log(
    prefix(
      "paperclip",
      COLORS.paperclip,
      "not set up — run `npm run setup:paperclip` to bundle it. Scouter will run alone.",
    ),
  );
}

function shutdown() {
  console.log("\nShutting down…");
  scouter.kill("SIGINT");
  if (paperclip) paperclip.kill("SIGINT");
  setTimeout(() => process.exit(0), 1000);
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
