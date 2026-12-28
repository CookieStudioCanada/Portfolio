import { paletteForVoyage } from "@/lib/voyage-theme";
import { UNCATEGORIZED_VOYAGE } from "@/lib/group-by-voyage";

export function VoyageSectionHeader({
  id,
  title,
  count,
  canEdit,
  onAddPhoto,
  onRename,
}: {
  id: string;
  title: string;
  count: number;
  canEdit?: boolean;
  onAddPhoto?: () => void;
  onRename?: () => void;
}) {
  const palette = paletteForVoyage(title);
  const sticker = title === UNCATEGORIZED_VOYAGE ? "📎" : palette.sticker;

  return (
    <header
      className="relative overflow-hidden rounded-2xl px-4 py-4 sm:px-6 sm:py-5"
      style={{ backgroundColor: palette.soft }}
    >
      <div
        className="absolute -right-4 -top-4 h-24 w-24 rounded-full opacity-40 blur-2xl"
        style={{ backgroundColor: palette.stripe }}
      />
      <div className="relative flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className="voyage-wiggle inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-xl shadow-md sm:h-12 sm:w-12 sm:text-2xl"
            aria-hidden
          >
            {sticker}
          </span>
          <div className="min-w-0">
            <h2 id={id} className="font-display text-xl font-bold break-words sm:text-3xl" style={{ color: palette.ink }}>
              {title}
            </h2>
            <p className="mt-0.5 text-sm font-medium opacity-80" style={{ color: palette.ink }}>
              {count} {count === 1 ? "publication" : "publications"}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canEdit && onAddPhoto && (
            <button
              type="button"
              onClick={onAddPhoto}
              className="voyage-touch min-h-11 rounded-full px-4 py-2 text-sm font-bold text-white shadow-md"
              style={{ backgroundColor: palette.stripe }}
            >
              + Ajouter ici
            </button>
          )}
          {canEdit && onRename && title !== UNCATEGORIZED_VOYAGE && (
            <button
              type="button"
              onClick={onRename}
              className="voyage-touch min-h-11 rounded-full border-2 bg-white/90 px-4 py-2 text-sm font-bold"
              style={{ borderColor: palette.stripe, color: palette.ink }}
            >
              Renommer
            </button>
          )}
          <div
            className="hidden h-1.5 min-w-[4rem] max-w-[8rem] flex-1 rounded-full sm:block sm:max-w-[12rem]"
            style={{ backgroundColor: palette.stripe }}
          />
        </div>
      </div>
    </header>
  );
}