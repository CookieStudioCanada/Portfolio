import { UNCATEGORIZED_VOYAGE } from "@/lib/group-by-voyage";

export const UNCATEGORIZED_SECTION_KEY = "__sans_chapitre__";

export function sectionKeyFromTitle(title: string): string {
  if (title === UNCATEGORIZED_VOYAGE) return UNCATEGORIZED_SECTION_KEY;
  return title.trim();
}

export function sectionTitleFromKey(key: string): string {
  if (key === UNCATEGORIZED_SECTION_KEY) return UNCATEGORIZED_VOYAGE;
  return key;
}