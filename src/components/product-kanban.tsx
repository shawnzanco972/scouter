"use client";

import { useState, useTransition } from "react";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/margin";
import {
  strategyTone,
  regionTone,
  shippingTone,
  marginTone,
  humanize,
} from "@/lib/badges";
import { updateProduct } from "@/app/dashboard/actions";
import type { ProductRow } from "./products-view";

const COLUMNS = [
  { key: "Pending_Review", label: "Pending Review", tone: "border-zinc-300" },
  { key: "Approved_For_Testing", label: "Approved for Testing", tone: "border-amber-300" },
  { key: "Scaling", label: "Scaling", tone: "border-emerald-300" },
  { key: "Rejected", label: "Rejected", tone: "border-red-300" },
];

export function ProductKanban({
  products,
  onSelect,
}: {
  products: ProductRow[];
  onSelect: (id: string) => void;
}) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [hoverColumn, setHoverColumn] = useState<string | null>(null);
  const [, start] = useTransition();

  const byStatus = COLUMNS.reduce<Record<string, ProductRow[]>>((acc, col) => {
    acc[col.key] = products.filter((p) => p.status === col.key);
    return acc;
  }, {});

  function handleDrop(columnKey: string) {
    const id = draggingId;
    setDraggingId(null);
    setHoverColumn(null);
    if (!id) return;
    const product = products.find((p) => p.id === id);
    if (!product || product.status === columnKey) return;
    start(async () => {
      await updateProduct(id, { status: columnKey });
    });
  }

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
      {COLUMNS.map((col) => {
        const rows = byStatus[col.key] ?? [];
        const isHover = hoverColumn === col.key;
        return (
          <div
            key={col.key}
            onDragOver={(e) => {
              e.preventDefault();
              setHoverColumn(col.key);
            }}
            onDragLeave={() => setHoverColumn((h) => (h === col.key ? null : h))}
            onDrop={(e) => {
              e.preventDefault();
              handleDrop(col.key);
            }}
            className={`flex flex-col gap-2 rounded-lg border-2 bg-card/50 p-2 ${col.tone} ${
              isHover ? "ring-2 ring-blue-400" : ""
            }`}
          >
            <div className="flex items-center justify-between px-1 pt-1">
              <h3 className="text-sm font-semibold">{col.label}</h3>
              <Badge variant="secondary" className="bg-zinc-100 text-zinc-700">
                {rows.length}
              </Badge>
            </div>
            <ul className="flex flex-col gap-2">
              {rows.map((p) => (
                <KanbanCard
                  key={p.id}
                  p={p}
                  onSelect={() => onSelect(p.id)}
                  onDragStart={() => setDraggingId(p.id)}
                  onDragEnd={() => setDraggingId(null)}
                  dragging={draggingId === p.id}
                />
              ))}
              {rows.length === 0 && (
                <li className="rounded border border-dashed border-zinc-300 p-3 text-center text-xs text-muted-foreground">
                  Drop here
                </li>
              )}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

function KanbanCard({
  p,
  onSelect,
  onDragStart,
  onDragEnd,
  dragging,
}: {
  p: ProductRow;
  onSelect: () => void;
  onDragStart: () => void;
  onDragEnd: () => void;
  dragging: boolean;
}) {
  return (
    <li
      draggable
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", p.id);
        onDragStart();
      }}
      onDragEnd={onDragEnd}
      onClick={onSelect}
      className={`group cursor-grab rounded-md border bg-card p-2 shadow-sm transition hover:border-blue-300 hover:shadow ${
        dragging ? "opacity-40" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium group-hover:underline">
            {p.productName}
          </div>
          <div className="truncate text-xs text-muted-foreground">{p.category}</div>
        </div>
        <Badge className={strategyTone(p.sourcingStrategy)} variant="secondary">
          {p.sourcingStrategy === "Fast_Dropship"
            ? "FD"
            : p.sourcingStrategy === "MOQ_Required"
              ? "MOQ"
              : "Hyb"}
        </Badge>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-1">
        <Badge className={regionTone(p.supplierRegion)} variant="secondary">
          {humanize(p.supplierRegion)}
        </Badge>
        <Badge className={shippingTone(p.shippingTimeDays)} variant="secondary">
          {p.shippingTimeDays}d
        </Badge>
        {p.moqThreshold > 0 && (
          <Badge className="bg-red-100 text-red-800" variant="secondary">
            MOQ {p.moqThreshold}
          </Badge>
        )}
      </div>
      <div className="mt-2 flex items-end justify-between">
        <span className="text-xs text-muted-foreground">
          {p.supplierName}
        </span>
        <span
          className={`text-sm font-semibold tabular-nums ${marginTone(p.netMarginPotential)}`}
        >
          {formatCurrency(p.netMarginPotential, p.currency)}
        </span>
      </div>
    </li>
  );
}
