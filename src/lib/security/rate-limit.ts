import "server-only";
import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import { clientIpFrom, rateLimitKey } from "./rate-limit-key";

export const TOO_MANY_REQUESTS = "Trop de tentatives. Réessayez dans quelques minutes";

type Rule = { limit: number; windowSeconds: number };

export const RULES = {
  login: { limit: 10, windowSeconds: 600 },
  loginEmail: { limit: 5, windowSeconds: 600 },
  adminLogin: { limit: 5, windowSeconds: 600 },
  signup: { limit: 5, windowSeconds: 3600 },
  cart: { limit: 30, windowSeconds: 60 },
  order: { limit: 10, windowSeconds: 600 },
  payment: { limit: 10, windowSeconds: 600 },
  webhook: { limit: 300, windowSeconds: 60 },
} satisfies Record<string, Rule>;

/**
 * Retourne true si la requête est autorisée. En cas d'erreur de la base on laisse passer
 * (disponibilité) et on journalise : les autres protections (auth, RLS, signature) restent actives.
 */
export async function allow(scope: keyof typeof RULES, identifier: string): Promise<boolean> {
  const rule = RULES[scope];
  try {
    const { data, error } = await createAdminClient().rpc("rate_limit_hit", {
      p_key: rateLimitKey(scope, identifier),
      p_limit: rule.limit,
      p_window_seconds: rule.windowSeconds,
    });
    if (error) {
      console.error("[rate-limit] erreur base");
      return true;
    }
    return data === true;
  } catch {
    console.error("[rate-limit] erreur inattendue");
    return true;
  }
}

export async function clientIp(): Promise<string> {
  return clientIpFrom(await headers());
}
