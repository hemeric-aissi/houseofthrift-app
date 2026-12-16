import { describe, expect, it } from "vitest";
import { normalizeMomoPhone, paymentSchema } from "./schemas";
import { signPayload, verifySignature } from "./signature";

describe("signature de webhook", () => {
  const body = '{"id":"e1"}';
  const t = 1_800_000_000;
  const now = t * 1000;

  it("accepte une signature valide", () => {
    expect(verifySignature("secret", signPayload("secret", t, body), body, 300, now)).toBe(true);
  });
  it("refuse un mauvais secret, un corps modifié ou une signature absente", () => {
    const header = signPayload("secret", t, body);
    expect(verifySignature("autre", header, body, 300, now)).toBe(false);
    expect(verifySignature("secret", header, body + " ", 300, now)).toBe(false);
    expect(verifySignature("secret", null, body, 300, now)).toBe(false);
    expect(verifySignature("secret", "t=abc,s=zz", body, 300, now)).toBe(false);
  });
  it("refuse un évènement trop ancien (rejeu)", () => {
    const header = signPayload("secret", t, body);
    expect(verifySignature("secret", header, body, 300, now + 301_000)).toBe(false);
  });
  it("refuse si le secret est vide", () => {
    expect(verifySignature("", signPayload("", t, body), body, 300, now)).toBe(false);
  });
});

describe("paiement Mobile Money", () => {
  it("normalise le numéro avec l'indicatif 229", () => {
    expect(normalizeMomoPhone("+229 01 97 00 00 00")).toBe("2290197000000");
    expect(normalizeMomoPhone("01 97 00 00 00")).toBe("2290197000000");
  });
  it("valide l'opérateur et le numéro", () => {
    expect(paymentSchema.safeParse({ method: "mtn_momo", phone: "01 97 00 00 00" }).success).toBe(
      true,
    );
    expect(paymentSchema.safeParse({ method: "orange", phone: "01 97 00 00 00" }).success).toBe(
      false,
    );
    expect(paymentSchema.safeParse({ method: "moov_money", phone: "12" }).success).toBe(false);
  });
});
