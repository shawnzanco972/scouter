import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/margin";

type Product = {
  status: string;
  netMarginPotential: number;
  moqThreshold: number;
  supplierRegion: string;
  shippingTimeDays: number;
  currency: string;
};

export function KpiCards({ products }: { products: Product[] }) {
  const total = products.length;
  const pending = products.filter((p) => p.status === "Pending_Review").length;
  const scaling = products.filter((p) => p.status === "Scaling").length;
  const moqEligible = products.filter((p) => p.moqThreshold > 0).length;
  const avgMargin =
    total === 0
      ? 0
      : products.reduce((sum, p) => sum + p.netMarginPotential, 0) / total;
  const fastDomestic = products.filter(
    (p) =>
      p.shippingTimeDays > 0 &&
      p.shippingTimeDays <= 5 &&
      (p.supplierRegion === "US_Domestic" || p.supplierRegion === "EU_Domestic"),
  ).length;

  const items = [
    { label: "Total Products", value: total.toString() },
    { label: "Pending Review", value: pending.toString() },
    { label: "Scaling", value: scaling.toString() },
    { label: "MOQ Eligible", value: moqEligible.toString() },
    { label: "Avg Net Margin", value: formatCurrency(avgMargin, "USD") },
    { label: "Fast Domestic (≤5d)", value: fastDomestic.toString() },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
      {items.map((item) => (
        <Card key={item.label} className="gap-2">
          <CardHeader className="pb-0">
            <CardTitle className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {item.label}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold tabular-nums">
              {item.value}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
