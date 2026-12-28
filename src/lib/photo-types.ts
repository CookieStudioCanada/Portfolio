export type PhotoListItem = {
  id: string;
  caption: string | null;
  location: string | null;
  trip_name: string | null;
  taken_on: string | null;
  created_at: string;
};

export const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"]);
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
/** Reject oversized multipart bodies before parsing. */
export const MAX_UPLOAD_BODY_BYTES = 9 * 1024 * 1024;
export const MAX_PHOTOS_PER_VIEWER = 500;
/** Total image bytes stored for the whole gallery. */
export const MAX_GALLERY_STORAGE_BYTES = 250 * 1024 * 1024;