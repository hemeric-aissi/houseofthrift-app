import { describe, expect, it } from "vitest";
import { checkoutSchema, DELIVERY_UNAVAILABLE, mapOrderError, OUT_OF_COTONOU } from "./schemas";

const base = { fullName: "Aïcha Hounkpatin", phone: "+229 01 02 03 04 05" };
const zone = "3f1c2f0e-6b1f-4c1e-9d3a-0a1b2c3d4e5f";

describe("checkoutSchema", () => {
  it("accepte un retrait en boutique", () => {
    expect(checkoutSchema.safeParse({ method: "pickup", ...base }).success).toBe(true);
  });

  it("accepte une livraison complète", () => {
    const r = checkoutSchema.safeParse({
      method: "delivery",
      ...base,
      zoneId: zone,
      address: "Rue 123, maison bleue",
    });
    expect(r.success).toBe(true);
  });

  it("refuse la livraison hors de Cotonou avec le message dédié", () => {
    const r = checkoutSchema.safeParse({
      method: "delivery",
      ...base,
      zoneId: OUT_OF_COTONOU,
      address: "Rue 123, maison bleue",
    });
    expect(r.success).toBe(false);
    expect(JSON.stringify(r.error?.issues)).toContain(DELIVERY_UNAVAILABLE);
  });

  it("exige l'adresse pour la livraison et refuse un téléphone invalide", () => {
    expect(
      checkoutSchema.safeParse({ method: "delivery", ...base, zoneId: zone, address: "" }).success,
    ).toBe(false);
    expect(checkoutSchema.safeParse({ method: "pickup", ...base, phone: "abc" }).success).toBe(
      false,
    );
  });
});

describe("mapOrderError", () => {
  it("n'expose pas une erreur inconnue", () => {
    expect(mapOrderError("duplicate key value")).toBe("Impossible de créer la commande, réessayez");
    expect(mapOrderError("Livraison indisponible hors de Cotonou")).toBe(DELIVERY_UNAVAILABLE);
  });
});
