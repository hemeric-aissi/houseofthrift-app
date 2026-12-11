import { NextResponse, type NextRequest } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { safeNextPath } from "@/lib/auth/schemas";
import { createClient } from "@/lib/supabase/server";

// Point d'arrivée du lien de confirmation e-mail (flux PKCE « code » ou « token_hash »).
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const next = safeNextPath(searchParams.get("next"), "/compte");
  const params = confirmParamsSchema.safeParse({
    code: searchParams.get("code") ?? undefined,
    token_hash: searchParams.get("token_hash") ?? undefined,
    type: searchParams.get("type") ?? undefined,
  });

  const supabase = await createClient();
  // La vérification du jeton est faite par Supabase ; l'URL ne décide d'aucun accès.
  const { error } = params.success
    ? await exchange(supabase, params.data)
    : { error: new Error("invalid") };

  return NextResponse.redirect(new URL(error ? "/connexion?erreur=confirmation" : next, origin));
}

const confirmParamsSchema = z.union([
  z.object({ code: z.string().min(1).max(512) }),
  z.object({
    token_hash: z.string().min(1).max(512),
    type: z.enum(["signup", "email", "recovery", "invite", "magiclink", "email_change"]),
  }),
]);

type ConfirmParams = z.infer<typeof confirmParamsSchema>;

async function exchange(supabase: SupabaseClient, params: ConfirmParams) {
  if ("code" in params) return supabase.auth.exchangeCodeForSession(params.code);
  return supabase.auth.verifyOtp({ type: params.type, token_hash: params.token_hash });
}
