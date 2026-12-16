import { describe, expect, it } from "vitest";
import { IMAGE_PATH, parsePrice, productSchema } from "./product-schema";

const id = "11111111-1111-4111-8111-111111111111";
const valid = {
  id,
  name: "Veste workwear olive",
  categoryId: "22222222-2222-4222-8222-222222222222",
  size: "M",
  condition: "tres_bon",
  price: "14 500",
  description: "",
  images: [`${id}/33333333-3333-4333-8333-333333333333.webp`],
};

describe("parsePrice", () => {
  it("accepte les espaces de groupement", () => {
    expect(parsePrice("14 500")).toBe(14500);
    expect(parsePrice("14\u202f500")).toBe(14500);
  });
  it("refuse décimales, négatifs et texte", () => {
    for (const bad of ["12,5", "-3", "abc", "", "1e5"]) expect(parsePrice(bad)).toBeNaN();
  });
});

describe("productSchema", () => {
  it("valide un article complet", () => {
    expect(productSchema.safeParse(valid).success).toBe(true);
  });
  it("refuse un prix nul, sans photo ou avec un état inconnu", () => {
    expect(productSchema.safeParse({ ...valid, price: "0" }).success).toBe(false);
    expect(productSchema.safeParse({ ...valid, images: [] }).success).toBe(false);
    expect(productSchema.safeParse({ ...valid, condition: "abime" }).success).toBe(false);
  });
});

describe("IMAGE_PATH", () => {
  it("refuse les chemins hors format", () => {
    expect(IMAGE_PATH.test(valid.images[0])).toBe(true);
    expect(IMAGE_PATH.test("../../etc/passwd")).toBe(false);
    expect(IMAGE_PATH.test(`${id}/x.png`)).toBe(false);
  });
});
