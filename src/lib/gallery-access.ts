import { getIdentity } from "../../cursor/identity";
import { isGalleryOwner } from "@/lib/gallery-owner";
import { hasValidOwnerSession } from "@/lib/owner-session";

/** True when the caller may add or remove photos (identity on private apps, or owner session on public). */
export async function canManageGallery(request: Request): Promise<boolean> {
  if (await hasValidOwnerSession()) return true;
  const identity = await getIdentity(request);
  if (!identity.verified) return false;
  return isGalleryOwner(identity);
}