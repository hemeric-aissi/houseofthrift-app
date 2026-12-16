import { describe, expect, it } from "vitest";
import { orderBadge, orderTimeline } from "./status";

describe("statuts de commande", () => {
  it("adapte les libellés au mode de réception", () => {
    expect(orderBadge("shipping", "pickup").label).toBe("Prête à retirer");
    expect(orderBadge("shipping", "delivery").label).toBe("En livraison");
    expect(orderBadge("delivered", "pickup").label).toBe("Retirée");
    expect(orderBadge("delivered", "delivery").label).toBe("Livrée");
    expect(orderBadge("refused", "delivery").label).toBe("Refusée");
  });

  it("construit la frise selon le mode et l'avancement", () => {
    const pickup = orderTimeline("accepted", "pickup")!;
    expect(pickup.map((s) => s.label)).toEqual([
      "Commande reçue",
      "Acceptée",
      "Prête à retirer",
      "Retirée",
    ]);
    expect(pickup.map((s) => s.done)).toEqual([true, true, false, false]);
    const delivery = orderTimeline("delivered", "delivery")!;
    expect(delivery.at(-1)).toMatchObject({ label: "Livrée", done: true });
  });

  it("n'a pas de frise pour une commande refusée ou annulée", () => {
    expect(orderTimeline("refused", "pickup")).toBeNull();
    expect(orderTimeline("cancelled", "delivery")).toBeNull();
  });
});
