"use client";

import { useEffect, useState, useTransition } from "react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { computeNetMargin, formatCurrency } from "@/lib/margin";
import { marginTone, humanize } from "@/lib/badges";
import {
  createProduct,
  updateProduct,
  deleteProduct,
} from "@/app/dashboard/actions";
import type { ProductRow } from "./products-view";
import { ProductArtifacts, type Artifact } from "./product-artifacts";

const STATUS = ["Pending_Review", "Approved_For_Testing", "Rejected", "Scaling"];
const STRATEGY = ["Fast_Dropship", "MOQ_Required", "Hybrid"];
const SEASON = ["Evergreen", "Q1_Q2", "Q3_Q4", "Holiday_Specific"];
const REGION = ["US_Domestic", "EU_Domestic", "CN_Overseas", "Other"];
const PACKAGING = ["Neutral_Outer_Packaging", "Custom_Branded", "Standard_Marketplace"];
const HANDOFF = [
  "Not_Sent",
  "Sent_To_Copy_Agent",
  "Sent_To_Media_Agent",
  "Storefront_Built",
  "Live",
];

const blank: Partial<ProductRow> = {
  productName: "",
  category: "",
  description: "",
  sourcingStrategy: "Fast_Dropship",
  status: "Pending_Review",
  supplierName: "",
  supplierUrl: "https://example.com",
  unitWeightGrams: 0,
  packagingDetails: "",
  moqThreshold: 0,
  shippingTimeDays: 0,
  costOfGoodsSold: 0,
  targetRetailPrice: 0,
  estimatedCPA: 0,
  competitorCount: 0,
  seasonality: "Evergreen",
  supplierRegion: "Other",
  packagingType: "Standard_Marketplace",
  currency: "USD",
  agentHandoffStatus: "Not_Sent",
};

export function ProductDetailSheet({
  open,
  mode,
  product,
  artifacts,
  onOpenChange,
  activitySlot,
}: {
  open: boolean;
  mode: "edit" | "create";
  product: ProductRow | null;
  artifacts: Artifact[];
  onOpenChange: (open: boolean) => void;
  /** Server-rendered <AgentActivity productId=… /> passed in by the parent. */
  activitySlot?: React.ReactNode;
}) {
  const [form, setForm] = useState<Partial<ProductRow>>(blank);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (mode === "edit" && product) setForm(product);
    else setForm(blank);
    setError(null);
  }, [mode, product, open]);

  function update<K extends keyof ProductRow>(key: K, value: ProductRow[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  const previewMargin = computeNetMargin({
    targetRetailPrice: Number(form.targetRetailPrice ?? 0),
    costOfGoodsSold: Number(form.costOfGoodsSold ?? 0),
    estimatedCPA: Number(form.estimatedCPA ?? 0),
  });

  function submit() {
    setError(null);
    start(async () => {
      const payload = { ...form, netMarginPotential: previewMargin };
      const res =
        mode === "create"
          ? await createProduct(payload)
          : await updateProduct(product!.id, payload);
      if (!res.ok) setError(res.error);
      else onOpenChange(false);
    });
  }

  function remove() {
    if (!product) return;
    if (!confirm(`Delete "${product.productName}"?`)) return;
    start(async () => {
      const res = await deleteProduct(product.id);
      if (!res.ok) setError(res.error);
      else onOpenChange(false);
    });
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>
            {mode === "create" ? "Add product" : product?.productName}
          </SheetTitle>
          <SheetDescription>
            {mode === "create"
              ? "Create a new product record."
              : "Edit fields, change status, or dispatch to an agent."}
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-5 px-4 pb-4">
          <Section title="Identity">
            <Field label="Product name">
              <Input
                value={form.productName ?? ""}
                onChange={(e) => update("productName", e.target.value)}
              />
            </Field>
            <Field label="Category">
              <Input
                value={form.category ?? ""}
                onChange={(e) => update("category", e.target.value)}
              />
            </Field>
            <Field label="Description">
              <Textarea
                rows={3}
                value={form.description ?? ""}
                onChange={(e) => update("description", e.target.value)}
              />
            </Field>
          </Section>

          <Section title="Pipeline">
            <Row>
              <Field label="Status">
                <EnumSelect
                  value={form.status}
                  options={STATUS}
                  onChange={(v) => update("status", v)}
                />
              </Field>
              <Field label="Strategy">
                <EnumSelect
                  value={form.sourcingStrategy}
                  options={STRATEGY}
                  onChange={(v) => update("sourcingStrategy", v)}
                />
              </Field>
            </Row>
            <Row>
              <Field label="Seasonality">
                <EnumSelect
                  value={form.seasonality}
                  options={SEASON}
                  onChange={(v) => update("seasonality", v)}
                />
              </Field>
              <Field label="Handoff">
                <EnumSelect
                  value={form.agentHandoffStatus}
                  options={HANDOFF}
                  onChange={(v) => update("agentHandoffStatus", v)}
                />
              </Field>
            </Row>
          </Section>

          <Section title="Supplier & logistics">
            <Field label="Supplier name">
              <Input
                value={form.supplierName ?? ""}
                onChange={(e) => update("supplierName", e.target.value)}
              />
            </Field>
            <Field label="Supplier URL">
              <Input
                value={form.supplierUrl ?? ""}
                onChange={(e) => update("supplierUrl", e.target.value)}
              />
            </Field>
            <Row>
              <Field label="Region">
                <EnumSelect
                  value={form.supplierRegion}
                  options={REGION}
                  onChange={(v) => update("supplierRegion", v)}
                />
              </Field>
              <Field label="Packaging type">
                <EnumSelect
                  value={form.packagingType}
                  options={PACKAGING}
                  onChange={(v) => update("packagingType", v)}
                />
              </Field>
            </Row>
            <Field label="Packaging details">
              <Input
                value={form.packagingDetails ?? ""}
                onChange={(e) => update("packagingDetails", e.target.value)}
              />
            </Field>
            <Row>
              <NumField
                label="Unit weight (g)"
                value={form.unitWeightGrams}
                onChange={(v) => update("unitWeightGrams", v)}
              />
              <NumField
                label="Shipping (days)"
                value={form.shippingTimeDays}
                onChange={(v) => update("shippingTimeDays", v)}
              />
              <NumField
                label="MOQ"
                value={form.moqThreshold}
                onChange={(v) => update("moqThreshold", v)}
              />
            </Row>
          </Section>

          <Section title="Financials">
            <Row>
              <NumField
                label="COGS"
                step="0.01"
                value={form.costOfGoodsSold}
                onChange={(v) => update("costOfGoodsSold", v)}
              />
              <NumField
                label="Retail"
                step="0.01"
                value={form.targetRetailPrice}
                onChange={(v) => update("targetRetailPrice", v)}
              />
              <NumField
                label="CPA"
                step="0.01"
                value={form.estimatedCPA}
                onChange={(v) => update("estimatedCPA", v)}
              />
            </Row>
            <Row>
              <Field label="Currency">
                <Input
                  value={form.currency ?? "USD"}
                  maxLength={3}
                  onChange={(e) =>
                    update("currency", e.target.value.toUpperCase())
                  }
                />
              </Field>
              <NumField
                label="Competitors"
                value={form.competitorCount}
                onChange={(v) => update("competitorCount", v)}
              />
              <div className="flex flex-col justify-end">
                <Label className="text-xs text-muted-foreground">Net margin preview</Label>
                <div className={`text-lg font-semibold tabular-nums ${marginTone(previewMargin)}`}>
                  {formatCurrency(previewMargin, form.currency ?? "USD")}
                </div>
              </div>
            </Row>
          </Section>

          {mode === "edit" && product && (
            <>
              <Separator />
              <Section title="Artifacts">
                <ProductArtifacts productId={product.id} artifacts={artifacts} />
              </Section>
            </>
          )}

          {mode === "edit" && activitySlot && (
            <>
              <Separator />
              <Section title="Agent activity">{activitySlot}</Section>
            </>
          )}

          {error && (
            <div className="rounded-md border border-red-300 bg-red-50 p-2 text-sm text-red-800">
              {error}
            </div>
          )}
        </div>

        <SheetFooter className="flex-row items-center justify-between gap-2">
          {mode === "edit" ? (
            <Button
              type="button"
              variant="outline"
              onClick={remove}
              disabled={pending}
              className="text-red-700"
            >
              Delete
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button type="button" onClick={submit} disabled={pending}>
              {pending ? "Saving…" : mode === "create" ? "Create" : "Save"}
            </Button>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-3">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </h3>
      {children}
    </div>
  );
}
function Row({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{children}</div>;
}
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}
function NumField({
  label,
  value,
  step,
  onChange,
}: {
  label: string;
  value: number | undefined;
  step?: string;
  onChange: (v: number) => void;
}) {
  return (
    <Field label={label}>
      <Input
        type="number"
        step={step ?? "1"}
        value={value ?? 0}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </Field>
  );
}
function EnumSelect({
  value,
  options,
  onChange,
}: {
  value: string | undefined;
  options: readonly string[];
  onChange: (v: string) => void;
}) {
  return (
    <Select value={value} onValueChange={(v) => v && onChange(v)}>
      <SelectTrigger className="h-9">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o} value={o}>
            {humanize(o)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
