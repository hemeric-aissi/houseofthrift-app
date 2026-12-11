import { describe, expect, it } from "vitest";
import { loginSchema, safeNextPath, signupSchema } from "./schemas";

describe("signupSchema", () => {
  it("accepte une inscription valide et normalise l'e-mail", () => {
    const r = signupSchema.parse({
      fullName: " Aïcha K. ",
      email: "Aicha@Example.com ",
      password: "motdepasse1",
    });
    expect(r.email).toBe("aicha@example.com");
    expect(r.fullName).toBe("Aïcha K.");
  });

  it("refuse un mot de passe faible", () => {
    expect(
      signupSchema.safeParse({ fullName: "Aïcha", email: "a@b.co", password: "court1" }).success,
    ).toBe(false);
    expect(
      signupSchema.safeParse({ fullName: "Aïcha", email: "a@b.co", password: "uniquementlettres" })
        .success,
    ).toBe(false);
  });
});

describe("loginSchema", () => {
  it("refuse un e-mail invalide", () => {
    expect(loginSchema.safeParse({ email: "pas-un-email", password: "x" }).success).toBe(false);
  });
});

describe("safeNextPath", () => {
  it("garde les chemins internes", () => {
    expect(safeNextPath("/commande")).toBe("/commande");
  });
  it("rejette les URL externes et protocoles relatifs", () => {
    expect(safeNextPath("https://evil.com")).toBe("/");
    expect(safeNextPath("//evil.com")).toBe("/");
    expect(safeNextPath("/\\evil.com")).toBe("/");
    expect(safeNextPath(undefined)).toBe("/");
  });
});
