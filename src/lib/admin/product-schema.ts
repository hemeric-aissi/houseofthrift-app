import { z } from "zod";

export const MAX_PHOTOS = 8;
export const CONDITION_VALUES = ["neuf", "tres_bon", "bon", "correct"] as const;

// Chemin d'une photo dans le bucket : <id produit>/<uuid>.webp
export const IMAGE_PATH =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[0-9a-f-]{36}\.webp$/;

/** « 14 500 » -> 14500. Retourne NaN si la saisie n'est pas un entier positif. */
export function parsePrice(input: string): number {
  const digits = input.replace(/[\s\u00a0\u202f]/g, "");
  return /^\d{1,9}$/.test(digits) ? Number(digits) : Number.NaN;
}

export const productSchema = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(1, "Indiquez un nom").max(120, "120 caractères maximum"),
  categoryId: z.string().uuid("Choisissez une catégorie"),
  size: z.string().trim().min(1, "Indiquez une taille").max(20, "20 caractères maximum"),
  condition: z.enum(CONDITION_VALUES, { message: "Choisissez un état" }),
  price: z.string().refine((v) => Number.isFinite(parsePrice(v)) && parsePrice(v) > 0, {
    message: "Indiquez un prix valide en FCFA",
  }),
  description: z.string().trim().max(2000, "2 000 caractères maximum"),
  images: z
    .array(z.string())
    .min(1, "Ajoutez au moins une photo")
    .max(MAX_PHOTOS, `${MAX_PHOTOS} photos maximum`),
});

export type ProductInput = z.infer<typeof productSchema>;
