import { z } from "zod";

export const OUT_OF_COTONOU = "hors-cotonou";
export const DELIVERY_UNAVAILABLE = "Livraison indisponible hors de Cotonou";

const contact = {
  fullName: z.string().trim().min(2, "Saisissez votre nom complet").max(120),
  phone: z
    .string()
    .trim()
    .max(20)
    .regex(/^\+?[0-9 ]+$/, "Numéro de téléphone invalide")
    .refine((v) => {
      const digits = v.replace(/\D/g, "").length;
      return digits >= 8 && digits <= 13;
    }, "Numéro de téléphone invalide"),
};

export const checkoutSchema = z.discriminatedUnion("method", [
  z.object({ method: z.literal("pickup"), ...contact }),
  z.object({
    method: z.literal("delivery"),
    ...contact,
    zoneId: z
      .string()
      .min(1, "Choisissez votre quartier")
      .refine((v) => v !== OUT_OF_COTONOU, DELIVERY_UNAVAILABLE)
      .pipe(z.string().uuid("Quartier invalide")),
    address: z.string().trim().min(5, "Indiquez votre adresse précise").max(300),
    landmark: z.string().trim().max(200).optional(),
  }),
]);

export type CheckoutInput = z.input<typeof checkoutSchema>;
export type CheckoutValues = z.output<typeof checkoutSchema>;

/** Traduit les erreurs de create_order_from_cart en messages clients, sans détail SQL. */
export function mapOrderError(message: string): string {
  if (message.includes("Livraison indisponible")) return DELIVERY_UNAVAILABLE;
  if (message.includes("Panier vide")) {
    return "Votre panier est vide ou la réservation a expiré";
  }
  if (message.includes("Adresse requise")) return "Indiquez votre adresse précise";
  if (message.includes("Coordonnées incomplètes")) return "Complétez vos coordonnées";
  return "Impossible de créer la commande, réessayez";
}
