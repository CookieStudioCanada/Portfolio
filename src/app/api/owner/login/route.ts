import { NextResponse } from "next/server";
import { PRIVATE_NO_STORE } from "@/lib/gallery-auth";
import {
  createOwnerSession,
  ownerSessionCookie,
  uploadPasswordConfigured,
  verifyUploadPassword,
} from "@/lib/owner-session";
import { assertSameOriginMutation, MutationRejected } from "@/lib/request-guard";

export async function POST(request: Request) {
  if (!uploadPasswordConfigured()) {
    return NextResponse.json(
      { error: "Mot de passe propriétaire non configuré. Définissez GALLERY_UPLOAD_PASSWORD dans les secrets d’application." },
      { status: 503, headers: PRIVATE_NO_STORE },
    );
  }

  try {
    assertSameOriginMutation(request);
  } catch (e) {
    if (e instanceof MutationRejected) {
      return NextResponse.json({ error: e.message }, { status: 403, headers: PRIVATE_NO_STORE });
    }
    throw e;
  }

  const body = (await request.json().catch(() => null)) as { password?: string } | null;
  const password = body?.password ?? "";
  if (!verifyUploadPassword(password)) {
    return NextResponse.json({ error: "Mot de passe incorrect." }, { status: 401, headers: PRIVATE_NO_STORE });
  }

  const token = await createOwnerSession();
  return NextResponse.json({ ok: true }, {
    status: 200,
    headers: { ...PRIVATE_NO_STORE, "Set-Cookie": ownerSessionCookie(token) },
  });
}