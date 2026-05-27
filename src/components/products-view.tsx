"use client";

import { useState } from "react";
import { ProductFilters } from "./product-filters";
import { ProductTable } from "./product-table";
import { ProductKanban } from "./product-kanban";
import { ProductDetailSheet } from "./product-detail-sheet";
import { ViewToggle, type ViewMode } from "./view-toggle";
import { BulkActionBar } from "./bulk-action-bar";
import type { Artifact } from "./product-artifacts";

export type ProductRow = {
  id: string;
  productName: string;
  category: string;
  description: string;
  sourcingStrategy: string;
  status: string;
  supplierName: string;
  supplierUrl: string;
  supplierRegion: string;
  shippingTimeDays: number;
  packagingType: string;
  packagingDetails: string;
  unitWeightGrams: number;
  moqThreshold: number;
  costOfGoodsSold: number;
  targetRetailPrice: number;
  estimatedCPA: number;
  netMarginPotential: number;
  currency: string;
  seasonality: string;
  competitorCount: number;
  agentHandoffStatus: string;
  paperclipIssueIds: string;
};

export function ProductsView({
  products,
  view,
  activityByProductId,
  artifactsByProductId,
}: {
  products: ProductRow[];
  view: ViewMode;
  activityByProductId: Record<string, React.ReactNode>;
  artifactsByProductId: Record<string, Artifact[]>;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const selected = openId ? products.find((p) => p.id === openId) ?? null : null;
  const selectedArtifacts = selected ? artifactsByProductId[selected.id] ?? [] : [];

  function toggleId(id: string) {
    setSelectedIds((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  }
  function toggleAll() {
    setSelectedIds((s) => (s.length === products.length ? [] : products.map((p) => p.id)));
  }

  return (
    <div className="space-y-3">
      <ProductFilters onAdd={() => setCreating(true)} rightSlot={<ViewToggle value={view} />} />

      <BulkActionBar selectedIds={selectedIds} onClear={() => setSelectedIds([])} />

      {view === "kanban" ? (
        <ProductKanban products={products} onSelect={setOpenId} />
      ) : (
        <ProductTable
          products={products}
          onSelect={setOpenId}
          selectedIds={selectedIds}
          onToggleId={toggleId}
          onToggleAll={toggleAll}
        />
      )}

      <ProductDetailSheet
        open={selected !== null}
        mode="edit"
        product={selected}
        artifacts={selectedArtifacts}
        onOpenChange={(o) => !o && setOpenId(null)}
        activitySlot={selected ? activityByProductId[selected.id] : null}
      />
      <ProductDetailSheet
        open={creating}
        mode="create"
        product={null}
        artifacts={[]}
        onOpenChange={setCreating}
      />
    </div>
  );
}
