import { listIssuesForProduct, getIssueActivity, getPaperclipConfig } from "@/lib/paperclip";

export async function AgentActivity({ productId }: { productId: string }) {
  if (!getPaperclipConfig()) {
    return (
      <p className="text-xs text-muted-foreground">
        Paperclip not configured. Set <code>PAPERCLIP_BASE_URL</code>,{" "}
        <code>PAPERCLIP_API_KEY</code>, and <code>PAPERCLIP_COMPANY_ID</code> in{" "}
        <code>.env</code> to surface agent activity here.
      </p>
    );
  }

  const issues = await listIssuesForProduct(productId);
  if (!issues.ok) {
    return (
      <p className="text-xs text-red-700">
        Paperclip unreachable: {issues.message ?? issues.reason}
      </p>
    );
  }
  if (issues.data.length === 0) {
    return (
      <p className="text-xs text-muted-foreground">
        No agent activity yet. Use the row dropdown to dispatch this product to an agent.
      </p>
    );
  }

  const enriched = await Promise.all(
    issues.data.map(async (issue) => {
      const act = await getIssueActivity(issue.id);
      return { issue, events: act.ok ? act.data : [] };
    }),
  );

  return (
    <ul className="space-y-3">
      {enriched.map(({ issue, events }) => (
        <li key={issue.id} className="rounded-md border bg-card p-3">
          <div className="flex items-center justify-between">
            <div className="text-sm font-medium">{issue.title}</div>
            <span className="rounded bg-zinc-100 px-2 py-0.5 text-xs">
              {issue.status}
            </span>
          </div>
          {events.length > 0 && (
            <ul className="mt-2 space-y-1 border-l border-zinc-200 pl-3 text-xs text-muted-foreground">
              {events.slice(0, 8).map((e) => (
                <li key={e.id}>
                  <span className="text-zinc-500">
                    {new Date(e.createdAt).toLocaleString()}
                  </span>{" "}
                  · <span className="font-medium">{e.type}</span>
                  {e.message && <> — {e.message}</>}
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ul>
  );
}
