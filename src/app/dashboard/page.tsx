import { prisma } from "@/lib/db";
import { KpiCards } from "@/components/kpi-cards";
import { ProductsView } from "@/components/products-view";
import { AgentActivity } from "@/components/agent-activity";

export const dynamic = "force-dynamic";

type SP = {
  status?: string;
  strategy?: string;
  region?: string;
  moq?: string;
  q?: string;
  view?: string;
};

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<SP>;
}) {
  const sp = await searchParams;

  const where: Record<string, unknown> = {};
  if (sp.status) where.status = sp.status;
  if (sp.strategy) where.sourcingStrategy = sp.strategy;
  if (sp.region) where.supplierRegion = sp.region;
  if (sp.moq === "1") where.moqThreshold = { gt: 0 };
  if (sp.q) {
    where.OR = [
      { productName: { contains: sp.q } },
      { supplierName: { contains: sp.q } },
      { category: { contains: sp.q } },
    ];
  }

  const products = await prisma.product.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: { artifacts: { orderBy: { createdAt: "desc" } } },
  });

  // Pre-render Paperclip activity panels server-side, keyed by product ID.
  const activityByProductId: Record<string, React.ReactNode> = {};
  for (const p of products) {
    activityByProductId[p.id] = <AgentActivity productId={p.id} />;
  }

  const artifactsByProductId = Object.fromEntries(
    products.map((p) => [
      p.id,
      p.artifacts.map((a) => ({
        ...a,
        createdAt: a.createdAt.toISOString(),
      })),
    ]),
  );

  return (
    <div className="mx-auto w-full max-w-[1600px] flex-1 px-6 py-8 space-y-6">
      <header className="flex items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight">Scouter</h1>
          <p className="text-sm text-muted-foreground">
            Product discovery dashboard — agentic ingestion hub for high-margin e-commerce.
          </p>
        </div>
        <a
          href="/settings"
          className="text-xs text-muted-foreground underline-offset-2 hover:underline"
        >
          Settings →
        </a>
      </header>

      <KpiCards products={products} />

      <ProductsView
        products={products}
        view={sp.view === "kanban" ? "kanban" : "table"}
        activityByProductId={activityByProductId}
        artifactsByProductId={artifactsByProductId}
      />
    </div>
  );
}
