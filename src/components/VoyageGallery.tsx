"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { groupPhotosByVoyage, UNCATEGORIZED_VOYAGE } from "@/lib/group-by-voyage";
import type { PhotoListItem } from "@/lib/photo-types";
import { preparePhotoForUpload } from "@/lib/resize-image";
import { TripNameField } from "@/lib/trip-name-field";
import { VoyageSectionHeader } from "@/lib/voyage-section-header";
import { paletteForVoyage } from "@/lib/voyage-theme";
import type { VoyagePalette } from "@/lib/voyage-theme";

type ViewMode = "feed" | "grid";

function slugify(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "section";
}

function formatDate(value: string | null) {
  if (!value) return "";
  try {
    return new Intl.DateTimeFormat("fr-CA", {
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
  const [uploadTripDefault, setUploadTripDefault] = useState("");
  const [editPhoto, setEditPhoto] = useState<PhotoListItem | null>(null);
  const [renameSectionTitle, setRenameSectionTitle] = useState<string | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const refreshAccess = useCallback(async () => {
    const res = await fetch("/api/me", { cache: "no-store", credentials: "same-origin" });
    const data = (await res.json()) as { canEdit?: boolean; ownerLoginAvailable?: boolean };
    setCanEdit(Boolean(data.canEdit));
    return data;
  }, []);

  const refresh = useCallback(async () => {
    setError(null);
    const res = await fetch("/api/photos", { cache: "no-store" });
    if (!res.ok) throw new Error("Impossible de charger les photos");
    const data = (await res.json()) as { photos: PhotoListItem[] };
    setPhotos(data.photos);
  }, []);

  useEffect(() => {
    refresh()
      .catch(() => setError("Impossible de charger vos photos de voyage."))
      .finally(() => setLoading(false));
    refreshAccess().catch(() => setCanEdit(false));
  }, [refresh, refreshAccess]);

  async function handleDelete(id: string) {
    if (!confirm("Retirer cette photo de la galerie ?")) return;
    const res = await fetch(`/api/photos/${id}`, { method: "DELETE" });
    if (!res.ok) {
      setError("Impossible de supprimer la photo.");
      return;
    }
    setPhotos((prev) => prev.filter((p) => p.id !== id));
  }

  const voyageSections = useMemo(() => groupPhotosByVoyage(photos), [photos]);
  const sectionHints = useMemo(
    () => voyageSections.map((s) => s.title).filter((t) => t !== UNCATEGORIZED_VOYAGE),
    [voyageSections],
  );

  function openUpload(tripName = "") {
    setUploadTripDefault(tripName);
    setUploadOpen(true);
  }

  async function handleSaveEdit(fields: {
    caption: string;
    trip_name: string;
    location: string;
    taken_on: string;
  }) {
    if (!editPhoto) return;
    setSavingEdit(true);
    setError(null);
    try {
      const res = await fetch(`/api/photos/${editPhoto.id}`, {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caption: fields.caption,
          trip_name: fields.trip_name,
          location: fields.location,
          taken_on: fields.taken_on,
        }),
      });
      const body = (await res.json()) as { error?: string; photo?: PhotoListItem };
      if (!res.ok) throw new Error(body.error || "Échec de l'enregistrement");
      if (body.photo) {
        setPhotos((prev) => prev.map((p) => (p.id === body.photo!.id ? body.photo! : p)));
      }
      setEditPhoto(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Échec de l'enregistrement");
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleRenameSection(fromTitle: string, toTitle: string) {
    setError(null);
    const res = await fetch("/api/voyages/rename", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ from_title: fromTitle, to_title: toTitle }),
    });
    const body = (await res.json()) as { error?: string };
    if (!res.ok) {
      setError(body.error || "Impossible de renommer le chapitre");
      return;
    }
    await refresh();
    setRenameSectionTitle(null);
  }

  return (
    <div className="voyage-canvas voyage-safe-bottom relative flex min-h-full min-h-[100dvh] flex-col">
      <header className="sticky top-0 z-20 border-b-4 border-[#6C5CE7]/30 bg-white/85 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-8 sm:py-4">
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-bold leading-tight tracking-tight text-[#1e1b4b] sm:text-4xl">
              Le carnet de voyage de{" "}
              <span className="bg-gradient-to-r from-[#FF6B9D] via-[#6C5CE7] to-[#00B894] bg-clip-text text-transparent">
                Pierre-Marc
              </span>
            </h1>
          </div>
          <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-end">
            {photos.length > 0 && (
              <div className="rounded-full border-2 border-[#6C5CE7]/25 bg-white p-0.5 shadow-sm">
                <ViewToggle view={view} onChange={setView} />
              </div>
            )}
            {canEdit ? (
              <button
                type="button"
                onClick={() => openUpload("")}
                className="voyage-touch hidden min-h-11 rounded-full bg-gradient-to-r from-[#FF6B9D] to-[#6C5CE7] px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-[#6C5CE7]/30 transition active:scale-95 sm:inline-flex"
              >
                + Ajouter
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setOwnerLoginOpen(true)}
                className="voyage-touch hidden min-h-11 rounded-full border-2 border-[#6C5CE7] bg-white px-4 py-2 text-sm font-bold text-[#6C5CE7] sm:inline-flex"
              >
                Accès propriétaire
              </button>
            )}
          </div>
        </div>
      </header>

      <section className="relative mx-auto w-full max-w-5xl px-4 pb-4 pt-6 sm:px-8 sm:pt-8">
        <div className="inline-block rotate-[-1deg] rounded-2xl border-2 border-dashed border-[#FDCB6E] bg-white/90 px-4 py-3 shadow-md">
          <p className="max-w-xl font-display text-lg font-semibold leading-snug text-[#1e1b4b] sm:text-xl">
            Suivez-moi dans mes aventures. 🌍
          </p>
        </div>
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
          <EmptyState canEdit={canEdit} onUpload={() => openUpload("")} />
        ) : (
          <div className="flex flex-col gap-14 sm:gap-16">
            {voyageSections.map((section) => {
              const palette = paletteForVoyage(section.title);
              return (
              <section key={section.title} aria-labelledby={`voyage-${slugify(section.title)}`}>
                <VoyageSectionHeader
                  id={`voyage-${slugify(section.title)}`}
                  title={section.title}
                  count={section.photos.length}
                  canEdit={canEdit}
                  onAddPhoto={() =>
                    openUpload(section.title === UNCATEGORIZED_VOYAGE ? "" : section.title)
                  }
                  onRename={() => setRenameSectionTitle(section.title)}
                />
                {view === "grid" ? (
                  <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
                    {section.photos.map((photo) => (
                      <GridCard
                        key={photo.id}
                        photo={photo}
                        palette={palette}
                        canEdit={canEdit}
                        showTripName={section.title === UNCATEGORIZED_VOYAGE}
                        onDelete={() => handleDelete(photo.id)}
                        onEdit={() => setEditPhoto(photo)}
                      />
                    ))}
                  </ul>
                ) : (
                  <ul className="mt-4 flex flex-col gap-10 sm:gap-11">
                    {section.photos.map((photo) => (
                      <FeedCard
                        key={photo.id}
                        photo={photo}
                        palette={palette}
                        canEdit={canEdit}
                        showTripName={section.title === UNCATEGORIZED_VOYAGE}
                        onDelete={() => handleDelete(photo.id)}
                        onEdit={() => setEditPhoto(photo)}
                      />
                    ))}
                  </ul>
                )}
              </section>
            );
            })}
          </div>
        )}
      </main>

      {canEdit ? (
        <button
          type="button"
          onClick={() => openUpload("")}
          className="voyage-touch fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-4 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#FF6B9D] to-[#6C5CE7] text-3xl font-bold text-white shadow-xl active:scale-95 sm:hidden"
          aria-label="Ajouter une photo"
        >
          +
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOwnerLoginOpen(true)}
          className="voyage-touch fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-4 z-30 min-h-11 rounded-full border-2 border-[#6C5CE7] bg-white px-4 py-3 text-sm font-bold text-[#6C5CE7] shadow-lg sm:hidden"
        >
          Clé
        </button>
      )}

      <footer className="border-t-4 border-[#FF6B9D]/20 py-8 text-center font-display text-sm font-semibold text-[#6C5CE7]">
        Avec esprit d&apos;aventure · Pierre-Marc ✨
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
              setLoginError(body.error || "Échec de la connexion");
              return;
            }
            await refreshAccess();
            setOwnerLoginOpen(false);
          }}
        />
      )}

      {renameSectionTitle && (
        <RenameSectionDialog
          currentTitle={renameSectionTitle}
          sectionHints={sectionHints}
          onClose={() => setRenameSectionTitle(null)}
          onSave={handleRenameSection}
        />
      )}

      {editPhoto && (
        <EditPhotoDialog
          photo={editPhoto}
          sectionHints={sectionHints}
          saving={savingEdit}
          onClose={() => !savingEdit && setEditPhoto(null)}
          onSave={handleSaveEdit}
        />
      )}

      {uploadOpen && (
        <UploadDialog
          key={uploadTripDefault}
          sectionHints={sectionHints}
          defaultTripName={uploadTripDefault}
          uploading={uploading}
          onClose={() => !uploading && setUploadOpen(false)}
          onSubmit={async (form) => {
            setUploading(true);
            setError(null);
            try {
              const res = await fetch("/api/photos", { method: "POST", body: form });
              const body = (await res.json()) as { error?: string; photo?: PhotoListItem };
              if (!res.ok) throw new Error(body.error || "Échec du téléversement");
              if (body.photo) setPhotos((prev) => [body.photo!, ...prev]);
              setUploadOpen(false);
            } catch (e) {
              setError(e instanceof Error ? e.message : "Échec du téléversement");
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
        className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
          view === "feed" ? "bg-gradient-to-r from-[#FF6B9D] to-[#6C5CE7] text-white" : "text-[#6C5CE7] hover:bg-[#6C5CE7]/10"
        }`}
      >
        Fil
      </button>
      <button
        type="button"
        onClick={() => onChange("grid")}
        className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
          view === "grid" ? "bg-gradient-to-r from-[#FF6B9D] to-[#6C5CE7] text-white" : "text-[#6C5CE7] hover:bg-[#6C5CE7]/10"
        }`}
      >
        Grille
      </button>
    </>
  );
}

function MetaRow({ photo, showTripName = true }: { photo: PhotoListItem; showTripName?: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {showTripName && photo.trip_name && (
        <span className="rounded-full bg-[#6C5CE7]/15 px-2.5 py-0.5 text-xs font-bold text-[#6C5CE7]">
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
  palette,
  canEdit,
  showTripName,
  onDelete,
  onEdit,
}: {
  photo: PhotoListItem;
  palette: VoyagePalette;
  canEdit: boolean;
  showTripName: boolean;
  onDelete: () => void;
  onEdit: () => void;
}) {
  return (
    <li
      className="overflow-hidden rounded-[1.25rem] border-[3px] bg-white shadow-lg"
      style={{ borderColor: palette.stripe }}
    >
      <PhotoFrame src={photoImageUrl(photo.id)} alt={photo.caption || photo.trip_name || "Photo de voyage"} tall />
      <div className="space-y-3 px-5 py-5">
        <MetaRow photo={photo} showTripName={showTripName} />
        {photo.caption && <p className="text-[15px] leading-relaxed text-[#1e1b4b]">{photo.caption}</p>}
        {canEdit && (
          <div
            className="flex flex-wrap justify-end gap-3 border-t border-dashed pt-3"
            style={{ borderColor: palette.soft }}
          >
            <button type="button" onClick={onEdit} className="voyage-touch min-h-10 text-sm font-bold text-[#6C5CE7]">
              Modifier
            </button>
            <button type="button" onClick={onDelete} className="voyage-touch min-h-10 text-sm font-bold text-[#FF6B9D]">
              Retirer
            </button>
          </div>
        )}
      </div>
    </li>
  );
}

function GridCard({
  photo,
  palette,
  canEdit,
  showTripName,
  onDelete,
  onEdit,
}: {
  photo: PhotoListItem;
  palette: VoyagePalette;
  canEdit: boolean;
  showTripName: boolean;
  onDelete: () => void;
  onEdit: () => void;
}) {
  return (
    <li
      className="group relative aspect-square overflow-hidden rounded-2xl border-[3px] bg-white"
      style={{ borderColor: palette.stripe, boxShadow: `0 10px 28px ${palette.stripe}35` }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={photoImageUrl(photo.id)}
        alt={photo.caption || photo.trip_name || "Photo de voyage"}
        className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
        loading="lazy"
      />
      <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-[#1e1b4b]/90 via-[#6C5CE7]/25 to-transparent p-3 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
        {showTripName && photo.trip_name && <p className="font-display text-sm font-bold text-white">{photo.trip_name}</p>}
        {photo.location && <p className="text-xs text-white/80">{photo.location}</p>}
        {canEdit && (
          <div className="mt-2 flex gap-2 self-end">
            <button type="button" onClick={onEdit} className="voyage-touch min-h-9 rounded-full bg-white/20 px-3 text-[11px] font-bold text-white">
              Modifier
            </button>
            <button type="button" onClick={onDelete} className="voyage-touch min-h-9 rounded-full bg-white/20 px-3 text-[11px] font-bold text-white">
              Retirer
            </button>
          </div>
        )}
      </div>
    </li>
  );
}

function PhotoFrame({ src, alt, tall }: { src: string; alt: string; tall?: boolean }) {
  return (
    <div className={`relative w-full bg-[#FDCB6E]/25 ${tall ? "aspect-[4/5] sm:aspect-[5/4]" : "aspect-square"}`}>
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
          <div key={i} className="aspect-square animate-pulse rounded-2xl bg-[#6C5CE7]/15" />
        ))}
      </div>
    );
  }
  return (
    <div className="space-y-8">
      {[0, 1].map((i) => (
        <div key={i} className="overflow-hidden rounded-[1.25rem] border-2 border-[#FF6B9D]/20 bg-white/80">
          <div className="aspect-[4/5] animate-pulse bg-[#FF6B9D]/10 sm:aspect-[5/4]" />
          <div className="space-y-2 p-5">
            <div className="h-4 w-32 animate-pulse rounded bg-[#6C5CE7]/15" />
            <div className="h-3 w-full animate-pulse rounded bg-[#00B894]/10" />
          </div>
        </div>
      ))}
    </div>
  );
}

function EmptyState({ canEdit, onUpload }: { canEdit: boolean; onUpload: () => void }) {
  return (
    <div className="flex flex-col items-center rounded-[1.5rem] border-4 border-dashed border-[#6C5CE7]/40 bg-white/90 px-8 py-20 text-center shadow-xl">
      <div className="voyage-wiggle mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-[#FF6B9D] to-[#6C5CE7] text-4xl text-white shadow-lg">
        🧳
      </div>
      <p className="font-display text-3xl font-bold text-[#1e1b4b]">La première étape commence ici !</p>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-[#6C5CE7]">
        Tout le monde peut parcourir la galerie avec le lien. Connectez-vous en tant que propriétaire pour publier le premier chapitre.
      </p>
      {canEdit && (
        <button
          type="button"
          onClick={onUpload}
          className="mt-10 rounded-full bg-gradient-to-r from-[#00B894] to-[#6C5CE7] px-8 py-3 text-sm font-bold text-white shadow-lg hover:scale-[1.02]"
        >
          Téléverser ma première photo 📸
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1e1b4b]/55 p-4 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-3xl border-4 border-[#6C5CE7]/30 bg-white p-6 shadow-2xl">
        <h2 className="font-display text-2xl font-bold text-[#1e1b4b]">Accès propriétaire 🔑</h2>
        <p className="mt-2 text-sm text-[#6C5CE7]">
          Votre mot de passe permet d&apos;ajouter ou de retirer des photos sur ce mur.
        </p>
        <label className="mt-4 block text-sm">
          <span className="font-bold text-[#1e1b4b]">Mot de passe</span>
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1.5 w-full rounded-xl border-2 border-[#FF6B9D]/30 bg-[#FFF8F0] px-3 py-2.5 text-sm outline-none focus:border-[#6C5CE7] focus:ring-2 focus:ring-[#6C5CE7]/25"
          />
        </label>
        {error && <p className="mt-2 text-sm font-medium text-[#FF6B9D]">{error}</p>}
        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-full border-2 border-[#6C5CE7]/40 py-2.5 text-sm font-bold text-[#6C5CE7]"
          >
            Annuler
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
            className="flex-1 rounded-full bg-gradient-to-r from-[#FF6B9D] to-[#6C5CE7] py-2.5 text-sm font-bold text-white disabled:opacity-50"
          >
            {busy ? "…" : "Entrer"}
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
  sectionHints,
  defaultTripName,
}: {
  onClose: () => void;
  onSubmit: (form: FormData) => Promise<void>;
  uploading: boolean;
  sectionHints: string[];
  defaultTripName: string;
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
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#1e1b4b]/55 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div
        className="flex max-h-[min(96dvh,900px)] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border-4 border-[#00B894]/35 bg-white shadow-2xl sm:max-h-[90dvh] sm:rounded-3xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="upload-title"
      >
        <div className="border-b-2 border-[#FDCB6E]/40 bg-gradient-to-r from-[#FFE8F1] via-[#ECE9FF] to-[#DFFFF6] px-5 py-4 sm:px-6">
          <div className="flex items-start justify-between gap-2">
            <h2 id="upload-title" className="font-display text-2xl font-bold text-[#1e1b4b]">
              Nouvelle photo ! 📸
            </h2>
            <button
              type="button"
              onClick={onClose}
              disabled={uploading}
              className="text-2xl font-bold text-[#6C5CE7] hover:text-[#FF6B9D]"
              aria-label="Fermer"
            >
              ✕
            </button>
          </div>
        </div>
        <form onSubmit={handleSubmit} className="flex flex-1 flex-col gap-4 overflow-y-auto p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-6">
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
            <span className="font-bold text-[#1e1b4b]">Légende</span>
            <textarea
              name="caption"
              rows={2}
              className="mt-1.5 w-full resize-none rounded-xl border-2 border-[#6C5CE7]/25 bg-[#FFF8F0] px-3 py-2.5 text-sm outline-none focus:border-[#6C5CE7] focus:ring-2 focus:ring-[#6C5CE7]/20"
              placeholder={"Qu'est-ce qui rend ce moment spécial ?"}
            />
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm">
              <span className="font-bold text-[#1e1b4b]">Chapitre (ex. NYC)</span>
              <TripNameField sectionHints={sectionHints} defaultValue={defaultTripName} />
              <span className="mt-1 block text-xs text-[#6C5CE7]">Choisissez un chapitre existant ou tapez un nouveau nom.</span>
            </label>
            <label className="block text-sm">
              <span className="font-bold text-[#1e1b4b]">Lieu</span>
              <input
                name="location"
                className="mt-1.5 w-full rounded-xl border-2 border-[#6C5CE7]/25 bg-[#FFF8F0] px-3 py-3 text-base outline-none focus:border-[#6C5CE7] focus:ring-2 focus:ring-[#6C5CE7]/20"
                placeholder="Manhattan, NY"
              />
            </label>
          </div>

          <label className="block text-sm">
            <span className="font-bold text-[#1e1b4b]">Date</span>
            <input
              name="taken_on"
              type="date"
              className="mt-1.5 w-full rounded-xl border-2 border-[#6C5CE7]/25 bg-[#FFF8F0] px-3 py-2.5 text-sm outline-none focus:border-[#6C5CE7] focus:ring-2 focus:ring-[#6C5CE7]/20"
            />
          </label>

          <button
            type="submit"
            disabled={uploading || !preview}
            className="voyage-touch min-h-12 rounded-full bg-gradient-to-r from-[#00B894] to-[#6C5CE7] py-3.5 text-sm font-bold text-white shadow-lg disabled:cursor-not-allowed disabled:opacity-50"
          >
            {uploading ? "Enregistrement…" : "Afficher dans la galerie ✨"}
          </button>
        </form>
      </div>
    </div>
  );
}

function EditPhotoDialog({
  photo,
  sectionHints,
  saving,
  onClose,
  onSave,
}: {
  photo: PhotoListItem;
  sectionHints: string[];
  saving: boolean;
  onClose: () => void;
  onSave: (fields: { caption: string; trip_name: string; location: string; taken_on: string }) => void;
}) {
  const [caption, setCaption] = useState(photo.caption ?? "");
  const [tripName, setTripName] = useState(photo.trip_name ?? "");
  const [location, setLocation] = useState(photo.location ?? "");
  const [takenOn, setTakenOn] = useState(photo.taken_on?.slice(0, 10) ?? "");

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#1e1b4b]/55 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="flex max-h-[min(96dvh,900px)] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border-4 border-[#6C5CE7]/35 bg-white shadow-2xl sm:rounded-3xl">
        <div className="border-b-2 border-[#FDCB6E]/40 bg-gradient-to-r from-[#FFE8F1] to-[#ECE9FF] px-5 py-4">
          <div className="flex items-start justify-between gap-2">
            <h2 className="font-display text-2xl font-bold text-[#1e1b4b]">Modifier la publication</h2>
            <button type="button" onClick={onClose} disabled={saving} className="text-2xl font-bold text-[#6C5CE7]" aria-label="Fermer">
              ✕
            </button>
          </div>
        </div>
        <form
          className="flex flex-1 flex-col gap-4 overflow-y-auto p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
          onSubmit={(e) => {
            e.preventDefault();
            onSave({ caption, trip_name: tripName, location, taken_on: takenOn });
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photoImageUrl(photo.id)}
            alt=""
            className="max-h-48 w-full rounded-2xl object-cover"
          />
          <label className="block text-sm">
            <span className="font-bold text-[#1e1b4b]">Légende</span>
            <textarea
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              rows={3}
              className="mt-1.5 w-full resize-none rounded-xl border-2 border-[#6C5CE7]/25 bg-[#FFF8F0] px-3 py-3 text-base outline-none focus:border-[#6C5CE7]"
            />
          </label>
          <label className="block text-sm">
            <span className="font-bold text-[#1e1b4b]">Chapitre</span>
            <input
              value={tripName}
              onChange={(e) => setTripName(e.target.value)}
              list="voyage-trip-names-edit"
              className="mt-1.5 w-full rounded-xl border-2 border-[#6C5CE7]/25 bg-[#FFF8F0] px-3 py-3 text-base outline-none focus:border-[#6C5CE7]"
              placeholder="NYC"
            />
            <datalist id="voyage-trip-names-edit">
              {sectionHints.map((h) => (
                <option key={h} value={h} />
              ))}
            </datalist>
          </label>
          <label className="block text-sm">
            <span className="font-bold text-[#1e1b4b]">Lieu</span>
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="mt-1.5 w-full rounded-xl border-2 border-[#6C5CE7]/25 bg-[#FFF8F0] px-3 py-3 text-base outline-none focus:border-[#6C5CE7]"
            />
          </label>
          <label className="block text-sm">
            <span className="font-bold text-[#1e1b4b]">Date</span>
            <input
              type="date"
              value={takenOn}
              onChange={(e) => setTakenOn(e.target.value)}
              className="mt-1.5 w-full rounded-xl border-2 border-[#6C5CE7]/25 bg-[#FFF8F0] px-3 py-3 text-base outline-none focus:border-[#6C5CE7]"
            />
          </label>
          <button
            type="submit"
            disabled={saving}
            className="voyage-touch min-h-12 rounded-full bg-gradient-to-r from-[#FF6B9D] to-[#6C5CE7] py-3.5 text-sm font-bold text-white disabled:opacity-50"
          >
            {saving ? "Enregistrement…" : "Enregistrer"}
          </button>
        </form>
      </div>
    </div>
  );
}

function RenameSectionDialog({
  currentTitle,
  sectionHints,
  onClose,
  onSave,
}: {
  currentTitle: string;
  sectionHints: string[];
  onClose: () => void;
  onSave: (from: string, to: string) => Promise<void>;
}) {
  const [nextTitle, setNextTitle] = useState(currentTitle);
  const [busy, setBusy] = useState(false);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1e1b4b]/55 p-4 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-3xl border-4 border-[#6C5CE7]/30 bg-white p-6 shadow-2xl">
        <h2 className="font-display text-xl font-bold text-[#1e1b4b]">Renommer le chapitre</h2>
        <p className="mt-2 text-sm text-[#6C5CE7]">
          Toutes les publications de « {currentTitle} » suivront le nouveau nom (ex. regrouper sous NYC).
        </p>
        <label className="mt-4 block text-sm">
          <span className="font-bold text-[#1e1b4b]">Nouveau nom</span>
          <input
            value={nextTitle}
            onChange={(e) => setNextTitle(e.target.value)}
            list="voyage-trip-names-rename"
            className="mt-1.5 w-full rounded-xl border-2 border-[#6C5CE7]/25 bg-[#FFF8F0] px-3 py-3 text-base outline-none focus:border-[#6C5CE7]"
          />
          <datalist id="voyage-trip-names-rename">
            {sectionHints.filter((h) => h !== currentTitle).map((h) => (
              <option key={h} value={h} />
            ))}
          </datalist>
        </label>
        <div className="mt-5 flex gap-2">
          <button type="button" onClick={onClose} className="voyage-touch min-h-11 flex-1 rounded-full border-2 border-[#6C5CE7]/40 py-2.5 text-sm font-bold text-[#6C5CE7]">
            Annuler
          </button>
          <button
            type="button"
            disabled={busy || !nextTitle.trim() || nextTitle.trim() === currentTitle}
            onClick={async () => {
              setBusy(true);
              try {
                await onSave(currentTitle, nextTitle.trim());
              } finally {
                setBusy(false);
              }
            }}
            className="voyage-touch min-h-11 flex-1 rounded-full bg-gradient-to-r from-[#FF6B9D] to-[#6C5CE7] py-2.5 text-sm font-bold text-white disabled:opacity-50"
          >
            {busy ? "…" : "Renommer"}
          </button>
        </div>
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
      className={`relative flex min-h-[200px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-4 border-dashed transition ${
        dragOver ? "border-[#FF6B9D] bg-[#FFE8F1]" : "border-[#6C5CE7]/35 bg-[#FFF8F0]"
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
        <p className="px-4 text-center text-sm font-semibold text-[#6C5CE7]">Déposez une photo ici ou touchez pour choisir 🎨</p>
      )}
    </div>
  );
}