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