import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { sql, type TripPhotoRow } from "@/lib/db";
import { ALLOWED_IMAGE_TYPES, MAX_IMAGE_BYTES, type PhotoListItem } from "@/lib/photo-types";
import { assertSameOriginMutation, MutationRejected } from "@/lib/request-guard";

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

export async function GET() {
  const rows = await sql<TripPhotoRow>(
    `select id, caption, location, trip_name, taken_on::text, image_mime, created_at::text
     from trip_photos
     order by coalesce(taken_on, created_at::date) desc, created_at desc`,
  );
  return NextResponse.json({ photos: rows.map(toListItem) });
}

export async function POST(request: Request) {
  try {
    await assertSameOriginMutation();
  } catch (e) {
    if (e instanceof MutationRejected) {
      return NextResponse.json({ error: e.message }, { status: 403 });
    }
    throw e;
  }

  const form = await request.formData();
  const file = form.get("image");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "Image is required" }, { status: 400 });
  }
  const mime = file.type || "application/octet-stream";
  if (!ALLOWED_IMAGE_TYPES.has(mime)) {
    return NextResponse.json({ error: "Unsupported image type" }, { status: 400 });
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return NextResponse.json({ error: "Image must be under 8 MB" }, { status: 400 });
  }

  const caption = trimOptional(form.get("caption"));
  const location = trimOptional(form.get("location"));
  const tripName = trimOptional(form.get("trip_name"));
  const takenOn = parseOptionalDate(form.get("taken_on"));

  const buffer = Buffer.from(await file.arrayBuffer());
  const id = randomUUID();

  await sql(
    `insert into trip_photos (id, caption, location, trip_name, taken_on, image_mime, image_data)
     values ($1, $2, $3, $4, $5::date, $6, $7)`,
    [id, caption, location, tripName, takenOn, mime, buffer],
  );

  const [row] = await sql<TripPhotoRow>(
    `select id, caption, location, trip_name, taken_on::text, image_mime, created_at::text
     from trip_photos where id = $1`,
    [id],
  );

  return NextResponse.json({ photo: toListItem(row) }, { status: 201 });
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