import { paletteForVoyage } from "@/lib/voyage-theme";
import { UNCATEGORIZED_VOYAGE } from "@/lib/group-by-voyage";
import { sectionKeyFromTitle } from "@/lib/voyage-section-key";

export const EMOJI_MENU_GROUPS: { label: string; emojis: string[] }[] = [
  {
    label: "Voyage",
    emojis: ["✈️", "🧳", "🎒", "🚢", "🚂", "🚗", "🛫", "🗺️", "🧭", "⛵", "🚁", "🏕️"],
  },
  {
    label: "Lieux",
    emojis: ["🗽", "🗼", "🌴", "🏔️", "🌊", "☀️", "🌺", "🌃", "🏖️", "🏙️", "⛰️", "🌋"],
  },
  {
    label: "Moments",
    emojis: ["📸", "🎉", "🍕", "🍺", "☕", "🎭", "🎡", "🦞", "🍣", "🥐", "🎶", "❤️"],
  },
  {
    label: "Divers",
    emojis: ["📎", "⭐", "🔥", "💫", "🌍", "🇺🇸", "🇨🇦", "🇫🇷", "🎯", "🏆", "🎨", "🦄"],
  },
];

const PICKER_EMOJIS = EMOJI_MENU_GROUPS.flatMap((g) => g.emojis);

export function defaultIconForTitle(title: string): string {
  if (title === UNCATEGORIZED_VOYAGE) return "📎";
  return paletteForVoyage(title).sticker;
}

export function iconForSection(title: string, overrides: Record<string, string>): string {
  const key = sectionKeyFromTitle(title);
  return overrides[key] ?? defaultIconForTitle(title);
}

export function sanitizeSectionIcon(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const grapheme = [...trimmed][0];
  return grapheme ?? null;
}

export { PICKER_EMOJIS };