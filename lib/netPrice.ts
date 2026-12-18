import type { College } from "./types";

/**
 * College Scorecard's own household-income bands for average net price, in its
 * own key strings. Shared by the profile's aid section and the homepage price
 * comparison so the two can't label the same band differently.
 */
export const INCOME_BANDS: { key: string; label: string }[] = [
  { key: "0-30000", label: "Under $30,000" },
  { key: "30001-48000", label: "$30,001 – $48,000" },
  { key: "48001-75000", label: "$48,001 – $75,000" },
  { key: "75001-110000", label: "$75,001 – $110,000" },
  { key: "110001-plus", label: "Over $110,000" },
];

/** "all" means Scorecard's overall average across every aided student, not a band. */
export type IncomeChoice = "all" | (typeof INCOME_BANDS)[number]["key"];

export interface NetPrice {
  /** null when Scorecard reports nothing for this school and band. */
  value: number | null;
  year: string | null;
}

export function netPriceFor(college: College, income: IncomeChoice): NetPrice {
  const sc = college.scorecard;
  if (!sc) return { value: null, year: null };
  if (income === "all") {
    const m = sc.netPriceOverall;
    // Guard against Scorecard's consumer.overall_median, a median across many
    // schools rather than this school's own average. The import no longer
    // stores it (scripts/import-scorecard.mjs); this keeps it off the page if
    // it ever comes back.
    const source = m?.provenance?.source ?? "";
    if (!source || source.includes("overall_median")) return { value: null, year: null };
    return { value: m.value ?? null, year: m.provenance?.year ?? null };
  }
  const band = sc.netPriceByIncomeBand;
  const v = band?.value?.[income];
  return { value: typeof v === "number" ? v : null, year: band?.provenance?.year ?? null };
}

/**
 * Scorecard's net price for a public school is what in-state students paid:
 * it is computed from the in-state tuition charge. UC and CSU are public.
 */
export function isPublic(college: College): boolean {
  return college.system !== "Private";
}

export function formatUsd(n: number): string {
  return n < 0 ? `-$${Math.abs(n).toLocaleString()}` : `$${n.toLocaleString()}`;
}
