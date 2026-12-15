import { z } from "zod";

export const PRICE_RANGES = {
  moins10: { label: "< 10 000", min: 0, max: 9999 },
  "10-15": { label: "10 000–15 000", min: 10000, max: 15000 },
  plus15: { label: "> 15 000", min: 15001, max: null },
} as const;

export type PriceKey = keyof typeof PRICE_RANGES;

const priceKeys = Object.keys(PRICE_RANGES) as [PriceKey, ...PriceKey[]];

// Valeur invalide ou absente = filtre ignoré, jamais une erreur.
const optional = <T extends z.ZodType>(schema: T) => schema.optional().catch(undefined);

const filtersSchema = z.object({
  q: optional(z.string().trim().max(60)),
  taille: optional(z.string().trim().min(1).max(20)),
  categorie: optional(
    z
      .string()
      .regex(/^[a-z0-9-]+$/)
      .max(60),
  ),
  prix: optional(z.enum(priceKeys)),
});

export type CatalogueFilters = z.infer<typeof filtersSchema>;

type RawParams = Record<string, string | string[] | undefined>;

export function parseFilters(params: RawParams): CatalogueFilters {
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const parsed = filtersSchema.parse({
    q: first(params.q),
    taille: first(params.taille),
    categorie: first(params.categorie),
    prix: first(params.prix),
  });
  return { ...parsed, q: parsed.q || undefined };
}

/** Neutralise les jokers LIKE pour que la recherche soit littérale. */
export function escapeLike(term: string): string {
  return term.replace(/[\\%_]/g, (c) => `\\${c}`);
}
