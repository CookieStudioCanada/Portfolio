"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { groupPhotosByVoyage, UNCATEGORIZED_VOYAGE } from "@/lib/group-by-voyage";
import type { PhotoListItem } from "@/lib/photo-types";
import { preparePhotoForUpload } from "@/lib/resize-image";

type ViewMode = "feed" | "grid";

function slugify(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "section";
}

function VoyageSectionHeader({ id, title, count }: { id: string; title: string; count: number }) {
  return (
    <header className="border-b border-[#d8cfc0]/80 pb-3">
      <h2 id={id} className="font-serif text-2xl font-semibold tracking-tight text-[#0f2e2c] sm:text-3xl">
        {title}
      </h2>
      <p className="mt-1 text-sm text-[#5f726f]">
        {count} {count === 1 ? "photo" : "photos"}
      </p>
    </header>
  );
}

function formatDate(value: string | null) {
  if (!value) return "";
  try {
    return new Intl.DateTimeFormat("en-CA", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(new Date(value + (value.length === 10 ? "T12:00:00" : "")));
  } catch {
    return value;
  }
}

function photoImageUrl(id: string) {
  return `/api/photos/${id}/image`;
}

export function VoyageGallery() {
  const [photos, setPhotos] = useState<PhotoListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [canEdit, setCanEdit] = useState(false);
  const [ownerLoginOpen, setOwnerLoginOpen] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [view, setView] = useState<ViewMode>("feed");

  const refreshAccess = useCallback(async () => {
    const res = await fetch("/api/me", { cache: "no-store", credentials: "same-origin" });
    const data = (await res.json()) as { canEdit?: boolean; ownerLoginAvailable?: boolean };
    setCanEdit(Boolean(data.canEdit));
    return data;
  }, []);

  const refresh = useCallback(async () => {
    setError(null);
    const res = await fetch("/api/photos", { cache: "no-store" });
    if (!res.ok) throw new Error("Could not load photos");
    const data = (await res.json()) as { photos: PhotoListItem[] };
    setPhotos(data.photos);
  }, []);

  useEffect(() => {
    refresh()
      .catch(() => setError("Could not load your trip photos."))
      .finally(() => setLoading(false));
    refreshAccess().catch(() => setCanEdit(false));
  }, [refresh, refreshAccess]);

  async function handleDelete(id: string) {
    if (!confirm("Remove this photo from your gallery?")) return;
    const res = await fetch(`/api/photos/${id}`, { method: "DELETE" });
    if (!res.ok) {
      setError("Could not delete photo.");
      return;
    }
    setPhotos((prev) => prev.filter((p) => p.id !== id));
  }

  const voyageSections = useMemo(() => groupPhotosByVoyage(photos), [photos]);

  return (
    <div className="voyage-grain relative flex min-h-full flex-col">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-gradient-to-b from-[#0d5c54]/12 to-transparent" />

      <header className="sticky top-0 z-20 border-b border-[#d8cfc0]/70 bg-[#eee8dc]/75 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-4 sm:px-8">
          <div>
            <p className="font-serif text-[11px] font-semibold uppercase tracking-[0.28em] text-[#0d5c54]">
              Voyage
            </p>
            <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#0f2e2c] sm:text-[2rem]">
              Trip memories
            </h1>
          </div>
          <div className="flex items-center gap-2">
            {photos.length > 0 && (
              <div className="rounded-full border border-[#d8cfc0] bg-[#faf7f1]/90 p-0.5">
                <ViewToggle view={view} onChange={setView} />
              </div>
            )}
            {canEdit ? (
              <button
                type="button"
                onClick={() => setUploadOpen(true)}
                className="hidden rounded-full bg-[#0d5c54] px-5 py-2.5 text-sm font-medium text-[#f4f0e8] shadow-[0_4px_14px_rgba(13,92,84,0.35)] transition hover:bg-[#0a4a44] active:scale-[0.98] sm:inline-flex"
              >
                Add photo
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setOwnerLoginOpen(true)}
                className="hidden rounded-full border border-[#0d5c54] bg-white/80 px-4 py-2 text-sm font-medium text-[#0d5c54] sm:inline-flex"
              >
                Owner login
              </button>
            )}
          </div>
        </div>
      </header>

      <section className="relative mx-auto w-full max-w-5xl px-4 pb-4 pt-6 sm:px-8 sm:pt-8">
        <p className="max-w-xl font-serif text-lg leading-snug text-[#3d4f4d] sm:text-xl">
          A living atlas of places you&apos;ve been—shared with anyone who has your link.
        </p>
        {photos.length > 0 && (
          <p className="mt-2 text-sm text-[#5f726f]">
            {voyageSections.length} {voyageSections.length === 1 ? "voyage" : "voyages"} · {photos.length}{" "}
            {photos.length === 1 ? "photo" : "photos"}
          </p>
        )}
      </section>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-24 pt-2 sm:px-8 sm:pb-16">
        {error && (
          <p className="mb-4 rounded-xl border border-red-200/80 bg-red-50/90 px-4 py-3 text-sm text-red-900" role="alert">
            {error}
          </p>
        )}

        {loading ? (
          <LoadingSkeleton view={view} />
        ) : photos.length === 0 ? (
          <EmptyState canEdit={canEdit} onUpload={() => setUploadOpen(true)} />
        ) : (
          <div className="flex flex-col gap-14 sm:gap-16">
            {voyageSections.map((section) => (
              <section key={section.title} aria-labelledby={`voyage-${slugify(section.title)}`}>
                <VoyageSectionHeader id={`voyage-${slugify(section.title)}`} title={section.title} count={section.photos.length} />
                {view === "grid" ? (
                  <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
                    {section.photos.map((photo) => (
                      <GridCard
                        key={photo.id}
                        photo={photo}
                        canEdit={canEdit}
                        showTripName={section.title === UNCATEGORIZED_VOYAGE}
                        onDelete={() => handleDelete(photo.id)}
                      />
                    ))}
                  </ul>
                ) : (
                  <ul className="mt-4 flex flex-col gap-10 sm:gap-11">
                    {section.photos.map((photo) => (
                      <FeedCard
                        key={photo.id}
                        photo={photo}
                        canEdit={canEdit}
                        showTripName={section.title === UNCATEGORIZED_VOYAGE}
                        onDelete={() => handleDelete(photo.id)}
                      />
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>
        )}
      </main>

      {canEdit ? (
        <button
          type="button"
          onClick={() => setUploadOpen(true)}
          className="fixed bottom-6 right-5 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-[#0d5c54] text-2xl text-white shadow-[0_8px_24px_rgba(13,92,84,0.45)] transition hover:bg-[#0a4a44] active:scale-95 sm:hidden"
          aria-label="Add photo"
        >
          +
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOwnerLoginOpen(true)}
          className="fixed bottom-6 right-5 z-30 rounded-full border-2 border-[#0d5c54] bg-[#faf7f1] px-4 py-3 text-sm font-semibold text-[#0d5c54] shadow-lg sm:hidden"
        >
          Owner
        </button>
      )}

      <footer className="border-t border-[#d8cfc0]/60 py-8 text-center text-xs text-[#7a8785]">
        Project Voyage · Pierre-Marc
      </footer>

      {ownerLoginOpen && (
        <OwnerLoginDialog
          error={loginError}
          onClose={() => {
            setOwnerLoginOpen(false);
            setLoginError(null);
          }}
          onLogin={async (password) => {
            setLoginError(null);
            const res = await fetch("/api/owner/login", {
              method: "POST",
              credentials: "same-origin",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ password }),
            });
            const body = (await res.json()) as { error?: string };
            if (!res.ok) {
              setLoginError(body.error || "Login failed");
              return;
            }
            await refreshAccess();
            setOwnerLoginOpen(false);
          }}
        />
      )}

      {uploadOpen && (
        <UploadDialog
          uploading={uploading}
          onClose={() => !uploading && setUploadOpen(false)}
          onSubmit={async (form) => {
            setUploading(true);
            setError(null);
            try {
              const res = await fetch("/api/photos", { method: "POST", body: form });
              const body = (await res.json()) as { error?: string; photo?: PhotoListItem };
              if (!res.ok) throw new Error(body.error || "Upload failed");
              if (body.photo) setPhotos((prev) => [body.photo!, ...prev]);
              setUploadOpen(false);
            } catch (e) {
              setError(e instanceof Error ? e.message : "Upload failed");
            } finally {
              setUploading(false);
            }
          }}
        />
      )}
    </div>
  );
}

function ViewToggle({ view, onChange }: { view: ViewMode; onChange: (v: ViewMode) => void }) {
  return (
    <>
      <button
        type="button"
        onClick={() => onChange("feed")}
        className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
          view === "feed" ? "bg-[#0d5c54] text-white" : "text-[#5f726f] hover:text-[#0d5c54]"
        }`}
      >
        Feed
      </button>
      <button
        type="button"
        onClick={() => onChange("grid")}
        className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
          view === "grid" ? "bg-[#0d5c54] text-white" : "text-[#5f726f] hover:text-[#0d5c54]"
        }`}
      >
        Grid
      </button>
    </>
  );
}

function MetaRow({ photo, showTripName = true }: { photo: PhotoListItem; showTripName?: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {showTripName && photo.trip_name && (
        <span className="rounded-full bg-[#e3f0ee] px-2.5 py-0.5 text-xs font-medium text-[#0d5c54]">
          {photo.trip_name}
        </span>
      )}
      {photo.location && (
        <span className="text-sm text-[#5f726f]">{photo.location}</span>
      )}
      {photo.taken_on && (
        <span className="text-sm tabular-nums text-[#8a9492]">{formatDate(photo.taken_on)}</span>
      )}
    </div>
  );
}

function FeedCard({
  photo,
  canEdit,
  showTripName,
  onDelete,
}: {
  photo: PhotoListItem;
  canEdit: boolean;
  showTripName: boolean;
  onDelete: () => void;
}) {
  return (
    <li className="overflow-hidden rounded-[1.25rem] border border-[#d8cfc0]/90 bg-[#faf7f1] shadow-[0_12px_40px_rgba(15,46,44,0.08)]">
      <PhotoFrame src={photoImageUrl(photo.id)} alt={photo.caption || photo.trip_name || "Trip photo"} tall />
      <div className="space-y-3 px-5 py-5">
        <MetaRow photo={photo} showTripName={showTripName} />
        {photo.caption && <p className="text-[15px] leading-relaxed text-[#142422]">{photo.caption}</p>}
        {canEdit && (
          <div className="flex justify-end border-t border-[#ebe4d9] pt-3">
            <button
              type="button"
              onClick={onDelete}
              className="text-xs font-medium text-[#8a8174] hover:text-[#0d5c54]"
            >
              Remove
            </button>
          </div>
        )}
      </div>
    </li>
  );
}

function GridCard({
  photo,
  canEdit,
  showTripName,
  onDelete,
}: {
  photo: PhotoListItem;
  canEdit: boolean;
  showTripName: boolean;
  onDelete: () => void;
}) {
  return (
    <li className="group relative aspect-square overflow-hidden rounded-xl bg-[#ebe4d9] shadow-sm">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={photoImageUrl(photo.id)}
        alt={photo.caption || photo.trip_name || "Trip photo"}
        className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
        loading="lazy"
      />
      <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-[#0f2e2c]/85 via-[#0f2e2c]/20 to-transparent p-3 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
        {showTripName && photo.trip_name && <p className="font-serif text-sm text-white">{photo.trip_name}</p>}
        {photo.location && <p className="text-xs text-white/80">{photo.location}</p>}
        {canEdit && (
          <button
            type="button"
            onClick={onDelete}
            className="mt-2 self-end text-[10px] font-medium uppercase tracking-wide text-white/90"
          >
            Remove
          </button>
        )}
      </div>
    </li>
  );
}

function PhotoFrame({ src, alt, tall }: { src: string; alt: string; tall?: boolean }) {
  return (
    <div className={`relative w-full bg-[#e8e0d4] ${tall ? "aspect-[4/5] sm:aspect-[5/4]" : "aspect-square"}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} className="h-full w-full object-cover" loading="lazy" decoding="async" />
    </div>
  );
}

function LoadingSkeleton({ view }: { view: ViewMode }) {
  if (view === "grid") {
    return (
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="aspect-square animate-pulse rounded-xl bg-[#ddd5c8]/80" />
        ))}
      </div>
    );
  }
  return (
    <div className="space-y-8">
      {[0, 1].map((i) => (
        <div key={i} className="overflow-hidden rounded-[1.25rem] border border-[#d8cfc0]/50 bg-[#faf7f1]/60">
          <div className="aspect-[4/5] animate-pulse bg-[#ddd5c8]/80 sm:aspect-[5/4]" />
          <div className="space-y-2 p-5">
            <div className="h-4 w-32 animate-pulse rounded bg-[#ddd5c8]/80" />
            <div className="h-3 w-full animate-pulse rounded bg-[#ddd5c8]/60" />
          </div>
        </div>
      ))}
    </div>
  );
}

function EmptyState({ canEdit, onUpload }: { canEdit: boolean; onUpload: () => void }) {
  return (
    <div className="flex flex-col items-center rounded-[1.5rem] border border-dashed border-[#c4b8a8] bg-[#faf7f1]/80 px-8 py-20 text-center shadow-inner">
      <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-[#e3f0ee] font-serif text-3xl text-[#0d5c54]">
        ✦
      </div>
      <p className="font-serif text-3xl font-medium text-[#0f2e2c]">Your voyage starts here</p>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-[#5f726f]">
        Anyone with your link can browse. Sign in as the gallery owner to upload the first chapter.
      </p>
      {canEdit && (
        <button
          type="button"
          onClick={onUpload}
          className="mt-10 rounded-full bg-[#0d5c54] px-8 py-3 text-sm font-medium text-[#f4f0e8] shadow-[0_4px_14px_rgba(13,92,84,0.35)] hover:bg-[#0a4a44]"
        >
          Upload your first photo
        </button>
      )}
    </div>
  );
}

function OwnerLoginDialog({
  onClose,
  onLogin,
  error,
}: {
  onClose: () => void;
  onLogin: (password: string) => Promise<void>;
  error: string | null;
}) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0f2e2c]/50 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-sm rounded-2xl border border-[#d8cfc0] bg-[#faf7f1] p-6 shadow-2xl">
        <h2 className="font-serif text-xl text-[#0f2e2c]">Gallery owner</h2>
        <p className="mt-2 text-sm text-[#5f726f]">
          Enter your upload password to add or remove photos on this public site.
        </p>
        <label className="mt-4 block text-sm">
          <span className="font-medium text-[#5f726f]">Password</span>
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[#d8cfc0] bg-white px-3 py-2.5 text-sm outline-none ring-[#0d5c54]/25 focus:ring-2"
          />
        </label>
        {error && <p className="mt-2 text-sm text-red-800">{error}</p>}
        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-full border border-[#d8cfc0] py-2.5 text-sm text-[#5f726f]"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy || password.length === 0}
            onClick={async () => {
              setBusy(true);
              try {
                await onLogin(password);
              } finally {
                setBusy(false);
              }
            }}
            className="flex-1 rounded-full bg-[#0d5c54] py-2.5 text-sm font-medium text-white disabled:opacity-50"
          >
            {busy ? "…" : "Continue"}
          </button>
        </div>
      </div>
    </div>
  );
}

function UploadDialog({
  onClose,
  onSubmit,
  uploading,
}: {
  onClose: () => void;
  onSubmit: (form: FormData) => Promise<void>;
  uploading: boolean;
}) {
  const [preview, setPreview] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<File | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  async function pickFile(file: File) {
    const prepared = await preparePhotoForUpload(file);
    fileRef.current = prepared;
    if (preview) URL.revokeObjectURL(preview);
    setPreview(URL.createObjectURL(prepared));
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const file = fileRef.current;
    if (!file) return;
    const form = new FormData(e.currentTarget);
    form.set("image", file);
    await onSubmit(form);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#0f2e2c]/50 p-4 backdrop-blur-[2px] sm:items-center">
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#d8cfc0] bg-[#faf7f1] shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="upload-title"
      >
        <div className="border-b border-[#ebe4d9] bg-gradient-to-r from-[#e3f0ee]/80 to-[#faf7f1] px-5 py-4 sm:px-6">
          <div className="flex items-start justify-between gap-2">
            <h2 id="upload-title" className="font-serif text-2xl text-[#0f2e2c]">
              New trip photo
            </h2>
            <button
              type="button"
              onClick={onClose}
              disabled={uploading}
              className="text-[#8a8174] hover:text-[#0f2e2c]"
              aria-label="Close"
            >
              ✕
            </button>
          </div>
        </div>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4 p-5 sm:p-6">
          <DropZone
            dragOver={dragOver}
            preview={preview}
            inputRef={inputRef}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={async (e) => {
              e.preventDefault();
              setDragOver(false);
              const f = e.dataTransfer.files?.[0];
              if (f) await pickFile(f);
            }}
            onFileChange={async (e) => {
              const f = e.target.files?.[0];
              if (f) await pickFile(f);
            }}
          />

          <label className="block text-sm">
            <span className="font-medium text-[#5f726f]">Caption</span>
            <textarea
              name="caption"
              rows={2}
              className="mt-1.5 w-full resize-none rounded-xl border border-[#d8cfc0] bg-white px-3 py-2.5 text-sm outline-none ring-[#0d5c54]/25 focus:ring-2"
              placeholder="What made this moment special?"
            />
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm">
              <span className="font-medium text-[#5f726f]">Trip name (voyage section)</span>
              <input
                name="trip_name"
                className="mt-1.5 w-full rounded-xl border border-[#d8cfc0] bg-white px-3 py-2.5 text-sm outline-none ring-[#0d5c54]/25 focus:ring-2"
                placeholder="Summer in Lisbon"
              />
            </label>
            <label className="block text-sm">
              <span className="font-medium text-[#5f726f]">Location</span>
              <input
                name="location"
                className="mt-1.5 w-full rounded-xl border border-[#d8cfc0] bg-white px-3 py-2.5 text-sm outline-none ring-[#0d5c54]/25 focus:ring-2"
                placeholder="Alfama, Portugal"
              />
            </label>
          </div>

          <label className="block text-sm">
            <span className="font-medium text-[#5f726f]">Date</span>
            <input
              name="taken_on"
              type="date"
              className="mt-1.5 w-full rounded-xl border border-[#d8cfc0] bg-white px-3 py-2.5 text-sm outline-none ring-[#0d5c54]/25 focus:ring-2"
            />
          </label>

          <button
            type="submit"
            disabled={uploading || !preview}
            className="rounded-full bg-[#0d5c54] py-3.5 text-sm font-semibold text-[#f4f0e8] shadow-[0_4px_14px_rgba(13,92,84,0.35)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {uploading ? "Saving…" : "Save to gallery"}
          </button>
        </form>
      </div>
    </div>
  );
}

function DropZone({
  dragOver,
  preview,
  inputRef,
  onDragOver,
  onDragLeave,
  onDrop,
  onFileChange,
}: {
  dragOver: boolean;
  preview: string | null;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onDragOver: (e: React.DragEvent) => void;
  onDragLeave: () => void;
  onDrop: (e: React.DragEvent) => Promise<void>;
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => Promise<void>;
}) {
  const onPick = () => inputRef.current?.click();
  return (
    <div
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={`relative flex min-h-[200px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed transition ${
        dragOver ? "border-[#0d5c54] bg-[#e3f0ee]" : "border-[#d4cdc0] bg-white"
      }`}
      onClick={onPick}
      onKeyDown={(e) => e.key === "Enter" && onPick()}
      role="button"
      tabIndex={0}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
        className="hidden"
        onChange={onFileChange}
      />
      {preview ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={preview} alt="" className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <p className="px-4 text-center text-sm text-[#5f726f]">Drag a photo here or tap to choose</p>
      )}
    </div>
  );
}