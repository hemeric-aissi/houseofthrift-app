import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/guards";
import { logout } from "@/lib/auth/actions";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Administration", robots: { index: false } };

export default async function AdminHomePage() {
  const user = await requireAdmin();
  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="font-display text-3xl uppercase">Tableau de bord</h1>
      <p className="text-muted mt-2">
        Connecté en tant que {user.email}. Interface à venir (étape h).
      </p>
      <form action={logout} className="mt-6 max-w-48">
        <Button type="submit" variant="outline">
          Se déconnecter
        </Button>
      </form>
    </main>
  );
}
