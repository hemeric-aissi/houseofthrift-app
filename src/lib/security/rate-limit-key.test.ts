import { describe, expect, it } from "vitest";
import { clientIpFrom, rateLimitKey } from "./rate-limit-key";

const headers = (init: Record<string, string>) => new Headers(init);

describe("clientIpFrom", () => {
  it("prend la première IP de x-forwarded-for", () => {
    expect(clientIpFrom(headers({ "x-forwarded-for": "1.2.3.4, 10.0.0.1" }))).toBe("1.2.3.4");
  });
  it("préfère x-vercel-forwarded-for", () => {
    expect(
      clientIpFrom(headers({ "x-vercel-forwarded-for": "5.6.7.8", "x-forwarded-for": "1.2.3.4" })),
    ).toBe("5.6.7.8");
  });
  it("retombe sur x-real-ip puis unknown", () => {
    expect(clientIpFrom(headers({ "x-real-ip": "9.9.9.9" }))).toBe("9.9.9.9");
    expect(clientIpFrom(headers({}))).toBe("unknown");
  });
});

describe("rateLimitKey", () => {
  it("est stable, insensible à la casse et ne contient pas l'identifiant", () => {
    const a = rateLimitKey("login", "Client@Example.com");
    expect(a).toBe(rateLimitKey("login", " client@example.com "));
    expect(a).not.toContain("example");
    expect(a.startsWith("login:")).toBe(true);
  });
  it("sépare les portées", () => {
    expect(rateLimitKey("login", "x")).not.toBe(rateLimitKey("signup", "x"));
  });
});
