"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/admin", label: "Tableau de bord", icon: "▦" },
  { href: "/admin/commandes", label: "Commandes", icon: "▣" },
  { href: "/admin/articles", label: "Articles", icon: "◈" },
  { href: "/admin/clients", label: "Clients", icon: "☺" },
  { href: "/admin/parametres", label: "Paramètres", icon: "≡" },
];

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Administration" className="flex flex-col gap-2">
      {ITEMS.map((item) => {
        const active =
          item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`rounded-ds flex h-12 items-center gap-3 px-4 font-semibold ${
              active ? "text-brown bg-white" : "text-white/90 hover:bg-white/10"
            }`}
          >
            <span aria-hidden>{item.icon}</span>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
