import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { PRIVATE_NO_STORE, requireGalleryViewerRead } from "@/lib/gallery-auth";

type Row = { image_mime: string; image_data: Buffer };

type Params = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Params) {
  const viewer = await requireGalleryViewerRead(request);
  if (viewer instanceof Response) return viewer;

  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400, headers: PRIVATE_NO_STORE });
  }

  const rows = await sql<Row>(
    `select image_mime, image_data from trip_photos where id = $1 and owner_sub = $2`,
    [id, viewer.sub],
  );
  if (rows.length === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404, headers: PRIVATE_NO_STORE });
  }

  const { image_mime, image_data } = rows[0];
  const buf = Buffer.isBuffer(image_data) ? image_data : Buffer.from(image_data);
  return new NextResponse(new Blob([Uint8Array.from(buf)], { type: image_mime }), {
    headers: {
      "Content-Type": image_mime,
      "Cache-Control": "private, no-store",
    },
  });
}