"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { allow, clientIp, TOO_MANY_REQUESTS } from "@/lib/security/rate-limit";
import { loginSchema, safeNextPath, signupSchema } from "./schemas";

export type ActionResult = { error?: string; notice?: string };

const GENERIC_LOGIN_ERROR = "E-mail ou mot de passe incorrect";

export async function login(input: unknown, next?: string): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return { error: GENERIC_LOGIN_ERROR };

  const ip = await clientIp();
  if (!(await allow("login", ip)) || !(await allow("loginEmail", parsed.data.email))) {
    return { error: TOO_MANY_REQUESTS };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    if (error.code === "email_not_confirmed") {
      return { error: "Confirmez votre adresse e-mail avant de vous connecter" };
    }
    return { error: GENERIC_LOGIN_ERROR };
  }
  redirect(safeNextPath(next));
}

export async function signup(input: unknown): Promise<ActionResult> {
  const parsed = signupSchema.safeParse(input);
  if (!parsed.success) return { error: "Vérifiez les informations saisies" };

  if (!(await allow("signup", await clientIp()))) return { error: TOO_MANY_REQUESTS };

  const supabase = await createClient();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.fullName },
      emailRedirectTo: `${siteUrl}/auth/confirm`,
    },
  });
  if (error) {
    if (error.code === "over_email_send_rate_limit" || error.status === 429) {
      return { error: "Trop de tentatives. Réessayez dans quelques minutes" };
    }
    if (error.code === "weak_password") {
      return { error: "Mot de passe trop faible" };
    }
    return { error: "Inscription impossible pour le moment" };
  }
  // Même message si l'adresse existe déjà : on ne révèle pas quels comptes existent.
  return { notice: "Vérifiez votre boîte e-mail pour confirmer votre compte." };
}

export async function adminLogin(input: unknown): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return { error: GENERIC_LOGIN_ERROR };

  if (
    !(await allow("adminLogin", await clientIp())) ||
    !(await allow("adminLogin", parsed.data.email))
  ) {
    return { error: TOO_MANY_REQUESTS };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error || !data.user) return { error: GENERIC_LOGIN_ERROR };

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .single();
  if (profile?.role !== "admin") {
    await supabase.auth.signOut();
    return { error: GENERIC_LOGIN_ERROR };
  }
  redirect("/admin");
}

export async function logout(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

export async function adminLogout(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/admin/connexion");
}
