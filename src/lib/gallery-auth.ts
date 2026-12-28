import { NextResponse } from "next/server";
import { getIdentity } from "../../cursor/identity";
import { canManageGallery } from "@/lib/gallery-access";
import { isGalleryOwner } from "@/lib/gallery-owner";

export const PRIVATE_NO_STORE = { "cache-control": "private, no-store" } as const;

export type GalleryOwner = {
  sub: string;
};

export async function requireGalleryOwner(request: Request): Promise<GalleryOwner | Response> {
  const identity = await getIdentity(request);
  if (identity.verified && identity.stage === "preview") {
    return NextResponse.json(
      { error: "Les téléversements et suppressions sont désactivés en prévisualisation. Ouvrez l’application en ligne pour modifier la galerie." },
      { status: 403, headers: PRIVATE_NO_STORE },
    );
  }

  if (!(await canManageGallery(request))) {
    return NextResponse.json(
      { error: "Accès propriétaire requis. Utilisez la connexion propriétaire sur le site." },
      { status: 403, headers: PRIVATE_NO_STORE },
    );
  }

  if (identity.verified && isGalleryOwner(identity)) {
    return { sub: identity.sub };
  }
  return { sub: "gallery-owner" };
}