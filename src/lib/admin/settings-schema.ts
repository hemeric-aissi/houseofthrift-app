import { z } from "zod";
import { parsePrice } from "./product-schema";

export const zoneSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1, "Indiquez le nom de la zone").max(80, "80 caractères maximum"),
  fee: z.string().refine((v) => Number.isFinite(parsePrice(v)), {
    message: "Indiquez un tarif valide en FCFA (0 pour gratuit)",
  }),
  active: z.boolean(),
});

export const shopSchema = z.object({
  address: z.string().trim().min(5, "Indiquez l’adresse").max(300, "300 caractères maximum"),
  openingHours: z
    .string()
    .trim()
    .min(1, "Indiquez les horaires")
    .max(300, "300 caractères maximum"),
  phone: z.string().trim().max(30, "30 caractères maximum"),
});

export type ZoneInput = z.infer<typeof zoneSchema>;
export type ShopInput = z.infer<typeof shopSchema>;
