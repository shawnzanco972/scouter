"use client";

import { useTransition } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Checkbox } from "@/components/ui/checkbox";
import { formatCurrency } from "@/lib/margin";
import {
  strategyTone,
  statusTone,
  regionTone,
  shippingTone,
  packagingTone,
  marginTone,
  handoffTone,
  humanize,
} from "@/lib/badges";
import { updateProduct, sendToAgent } from "@/app/dashboard/actions";
import type { ProductRow } from "./products-view";

const STATUS = ["Pending_Review", "Approved_For_Testing", "Rejected", "Scaling"];
const AGENT_HANDOFFS = [
  { key: "Sent_To_Copy_Agent", label: "Send to Copy Agent" },
  { key: "Sent_To_Media_Agent", label: "Send to Media Agent" },
  { key: "Storefront_Built", label: "Send to Landing Page Agent" },
];

export function ProductTable({
  products,
  onSelect,
  selectedIds,
  onToggleId,
  onToggleAll,
}: {
  products: ProductRow[];
  onSelect: (id: string) => void;
  selectedIds: string[];
  onToggleId: (id: string) => void;
  onToggleAll: () => void;
}) {
  if (products.length === 0) {
    return (
      <div className="rounded-lg border bg-card p-12 text-center text-muted-foreground">
        No products match the current filters. Try clearing them or click{" "}
        <strong>Add Product</strong>.
      </div>
    );
  }

  return (
    <div className="rounded-lg border bg-card overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-8">
              <Checkbox
                checked={
                  products.length > 0 && selectedIds.length === products.length
                }
                onCheckedChange={onToggleAll}
                aria-label="Select all"
              />
            </TableHead>
            <TableHead>Product</TableHead>
            <TableHead>Strategy</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Supplier</TableHead>
            <TableHead>Logistics</TableHead>
            <TableHead>Packaging</TableHead>
            <TableHead className="text-right">Unit Weight</TableHead>
            <TableHead className="text-right">MOQ</TableHead>
            <TableHead className="text-right">COGS</TableHead>
            <TableHead className="text-right">Retail</TableHead>
            <TableHead className="text-right">CPA</TableHead>
            <TableHead className="text-right">Net Margin</TableHead>
            <TableHead>Season</TableHead>
            <TableHead className="text-right">Comp.</TableHead>
            <TableHead>Handoff</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {products.map((p) => (
            <ProductRowEl
              key={p.id}
              p={p}
              onSelect={onSelect}
              selected={selectedIds.includes(p.id)}
              onToggle={() => onToggleId(p.id)}
            />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function ProductRowEl({
  p,
  onSelect,
  selected,
  onToggle,
}: {
  p: ProductRow;
  onSelect: (id: string) => void;
  selected: boolean;
  onToggle: () => void;
}) {
  const [pending, start] = useTransition();

  function changeStatus(next: string) {
    start(async () => {
      await updateProduct(p.id, { status: next });
    });
  }
  function dispatch(handoff: string) {
    start(async () => {
      const res = await sendToAgent(p.id, handoff);
      if (!res.ok) alert(res.error);
    });
  }

  return (
    <TableRow
      data-pending={pending ? "true" : undefined}
      data-selected={selected ? "true" : undefined}
      className={selected ? "bg-blue-50/60 dark:bg-blue-950/30" : undefined}
    >
      <TableCell className="w-8">
        <Checkbox
          checked={selected}
          onCheckedChange={onToggle}
          aria-label={`Select ${p.productName}`}
        />
      </TableCell>
      <TableCell>
        <button
          type="button"
          onClick={() => onSelect(p.id)}
          className="text-left"
        >
          <div className="font-medium hover:underline">{p.productName}</div>
          <div className="text-xs text-muted-foreground">{p.category}</div>
        </button>
      </TableCell>
      <TableCell>
        <Badge className={strategyTone(p.sourcingStrategy)} variant="secondary">
          {humanize(p.sourcingStrategy)}
        </Badge>
      </TableCell>
      <TableCell>
        <Select
          value={p.status}
          onValueChange={(v) => v && changeStatus(v)}
          disabled={pending}
        >
          <SelectTrigger
            className={`h-8 w-40 border-none px-2 ${statusTone(p.status)}`}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STATUS.map((s) => (
              <SelectItem key={s} value={s}>
                {humanize(s)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </TableCell>
      <TableCell>
        <a
          href={p.supplierUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm font-medium underline-offset-2 hover:underline"
        >
          {p.supplierName}
        </a>
      </TableCell>
      <TableCell>
        <div className="flex items-center gap-1.5">
          <Badge className={regionTone(p.supplierRegion)} variant="secondary">
            {humanize(p.supplierRegion)}
          </Badge>
          <Badge className={shippingTone(p.shippingTimeDays)} variant="secondary">
            {p.shippingTimeDays}d
          </Badge>
        </div>
      </TableCell>
      <TableCell>
        <Tooltip>
          <TooltipTrigger
            render={
              <Badge className={packagingTone(p.packagingType)} variant="secondary">
                {humanize(p.packagingType)}
              </Badge>
            }
          />
          <TooltipContent>{p.packagingDetails || "—"}</TooltipContent>
        </Tooltip>
      </TableCell>
      <TableCell className="text-right tabular-nums">
        <Tooltip>
          <TooltipTrigger render={<span>{p.unitWeightGrams} g</span>} />
          <TooltipContent>{(p.unitWeightGrams / 1000).toFixed(3)} kg</TooltipContent>
        </Tooltip>
      </TableCell>
      <TableCell className="text-right tabular-nums">
        {p.moqThreshold > 0 ? (
          <Badge className="bg-red-100 text-red-800" variant="secondary">
            {p.moqThreshold}
          </Badge>
        ) : (
          <Badge className="bg-zinc-100 text-zinc-600" variant="secondary">
            0
          </Badge>
        )}
      </TableCell>
      <TableCell className="text-right tabular-nums">
        {formatCurrency(p.costOfGoodsSold, p.currency)}
      </TableCell>
      <TableCell className="text-right tabular-nums">
        {formatCurrency(p.targetRetailPrice, p.currency)}
      </TableCell>
      <TableCell className="text-right tabular-nums">
        {formatCurrency(p.estimatedCPA, p.currency)}
      </TableCell>
      <TableCell
        className={`text-right text-base font-semibold tabular-nums ${marginTone(p.netMarginPotential)}`}
      >
        {formatCurrency(p.netMarginPotential, p.currency)}
      </TableCell>
      <TableCell className="text-xs">{humanize(p.seasonality)}</TableCell>
      <TableCell className="text-right tabular-nums">{p.competitorCount}</TableCell>
      <TableCell>
        <Badge className={handoffTone(p.agentHandoffStatus)} variant="secondary">
          {humanize(p.agentHandoffStatus)}
        </Badge>
      </TableCell>
      <TableCell className="text-right">
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button size="sm" variant="outline" disabled={pending}>
                Send to Agent ▾
              </Button>
            }
          />
          <DropdownMenuContent align="end">
            {AGENT_HANDOFFS.map((h) => (
              <DropdownMenuItem key={h.key} onClick={() => dispatch(h.key)}>
                {h.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </TableCell>
    </TableRow>
  );
}
