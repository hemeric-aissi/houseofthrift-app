import type { Metadata } from "next";
import { AdminLoginForm } from "@/components/auth/admin-login-form";
import { Logo } from "@/components/ui/header";

export const metadata: Metadata = { title: "Administration", robots: { index: false } };

export default function AdminConnexionPage() {
  return (
    <main className="grid min-h-dvh md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <section className="bg-brown hidden flex-col justify-between p-12 text-white md:flex">
        <div className="flex flex-col gap-3">
          <Logo />
          <p className="text-xs font-bold tracking-widest uppercase">House of Thrift / Cotonou</p>
        </div>
        <div className="flex flex-col gap-4">
          <p className="font-display text-6xl leading-none uppercase">
            La boutique,
            <br />
            côté coulisses.
          </p>
          <p>Commandes, stock et clients au même endroit.</p>
        </div>
        <p className="text-xs font-bold tracking-widest uppercase">Seconde main / Pièces uniques</p>
      </section>
      <section className="bg-cream flex items-center justify-center px-6 py-12">
        <div className="border-line bg-surface rounded-ds w-full max-w-md border p-8">
          <p className="text-brown text-xs font-bold tracking-widest uppercase">Accès réservé</p>
          <h1 className="font-display mt-1 text-4xl uppercase">Connexion admin</h1>
          <p className="text-muted mt-2 mb-6">Connectez-vous pour gérer la boutique.</p>
          <AdminLoginForm />
        </div>
      </section>
    </main>
  );
}
