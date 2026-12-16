"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { simulatePayment } from "@/lib/payments/actions";

type Props = { paymentId: string; expiresAt: string; showSimulation: boolean };

const RADIUS = 14;
const CIRC = 2 * Math.PI * RADIUS;
const TOTAL = 120;

/** Compte à rebours indicatif : le résultat vient uniquement du webhook, relu côté serveur. */
export function WaitingPanel({ paymentId, expiresAt, showSimulation }: Props) {
  const router = useRouter();
  const target = new Date(expiresAt).getTime();
  const [left, setLeft] = useState<number | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    const tick = () => setLeft(Math.max(0, Math.ceil((target - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [target]);

  useEffect(() => {
    const id = setInterval(() => router.refresh(), 3000);
    return () => clearInterval(id);
  }, [router]);

  useEffect(() => {
    if (left === 0) router.refresh();
  }, [left, router]);

  const ratio = left === null ? 1 : left / TOTAL;

  return (
    <>
      <div
        className="border-line bg-cream rounded-ds flex items-center gap-3 border px-4 py-3"
        role="timer"
        aria-live="off"
        aria-label="Temps restant pour valider le paiement"
      >
        <svg viewBox="0 0 36 36" className="size-9 -rotate-90" aria-hidden>
          <circle cx="18" cy="18" r={RADIUS} fill="none" strokeWidth="4" className="stroke-line" />
          <circle
            cx="18"
            cy="18"
            r={RADIUS}
            fill="none"
            strokeWidth="4"
            strokeLinecap="round"
            className="stroke-brown"
            strokeDasharray={CIRC}
            strokeDashoffset={CIRC * (1 - ratio)}
          />
        </svg>
        <p className="font-display text-brown text-3xl tabular-nums">
          {left ?? TOTAL} <span className="text-lg">s</span>
        </p>
      </div>

      {showSimulation && (
        <div className="flex flex-col gap-3">
          <Button
            disabled={pending}
            onClick={() => start(() => simulatePayment(paymentId, "paid"))}
          >
            Simuler la validation
          </Button>
          <Button
            variant="outline"
            disabled={pending}
            onClick={() => start(() => simulatePayment(paymentId, "failed"))}
          >
            Simuler un échec
          </Button>
          <p className="text-muted text-sm">
            Mode démo : aucune notification réelle n’est envoyée.
          </p>
        </div>
      )}
    </>
  );
}
