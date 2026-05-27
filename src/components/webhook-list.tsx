"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createWebhook, toggleWebhook, deleteWebhook } from "@/app/settings/actions";

const HANDOFFS = ["Sent_To_Copy_Agent", "Sent_To_Media_Agent", "Storefront_Built"];

export type WebhookRow = {
  id: string;
  name: string;
  url: string;
  handoffStatus: string;
  enabled: boolean;
};

export function WebhookList({ webhooks }: { webhooks: WebhookRow[] }) {
  const [adding, setAdding] = useState(false);
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">
          Webhooks fire when Paperclip isn&apos;t configured (or has no agent mapped) for a
          handoff. They receive the product JSON + a scoped writeback URL.
        </p>
        <Button size="sm" variant="outline" onClick={() => setAdding((a) => !a)}>
          {adding ? "Cancel" : "Add webhook"}
        </Button>
      </div>

      {adding && <AddForm onDone={() => setAdding(false)} />}

      {webhooks.length === 0 ? (
        <p className="text-sm text-muted-foreground">No webhooks configured.</p>
      ) : (
        <ul className="space-y-2">
          {webhooks.map((w) => (
            <WebhookCard key={w.id} w={w} />
          ))}
        </ul>
      )}
    </div>
  );
}

function WebhookCard({ w }: { w: WebhookRow }) {
  const [pending, start] = useTransition();
  function toggle() {
    start(async () => {
      await toggleWebhook(w.id, !w.enabled);
    });
  }
  function remove() {
    if (!confirm(`Delete webhook "${w.name}"?`)) return;
    start(async () => {
      await deleteWebhook(w.id);
    });
  }

  return (
    <li className="flex items-center justify-between gap-3 rounded-md border bg-card p-3">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">{w.name}</span>
          <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-xs">
            {w.handoffStatus.replace(/_/g, " ")}
          </span>
          {!w.enabled && (
            <span className="rounded bg-red-100 px-1.5 py-0.5 text-xs text-red-800">
              disabled
            </span>
          )}
        </div>
        <div className="truncate font-mono text-xs text-muted-foreground">{w.url}</div>
      </div>
      <div className="flex gap-2">
        <Button size="sm" variant="outline" onClick={toggle} disabled={pending}>
          {w.enabled ? "Disable" : "Enable"}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className="text-red-700"
          onClick={remove}
          disabled={pending}
        >
          Delete
        </Button>
      </div>
    </li>
  );
}

function AddForm({ onDone }: { onDone: () => void }) {
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [handoffStatus, setHandoffStatus] = useState("Sent_To_Copy_Agent");
  const [headers, setHeaders] = useState("");
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function submit() {
    setError(null);
    let parsedHeaders: Record<string, string> = {};
    if (headers.trim()) {
      try {
        parsedHeaders = JSON.parse(headers);
      } catch {
        setError("Headers must be valid JSON object (or empty)");
        return;
      }
    }
    start(async () => {
      const res = await createWebhook({
        name,
        url,
        handoffStatus,
        headers: parsedHeaders,
        enabled: true,
      });
      if (!res.ok) setError(res.error);
      else onDone();
    });
  }

  return (
    <div className="space-y-2 rounded-md border bg-card p-3">
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">Name</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">Handoff status</Label>
          <Select value={handoffStatus} onValueChange={(v) => v && setHandoffStatus(v)}>
            <SelectTrigger className="h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {HANDOFFS.map((h) => (
                <SelectItem key={h} value={h}>
                  {h.replace(/_/g, " ")}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-1">
        <Label className="text-xs text-muted-foreground">URL</Label>
        <Input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://hooks.example.com/..."
        />
      </div>
      <div className="space-y-1">
        <Label className="text-xs text-muted-foreground">
          Extra headers (JSON, optional)
        </Label>
        <Input
          value={headers}
          onChange={(e) => setHeaders(e.target.value)}
          placeholder='{"X-Webhook-Secret":"…"}'
        />
      </div>
      {error && (
        <div className="rounded border border-red-300 bg-red-50 p-2 text-xs text-red-800">
          {error}
        </div>
      )}
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="outline" onClick={onDone} disabled={pending}>
          Cancel
        </Button>
        <Button size="sm" onClick={submit} disabled={pending}>
          {pending ? "Saving…" : "Add"}
        </Button>
      </div>
    </div>
  );
}
