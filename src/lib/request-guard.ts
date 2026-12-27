import { headers } from "next/headers";

/** Refuse cross-site state-changing requests on the published host. */
export async function assertSameOriginMutation(): Promise<void> {
  const h = await headers();
  const fetchSite = h.get("sec-fetch-site");
  if (fetchSite) {
    if (fetchSite !== "same-origin" && fetchSite !== "none") {
      throw new MutationRejected("Cross-site request blocked");
    }
    return;
  }
  const origin = h.get("origin");
  if (!origin || origin === "null") {
    throw new MutationRejected("Missing origin");
  }
}

export class MutationRejected extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MutationRejected";
  }
}