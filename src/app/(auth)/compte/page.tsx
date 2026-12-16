import type { Metadata } from "next";
import { AddressSheet } from "@/components/shop/address-sheet";
import { logout } from "@/lib/auth/actions";
import { isAdminUser, requireUser } from "@/lib/auth/guards";
import { getProfileContact } from "@/lib/checkout/queries";
import { getLastAddress } from "@/lib/orders/queries";
import Link from "next/link";

export const metadata: Metadata = { title: "Mon compte" };

export default async function ComptePage() {
  const user = await requireUser("/compte");
  const [profile, address, isAdmin] = await Promise.all([
    getProfileContact(user.id),
    getLastAddress(),
    isAdminUser(user.id),
  ]);

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-2">
        <p className="text-brown text-xs font-bold tracking-widest uppercase">Espace client</p>
        <h1 className="font-display text-5xl leading-none uppercase">Mon compte</h1>
        <p className="text-muted">Vos coordonnées et votre historique au même endroit.</p>
      </header>

      <section
        className="rounded-ds border-line bg-surface flex flex-col gap-3 border p-4"
        aria-label="Profil"
      >
        <p className="text-brown text-xs font-bold tracking-widest uppercase">Profil</p>
        <p className="font-semibold">{profile.fullName || "Nom non renseigné"}</p>
        <dl className="border-line flex flex-col gap-2 border-t pt-3">
          <div className="flex justify-between gap-3">
            <dt className="text-muted">Téléphone</dt>
            <dd className="font-semibold">{profile.phone || "—"}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-muted">E-mail</dt>
            <dd className="font-semibold break-all">{user.email}</dd>
          </div>
        </dl>
      </section>

      <nav
        className="rounded-ds border-line bg-surface divide-line divide-y border"
        aria-label="Espace client"
      >
        <Link
          href="/compte/commandes"
          className="flex items-center justify-between px-4 py-4 font-semibold"
        >
          Mes commandes
          <span aria-hidden className="text-muted">
            ›
          </span>
        </Link>
        {isAdmin ? (
          <Link href="/admin" className="flex items-center justify-between px-4 py-4 font-semibold">
            Administration
            <span aria-hidden className="text-muted">
              ›
            </span>
          </Link>
        ) : null}
        <AddressSheet address={address} />
        <form action={logout}>
          <button
            type="submit"
            className="text-danger flex w-full items-center justify-between px-4 py-4 text-left font-semibold"
          >
            Déconnexion
            <span aria-hidden>›</span>
          </button>
        </form>
      </nav>
    </div>
  );
}
