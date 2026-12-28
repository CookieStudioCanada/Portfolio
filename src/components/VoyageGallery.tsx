"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PhotoListItem } from "@/lib/photo-types";
import { preparePhotoForUpload } from "@/lib/resize-image";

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
    fetch("/api/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((data: { canEdit?: boolean }) => setCanEdit(Boolean(data.canEdit)))
      .catch(() => setCanEdit(false));
  }, [refresh]);

  async function handleDelete(id: string) {
    if (!confirm("Remove this photo from your gallery?")) return;
    const res = await fetch(`/api/photos/${id}`, { method: "DELETE" });
    if (!res.ok) {
      setError("Could not delete photo.");
      return;
    }
    setPhotos((prev) => prev.filter((p) => p.id !== id));
  }

  return (
    <div className="min-h-full flex flex-col bg-[#f4f0e8] text-[#1c2b2a]">
      <header className="sticky top-0 z-20 border-b border-[#d4cdc0]/80 bg-[#f4f0e8]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div>
            <p className="font-serif text-xs uppercase tracking-[0.2em] text-[#5c7a78]">Project Voyage</p>
            <h1 className="font-serif text-2xl font-medium tracking-tight text-[#0f3d3a]">Trip memories</h1>
          </div>
          {canEdit && (
            <button
              type="button"
              onClick={() => setUploadOpen(true)}
              className="rounded-full bg-[#0f5c55] px-4 py-2 text-sm font-medium text-[#f4f0e8] shadow-sm transition hover:bg-[#0d4e48] active:scale-[0.98]"
            >
              Add photo
            </button>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-16 pt-6 sm:px-6">
        {error && (
          <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
            {error}
          </p>
        )}

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="aspect-square animate-pulse rounded-2xl bg-[#e5ddd0]" />
            ))}
          </div>
        ) : photos.length === 0 ? (
          <EmptyState canEdit={canEdit} onUpload={() => setUploadOpen(true)} />
        ) : (
          <ul className="flex flex-col gap-8 sm:gap-10">
            {photos.map((photo) => (
              <li
                key={photo.id}
                className="overflow-hidden rounded-2xl border border-[#ddd5c8] bg-white shadow-[0_8px_30px_rgba(15,61,58,0.06)]"
              >
                <PhotoFrame
                  src={photoImageUrl(photo.id)}
                  alt={photo.caption || photo.trip_name || "Trip photo"}
                />
                <div className="space-y-2 px-4 py-4 sm:px-5">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#5c7a78]">
                    {photo.trip_name && (
                      <span className="font-medium text-[#0f5c55]">{photo.trip_name}</span>
                    )}
                    {photo.location && <span>{photo.location}</span>}
                    {photo.taken_on && <span>{formatDate(photo.taken_on)}</span>}
                  </div>
                  {photo.caption && (
                    <p className="text-[15px] leading-relaxed text-[#1c2b2a]">{photo.caption}</p>
                  )}
                  {canEdit && (
                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        onClick={() => handleDelete(photo.id)}
                        className="text-xs text-[#8a8174] underline-offset-2 hover:text-[#0f5c55] hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>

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

function PhotoFrame({ src, alt }: { src: string; alt: string }) {
  return (
    <div className="relative aspect-[4/5] w-full bg-[#ebe4d9] sm:aspect-square">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} className="h-full w-full object-cover" loading="lazy" decoding="async" />
    </div>
  );
}

function EmptyState({ canEdit, onUpload }: { canEdit: boolean; onUpload: () => void }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-[#c9bfae] bg-white/60 px-6 py-16 text-center">
      <p className="font-serif text-3xl text-[#0f3d3a]">Your voyage starts here</p>
      <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#5c7a78]">
        Anyone with your site link can view trip photos. Only you can add or remove them when signed in as the owner.
      </p>
      {canEdit && (
        <button
          type="button"
          onClick={onUpload}
          className="mt-8 rounded-full bg-[#0f5c55] px-6 py-2.5 text-sm font-medium text-[#f4f0e8] hover:bg-[#0d4e48]"
        >
          Upload your first photo
        </button>
      )}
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
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#0f3d3a]/40 p-4 sm:items-center">
      <div
        className="w-full max-w-lg rounded-2xl bg-[#faf8f4] shadow-xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="upload-title"
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-4 p-5 sm:p-6">
          <div className="flex items-start justify-between gap-2">
            <h2 id="upload-title" className="font-serif text-xl text-[#0f3d3a]">
              New trip photo
            </h2>
            <button
              type="button"
              onClick={onClose}
              disabled={uploading}
              className="text-[#8a8174] hover:text-[#0f3d3a]"
              aria-label="Close"
            >
              ✕
            </button>
          </div>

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
            <span className="text-[#5c7a78]">Caption</span>
            <textarea
              name="caption"
              rows={2}
              className="mt-1 w-full resize-none rounded-xl border border-[#ddd5c8] bg-white px-3 py-2 text-sm outline-none ring-[#0f5c55]/30 focus:ring-2"
              placeholder="What made this moment special?"
            />
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm">
              <span className="text-[#5c7a78]">Trip name</span>
              <input
                name="trip_name"
                className="mt-1 w-full rounded-xl border border-[#ddd5c8] bg-white px-3 py-2 text-sm outline-none ring-[#0f5c55]/30 focus:ring-2"
                placeholder="Summer in Lisbon"
              />
            </label>
            <label className="block text-sm">
              <span className="text-[#5c7a78]">Location</span>
              <input
                name="location"
                className="mt-1 w-full rounded-xl border border-[#ddd5c8] bg-white px-3 py-2 text-sm outline-none ring-[#0f5c55]/30 focus:ring-2"
                placeholder="Alfama, Portugal"
              />
            </label>
          </div>

          <label className="block text-sm">
            <span className="text-[#5c7a78]">Date</span>
            <input
              name="taken_on"
              type="date"
              className="mt-1 w-full rounded-xl border border-[#ddd5c8] bg-white px-3 py-2 text-sm outline-none ring-[#0f5c55]/30 focus:ring-2"
            />
          </label>

          <button
            type="submit"
            disabled={uploading || !preview}
            className="rounded-full bg-[#0f5c55] py-3 text-sm font-medium text-[#f4f0e8] disabled:cursor-not-allowed disabled:opacity-50"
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
      className={`relative flex min-h-[180px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed transition ${
        dragOver ? "border-[#0f5c55] bg-[#e8f3f1]" : "border-[#d4cdc0] bg-white"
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
        <p className="px-4 text-center text-sm text-[#5c7a78]">
          Drag a photo here or tap to choose
        </p>
      )}
    </div>
  );
}