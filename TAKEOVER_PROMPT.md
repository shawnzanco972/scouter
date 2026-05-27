# Copy-paste this into the new Claude session

Paste the block below as your first message to Claude on the new machine. Replace any `<…>` placeholders before sending.

---

```
You're taking over an in-progress project called Scouter — an agentic
product-discovery platform for e-commerce. Everything you need to know is
in HANDOFF.md at the repo root. Read these files first, in this order:

  1. HANDOFF.md          (start here — top-level summary, what works, what doesn't)
  2. README.md           (quickstart + dual-process layout)
  3. AGENTS.md           (this is Next.js 16, NOT what you were trained on —
                          consult node_modules/next/dist/docs/ before touching
                          Next internals)
  4. docs/project_overview.md, docs/data_schema.md, docs/agent_integration.md
                          (original product spec)
  5. prisma/schema.prisma (data model)
  6. src/app/dashboard/page.tsx and src/app/dashboard/actions.ts
                          (the heart of the app — most flows route through here)

Then bootstrap the project on this machine:

  1. npm install
  2. Create a .env file at the repo root with:
       DATABASE_URL="file:./dev.db"
       INGEST_API_KEY="dev-local-key-change-me"
       SCOUTER_BASE_URL="http://localhost:3000"

     IMPORTANT context on INGEST_API_KEY: this is NOT an external API key from
     any service. It's a string YOU pick to authenticate Scouter's own API
     against its own agents and webhook receivers. Just invent a random one
     (or keep "dev-local-key-change-me" for local dev — that's the existing
     placeholder and it's fine). Whatever value you set here is what scrapers
     and agent callbacks must send in their `x-api-key` header. There's
     nothing external to coordinate.

     PAPERCLIP_* env vars: skip these unless I explicitly ask you to set up
     orchestration. They only exist after Paperclip's onboarding flow
     generates them. Don't invent them.
  3. npx prisma migrate dev
  4. npx prisma generate
  5. npm run db:seed
  6. npm run dev   (or `npm run dev:all` if you've already run setup:paperclip)

Then run the 5-minute smoke test described at the bottom of HANDOFF.md. Report
back what you see. Don't make code changes yet — confirm the existing build
works on this machine first.

Heads-up on a known quirk: the prior machine's package.json may pin the dev
server to port 3001 (it had a local port conflict). On this machine, port 3000
is probably fine — change `next dev -p 3001` back to `next dev` in package.json
if you want the default port. Mention this in your first reply so I can
confirm which port to use.

For Paperclip: the source is committed as paperclip-master.zip at the repo
root. Don't unzip it manually. If I tell you to set up agent orchestration,
run `npm run setup:paperclip` — that's an idempotent script that extracts the
zip, installs pnpm via corepack if needed, runs `pnpm install` inside the
paperclip/ folder, and applies its DB migrations. After that, `npm run dev:all`
starts both Scouter and Paperclip together. If I haven't asked for Paperclip,
skip it — the dashboard works fine standalone and falls back to webhooks
configured in /settings.

For real external API keys (LLM providers, Firecrawl, image generators,
etc.): the operator may not have any of these yet — that's expected.
The platform works end-to-end with the example scripts in examples/ without
any external service. When real agents come online later, their keys go in
.env on a per-agent basis, or in Paperclip's secret store. Until then,
don't ask for external keys you don't need. The only required secret is
INGEST_API_KEY, which (as noted above) is just a string we pick.

Treat the .env file as the only place secrets live. Don't echo values into
chat, don't commit them, don't bake them into source files. .env is
gitignored — keep it that way.

Once the smoke test passes, ask me what to work on next. There's a plan file
on the original machine summarizing what was built and what was deferred,
but the canonical state-of-the-project doc is HANDOFF.md in this repo.
```

---

## Notes for the operator (Shawn → partner)

- **`INGEST_API_KEY` is self-chosen.** No external service issues it. The new Claude will set `dev-local-key-change-me` by default (which matches what's in the original machine's `.env`), and that's fine for local dev. Change it to anything you want later by editing `.env` and restarting `npm run dev` — agents/webhooks just need to use the same value in their `x-api-key` header.
- **No external API keys are needed to test the platform.** Everything in `examples/` runs against your own local Scouter — no LLM, no Firecrawl, no anything. Real agent integrations come later.
- If you didn't bring the `prisma/dev.db` file across, step 4 (`npm run db:seed`) reseeds 5 mock products. If you *did* bring `dev.db`, skip the seed step.
- If your new machine has Node < 20, install Node 20+ first (Paperclip requires it; Scouter just needs Next.js-compatible Node).
- The first `npm install` pulls ~600 MB of dev deps. The first `npm run setup:paperclip` (only if/when you want orchestration) adds another ~1 GB inside `paperclip/node_modules`. Plan disk accordingly.
