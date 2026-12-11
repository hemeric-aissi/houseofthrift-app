import { z } from "zod";

const email = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Saisissez votre adresse e-mail")
  .max(254, "Adresse e-mail trop longue")
  .email("Adresse e-mail invalide");

const password = z
  .string()
  .min(8, "8 caractères minimum")
  .max(72, "72 caractères maximum")
  .regex(/[a-zA-Z]/, "Ajoutez au moins une lettre")
  .regex(/[0-9]/, "Ajoutez au moins un chiffre");

export const loginSchema = z.object({
  email,
  // pas de règle de complexité à la connexion : on n'indique pas la politique à un attaquant
  password: z.string().min(1, "Saisissez votre mot de passe").max(72),
});

export const signupSchema = z.object({
  fullName: z.string().trim().min(2, "Saisissez votre nom").max(120, "Nom trop long"),
  email,
  password,
});

export type LoginInput = z.infer<typeof loginSchema>;
export type SignupInput = z.infer<typeof signupSchema>;

// Empêche les redirections ouvertes : seuls les chemins relatifs internes sont acceptés.
export function safeNextPath(value: unknown, fallback = "/"): string {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return fallback;
  return value;
}
