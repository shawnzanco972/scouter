"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { addArtifact, deleteArtifact } from "@/app/dashboard/actions";

export type Artifact = {
  id: string;
  productId: string;
  kind: string;
  title: string | null;
  content: string | null;
  url: string | null;
  agentSource: string | null;
  createdAt: string | Date;
};

const KINDS = ["ad_copy", "tagline", "image", "video", "landing_page", "other"];

export function ProductArtifacts({
  productId,
  artifacts,
}: {
  productId: string;
  artifacts: Artifact[];
}) {
  const [adding, setAdding] = useState(false);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground">
          {artifacts.length === 0
            ? "No artifacts yet — agents will append their output here."
            : `${artifacts.length} artifact${artifacts.length === 1 ? "" : "s"}`}
        </span>
        <Button size="sm" variant="outline" onClick={() => setAdding((a) => !a)}>
          {adding ? "Cancel" : "Add artifact"}
        </Button>
      </div>

      {adding && <AddForm productId={productId} onDone={() => setAdding(false)} />}

      <ul className="space-y-2">
        {artifacts.map((a) => (
          <ArtifactCard key={a.id} a={a} />
        ))}
      </ul>
    </div>
  );
}

function ArtifactCard({ a }: { a: Artifact }) {
  const [pending, start] = useTransition();
  function remove() {
    if (!confirm("Delete this artifact?")) return;
    start(async () => {
      await deleteArtifact(a.id);
    });
  }

  return (
    <li className="rounded-md border bg-card p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="rounded bg-zinc-100 px-2 py-0.5 text-xs font-medium uppercase tracking-wide">
            {a.kind.replace(/_/g, " ")}
          </span>
          {a.title && <span className="text-sm font-medium">{a.title}</span>}
          {a.agentSource && (
            <span className="text-xs text-muted-foreground">via {a.agentSource}</span>
          )}
        </div>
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

      {a.kind === "image" && a.url && (
        <a href={a.url} target="_blank" rel="noopener noreferrer">
          <img
            src={a.url}
            alt={a.title ?? "artifact"}
            className="mt-2 max-h-48 rounded border object-contain"
          />
        </a>
      )}
      {a.kind === "video" && a.url && (
        <video controls src={a.url} className="mt-2 max-h-48 rounded border" />
      )}
      {a.kind === "landing_page" && a.url && (
        <a
          href={a.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 inline-block text-sm font-medium text-blue-700 underline-offset-2 hover:underline"
        >
          Open landing page →
        </a>
      )}
      {a.content && (
        <pre className="mt-2 whitespace-pre-wrap rounded bg-zinc-50 p-2 text-xs leading-relaxed dark:bg-zinc-900">
          {a.content}
        </pre>
      )}
      <div className="mt-1 text-[10px] text-muted-foreground">
        {new Date(a.createdAt).toLocaleString()}
      </div>
    </li>
  );
}

function AddForm({ productId, onDone }: { productId: string; onDone: () => void }) {
  const [kind, setKind] = useState("ad_copy");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [url, setUrl] = useState("");
  const [agentSource, setAgentSource] = useState("manual");
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function submit() {
    setError(null);
    start(async () => {
      const res = await addArtifact(productId, {
        kind,
        title: title || undefined,
        content: content || undefined,
        url: url || undefined,
        agentSource,
      });
      if (!res.ok) setError(res.error);
      else onDone();
    });
  }

  return (
    <div className="space-y-2 rounded-md border bg-card p-3">
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">Kind</Label>
          <Select value={kind} onValueChange={(v) => v && setKind(v)}>
            <SelectTrigger className="h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {KINDS.map((k) => (
                <SelectItem key={k} value={k}>
                  {k.replace(/_/g, " ")}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">Title (optional)</Label>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
      </div>
      <div className="space-y-1">
        <Label className="text-xs text-muted-foreground">URL (for image/video/landing)</Label>
        <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." />
      </div>
      <div className="space-y-1">
        <Label className="text-xs text-muted-foreground">Content (for text artifacts)</Label>
        <Textarea rows={4} value={content} onChange={(e) => setContent(e.target.value)} />
      </div>
      <div className="space-y-1">
        <Label className="text-xs text-muted-foreground">Source</Label>
        <Input value={agentSource} onChange={(e) => setAgentSource(e.target.value)} />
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
