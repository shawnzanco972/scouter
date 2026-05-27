import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ProductUpdateSchema, FINANCIAL_FIELDS } from "@/lib/product-schema";
import { computeNetMargin } from "@/lib/margin";

export const runtime = "nodejs";

function checkAuth(req: NextRequest) {
  const expected = process.env.INGEST_API_KEY;
  if (!expected) return { ok: false, status: 500, error: "INGEST_API_KEY not set" };
  if (req.headers.get("x-api-key") !== expected)
    return { ok: false, status: 401, error: "unauthorized" };
  return { ok: true as const };
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = checkAuth(req);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { id } = await params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
  }

  const parsed = ProductUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "validation failed", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "not found" }, { status: 404 });

  const patch = parsed.data;
  const touchesFinancials = FINANCIAL_FIELDS.some((f) => f in patch);
  if (touchesFinancials && patch.netMarginPotential === undefined) {
    patch.netMarginPotential = computeNetMargin({
      targetRetailPrice: patch.targetRetailPrice ?? existing.targetRetailPrice,
      costOfGoodsSold: patch.costOfGoodsSold ?? existing.costOfGoodsSold,
      estimatedCPA: patch.estimatedCPA ?? existing.estimatedCPA,
    });
  }

  const updated = await prisma.product.update({ where: { id }, data: patch });
  return NextResponse.json(updated);
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = checkAuth(req);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { id } = await params;
  try {
    await prisma.product.delete({ where: { id } });
  } catch {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }
  return NextResponse.json({ deleted: id });
}
