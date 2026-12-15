import { describe, expect, it } from "vitest";
import { escapeLike, parseFilters } from "./filters";

describe("parseFilters", () => {
  it("accepte des filtres valides", () => {
    expect(parseFilters({ q: " veste ", taille: "M", categorie: "vestes", prix: "10-15" })).toEqual(
      {
        q: "veste",
        taille: "M",
        categorie: "vestes",
        prix: "10-15",
      },
    );
  });

  it("ignore les valeurs invalides au lieu d'échouer", () => {
    const f = parseFilters({ prix: "gratuit", categorie: "A B;--", q: "x".repeat(200) });
    expect(f.prix).toBeUndefined();
    expect(f.categorie).toBeUndefined();
    expect(f.q).toBeUndefined();
  });

  it("prend la première valeur d'un paramètre répété", () => {
    expect(parseFilters({ taille: ["L", "M"] }).taille).toBe("L");
  });
});

describe("escapeLike", () => {
  it("échappe les jokers", () => {
    expect(escapeLike("100%_x\\")).toBe("100\\%\\_x\\\\");
  });
});
