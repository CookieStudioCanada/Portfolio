import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { PRIVATE_NO_STORE, requireGalleryViewer } from "@/lib/gallery-auth";
import { assertSameOriginMutation, MutationRejected } from "@/lib/request-guard";

type Params = { params: Promise<{ id: string }> };

export async function DELETE(request: Request, { params }: Params) {
  const viewer = await requireGalleryViewer(request);
  if (viewer instanceof Response) return viewer;

  try {
    assertSameOriginMutation(request);
  } catch (e) {
    if (e instanceof MutationRejected) {
      return NextResponse.json({ error: e.message }, { status: 403, headers: PRIVATE_NO_STORE });
    }
    throw e;
  }

  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400, headers: PRIVATE_NO_STORE });
  }

  const deleted = await sql<{ id: string }>(
    `delete from trip_photos where id = $1 and owner_sub = $2 returning id`,
    [id, viewer.sub],
  );
  if (deleted.length === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404, headers: PRIVATE_NO_STORE });
  }
  return NextResponse.json({ ok: true }, { headers: PRIVATE_NO_STORE });
}