"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { humanize } from "@/lib/badges";

const STATUS = ["Pending_Review", "Approved_For_Testing", "Rejected", "Scaling"] as const;
const STRATEGY = ["Fast_Dropship", "MOQ_Required", "Hybrid"] as const;
const REGION = ["US_Domestic", "EU_Domestic", "CN_Overseas", "Other"] as const;
const ANY = "__any__";

export function ProductFilters({
  onAdd,
  rightSlot,
}: {
  onAdd: () => void;
  rightSlot?: React.ReactNode;
}) {
  const router = useRouter();
  const sp = useSearchParams();
  const [pending, start] = useTransition();

  function set(key: string, value: string | null) {
    const next = new URLSearchParams(sp.toString());
    if (!value || value === ANY) next.delete(key);
    else next.set(key, value);
    const qs = next.toString();
    start(() => router.replace(qs ? `/dashboard?${qs}` : "/dashboard"));
  }

  const status = sp.get("status") ?? ANY;
  const strategy = sp.get("strategy") ?? ANY;
  const region = sp.get("region") ?? ANY;
  const moqOnly = sp.get("moq") === "1";
  const q = sp.get("q") ?? "";

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-card p-3">
      <Input
        placeholder="Search name or supplier…"
        defaultValue={q}
        onChange={(e) => set("q", e.target.value || null)}
        className="h-9 w-56"
      />
      <Select value={status} onValueChange={(v) => set("status", v)}>
        <SelectTrigger className="h-9 w-44">
          <SelectValue placeholder="Status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ANY}>Any status</SelectItem>
          {STATUS.map((s) => (
            <SelectItem key={s} value={s}>
              {humanize(s)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={strategy} onValueChange={(v) => set("strategy", v)}>
        <SelectTrigger className="h-9 w-44">
          <SelectValue placeholder="Strategy" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ANY}>Any strategy</SelectItem>
          {STRATEGY.map((s) => (
            <SelectItem key={s} value={s}>
              {humanize(s)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={region} onValueChange={(v) => set("region", v)}>
        <SelectTrigger className="h-9 w-44">
          <SelectValue placeholder="Region" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ANY}>Any region</SelectItem>
          {REGION.map((r) => (
            <SelectItem key={r} value={r}>
              {humanize(r)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button
        type="button"
        size="sm"
        variant={moqOnly ? "default" : "outline"}
        onClick={() => set("moq", moqOnly ? null : "1")}
      >
        MOQ only
      </Button>
      {(status !== ANY || strategy !== ANY || region !== ANY || moqOnly || q) && (
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => start(() => router.replace("/dashboard"))}
        >
          Clear
        </Button>
      )}
      <div className="ml-auto flex items-center gap-2">
        {pending && <span className="text-xs text-muted-foreground">Updating…</span>}
        {rightSlot}
        <Button type="button" size="sm" onClick={onAdd}>
          Add Product
        </Button>
      </div>
    </div>
  );
}
