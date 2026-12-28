import { paletteForVoyage } from "@/lib/voyage-theme";
import { UNCATEGORIZED_VOYAGE } from "@/lib/group-by-voyage";

export function VoyageSectionHeader({ id, title, count }: { id: string; title: string; count: number }) {
  const palette = paletteForVoyage(title);
  const sticker = title === UNCATEGORIZED_VOYAGE ? "📎" : palette.sticker;

  return (
    <header className="relative overflow-hidden rounded-2xl px-4 py-4 sm:px-6 sm:py-5" style={{ backgroundColor: palette.soft }}>
      <div
        className="absolute -right-4 -top-4 h-24 w-24 rounded-full opacity-40 blur-2xl"
        style={{ backgroundColor: palette.stripe }}
      />
      <div className="relative flex flex-wrap items-end justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="voyage-wiggle inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-2xl shadow-md" aria-hidden>
            {sticker}
          </span>
          <div>
            <h2 id={id} className="font-display text-2xl font-bold sm:text-3xl" style={{ color: palette.ink }}>
              {title}
            </h2>
            <p className="mt-0.5 text-sm font-medium opacity-80" style={{ color: palette.ink }}>
              {count} {count === 1 ? "photo" : "photos"}
            </p>
          </div>
        </div>
        <div className="h-1.5 flex-1 min-w-[4rem] max-w-[8rem] rounded-full sm:max-w-[12rem]" style={{ backgroundColor: palette.stripe }} />
      </div>
    </header>
  );
}