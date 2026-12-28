"use client";

import { useEffect, useRef } from "react";
import { EMOJI_MENU_GROUPS } from "@/lib/voyage-icons";

export function SectionEmojiMenu({
  title,
  currentIcon,
  onClose,
  onPick,
}: {
  title: string;
  currentIcon: string;
  onClose: () => void;
  onPick: (icon: string) => void;
}) {
  const nativeEmojiRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const t = window.setTimeout(() => nativeEmojiRef.current?.focus(), 150);
    return () => window.clearTimeout(t);
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 flex max-w-[100vw] items-end justify-center overflow-x-hidden overscroll-none bg-[#1e1b4b]/50 backdrop-blur-sm"
      role="presentation"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-x-hidden rounded-t-3xl border-4 border-b-0 border-[#6C5CE7]/35 bg-white shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-label={`Menu emoji pour ${title}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mt-2 h-1.5 w-12 rounded-full bg-[#6C5CE7]/25" aria-hidden />
        <div className="flex items-center justify-between px-4 py-3">
          <div>
            <p className="font-display text-lg font-bold text-[#1e1b4b]">Icône · {title}</p>
            <p className="text-sm text-[#6C5CE7]">Actuel : {currentIcon}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="voyage-touch flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xl font-bold text-[#6C5CE7]"
            aria-label="Fermer"
          >
            ✕
          </button>
        </div>

        <div className="max-h-[min(58dvh,400px)] overflow-x-hidden overflow-y-auto px-3 pt-1">
          {EMOJI_MENU_GROUPS.map((group) => (
            <section key={group.label} className="mb-3">
              <h3 className="mb-1.5 px-1 text-xs font-bold uppercase tracking-wide text-[#6C5CE7]">{group.label}</h3>
              <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-8">
                {group.emojis.map((emoji) => (
                  <button
                    key={`${group.label}-${emoji}`}
                    type="button"
                    onClick={() => onPick(emoji)}
                    className={`voyage-touch flex aspect-square items-center justify-center rounded-xl text-[1.65rem] leading-none transition active:scale-95 ${
                      currentIcon === emoji ? "bg-[#6C5CE7]/25 ring-2 ring-[#6C5CE7]" : "bg-[#FFF8F0]"
                    }`}
                    aria-label={`Choisir ${emoji}`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>

        <div className="border-t border-[#6C5CE7]/15 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <label className="block text-sm font-bold text-[#1e1b4b]">
            <span className="flex items-center gap-2">
              <span aria-hidden>⌨️</span> Clavier emoji
            </span>
            <input
              ref={nativeEmojiRef}
              type="text"
              inputMode="text"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              className="mt-1.5 w-full max-w-full rounded-xl border-2 border-[#6C5CE7]/25 bg-[#FFF8F0] px-3 py-3 text-2xl outline-none focus:border-[#6C5CE7]"
              placeholder="😀"
              onChange={(e) => {
                const g = [...e.target.value.trim()][0];
                if (g) onPick(g);
              }}
            />
          </label>
          <p className="mt-1 text-xs text-[#6C5CE7]">Touchez un emoji : enregistrement immédiat.</p>
        </div>
      </div>
    </div>
  );
}