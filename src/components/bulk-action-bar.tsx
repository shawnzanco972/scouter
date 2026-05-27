"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  bulkUpdateStatus,
  bulkDelete,
  bulkSendToAgent,
} from "@/app/dashboard/actions";

const HANDOFFS = [
  { key: "Sent_To_Copy_Agent", label: "Copy Agent" },
  { key: "Sent_To_Media_Agent", label: "Media Agent" },
  { key: "Storefront_Built", label: "Landing Page Agent" },
];

export function BulkActionBar({
  selectedIds,
  onClear,
}: {
  selectedIds: string[];
  onClear: () => void;
}) {
  const [pending, start] = useTransition();
  const count = selectedIds.length;
  if (count === 0) return null;

  function run(fn: () => Promise<unknown>) {
    start(async () => {
      await fn();
      onClear();
    });
  }

  return (
    <div className="sticky top-0 z-20 flex flex-wrap items-center gap-2 rounded-lg border bg-blue-50 p-3 shadow-sm dark:bg-blue-950/40">
      <span className="text-sm font-medium">
        {count} selected
      </span>
      <span className="text-xs text-muted-foreground">·</span>
      <Button
        size="sm"
        variant="outline"
        disabled={pending}
        onClick={() => run(() => bulkUpdateStatus(selectedIds, "Approved_For_Testing"))}
      >
        Approve
      </Button>
      <Button
        size="sm"
        variant="outline"
        disabled={pending}
        onClick={() => run(() => bulkUpdateStatus(selectedIds, "Rejected"))}
      >
        Reject
      </Button>
      <Button
        size="sm"
        variant="outline"
        disabled={pending}
        onClick={() => run(() => bulkUpdateStatus(selectedIds, "Scaling"))}
      >
        Mark Scaling
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button size="sm" variant="outline" disabled={pending}>
              Send to Agent ▾
            </Button>
          }
        />
        <DropdownMenuContent align="start">
          {HANDOFFS.map((h) => (
            <DropdownMenuItem
              key={h.key}
              onClick={() => run(() => bulkSendToAgent(selectedIds, h.key))}
            >
              {h.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <Button
        size="sm"
        variant="ghost"
        className="text-red-700"
        disabled={pending}
        onClick={() => {
          if (confirm(`Delete ${count} product${count === 1 ? "" : "s"}?`)) {
            run(() => bulkDelete(selectedIds));
          }
        }}
      >
        Delete
      </Button>
      <Button
        size="sm"
        variant="ghost"
        disabled={pending}
        onClick={onClear}
        className="ml-auto"
      >
        Clear selection
      </Button>
    </div>
  );
}
