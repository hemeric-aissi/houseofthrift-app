import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/auth-forms";
import { safeNextPath } from "@/lib/auth/schemas";

export const metadata: Metadata = { title: "Connexion" };

export default async function ConnexionPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; erreur?: string }>;
}) {
  const { next, erreur } = await searchParams;
  return (
    <div className="flex flex-col gap-4">
      <p className="text-brown text-xs font-semibold tracking-widest uppercase">Compte / 01</p>
      <h1 className="font-display text-4xl uppercase">Votre compte</h1>
      <p className="text-muted text-base">
        Connectez-vous ou créez un compte pour finaliser votre commande.
      </p>
      {erreur === "confirmation" ? (
        <p role="alert" className="text-danger text-sm">
          Le lien de confirmation est invalide ou expiré. Créez un compte à nouveau ou
          connectez-vous.
        </p>
      ) : null}
      <LoginForm next={safeNextPath(next, "/compte")} />
    </div>
  );
}
