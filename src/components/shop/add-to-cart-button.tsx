"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { addToCart } from "@/lib/cart/actions";

export function AddToCartButton({ productId, inCart }: { productId: string; inCart: boolean }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const [added, setAdded] = useState(inCart);

  if (added) {
    return (
      <div className="flex flex-col gap-3">
        <p role="status" className="text-success font-semibold">
          Pièce réservée 15 minutes dans votre panier.
        </p>
        <ButtonLink href="/panier">Voir mon panier →</ButtonLink>
        <Link href="/boutique" className="text-brown text-center font-semibold">
          Continuer à chiner
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <Button
        disabled={pending}
        onClick={() =>
          start(async () => {
            const res = await addToCart(productId);
            if (res.error) setError(res.error);
            else setAdded(true);
          })
        }
      >
        {pending ? "Ajout…" : "Ajouter au panier"}
      </Button>
      {error && (
        <p role="alert" className="text-danger text-sm font-semibold">
          {error}
        </p>
      )}
    </div>
  );
}
