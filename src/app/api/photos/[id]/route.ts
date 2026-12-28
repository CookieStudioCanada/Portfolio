import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { PRIVATE_NO_STORE, requireGalleryOwner } from "@/lib/gallery-auth";
import { assertSameOriginMutation, MutationRejected } from "@/lib/request-guard";

type Params = { params: Promise<{ id: string }> };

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
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ error: "Identifiant invalide" }, { status: 400, headers: PRIVATE_NO_STORE });
  }

  const deleted = await sql<{ id: string }>(`delete from trip_photos where id = $1 returning id`, [id]);
  if (deleted.length === 0) {
    return NextResponse.json({ error: "Introuvable" }, { status: 404, headers: PRIVATE_NO_STORE });
  }
  return NextResponse.json({ ok: true }, { headers: PRIVATE_NO_STORE });
}