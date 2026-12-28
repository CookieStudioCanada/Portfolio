import type { VerifiedIdentity } from "../../cursor/identity";

/** Only the app owner (matching GALLERY_OWNER_EMAIL) may add or remove photos. */
export function isGalleryOwner(identity: VerifiedIdentity): boolean {
  if (identity.kind !== "person") return false;

  const configured = process.env.GALLERY_OWNER_EMAIL?.trim().toLowerCase() ?? "";
  if (configured !== "") {
    const email = identity.email.trim().toLowerCase();
    return email !== "" && email === configured;
  }

  // Local dev (simulated viewer) when no owner email is configured.
  return identity.simulated === true;
}