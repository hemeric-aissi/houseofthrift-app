import { createHmac, timingSafeEqual } from "node:crypto";

/** Format d'en-tête : "t=<timestamp>,s=<hmac sha256 hex de `${t}.${corps}`>". */
export function signPayload(secret: string, timestamp: number, body: string): string {
  const s = createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex");
  return `t=${timestamp},s=${s}`;
}

export function verifySignature(
  secret: string,
  header: string | null,
  body: string,
  toleranceSeconds = 300,
  now = Date.now(),
): boolean {
  if (!secret || !header) return false;
  const parts = Object.fromEntries(
    header.split(",").map((p) => {
      const i = p.indexOf("=");
      return [p.slice(0, i).trim(), p.slice(i + 1).trim()];
    }),
  );
  const t = Number(parts.t);
  const given = parts.s;
  if (!Number.isInteger(t) || typeof given !== "string") return false;
  if (Math.abs(now / 1000 - t) > toleranceSeconds) return false;

  const expected = createHmac("sha256", secret).update(`${t}.${body}`).digest();
  const received = Buffer.from(given, "hex");
  return received.length === expected.length && timingSafeEqual(received, expected);
}
