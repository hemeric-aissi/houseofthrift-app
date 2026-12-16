import { describe, expect, it } from "vitest";
import { shopSchema, zoneSchema } from "./settings-schema";

describe("zoneSchema", () => {
  it("accepte un tarif nul et un tarif avec espaces", () => {
    expect(zoneSchema.safeParse({ name: "Cadjèhoun", fee: "0", active: true }).success).toBe(true);
    expect(zoneSchema.safeParse({ name: "Calavi", fee: "1 500", active: true }).success).toBe(true);
  });
  it("refuse un nom vide ou un tarif invalide", () => {
    expect(zoneSchema.safeParse({ name: " ", fee: "500", active: true }).success).toBe(false);
    expect(zoneSchema.safeParse({ name: "X", fee: "-5", active: true }).success).toBe(false);
    expect(zoneSchema.safeParse({ name: "X", fee: "2,5", active: true }).success).toBe(false);
  });
});

describe("shopSchema", () => {
  it("exige adresse et horaires", () => {
    expect(shopSchema.safeParse({ address: "", openingHours: "9h", phone: "" }).success).toBe(
      false,
    );
    expect(
      shopSchema.safeParse({
        address: "Rue 123, Cotonou",
        openingHours: "Lun-Sam 9h-18h",
        phone: "",
      }).success,
    ).toBe(true);
  });
});
