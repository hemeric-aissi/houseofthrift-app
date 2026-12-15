import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CheckoutForm } from "@/components/shop/checkout-form";
import { getCart } from "@/lib/cart/queries";
import { requireUser } from "@/lib/auth/guards";
import { getActiveZones, getProfileContact, getShopInfo } from "@/lib/checkout/queries";

export const metadata: Metadata = { title: "Commande" };

export default async function CommandePage() {
  const user = await requireUser("/commande");
  const { items } = await getCart();
  if (items.length === 0) redirect("/panier");

  const [zones, shop, contact] = await Promise.all([
    getActiveZones(),
    getShopInfo(),
    getProfileContact(user.id),
  ]);

  return (
    <div className="flex flex-col gap-5">
      <p className="text-brown text-xs font-bold tracking-widest uppercase">
        Commande / {String(items.length).padStart(2, "0")} pièce{items.length > 1 ? "s" : ""}
      </p>
      <h1 className="font-display text-5xl leading-none uppercase">Finaliser</h1>
      <CheckoutForm
        defaults={contact}
        zones={zones}
        shop={shop}
        items={items.map((i) => ({ name: i.name, size: i.size, priceFcfa: i.priceFcfa }))}
      />
    </div>
  );
}
