"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import {
  ProductIngestSchema,
  ProductUpdateSchema,
  FINANCIAL_FIELDS,
} from "@/lib/product-schema";
import { computeNetMargin } from "@/lib/margin";
import { createIssue, getAgentMap, getPaperclipConfig } from "@/lib/paperclip";
import { ArtifactSchema } from "@/lib/product-schema";
import { dispatchWebhook } from "@/lib/webhooks";

export type ActionResult = { ok: true } | { ok: false; error: string };

export async function createProduct(input: unknown): Promise<ActionResult> {
  const parsed = ProductIngestSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues.map((i) => i.message).join("; ") };
  }
  const row = parsed.data;
  await prisma.product.create({
    data: {
      ...row,
      netMarginPotential:
        row.netMarginPotential ??
        computeNetMargin({
          targetRetailPrice: row.targetRetailPrice,
          costOfGoodsSold: row.costOfGoodsSold,
          estimatedCPA: row.estimatedCPA,
        }),
    },
  });
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function updateProduct(
  id: string,
  patch: unknown,
): Promise<ActionResult> {
  const parsed = ProductUpdateSchema.safeParse(patch);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues.map((i) => i.message).join("; ") };
  }
  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) return { ok: false, error: "not found" };

  const data = { ...parsed.data };
  const touchesFinancials = FINANCIAL_FIELDS.some((f) => f in data);
  if (touchesFinancials && data.netMarginPotential === undefined) {
    data.netMarginPotential = computeNetMargin({
      targetRetailPrice: data.targetRetailPrice ?? existing.targetRetailPrice,
      costOfGoodsSold: data.costOfGoodsSold ?? existing.costOfGoodsSold,
      estimatedCPA: data.estimatedCPA ?? existing.estimatedCPA,
    });
  }
  await prisma.product.update({ where: { id }, data });
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function deleteProduct(id: string): Promise<ActionResult> {
  try {
    await prisma.product.delete({ where: { id } });
  } catch {
    return { ok: false, error: "not found" };
  }
  revalidatePath("/dashboard");
  return { ok: true };
}

/**
 * Dispatch a product to a Paperclip agent.
 * `handoffStatus` is one of the agentHandoffStatus enum values that maps to
 * an agent shortname via PAPERCLIP_AGENT_MAP_JSON.
 */
export async function sendToAgent(
  productId: string,
  handoffStatus: string,
): Promise<ActionResult> {
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) return { ok: false, error: "product not found" };

  // 1. Prefer Paperclip if configured AND an agent is mapped for this handoff.
  const agentMap = getAgentMap();
  const agentShortname = agentMap[handoffStatus];
  const paperclipConfigured = Boolean(getPaperclipConfig());

  if (paperclipConfigured && agentShortname) {
    const result = await createIssue({
      title: `${humanizeHandoff(handoffStatus)} — ${product.productName}`,
      description: [
        `Product: ${product.productName} (${product.category})`,
        `Scouter ID: ${product.id}`,
        `Write back via: PATCH http://localhost:3000/api/products/${product.id}`,
        "",
        "Full record:",
        "```json",
        JSON.stringify(product, null, 2),
        "```",
      ].join("\n"),
      assigneeAgentShortname: agentShortname,
      externalRef: product.id,
    });

    if (result.ok) {
      let existingIds: string[] = [];
      try {
        existingIds = JSON.parse(product.paperclipIssueIds);
      } catch {
        existingIds = [];
      }
      existingIds.push(result.data.id);

      await prisma.product.update({
        where: { id: productId },
        data: {
          agentHandoffStatus: handoffStatus,
          paperclipIssueIds: JSON.stringify(existingIds),
        },
      });
      revalidatePath("/dashboard");
      return { ok: true };
    }
    // Paperclip configured but call failed — don't fall through to webhook, surface the real error.
    return {
      ok: false,
      error: `Paperclip: ${result.message ?? result.reason}`,
    };
  }

  // 2. Fallback: a configured webhook for this handoff.
  const wh = await dispatchWebhook(handoffStatus, product as unknown as Record<string, unknown>);
  if (wh.ok) {
    await prisma.product.update({
      where: { id: productId },
      data: { agentHandoffStatus: handoffStatus },
    });
    revalidatePath("/dashboard");
    return { ok: true };
  }
  if (wh.reason === "no_webhook") {
    return {
      ok: false,
      error: `No agent configured for ${handoffStatus}. Add a Paperclip agent mapping or a webhook in Settings.`,
    };
  }
  return { ok: false, error: `Webhook: ${wh.message ?? wh.reason}` };
}

function humanizeHandoff(s: string): string {
  return s.replace(/_/g, " ").replace(/^Sent To /, "Generate via ");
}

export async function addArtifact(
  productId: string,
  input: unknown,
): Promise<ActionResult> {
  const parsed = ArtifactSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues.map((i) => i.message).join("; ") };
  }
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) return { ok: false, error: "product not found" };

  await prisma.artifact.create({
    data: {
      productId,
      kind: parsed.data.kind,
      title: parsed.data.title,
      content: parsed.data.content,
      url: parsed.data.url,
      agentSource: parsed.data.agentSource,
      metaJson: JSON.stringify(parsed.data.meta ?? {}),
    },
  });
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function deleteArtifact(id: string): Promise<ActionResult> {
  try {
    await prisma.artifact.delete({ where: { id } });
  } catch {
    return { ok: false, error: "not found" };
  }
  revalidatePath("/dashboard");
  return { ok: true };
}

// --- Bulk operations ---

export async function bulkUpdateStatus(
  ids: string[],
  status: string,
): Promise<ActionResult & { updated?: number }> {
  if (ids.length === 0) return { ok: false, error: "no products selected" };
  const res = await prisma.product.updateMany({
    where: { id: { in: ids } },
    data: { status },
  });
  revalidatePath("/dashboard");
  return { ok: true, updated: res.count };
}

export async function bulkDelete(
  ids: string[],
): Promise<ActionResult & { deleted?: number }> {
  if (ids.length === 0) return { ok: false, error: "no products selected" };
  const res = await prisma.product.deleteMany({ where: { id: { in: ids } } });
  revalidatePath("/dashboard");
  return { ok: true, deleted: res.count };
}

export async function bulkSendToAgent(
  ids: string[],
  handoffStatus: string,
): Promise<ActionResult & { sent?: number; failed?: number }> {
  if (ids.length === 0) return { ok: false, error: "no products selected" };
  let sent = 0;
  let failed = 0;
  const errors: string[] = [];
  for (const id of ids) {
    const res = await sendToAgent(id, handoffStatus);
    if (res.ok) sent++;
    else {
      failed++;
      errors.push(res.error);
    }
  }
  revalidatePath("/dashboard");
  if (failed > 0 && sent === 0) {
    return { ok: false, error: errors[0] ?? "all dispatches failed", sent, failed };
  }
  return { ok: true, sent, failed };
}
