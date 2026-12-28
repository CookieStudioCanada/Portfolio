import type { PhotoListItem } from "@/lib/photo-types";

export const UNCATEGORIZED_VOYAGE = "Sans chapitre";

const LEGACY_UNCATEGORIZED = new Set(["Uncategorized", "Non classé"]);

export type VoyageSection = {
  title: string;
  photos: PhotoListItem[];
  latestSortKey: number;
};

function sortKey(photo: PhotoListItem): number {
  const dateStr = photo.taken_on ?? photo.created_at.slice(0, 10);
  const ts = Date.parse(dateStr.includes("T") ? dateStr : `${dateStr}T12:00:00`);
  return Number.isFinite(ts) ? ts : 0;
}

/** Group API photos into voyage sections, newest voyage first. */
export function groupPhotosByVoyage(photos: PhotoListItem[]): VoyageSection[] {
  const byTrip = new Map<string, PhotoListItem[]>();

  for (const photo of photos) {
    const raw = photo.trip_name?.trim() ?? "";
    const title =
      raw === "" || LEGACY_UNCATEGORIZED.has(raw) ? UNCATEGORIZED_VOYAGE : raw;
    const list = byTrip.get(title) ?? [];
    list.push(photo);
    byTrip.set(title, list);
  }

  const sections: VoyageSection[] = [];
  for (const [title, items] of byTrip) {
    const latestSortKey = Math.max(...items.map(sortKey), 0);
    sections.push({ title, photos: items, latestSortKey });
  }

  sections.sort((a, b) => b.latestSortKey - a.latestSortKey);

  const uncatIdx = sections.findIndex((s) => s.title === UNCATEGORIZED_VOYAGE);
  if (uncatIdx >= 0 && sections.length > 1) {
    const [uncat] = sections.splice(uncatIdx, 1);
    sections.push(uncat);
  }

  return sections;
}