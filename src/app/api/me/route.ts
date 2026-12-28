import { NextResponse } from "next/server";
import { canManageGallery } from "@/lib/gallery-access";
import { PRIVATE_NO_STORE } from "@/lib/gallery-auth";
import { uploadPasswordConfigured } from "@/lib/owner-session";

export async function GET(request: Request) {
  const canEdit = await canManageGallery(request);
  return NextResponse.json(
    { canEdit, ownerLoginAvailable: uploadPasswordConfigured() },
    { headers: PRIVATE_NO_STORE },
  );
}