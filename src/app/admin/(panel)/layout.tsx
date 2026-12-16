import { adminLogout } from "@/lib/auth/actions";
import { requireAdmin } from "@/lib/auth/guards";
import { AdminNav } from "@/components/admin/admin-nav";
import { Logo } from "@/components/ui/header";

export default async function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="bg-cream flex min-h-dvh flex-col lg:flex-row">
      <div className="bg-brown text-white lg:hidden">
        <div className="flex items-center justify-between px-4 pt-3">
          <Logo />
          <form action={adminLogout}>
            <button type="submit" className="h-10 px-3 text-sm font-semibold text-white/90">
              Déconnexion
            </button>
          </form>
        </div>
        <AdminNav horizontal />
      </div>
      <aside className="bg-brown sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-8 p-4 text-white lg:flex">
        <div className="flex flex-col gap-3 pt-2">
          <Logo />
          <p className="text-xs font-bold tracking-widest uppercase">Administration</p>
        </div>
        <AdminNav />
        <form action={adminLogout} className="mt-auto">
          <button
            type="submit"
            className="rounded-ds flex h-12 w-full items-center gap-3 px-4 font-semibold text-white/90 hover:bg-white/10"
          >
            <span aria-hidden>⇥</span>
            Déconnexion
          </button>
        </form>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="border-line bg-surface hidden items-center justify-between border-b px-8 py-4 lg:flex">
          <div>
            <p className="text-brown text-xs font-bold tracking-widest uppercase">Espace admin</p>
            <p className="text-muted text-sm">House of Thrift · Cotonou, Bénin</p>
          </div>
          <div className="text-right">
            <p className="font-semibold">Équipe boutique</p>
            <p className="text-muted text-sm">Compte administrateur</p>
          </div>
        </header>
        <main className="flex flex-col gap-6 p-4 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
