"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { formatCountdown } from "@/lib/cart/countdown";

/** Compte à rebours indicatif : la libération réelle est faite par la base, jamais par le navigateur. */
export function CountdownBanner({ reservedUntil }: { reservedUntil: string }) {
  const router = useRouter();
  const target = new Date(reservedUntil).getTime();
  const [remaining, setRemaining] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => {
      const left = target - Date.now();
      setRemaining(left);
      if (left <= 0) router.refresh();
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [target, router]);

  return (
    <div
      className="rounded-ds border-brown bg-cream flex items-center justify-between border p-4"
      role="timer"
      aria-label="Temps de réservation restant"
    >
      <p className="text-sm font-semibold">Vos pièces sont réservées pendant</p>
      <p className="font-display text-brown text-2xl tabular-nums">
        {remaining === null ? "--:--" : formatCountdown(remaining)}
      </p>
    </div>
  );
}
