import { NextResponse } from "next/server";
import { requireIdentity } from "../../cursor/identity";

export const PRIVATE_NO_STORE = { "cache-control": "private, no-store" } as const;

export type GalleryViewer = {
  sub: string;
};

export async function requireGalleryViewer(request: Request): Promise<GalleryViewer | Response> {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;

  if (identity.stage === "preview") {
    return NextResponse.json(
      { error: "Uploads and deletes are disabled in preview. Open the live app to change your gallery." },
      { status: 403, headers: PRIVATE_NO_STORE },
    );
  }

  return { sub: identity.sub };
}

export async function requireGalleryViewerRead(request: Request): Promise<GalleryViewer | Response> {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  return { sub: identity.sub };
}