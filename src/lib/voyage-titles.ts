import { UNCATEGORIZED_VOYAGE } from "@/lib/group-by-voyage";

const LEGACY_UNCATEGORIZED = new Set(["Uncategorized", "Non classé"]);

export function isUncategorizedTripName(tripName: string | null | undefined): boolean {
  const raw = tripName?.trim() ?? "";
  return raw === "" || LEGACY_UNCATEGORIZED.has(raw);
}

/** SQL filter value: empty trip_name in DB maps to the uncategorized section title. */
export function dbTripNameForSectionTitle(title: string): string | null {
  if (title === UNCATEGORIZED_VOYAGE) return null;
  return title.trim() || null;
}