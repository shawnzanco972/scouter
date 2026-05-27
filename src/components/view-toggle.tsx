"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";

export type ViewMode = "table" | "kanban";

export function ViewToggle({ value }: { value: ViewMode }) {
  const router = useRouter();
  const sp = useSearchParams();
  const [, start] = useTransition();

  function set(next: ViewMode) {
    if (next === value) return;
    const params = new URLSearchParams(sp.toString());
    if (next === "table") params.delete("view");
    else params.set("view", next);
    const qs = params.toString();
    start(() => router.replace(qs ? `/dashboard?${qs}` : "/dashboard"));
  }

  return (
    <div className="inline-flex overflow-hidden rounded-md border">
      <Button
        size="sm"
        variant={value === "table" ? "default" : "ghost"}
        className="rounded-none"
        onClick={() => set("table")}
      >
        Table
      </Button>
      <Button
        size="sm"
        variant={value === "kanban" ? "default" : "ghost"}
        className="rounded-none"
        onClick={() => set("kanban")}
      >
        Kanban
      </Button>
    </div>
  );
}
