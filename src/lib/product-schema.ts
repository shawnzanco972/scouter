import { z } from "zod";

export const SourcingStrategy = z.enum(["Fast_Dropship", "MOQ_Required", "Hybrid"]);
export const ProductStatus = z.enum([
  "Pending_Review",
  "Approved_For_Testing",
  "Rejected",
  "Scaling",
]);
export const Seasonality = z.enum(["Evergreen", "Q1_Q2", "Q3_Q4", "Holiday_Specific"]);
export const SupplierRegion = z.enum(["US_Domestic", "EU_Domestic", "CN_Overseas", "Other"]);
export const PackagingType = z.enum([
  "Neutral_Outer_Packaging",
  "Custom_Branded",
  "Standard_Marketplace",
]);
export const AgentHandoffStatus = z.enum([
  "Not_Sent",
  "Sent_To_Copy_Agent",
  "Sent_To_Media_Agent",
  "Storefront_Built",
  "Live",
]);

// ISO 4217 lite check (3 uppercase letters).
const CurrencyCode = z
  .string()
  .regex(/^[A-Z]{3}$/, "currency must be a 3-letter ISO 4217 code")
  .default("USD");

export const ProductIngestSchema = z.object({
  // required (minimum viable record)
  productName: z.string().min(1),
  category: z.string().min(1),
  supplierName: z.string().min(1),
  costOfGoodsSold: z.number().nonnegative(),
  targetRetailPrice: z.number().nonnegative(),

  // optional with sensible defaults
  description: z.string().default(""),
  sourcingStrategy: SourcingStrategy.default("Fast_Dropship"),
  status: ProductStatus.default("Pending_Review"),
  supplierUrl: z.string().url().default("https://example.com"),
  unitWeightGrams: z.number().int().nonnegative().default(0),
  packagingDetails: z.string().default(""),
  moqThreshold: z.number().int().nonnegative().default(0),
  shippingTimeDays: z.number().int().nonnegative().default(0),
  estimatedCPA: z.number().nonnegative().default(0),
  netMarginPotential: z.number().optional(),
  competitorCount: z.number().int().nonnegative().default(0),
  seasonality: Seasonality.default("Evergreen"),
  supplierRegion: SupplierRegion.default("Other"),
  packagingType: PackagingType.default("Standard_Marketplace"),
  currency: CurrencyCode,
  agentHandoffStatus: AgentHandoffStatus.default("Not_Sent"),
});

export const IngestPayload = z.union([
  ProductIngestSchema,
  z.array(ProductIngestSchema),
]);

export type ProductIngestInput = z.infer<typeof ProductIngestSchema>;

// Partial schema for PATCH /api/products/[id] and inline edits.
export const ProductUpdateSchema = ProductIngestSchema.partial();
export type ProductUpdateInput = z.infer<typeof ProductUpdateSchema>;

// Financial fields that, if changed, force a recompute of netMarginPotential.
export const FINANCIAL_FIELDS = [
  "targetRetailPrice",
  "costOfGoodsSold",
  "estimatedCPA",
] as const;

// --- Artifact schema ---
export const ArtifactKind = z.enum([
  "ad_copy",
  "image",
  "video",
  "landing_page",
  "tagline",
  "other",
]);

export const ArtifactSchema = z
  .object({
    kind: ArtifactKind,
    title: z.string().optional(),
    content: z.string().optional(),
    url: z.string().url().optional(),
    meta: z.record(z.string(), z.unknown()).optional(),
    agentSource: z.string().optional(),
  })
  .refine((v) => Boolean(v.content) || Boolean(v.url), {
    message: "Artifact must include either 'content' or 'url'",
  });

export type ArtifactInput = z.infer<typeof ArtifactSchema>;

// --- Webhook schema ---
export const WebhookInputSchema = z.object({
  name: z.string().min(1),
  url: z.string().url(),
  handoffStatus: AgentHandoffStatus,
  headers: z.record(z.string(), z.string()).default({}),
  enabled: z.boolean().default(true),
});

export type WebhookInput = z.infer<typeof WebhookInputSchema>;
