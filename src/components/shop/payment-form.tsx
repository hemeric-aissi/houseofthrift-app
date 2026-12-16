"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { startPayment } from "@/lib/payments/actions";
import { METHOD_LABEL, paymentSchema, type PaymentInput } from "@/lib/payments/schemas";
import { formatFcfa } from "@/lib/money";

type Props = {
  orderId: string;
  defaults: { method: PaymentInput["method"]; phone: string };
  recap: { lines: string[]; subtotal: number; fee: number; total: number };
};

const eyebrow = "text-brown text-xs font-bold tracking-widest uppercase";
const card = "rounded-ds border-line bg-surface border p-4";

export function PaymentForm({ orderId, defaults, recap }: Props) {
  const [pending, start] = useTransition();
  const [serverError, setServerError] = useState<string>();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<PaymentInput>({
    resolver: zodResolver(paymentSchema),
    defaultValues: defaults,
  });

  const onSubmit = handleSubmit((values) => {
    setServerError(undefined);
    start(async () => {
      const res = await startPayment(orderId, values);
      if (res?.error) setServerError(res.error);
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <fieldset className="flex flex-col gap-3">
        <legend className="sr-only">Opérateur Mobile Money</legend>
        {(["mtn_momo", "moov_money"] as const).map((m) => (
          <label key={m} className={`${card} flex cursor-pointer items-center gap-3`}>
            <input type="radio" value={m} className="accent-brown size-5" {...register("method")} />
            <span className="flex flex-col">
              <span className="font-semibold">{METHOD_LABEL[m]}</span>
              <span className="text-muted text-sm">
                {m === "mtn_momo" ? "Réseau MTN" : "Réseau Moov Africa"}
              </span>
            </span>
          </label>
        ))}
        {errors.method && (
          <p role="alert" className="text-danger text-sm">
            {errors.method.message}
          </p>
        )}
      </fieldset>

      <div className={card}>
        <Field
          label="Numéro de téléphone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="+229 01 00 00 00 00"
          hint="La demande de paiement sera envoyée à ce numéro."
          error={errors.phone?.message}
          {...register("phone")}
        />
      </div>

      <section className={`${card} flex flex-col gap-2`} aria-label="Récapitulatif">
        <h2 className={eyebrow}>Récapitulatif</h2>
        {recap.lines.map((l) => (
          <p key={l} className="text-muted text-sm">
            {l}
          </p>
        ))}
        <div className="flex justify-between">
          <span className="text-muted">Sous-total</span>
          <span className="font-semibold">{formatFcfa(recap.subtotal)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted">Frais de livraison</span>
          <span className="font-semibold">
            {recap.fee === 0 ? "Gratuit" : formatFcfa(recap.fee)}
          </span>
        </div>
        <div className="border-line mt-1 flex items-baseline justify-between border-t pt-3">
          <span className="font-semibold">Total à payer</span>
          <span className="text-lg font-bold">{formatFcfa(recap.total)}</span>
        </div>
      </section>

      {serverError && (
        <p role="alert" className="text-danger text-sm font-semibold">
          {serverError}
        </p>
      )}

      <Button type="submit" disabled={pending}>
        {pending ? "Envoi de la demande…" : "Payer par Mobile Money"}
      </Button>
      <Link href="/commande" className="text-brown text-center font-semibold">
        ‹ Revenir à la commande
      </Link>
    </form>
  );
}
