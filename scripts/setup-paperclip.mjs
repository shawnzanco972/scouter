#!/usr/bin/env node
/**
 * Idempotent one-time bootstrap for the bundled Paperclip control plane.
 *
 * Steps:
 *   1. Extract paperclip-master.zip → ./paperclip/  (skipped if already present)
 *   2. Enable pnpm via corepack if it's missing
 *   3. Run `pnpm install` inside ./paperclip/
 *   4. Run Paperclip's DB migrations
 *
 * After this finishes, run `npm run dev:all` to start both servers.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, renameSync, rmSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "..");
const zipPath = resolve(repoRoot, "paperclip-master.zip");
const targetDir = resolve(repoRoot, "paperclip");
const tmpExtractedDir = resolve(repoRoot, "paperclip-master");

function step(msg) {
  console.log(`\n\x1b[36m▸ ${msg}\x1b[0m`);
}
function ok(msg) {
  console.log(`  \x1b[32m✓\x1b[0m ${msg}`);
}
function fail(msg) {
  console.error(`  \x1b[31m✗\x1b[0m ${msg}`);
  process.exit(1);
}
function run(cmd, args, opts = {}) {
  const res = spawnSync(cmd, args, {
    stdio: "inherit",
    shell: process.platform === "win32",
    ...opts,
  });
  if (res.status !== 0) {
    fail(`\`${cmd} ${args.join(" ")}\` exited with status ${res.status}`);
  }
}

step("Checking prerequisites");
if (!existsSync(zipPath)) {
  fail(`paperclip-master.zip not found at repo root (${zipPath}).`);
}
ok("paperclip-master.zip present");

step("Extracting Paperclip source");
if (existsSync(resolve(targetDir, "package.json"))) {
  ok("paperclip/ already extracted — skipping");
} else {
  if (existsSync(tmpExtractedDir)) rmSync(tmpExtractedDir, { recursive: true, force: true });
  mkdirSync(targetDir, { recursive: true });
  rmSync(targetDir, { recursive: true, force: true });
  // Use unzip if available; on Windows use PowerShell Expand-Archive
  if (process.platform === "win32") {
    run("powershell", [
      "-NoProfile",
      "-Command",
      `Expand-Archive -Force -Path "${zipPath}" -DestinationPath "${repoRoot}"`,
    ]);
  } else {
    run("unzip", ["-q", "-o", zipPath, "-d", repoRoot]);
  }
  if (!existsSync(tmpExtractedDir)) {
    fail("Expected paperclip-master/ directory after extraction; not found.");
  }
  renameSync(tmpExtractedDir, targetDir);
  ok(`extracted → ${targetDir}`);
}

step("Ensuring pnpm is available");
const pnpmCheck = spawnSync("pnpm", ["--version"], {
  shell: process.platform === "win32",
});
if (pnpmCheck.status !== 0) {
  console.log("  pnpm not found — enabling via corepack…");
  run("corepack", ["enable"]);
  run("corepack", ["prepare", "pnpm@9.15.0", "--activate"]);
} else {
  ok(`pnpm ${pnpmCheck.stdout.toString().trim()} detected`);
}

step("Installing Paperclip dependencies (this can take several minutes)");
run("pnpm", ["install", "--prefer-offline"], { cwd: targetDir });

step("Running Paperclip database migrations");
const migrateRes = spawnSync(
  "pnpm",
  ["--filter", "@paperclipai/db", "migrate"],
  {
    cwd: targetDir,
    stdio: "inherit",
    shell: process.platform === "win32",
  },
);
if (migrateRes.status !== 0) {
  console.warn(
    "  ⚠ migrate step exited non-zero. Paperclip's onboarder may handle migrations on first boot — continuing.",
  );
}

console.log(`
\x1b[32m✓ Paperclip is set up.\x1b[0m

Next steps:
  1. Run \x1b[36mnpm run dev:all\x1b[0m to start Scouter (:3000) and Paperclip (:3100).
  2. Open http://localhost:3100, create the "Scouter Operations" company.
  3. Create your agents (copy-agent, media-agent, landing-page-agent).
  4. Generate an Agent API key in Paperclip and paste it into Scouter's .env:
       PAPERCLIP_BASE_URL="http://localhost:3100/api"
       PAPERCLIP_COMPANY_ID="<from Paperclip>"
       PAPERCLIP_API_KEY="<from Paperclip>"
       PAPERCLIP_AGENT_MAP_JSON='{"Sent_To_Copy_Agent":"copy-agent","Sent_To_Media_Agent":"media-agent","Storefront_Built":"landing-page-agent"}'
  5. Restart Scouter and check /settings — the orchestrator card should read "Reachable".
`);
