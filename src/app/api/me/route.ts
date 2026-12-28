import { NextResponse } from "next/server";
import { getIdentity } from "../../../../cursor/identity";
import { isGalleryOwner } from "@/lib/gallery-owner";
import { PRIVATE_NO_STORE } from "@/lib/gallery-auth";

export async function GET(request: Request) {
  const identity = await getIdentity(request);
  if (!identity.verified) {
    return NextResponse.json({ canEdit: false }, { headers: PRIVATE_NO_STORE });
  }
  return NextResponse.json({ canEdit: isGalleryOwner(identity) }, { headers: PRIVATE_NO_STORE });
}