"use client";

import { useRef, useState, useTransition } from "react";
import {
  advanceOrder,
  markRefunded,
  refuseOrder,
  type AdminActionResult,
} from "@/lib/admin/order-actions";
import type { DeliveryMethod, OrderStatus } from "@/lib/orders/status";

type Props = {
  orderId: string;
  reference: string;
  status: OrderStatus;
  method: DeliveryMethod;
  refundPending: boolean;
};

const btn = "rounded-ds h-12 px-6 font-semibold disabled:opacity-60";

export function OrderActions({ orderId, reference, status, method, refundPending }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState<AdminActionResult>({});
  const [pending, start] = useTransition();

  const run = (fn: () => Promise<AdminActionResult>, after?: () => void) =>
    start(async () => {
      const result = await fn();
      setMessage(result);
      if (!result.error) after?.();
    });

  const nextStep =
    status === "pending"
      ? { to: "accepted" as const, label: "Accepter" }
      : status === "accepted"
        ? {
            to: "shipping" as const,
            label: method === "pickup" ? "Marquer prête à retirer" : "Marquer en livraison",
          }
        : status === "shipping"
          ? {
              to: "delivered" as const,
              label: method === "pickup" ? "Marquer retirée" : "Marquer livrée",
            }
          : null;
  const canRefuse = status === "pending" || status === "accepted";

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex gap-3">
        {canRefuse && (
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              setMessage({});
              dialog.current?.showModal();
            }}
            className={`${btn} border-danger text-danger bg-surface border`}
          >
            Refuser
          </button>
        )}
        {nextStep && (
          <button
            type="button"
            disabled={pending}
            onClick={() => run(() => advanceOrder(orderId, nextStep.to))}
            className={`${btn} bg-success text-white`}
          >
            {nextStep.label}
          </button>
        )}
        {refundPending && (
          <button
            type="button"
            disabled={pending}
            onClick={() => run(() => markRefunded(orderId))}
            className={`${btn} border-brown text-brown bg-surface border`}
          >
            Marquer remboursé
          </button>
        )}
      </div>
      {message.error && (
        <p role="alert" className="text-danger text-sm">
          {message.error}
        </p>
      )}
      {message.notice && (
        <p role="status" className="text-muted max-w-sm text-right text-sm">
          {message.notice}
        </p>
      )}

      <dialog
        ref={dialog}
        aria-labelledby="refus-titre"
        className="rounded-ds m-auto w-full max-w-lg p-0 backdrop:bg-black/50"
      >
        <form
          className="flex flex-col gap-4 p-6"
          onSubmit={(e) => {
            e.preventDefault();
            run(
              () => refuseOrder(orderId, reason),
              () => dialog.current?.close(),
            );
          }}
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-danger text-xs font-bold tracking-widest uppercase">
                Traitement de commande
              </p>
              <h2 id="refus-titre" className="font-display text-4xl uppercase">
                Refuser la commande
              </h2>
            </div>
            <button
              type="button"
              aria-label="Fermer"
              onClick={() => dialog.current?.close()}
              className="rounded-ds bg-cream flex size-12 items-center justify-center text-2xl"
            >
              ×
            </button>
          </div>
          <p className="text-muted font-semibold">{reference}</p>
          <label className="flex flex-col gap-2 font-semibold">
            Motif
            <input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              maxLength={500}
              required
              placeholder="L’article est indisponible après contrôle du stock."
              className="rounded-ds border-line h-12 border px-4 font-normal"
            />
          </label>
          <p className="rounded-ds border-danger bg-cream text-danger border p-4 font-semibold">
            Le client sera remboursé et les articles remis en stock
          </p>
          {message.error && (
            <p role="alert" className="text-danger text-sm">
              {message.error}
            </p>
          )}
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              className={`${btn} border-line bg-surface border`}
            >
              Annuler
            </button>
            <button type="submit" disabled={pending} className={`${btn} bg-danger text-white`}>
              Confirmer le refus
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
