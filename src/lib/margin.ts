export function computeNetMargin(input: {
  targetRetailPrice: number;
  costOfGoodsSold: number;
  estimatedCPA: number;
}): number {
  return Number(
    (input.targetRetailPrice - input.costOfGoodsSold - input.estimatedCPA).toFixed(2),
  );
}

export function formatCurrency(value: number, currency = "USD"): string {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${currency} ${value.toFixed(2)}`;
  }
}
