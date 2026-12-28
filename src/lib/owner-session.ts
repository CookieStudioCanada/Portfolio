import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { sql } from "@/lib/db";

export const OWNER_COOKIE = "voyage_owner_session";
const SESSION_DAYS = 30;

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function createOwnerSession(): Promise<string> {
  const token = randomBytes(32).toString("hex");
  const tokenHash = hashToken(token);
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await sql(`insert into owner_sessions (token_hash, expires_at) values ($1, $2)`, [tokenHash, expires.toISOString()]);
  return token;
}

export async function hasValidOwnerSession(): Promise<boolean> {
  const jar = await cookies();
  const token = jar.get(OWNER_COOKIE)?.value;
  if (!token) return false;
  const tokenHash = hashToken(token);
  const rows = await sql<{ ok: number }>(
    `select 1 as ok from owner_sessions where token_hash = $1 and expires_at > now()`,
    [tokenHash],
  );
  return rows.length > 0;
}

export async function destroyOwnerSession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(OWNER_COOKIE)?.value;
  if (token) {
    await sql(`delete from owner_sessions where token_hash = $1`, [hashToken(token)]);
  }
}

export function uploadPasswordConfigured(): boolean {
  return (process.env.GALLERY_UPLOAD_PASSWORD?.length ?? 0) > 0;
}

export function verifyUploadPassword(candidate: string): boolean {
  const expected = process.env.GALLERY_UPLOAD_PASSWORD ?? "";
  if (expected === "" || candidate.length !== expected.length) return false;
  try {
    return timingSafeEqual(Buffer.from(candidate), Buffer.from(expected));
  } catch {
    return false;
  }
}

export function ownerSessionCookie(token: string): string {
  const maxAge = SESSION_DAYS * 24 * 60 * 60;
  return `${OWNER_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${process.env.NODE_ENV === "production" ? "; Secure" : ""}`;
}