import { createHash } from "node:crypto";

/** IP du client derrière le proxy Vercel ; "unknown" si aucun en-tête n'est présent. */
export function clientIpFrom(h: Pick<Headers, "get">): string {
  const forwarded = h.get("x-vercel-forwarded-for") ?? h.get("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();
  return first || h.get("x-real-ip")?.trim() || "unknown";
}

/** Clé stockée en base : empreinte, jamais l'IP ou l'e-mail en clair. */
export function rateLimitKey(scope: string, identifier: string): string {
  const digest = createHash("sha256").update(identifier.trim().toLowerCase()).digest("hex");
  return `${scope}:${digest}`;
}
