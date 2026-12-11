import type { Metadata } from "next";
import { SignupForm } from "@/components/auth/auth-forms";

export const metadata: Metadata = { title: "Créer un compte" };

export default function InscriptionPage() {
  return (
    <div className="flex flex-col gap-4">
      <p className="text-brown text-xs font-semibold tracking-widest uppercase">Compte / 01</p>
      <h1 className="font-display text-4xl uppercase">Votre compte</h1>
      <p className="text-muted text-base">
        Connectez-vous ou créez un compte pour finaliser votre commande.
      </p>
      <SignupForm />
    </div>
  );
}
