import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/guards";
import { logout } from "@/lib/auth/actions";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Mon compte" };

// Page provisoire : le profil et les commandes arrivent à l'étape (g).
export default async function ComptePage() {
  const user = await requireUser("/compte");
  return (
    <div className="flex flex-col gap-4">
      <p className="text-brown text-xs font-semibold tracking-widest uppercase">Compte</p>
      <h1 className="font-display text-4xl uppercase">Mon compte</h1>
      <p className="text-muted text-base">Connecté en tant que {user.email}.</p>
      <form action={logout}>
        <Button type="submit" variant="outline">
          Se déconnecter
        </Button>
      </form>
    </div>
  );
}
