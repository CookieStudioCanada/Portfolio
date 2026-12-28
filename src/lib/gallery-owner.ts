import type { VerifiedIdentity } from "../../cursor/identity";

/** Only the gallery owner may add or remove photos. */
export function isGalleryOwner(identity: VerifiedIdentity): boolean {
  if (identity.kind !== "person") return false;

  const configured = process.env.GALLERY_OWNER_EMAIL?.trim().toLowerCase() ?? "";
  if (configured !== "") {
    const email = identity.email.trim().toLowerCase();
    return email !== "" && email === configured;
  }

  // Private app: Grok Build admits only the owner, so any signed-in person may edit.
  if (identity.appVisibility === "private") return true;

  // Local dev (simulated viewer) when no owner email is configured.
  return identity.simulated === true;
}