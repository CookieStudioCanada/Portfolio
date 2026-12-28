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
      { error: "Uploads and deletes are disabled in preview. Open the live app to change your gallery." },
      { status: 403, headers: PRIVATE_NO_STORE },
    );
  }

  if (!(await canManageGallery(request))) {
    return NextResponse.json(
      { error: "Gallery owner access required. Use Owner login on the site." },
      { status: 403, headers: PRIVATE_NO_STORE },
    );
  }

  if (identity.verified && isGalleryOwner(identity)) {
    return { sub: identity.sub };
  }
  return { sub: "gallery-owner" };
}