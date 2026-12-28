import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { sql, type TripPhotoRow } from "@/lib/db";
import { PRIVATE_NO_STORE, requireGalleryOwner } from "@/lib/gallery-auth";
import {
  ALLOWED_IMAGE_TYPES,
  MAX_GALLERY_STORAGE_BYTES,
  MAX_IMAGE_BYTES,
  MAX_PHOTOS_PER_VIEWER,
  MAX_UPLOAD_BODY_BYTES,
  type PhotoListItem,
} from "@/lib/photo-types";
import { BodyTooLargeError, readRequestBodyWithLimit } from "@/lib/read-body-limit";
import { assertSameOriginMutation, MutationRejected } from "@/lib/request-guard";

const PUBLIC_LIST_HEADERS = { "cache-control": "public, max-age=60, s-maxage=60" } as const;

function toListItem(row: TripPhotoRow): PhotoListItem {
  return {
    id: row.id,
    caption: row.caption,
    location: row.location,
    trip_name: row.trip_name,
    taken_on: row.taken_on,
    created_at: row.created_at,
  };
}

/** Anyone with the site link can browse the gallery (set app visibility to Public in Grok Build). */
export async function GET() {
  const rows = await sql<TripPhotoRow>(
    `select id, caption, location, trip_name, taken_on::text, image_mime, created_at::text
     from trip_photos
     order by coalesce(taken_on, created_at::date) desc, created_at desc`,
  );
  return NextResponse.json({ photos: rows.map(toListItem) }, { headers: PUBLIC_LIST_HEADERS });
}

export async function POST(request: Request) {
  const owner = await requireGalleryOwner(request);
  if (owner instanceof Response) return owner;

  try {
    assertSameOriginMutation(request);
  } catch (e) {
    if (e instanceof MutationRejected) {
      return NextResponse.json({ error: e.message }, { status: 403, headers: PRIVATE_NO_STORE });
    }
    throw e;
  }

  let bodyBuffer: ArrayBuffer;
  try {
    bodyBuffer = await readRequestBodyWithLimit(request, MAX_UPLOAD_BODY_BYTES);
  } catch (e) {
    if (e instanceof BodyTooLargeError) {
      return NextResponse.json({ error: "Fichier trop volumineux" }, { status: 413, headers: PRIVATE_NO_STORE });
    }
    throw e;
  }

  const boundedRequest = new Request(request.url, {
    method: request.method,
    headers: request.headers,
    body: bodyBuffer.byteLength > 0 ? bodyBuffer : null,
  });

  const [{ count }] = await sql<{ count: number }>(
    `select count(*)::int as count from trip_photos where owner_sub = $1`,
    [owner.sub],
  );
  if (count >= MAX_PHOTOS_PER_VIEWER) {
    return NextResponse.json(
      {
        error: `Limite de la galerie atteinte (${MAX_PHOTOS_PER_VIEWER} photos). Retirez des photos pour en ajouter.`,
      },
      { status: 413, headers: PRIVATE_NO_STORE },
    );
  }

  const [{ storage }] = await sql<{ storage: string }>(
    `select coalesce(sum(octet_length(image_data)), 0)::bigint::text as storage from trip_photos`,
  );
  const storageBytes = Number(storage);
  if (Number.isFinite(storageBytes) && storageBytes >= MAX_GALLERY_STORAGE_BYTES) {
    return NextResponse.json(
      { error: "L'espace de stockage de la galerie est plein. Retirez des photos pour en ajouter." },
      { status: 413, headers: PRIVATE_NO_STORE },
    );
  }

  const form = await boundedRequest.formData();
  const file = form.get("image");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "Une image est requise" }, { status: 400, headers: PRIVATE_NO_STORE });
  }
  const mime = file.type || "application/octet-stream";
  if (!ALLOWED_IMAGE_TYPES.has(mime)) {
    return NextResponse.json({ error: "Type d'image non pris en charge" }, { status: 400, headers: PRIVATE_NO_STORE });
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return NextResponse.json({ error: "L'image doit faire moins de 8 Mo" }, { status: 400, headers: PRIVATE_NO_STORE });
  }

  if (storageBytes + file.size > MAX_GALLERY_STORAGE_BYTES) {
    return NextResponse.json(
      { error: "Ce téléversement dépasserait l'espace de la galerie. Retirez d'abord des photos." },
      { status: 413, headers: PRIVATE_NO_STORE },
    );
  }

  const caption = trimOptional(form.get("caption"));
  const location = trimOptional(form.get("location"));
  const tripName = trimOptional(form.get("trip_name"));
  const takenOn = parseOptionalDate(form.get("taken_on"));

  const buffer = Buffer.from(await file.arrayBuffer());
  const id = randomUUID();

  await sql(
    `insert into trip_photos (id, caption, location, trip_name, taken_on, image_mime, image_data, owner_sub)
     values ($1, $2, $3, $4, $5::date, $6, $7, $8)`,
    [id, caption, location, tripName, takenOn, mime, buffer, owner.sub],
  );

  const [row] = await sql<TripPhotoRow>(
    `select id, caption, location, trip_name, taken_on::text, image_mime, created_at::text
     from trip_photos where id = $1`,
    [id],
  );

  return NextResponse.json({ photo: toListItem(row) }, { status: 201, headers: PRIVATE_NO_STORE });
}

function trimOptional(value: FormDataEntryValue | null): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

function parseOptionalDate(value: FormDataEntryValue | null): string | null {
  if (typeof value !== "string" || value.trim() === "") return null;
  const d = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return null;
  return d;
}