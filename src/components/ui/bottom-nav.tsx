"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CartIcon } from "./header";

const icon = (d: string) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    className="size-6"
    aria-hidden
  >
    <path d={d} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const items = [
  {
    href: "/",
    label: "Accueil",
    match: (p: string) => p === "/",
    icon: icon("M4 11 12 4l8 7v9h-5v-6H9v6H4z"),
  },
  {
    href: "/boutique",
    label: "Boutique",
    match: (p: string) => p.startsWith("/boutique") || p.startsWith("/article"),
    icon: icon("M5 8h14l1 12H4zM9 8V6a3 3 0 0 1 6 0v2"),
  },
  {
    href: "/panier",
    label: "Panier",
    match: (p: string) => /^\/(panier|commande|paiement)/.test(p),
    icon: <CartIcon />,
  },
  {
    href: "/compte",
    label: "Compte",
    match: (p: string) => p.startsWith("/compte") || p.startsWith("/connexion"),
    icon: icon("M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0"),
  },
];

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Navigation principale"
      className="border-line bg-cream fixed inset-x-0 bottom-0 border-t"
    >
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {items.map((item) => {
          const active = item.match(pathname);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex h-16 flex-col items-center justify-center gap-1 text-xs font-semibold ${
                  active ? "text-ink" : "text-muted"
                }`}
              >
                {item.icon}
                <span className="relative">
                  {item.label}
                  {active && (
                    <span className="bg-brown absolute -bottom-1.5 left-1/2 h-0.5 w-5 -translate-x-1/2" />
                  )}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
