import type { Metadata } from "next";
import { AdminLoginForm } from "@/components/auth/admin-login-form";

export const metadata: Metadata = { title: "Administration", robots: { index: false } };

export default function AdminConnexionPage() {
  return (
    <main className="bg-cream flex min-h-dvh items-center justify-center px-6">
      <div className="border-line bg-surface rounded-ds w-full max-w-sm border p-8">
        <p className="text-brown text-xs font-semibold tracking-widest uppercase">Administration</p>
        <h1 className="font-display mt-1 mb-6 text-3xl uppercase">Connexion</h1>
        <AdminLoginForm />
      </div>
    </main>
  );
}
