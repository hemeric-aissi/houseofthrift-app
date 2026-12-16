import { z } from "zod";

/** Chiffres uniquement, indicatif béninois (229) ajouté s'il manque. */
export function normalizeMomoPhone(input: string): string {
  const digits = input.replace(/\D/g, "");
  return digits.startsWith("229") && digits.length > 10 ? digits : `229${digits}`;
}

export const paymentSchema = z.object({
  method: z.enum(["mtn_momo", "moov_money"], { error: "Choisissez un opérateur" }),
  phone: z
    .string()
    .trim()
    .max(20)
    .regex(/^\+?[0-9 ]+$/, "Numéro de téléphone invalide")
    .refine((v) => {
      const digits = v.replace(/\D/g, "").length;
      return digits >= 8 && digits <= 13;
    }, "Numéro de téléphone invalide"),
});

export type PaymentInput = z.infer<typeof paymentSchema>;

export const METHOD_LABEL = { mtn_momo: "MTN MoMo", moov_money: "Moov Money" } as const;

export const PAYMENT_WINDOW_SECONDS = 120;
