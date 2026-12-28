import { NextResponse } from "next/server";
import { sql, type TripPhotoRow } from "@/lib/db";
import { PRIVATE_NO_STORE, requireGalleryOwner } from "@/lib/gallery-auth";
import { parseOptionalDateString, trimOptionalString } from "@/lib/photo-form";
import type { PhotoListItem } from "@/lib/photo-types";
import { assertSameOriginMutation, MutationRejected } from "@/lib/request-guard";

type Params = { params: Promise<{ id: string }> };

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

function parsePhotoId(id: string): boolean {
  return /^[0-9a-f-]{36}$/i.test(id);
}

export async function DELETE(request: Request, { params }: Params) {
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

  const { id } = await params;
  if (!parsePhotoId(id)) {
    return NextResponse.json({ error: "Identifiant invalide" }, { status: 400, headers: PRIVATE_NO_STORE });
  }

  const deleted = await sql<{ id: string }>(`delete from trip_photos where id = $1 returning id`, [id]);
  if (deleted.length === 0) {
    return NextResponse.json({ error: "Introuvable" }, { status: 404, headers: PRIVATE_NO_STORE });
  }
  return NextResponse.json({ ok: true }, { headers: PRIVATE_NO_STORE });
}

export async function PATCH(request: Request, { params }: Params) {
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

  const { id } = await params;
  if (!parsePhotoId(id)) {
    return NextResponse.json({ error: "Identifiant invalide" }, { status: 400, headers: PRIVATE_NO_STORE });
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Corps de requête invalide" }, { status: 400, headers: PRIVATE_NO_STORE });
  }

  const caption = trimOptionalString(body.caption);
  const location = trimOptionalString(body.location);
  const tripName = trimOptionalString(body.trip_name);
  const takenOn = parseOptionalDateString(body.taken_on);

  const [row] = await sql<TripPhotoRow>(
    `update trip_photos
     set caption = $2, location = $3, trip_name = $4, taken_on = $5::date
     where id = $1
     returning id, caption, location, trip_name, taken_on::text, image_mime, created_at::text`,
    [id, caption, location, tripName, takenOn],
  );

  if (!row) {
    return NextResponse.json({ error: "Introuvable" }, { status: 404, headers: PRIVATE_NO_STORE });
  }

  return NextResponse.json({ photo: toListItem(row) }, { headers: PRIVATE_NO_STORE });
}