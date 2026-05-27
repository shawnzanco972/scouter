import { prisma } from "@/lib/db";

export type WebhookDispatchResult =
  | { ok: true; webhookId: string }
  | { ok: false; reason: "no_webhook" | "error"; message?: string };

export async function dispatchWebhook(
  handoffStatus: string,
  product: Record<string, unknown>,
): Promise<WebhookDispatchResult> {
  const webhook = await prisma.webhook.findFirst({
    where: { handoffStatus, enabled: true },
    orderBy: { createdAt: "desc" },
  });
  if (!webhook) return { ok: false, reason: "no_webhook" };

  let extraHeaders: Record<string, string> = {};
  try {
    extraHeaders = JSON.parse(webhook.headersJson);
  } catch {
    extraHeaders = {};
  }

  const writebackBase =
    process.env.SCOUTER_BASE_URL ?? "http://localhost:3000";
  const apiKey = process.env.INGEST_API_KEY ?? "";

  try {
    const res = await fetch(webhook.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...extraHeaders,
      },
      body: JSON.stringify({
        event: handoffStatus,
        product,
        writeback: {
          productUrl: `${writebackBase}/api/products/${product.id}`,
          artifactsUrl: `${writebackBase}/api/products/${product.id}/artifacts`,
          // Receivers should send `x-api-key: <apiKey>` on writebacks.
          apiKey,
        },
        scouterUrl: writebackBase,
        timestamp: new Date().toISOString(),
      }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      return { ok: false, reason: "error", message: `${res.status}: ${body || res.statusText}` };
    }
    return { ok: true, webhookId: webhook.id };
  } catch (e) {
    return {
      ok: false,
      reason: "error",
      message: e instanceof Error ? e.message : String(e),
    };
  }
}
