import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { PRIVATE_NO_STORE, requireGalleryOwner } from "@/lib/gallery-auth";
import { sanitizeSectionIcon } from "@/lib/voyage-icons";
import { sectionKeyFromTitle } from "@/lib/voyage-section-key";
import { assertSameOriginMutation, MutationRejected } from "@/lib/request-guard";

const PUBLIC_HEADERS = { "cache-control": "public, max-age=60, s-maxage=60" } as const;

export async function GET() {
  const rows = await sql<{ section_key: string; icon_emoji: string }>(
    `select section_key, icon_emoji from voyage_section_icons`,
  );
  const icons: Record<string, string> = {};
  for (const row of rows) {
    icons[row.section_key] = row.icon_emoji;
  }
  return NextResponse.json({ icons }, { headers: PUBLIC_HEADERS });
}

export async function PATCH(request: Request) {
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

  const body = (await request.json().catch(() => null)) as { title?: string; icon?: string } | null;
  const title = body?.title?.trim() ?? "";
  const icon = sanitizeSectionIcon(body?.icon ?? "");
  if (!title) {
    return NextResponse.json({ error: "Le titre du chapitre est requis" }, { status: 400, headers: PRIVATE_NO_STORE });
  }
  if (!icon) {
    return NextResponse.json({ error: "Choisissez une icône valide" }, { status: 400, headers: PRIVATE_NO_STORE });
  }

  const sectionKey = sectionKeyFromTitle(title);
  await sql(
    `insert into voyage_section_icons (section_key, icon_emoji, updated_at)
     values ($1, $2, now())
     on conflict (section_key) do update set icon_emoji = excluded.icon_emoji, updated_at = now()`,
    [sectionKey, icon],
  );

  return NextResponse.json({ section_key: sectionKey, icon }, { headers: PRIVATE_NO_STORE });
}