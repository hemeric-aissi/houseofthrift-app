"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { login, signup } from "@/lib/auth/actions";
import { loginSchema, signupSchema, type LoginInput, type SignupInput } from "@/lib/auth/schemas";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";

const googleEnabled = process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED === "true";

function Tabs({ active }: { active: "connexion" | "inscription" }) {
  const base = "flex h-btn items-center justify-center rounded-ds border text-base font-semibold";
  const on = "border-brown bg-brown text-white";
  const off = "border-line bg-surface text-ink";
  return (
    <div className="bg-line/60 rounded-ds grid grid-cols-2 gap-2 p-1" role="tablist">
      <Link
        href="/connexion"
        role="tab"
        aria-selected={active === "connexion"}
        className={`${base} ${active === "connexion" ? on : off}`}
      >
        Connexion
      </Link>
      <Link
        href="/inscription"
        role="tab"
        aria-selected={active === "inscription"}
        className={`${base} ${active === "inscription" ? on : off}`}
      >
        Créer un compte
      </Link>
    </div>
  );
}

function GoogleButton({ next }: { next: string }) {
  if (!googleEnabled) return null;
  async function onClick() {
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/confirm?next=${encodeURIComponent(next)}`,
      },
    });
  }
  return (
    <>
      <div className="text-muted flex items-center gap-3 text-sm">
        <span className="bg-line h-px flex-1" />
        ou
        <span className="bg-line h-px flex-1" />
      </div>
      <Button type="button" variant="outline" onClick={onClick}>
        Continuer avec Google
      </Button>
    </>
  );
}

export function LoginForm({ next }: { next: string }) {
  const [pending, start] = useTransition();
  const [serverError, setServerError] = useState<string>();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });

  const onSubmit = handleSubmit((values) =>
    start(async () => {
      setServerError(undefined);
      const result = await login(values, next);
      if (result?.error) setServerError(result.error);
    }),
  );

  return (
    <div className="flex flex-col gap-4">
      <Tabs active="connexion" />
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <fieldset className="border-line bg-surface rounded-ds flex flex-col gap-4 border p-4">
          <legend className="sr-only">Vos identifiants</legend>
          <p className="text-brown text-xs font-semibold tracking-widest uppercase">
            Vos identifiants
          </p>
          <Field
            label="Adresse e-mail"
            type="email"
            autoComplete="email"
            placeholder="aicha@example.com"
            error={errors.email?.message}
            {...register("email")}
          />
          <Field
            label="Mot de passe"
            type="password"
            autoComplete="current-password"
            error={errors.password?.message}
            {...register("password")}
          />
        </fieldset>
        {serverError ? (
          <p role="alert" className="text-danger text-sm">
            {serverError}
          </p>
        ) : null}
        <Button type="submit" disabled={pending}>
          {pending ? "Connexion…" : "Se connecter"}
        </Button>
      </form>
      <GoogleButton next={next} />
    </div>
  );
}

export function SignupForm() {
  const [pending, start] = useTransition();
  const [serverError, setServerError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignupInput>({ resolver: zodResolver(signupSchema) });

  const onSubmit = handleSubmit((values) =>
    start(async () => {
      setServerError(undefined);
      const result = await signup(values);
      if (result.error) setServerError(result.error);
      if (result.notice) setNotice(result.notice);
    }),
  );

  if (notice) {
    return (
      <div className="flex flex-col gap-4">
        <Tabs active="inscription" />
        <p role="status" className="border-line bg-surface rounded-ds border p-4 text-base">
          {notice}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <Tabs active="inscription" />
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <fieldset className="border-line bg-surface rounded-ds flex flex-col gap-4 border p-4">
          <legend className="sr-only">Créer un compte</legend>
          <p className="text-brown text-xs font-semibold tracking-widest uppercase">
            Vos informations
          </p>
          <Field
            label="Nom complet"
            autoComplete="name"
            placeholder="Aïcha Koné"
            error={errors.fullName?.message}
            {...register("fullName")}
          />
          <Field
            label="Adresse e-mail"
            type="email"
            autoComplete="email"
            placeholder="aicha@example.com"
            error={errors.email?.message}
            {...register("email")}
          />
          <Field
            label="Mot de passe"
            type="password"
            autoComplete="new-password"
            hint="8 caractères minimum, avec une lettre et un chiffre"
            error={errors.password?.message}
            {...register("password")}
          />
        </fieldset>
        {serverError ? (
          <p role="alert" className="text-danger text-sm">
            {serverError}
          </p>
        ) : null}
        <Button type="submit" disabled={pending}>
          {pending ? "Création…" : "Créer mon compte"}
        </Button>
      </form>
      <GoogleButton next="/compte" />
    </div>
  );
}
