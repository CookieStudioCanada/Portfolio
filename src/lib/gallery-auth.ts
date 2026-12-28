import { NextResponse } from "next/server";
import { requireIdentity, type VerifiedIdentity } from "../../cursor/identity";
import { isGalleryOwner } from "@/lib/gallery-owner";

export const PRIVATE_NO_STORE = { "cache-control": "private, no-store" } as const;

export type GalleryOwner = {
  sub: string;
  identity: VerifiedIdentity;
};

export async function requireGalleryOwner(request: Request): Promise<GalleryOwner | Response> {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;

  if (identity.stage === "preview") {
    return NextResponse.json(
      { error: "Uploads and deletes are disabled in preview. Open the live app to change your gallery." },
      { status: 403, headers: PRIVATE_NO_STORE },
    );
  }

  if (!isGalleryOwner(identity)) {
    return NextResponse.json({ error: "Only the gallery owner can change photos." }, { status: 403, headers: PRIVATE_NO_STORE });
  }

  return { sub: identity.sub, identity };
}