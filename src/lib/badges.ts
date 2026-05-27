export function strategyTone(s: string) {
  const map: Record<string, string> = {
    Fast_Dropship: "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200",
    MOQ_Required: "bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-200",
    Hybrid: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-200",
  };
  return map[s] ?? "bg-zinc-100 text-zinc-800";
}

export function statusTone(s: string) {
  const map: Record<string, string> = {
    Pending_Review: "bg-zinc-100 text-zinc-700",
    Approved_For_Testing: "bg-amber-100 text-amber-800",
    Rejected: "bg-red-100 text-red-800",
    Scaling: "bg-emerald-100 text-emerald-800",
  };
  return map[s] ?? "bg-zinc-100 text-zinc-700";
}

export function regionTone(r: string) {
  if (r === "US_Domestic" || r === "EU_Domestic")
    return "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200";
  if (r === "CN_Overseas")
    return "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200";
  return "bg-zinc-100 text-zinc-700";
}

export function shippingTone(days: number) {
  if (days <= 5) return "bg-emerald-100 text-emerald-800";
  if (days <= 14) return "bg-amber-100 text-amber-800";
  return "bg-red-100 text-red-800";
}

export function packagingTone(p: string) {
  if (p === "Custom_Branded") return "bg-emerald-100 text-emerald-800";
  if (p === "Neutral_Outer_Packaging") return "bg-amber-100 text-amber-800";
  return "bg-red-100 text-red-800";
}

export function marginTone(m: number) {
  if (m > 10) return "text-emerald-600 dark:text-emerald-400";
  if (m >= 0) return "text-amber-600 dark:text-amber-400";
  return "text-red-600 dark:text-red-400";
}

export function handoffTone(s: string) {
  if (s === "Live") return "bg-emerald-600 text-white";
  if (s === "Not_Sent") return "bg-zinc-200 text-zinc-700";
  return "bg-blue-100 text-blue-800";
}

export function humanize(s: string) {
  return s.replace(/_/g, " ");
}
