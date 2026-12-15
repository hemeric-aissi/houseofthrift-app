"use client";

import { useState, useTransition } from "react";
import { removeFromCart } from "@/lib/cart/actions";

export function RemoveButton({ productId }: { productId: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();

  return (
    <div>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const res = await removeFromCart(productId);
            if (res.error) setError(res.error);
          })
        }
        className="text-brown flex min-h-11 items-center gap-2 font-semibold disabled:opacity-50"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          className="size-5"
          aria-hidden
        >
          <path
            d="M4 7h16M10 11v6M14 11v6M6 7l1 12h10l1-12M9 7V4h6v3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        {pending ? "Retrait…" : "Retirer du panier"}
      </button>
      {error && (
        <p role="alert" className="text-danger text-sm font-semibold">
          {error}
        </p>
      )}
    </div>
  );
}
