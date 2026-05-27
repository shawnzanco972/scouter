"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { WebhookInputSchema } from "@/lib/product-schema";

export type ActionResult = { ok: true } | { ok: false; error: string };

export async function createWebhook(input: unknown): Promise<ActionResult> {
  const parsed = WebhookInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues.map((i) => i.message).join("; ") };
  }
  await prisma.webhook.create({
    data: {
      name: parsed.data.name,
      url: parsed.data.url,
      handoffStatus: parsed.data.handoffStatus,
      headersJson: JSON.stringify(parsed.data.headers ?? {}),
      enabled: parsed.data.enabled,
    },
  });
  revalidatePath("/settings");
  return { ok: true };
}

export async function toggleWebhook(id: string, enabled: boolean): Promise<ActionResult> {
  await prisma.webhook.update({ where: { id }, data: { enabled } });
  revalidatePath("/settings");
  return { ok: true };
}

export async function deleteWebhook(id: string): Promise<ActionResult> {
  try {
    await prisma.webhook.delete({ where: { id } });
  } catch {
    return { ok: false, error: "not found" };
  }
  revalidatePath("/settings");
  return { ok: true };
}
