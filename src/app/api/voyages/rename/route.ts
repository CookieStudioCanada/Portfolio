import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { PRIVATE_NO_STORE, requireGalleryOwner } from "@/lib/gallery-auth";
import { UNCATEGORIZED_VOYAGE } from "@/lib/group-by-voyage";
import { isUncategorizedTripName } from "@/lib/voyage-titles";
import { sectionKeyFromTitle } from "@/lib/voyage-section-key";
import { assertSameOriginMutation, MutationRejected } from "@/lib/request-guard";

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

  const body = (await request.json().catch(() => null)) as { from_title?: string; to_title?: string } | null;
  const fromTitle = body?.from_title?.trim() ?? "";
  const toTitle = body?.to_title?.trim() ?? "";

  if (!fromTitle) {
    return NextResponse.json({ error: "Le titre actuel est requis" }, { status: 400, headers: PRIVATE_NO_STORE });
  }
  if (!toTitle) {
    return NextResponse.json({ error: "Le nouveau titre est requis" }, { status: 400, headers: PRIVATE_NO_STORE });
  }
  if (fromTitle === toTitle) {
    return NextResponse.json({ updated: 0 }, { headers: PRIVATE_NO_STORE });
  }

  let updated: { id: string }[];
  if (fromTitle === UNCATEGORIZED_VOYAGE || isUncategorizedTripName(fromTitle)) {
    const newName = toTitle === UNCATEGORIZED_VOYAGE ? null : toTitle;
    updated = await sql<{ id: string }>(
      `update trip_photos
       set trip_name = $1
       where trip_name is null or trim(trip_name) = '' or lower(trim(trip_name)) in ('uncategorized', 'non classé')
       returning id`,
      [newName],
    );
  } else {
    updated = await sql<{ id: string }>(
      `update trip_photos set trip_name = $2 where trim(trip_name) = $1 returning id`,
      [fromTitle, toTitle === UNCATEGORIZED_VOYAGE ? null : toTitle],
    );
  }

  const fromKey = sectionKeyFromTitle(fromTitle);
  const toKey = sectionKeyFromTitle(toTitle);
  await sql(
    `update voyage_section_icons set section_key = $2, updated_at = now() where section_key = $1`,
    [fromKey, toKey],
  );

  return NextResponse.json({ updated: updated.length }, { headers: PRIVATE_NO_STORE });
}