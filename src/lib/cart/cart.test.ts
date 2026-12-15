import { describe, expect, it } from "vitest";
import { mapReserveError } from "./errors";
import { formatCountdown } from "./countdown";

describe("mapReserveError", () => {
  it("traduit les erreurs connues", () => {
    expect(mapReserveError("Article vendu")).toMatch(/vendue/);
    expect(mapReserveError("Article déjà réservé")).toMatch(/réservée/);
  });

  it("n'expose pas une erreur inconnue", () => {
    expect(mapReserveError('relation "x" does not exist')).toBe(
      "Impossible d'ajouter au panier, réessayez",
    );
  });
});

describe("formatCountdown", () => {
  it("formate en mm:ss", () => {
    expect(formatCountdown(15 * 60_000)).toBe("15:00");
    expect(formatCountdown(65_000)).toBe("01:05");
  });

  it("ne descend pas sous zéro", () => {
    expect(formatCountdown(-5000)).toBe("00:00");
  });
});
