/**
 * Thin client for the Paperclip orchestration platform (paperclip.ing).
 * Docs: docs/api/overview.md inside paperclip-master.zip.
 *
 * If PAPERCLIP_BASE_URL / PAPERCLIP_API_KEY / PAPERCLIP_COMPANY_ID are not set,
 * every call returns { ok: false, reason: 'not_configured' } so the UI can
 * degrade gracefully instead of crashing.
 */

export type PaperclipResult<T> =
  | { ok: true; data: T }
  | { ok: false; reason: "not_configured" | "unreachable" | "error"; message?: string };

export type PaperclipIssue = {
  id: string;
  title: string;
  status: string;
  priority?: string;
  assigneeAgentId?: string;
  createdAt?: string;
  updatedAt?: string;
  description?: string;
  labels?: string[];
};

export type PaperclipActivityEvent = {
  id: string;
  type: string;
  message?: string;
  createdAt: string;
  actor?: string;
};

type PaperclipConfig = {
  baseUrl: string;
  apiKey: string;
  companyId: string;
};

export function getPaperclipConfig(): PaperclipConfig | null {
  const baseUrl = process.env.PAPERCLIP_BASE_URL;
  const apiKey = process.env.PAPERCLIP_API_KEY;
  const companyId = process.env.PAPERCLIP_COMPANY_ID;
  if (!baseUrl || !apiKey || !companyId) return null;
  return { baseUrl: baseUrl.replace(/\/$/, ""), apiKey, companyId };
}

export function getAgentMap(): Record<string, string> {
  try {
    return JSON.parse(process.env.PAPERCLIP_AGENT_MAP_JSON ?? "{}");
  } catch {
    return {};
  }
}

async function call<T>(
  path: string,
  init: RequestInit & { revalidate?: number } = {},
): Promise<PaperclipResult<T>> {
  const cfg = getPaperclipConfig();
  if (!cfg) return { ok: false, reason: "not_configured" };

  const { revalidate, ...rest } = init;
  try {
    const res = await fetch(`${cfg.baseUrl}${path}`, {
      ...rest,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cfg.apiKey}`,
        ...(rest.headers ?? {}),
      },
      next: revalidate !== undefined ? { revalidate } : undefined,
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      return { ok: false, reason: "error", message: `${res.status}: ${text || res.statusText}` };
    }
    return { ok: true, data: (await res.json()) as T };
  } catch (e) {
    return {
      ok: false,
      reason: "unreachable",
      message: e instanceof Error ? e.message : String(e),
    };
  }
}

export async function ping(): Promise<PaperclipResult<{ name: string }>> {
  const cfg = getPaperclipConfig();
  if (!cfg) return { ok: false, reason: "not_configured" };
  return call<{ name: string }>(`/companies/${cfg.companyId}`);
}

export async function createIssue(input: {
  title: string;
  description: string;
  assigneeAgentShortname: string;
  externalRef: string;
}): Promise<PaperclipResult<PaperclipIssue>> {
  const cfg = getPaperclipConfig();
  if (!cfg) return { ok: false, reason: "not_configured" };
  return call<PaperclipIssue>(`/companies/${cfg.companyId}/issues`, {
    method: "POST",
    body: JSON.stringify({
      title: input.title,
      description: input.description,
      status: "todo",
      priority: "medium",
      assigneeAgentId: input.assigneeAgentShortname,
      labels: [`scouter:${input.externalRef}`],
    }),
  });
}

export async function listIssuesForProduct(
  productId: string,
): Promise<PaperclipResult<PaperclipIssue[]>> {
  const cfg = getPaperclipConfig();
  if (!cfg) return { ok: false, reason: "not_configured" };
  const res = await call<{ issues?: PaperclipIssue[] } | PaperclipIssue[]>(
    `/companies/${cfg.companyId}/issues?label=${encodeURIComponent(`scouter:${productId}`)}`,
    { revalidate: 15 },
  );
  if (!res.ok) return res;
  const issues = Array.isArray(res.data) ? res.data : res.data.issues ?? [];
  return { ok: true, data: issues };
}

export async function getIssueActivity(
  issueId: string,
): Promise<PaperclipResult<PaperclipActivityEvent[]>> {
  const res = await call<{ events?: PaperclipActivityEvent[] } | PaperclipActivityEvent[]>(
    `/issues/${issueId}/activity`,
    { revalidate: 15 },
  );
  if (!res.ok) return res;
  const events = Array.isArray(res.data) ? res.data : res.data.events ?? [];
  return { ok: true, data: events };
}
