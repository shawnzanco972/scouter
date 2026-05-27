import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ArtifactSchema } from "@/lib/product-schema";

export const runtime = "nodejs";

function checkAuth(req: NextRequest) {
  const expected = process.env.INGEST_API_KEY;
  if (!expected) return { ok: false, status: 500, error: "INGEST_API_KEY not set" };
  if (req.headers.get("x-api-key") !== expected)
    return { ok: false, status: 401, error: "unauthorized" };
  return { ok: true as const };
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = checkAuth(req);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { id } = await params;
  const product = await prisma.product.findUnique({ where: { id } });
  if (!product) return NextResponse.json({ error: "product not found" }, { status: 404 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
  }

  const parsed = ArtifactSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "validation failed", issues: parsed.error.issues },
      { status: 400 },
    );
  }
  const v = parsed.data;

  const created = await prisma.artifact.create({
    data: {
      productId: id,
      kind: v.kind,
      title: v.title,
      content: v.content,
      url: v.url,
      agentSource: v.agentSource,
      metaJson: JSON.stringify(v.meta ?? {}),
    },
  });

  return NextResponse.json(created, { status: 201 });
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const artifacts = await prisma.artifact.findMany({
    where: { productId: id },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ artifacts });
}
