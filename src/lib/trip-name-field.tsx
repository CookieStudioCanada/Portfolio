const listId = "voyage-trip-names";

export function TripNameField({
  name = "trip_name",
  defaultValue = "",
  sectionHints,
  className,
}: {
  name?: string;
  defaultValue?: string;
  sectionHints: string[];
  className?: string;
}) {
  const hints = sectionHints.filter((s) => s !== "Sans chapitre");
  return (
    <>
      <input
        name={name}
        list={listId}
        defaultValue={defaultValue}
        autoComplete="off"
        placeholder="NYC, Lisbonne…"
        className={
          className ??
          "mt-1.5 w-full rounded-xl border-2 border-[#6C5CE7]/25 bg-[#FFF8F0] px-3 py-3 text-base outline-none focus:border-[#6C5CE7] focus:ring-2 focus:ring-[#6C5CE7]/20"
        }
      />
      <datalist id={listId}>
        {hints.map((hint) => (
          <option key={hint} value={hint} />
        ))}
      </datalist>
    </>
  );
}