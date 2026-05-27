import { getPaperclipConfig, getAgentMap, ping } from "@/lib/paperclip";
import { prisma } from "@/lib/db";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { WebhookList } from "@/components/webhook-list";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const cfg = getPaperclipConfig();
  const map = getAgentMap();
  const probe = cfg ? await ping() : null;
  const webhooks = await prisma.webhook.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <div className="mx-auto w-full max-w-3xl flex-1 px-6 py-8 space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Agent dispatch options. Scouter prefers Paperclip; if no agent is mapped, it falls
          back to webhooks.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            Paperclip orchestrator
            <StatusPill probe={probe} cfg={cfg} />
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          {cfg ? (
            <>
              <Row label="Base URL" value={cfg.baseUrl} />
              <Row label="Company ID" value={cfg.companyId} />
              <Row label="API key" value={`••••${cfg.apiKey.slice(-4)}`} />
              {probe?.ok && (
                <Row label="Company name" value={probe.data.name ?? "(unnamed)"} />
              )}
              {probe && !probe.ok && (
                <Row
                  label="Error"
                  value={probe.message ?? probe.reason}
                  className="text-red-700"
                />
              )}
              <div className="pt-2">
                <a href="http://localhost:3100" target="_blank" rel="noopener noreferrer">
                  <Button size="sm" variant="outline">
                    Open Paperclip UI →
                  </Button>
                </a>
              </div>
            </>
          ) : (
            <p className="text-muted-foreground">
              Not configured. Run <code>npm run setup:paperclip</code> then{" "}
              <code>npm run dev:all</code>, create a company, and add{" "}
              <code>PAPERCLIP_BASE_URL</code>, <code>PAPERCLIP_API_KEY</code>, and{" "}
              <code>PAPERCLIP_COMPANY_ID</code> to <code>.env</code>.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Agent handoff map</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {Object.keys(map).length === 0 ? (
            <p className="text-muted-foreground">
              Set <code>PAPERCLIP_AGENT_MAP_JSON</code> in <code>.env</code> to map handoff
              statuses to Paperclip agent shortnames.
            </p>
          ) : (
            <ul className="space-y-1">
              {Object.entries(map).map(([status, agent]) => (
                <li key={status} className="flex justify-between border-b py-1">
                  <code className="text-xs">{status}</code>
                  <code className="text-xs">→ {agent}</code>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Outbound webhooks (fallback)</CardTitle>
        </CardHeader>
        <CardContent>
          <WebhookList webhooks={webhooks} />
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground">
        ← <a href="/dashboard" className="underline">Back to dashboard</a>
      </p>
    </div>
  );
}

function Row({
  label,
  value,
  className,
}: {
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span className={`font-mono text-xs ${className ?? ""}`}>{value}</span>
    </div>
  );
}

function StatusPill({
  probe,
  cfg,
}: {
  probe: Awaited<ReturnType<typeof ping>> | null;
  cfg: ReturnType<typeof getPaperclipConfig>;
}) {
  if (!cfg)
    return (
      <span className="rounded-full bg-zinc-200 px-2 py-0.5 text-xs text-zinc-700">
        Not configured
      </span>
    );
  if (probe?.ok)
    return (
      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs text-emerald-800">
        Reachable
      </span>
    );
  return (
    <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs text-red-800">
      Unreachable
    </span>
  );
}
