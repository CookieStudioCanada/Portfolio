/** Refuse cross-site state-changing requests on the published host. */
export function assertSameOriginMutation(request: Request): void {
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite) {
    if (fetchSite !== "same-origin" && fetchSite !== "none") {
      throw new MutationRejected("Cross-site request blocked");
    }
    return;
  }
  const origin = request.headers.get("origin");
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