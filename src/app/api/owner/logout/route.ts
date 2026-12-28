import { NextResponse } from "next/server";
import { PRIVATE_NO_STORE } from "@/lib/gallery-auth";
import { destroyOwnerSession, OWNER_COOKIE } from "@/lib/owner-session";
import { assertSameOriginMutation, MutationRejected } from "@/lib/request-guard";

export async function POST(request: Request) {
  try {
    assertSameOriginMutation(request);
  } catch (e) {
    if (e instanceof MutationRejected) {
      return NextResponse.json({ error: e.message }, { status: 403, headers: PRIVATE_NO_STORE });
    }
    throw e;
  }

  await destroyOwnerSession();
  return NextResponse.json(
    { ok: true },
    {
      headers: {
        ...PRIVATE_NO_STORE,
        "Set-Cookie": `${OWNER_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`,
      },
    },
  );
}