import { NextResponse } from "next/server";
import { sql } from "@/lib/db";

type Row = { image_mime: string; image_data: Buffer };

type Params = { params: Promise<{ id: string }> };

/** Public image bytes for anyone with the site link. */
export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ error: "Identifiant invalide" }, { status: 400 });
  }

  const rows = await sql<Row>(`select image_mime, image_data from trip_photos where id = $1`, [id]);
  if (rows.length === 0) {
    return NextResponse.json({ error: "Introuvable" }, { status: 404 });
  }

  const { image_mime, image_data } = rows[0];
  const buf = Buffer.isBuffer(image_data) ? image_data : Buffer.from(image_data);
  return new NextResponse(new Blob([Uint8Array.from(buf)], { type: image_mime }), {
    headers: {
      "Content-Type": image_mime,
      "Cache-Control": "public, max-age=86400, immutable",
    },
  });
}