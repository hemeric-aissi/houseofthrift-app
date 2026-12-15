"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Button, ButtonLink } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { createOrder } from "@/lib/checkout/actions";
import { checkoutSchema, OUT_OF_COTONOU, type CheckoutInput } from "@/lib/checkout/schemas";
import { formatFcfa } from "@/lib/money";

type Props = {
  defaults: { fullName: string; phone: string };
  zones: { id: string; name: string; feeFcfa: number }[];
  shop: { address: string; openingHours: string };
  items: { name: string; size: string; priceFcfa: number }[];
};

const eyebrow = "text-brown text-xs font-bold tracking-widest uppercase";
const card = "rounded-ds border-line bg-surface border p-4";

export function CheckoutForm({ defaults, zones, shop, items }: Props) {
  const [pending, start] = useTransition();
  const [serverError, setServerError] = useState<string>();
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<CheckoutInput>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: { method: "pickup", ...defaults },
  });

  const method = useWatch({ control, name: "method" });
  const watchedZone = useWatch({ control, name: "zoneId" as never }) as string | undefined;
  const zoneId = method === "delivery" ? watchedZone : undefined;
  const subtotal = items.reduce((sum, i) => sum + i.priceFcfa, 0);
  const fee = method === "delivery" ? (zones.find((z) => z.id === zoneId)?.feeFcfa ?? null) : 0;
  const total = fee === null ? null : subtotal + fee;
  const deliveryErrors =
    method === "delivery" ? (errors as Record<string, { message?: string }>) : {};

  const onSubmit = handleSubmit((values) =>
    start(async () => {
      setServerError(undefined);
      const res = await createOrder(values);
      if (res?.error) setServerError(res.error);
    }),
  );

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <section className={`${card} flex flex-col gap-4`}>
        <p className={eyebrow}>01 / Vos coordonnées</p>
        <Field
          label="Nom complet"
          autoComplete="name"
          error={errors.fullName?.message}
          {...register("fullName")}
        />
        <Field
          label="Téléphone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="+229 01 00 00 00 00"
          error={errors.phone?.message}
          {...register("phone")}
        />
      </section>

      <fieldset className="flex flex-col gap-3">
        <legend className={`${eyebrow} mb-3`}>02 / Mode de réception</legend>

        <label className={`${card} flex cursor-pointer gap-3`}>
          <input
            type="radio"
            value="pickup"
            className="accent-brown mt-1 size-5"
            {...register("method")}
          />
          <span className="flex flex-1 flex-col gap-1">
            <span className="flex justify-between gap-2">
              <span className="font-semibold">Retrait en boutique</span>
              <span className="text-brown font-semibold">Gratuit</span>
            </span>
            {shop.address && <span className="text-muted text-sm">{shop.address}</span>}
            {shop.openingHours && <span className="text-muted text-sm">{shop.openingHours}</span>}
          </span>
        </label>

        <label className={`${card} flex cursor-pointer gap-3`}>
          <input
            type="radio"
            value="delivery"
            className="accent-brown mt-1 size-5"
            {...register("method")}
          />
          <span className="flex flex-1 flex-col gap-1">
            <span className="flex justify-between gap-2">
              <span className="font-semibold">Livraison à Cotonou</span>
              <span className="text-muted text-sm">Tarif selon la zone</span>
            </span>
            <span className="text-muted text-sm">Livraison disponible à Cotonou uniquement</span>
          </span>
        </label>

        {method === "delivery" && (
          <div className={`${card} flex flex-col gap-4`}>
            <div className="flex flex-col gap-2">
              <label htmlFor="zoneId" className="text-base font-semibold">
                Quartier / zone
              </label>
              <select
                id="zoneId"
                aria-invalid={deliveryErrors.zoneId ? true : undefined}
                className="h-btn rounded-ds border-line bg-surface w-full border px-4 text-base"
                defaultValue=""
                {...register("zoneId")}
              >
                <option value="" disabled>
                  Choisir un quartier
                </option>
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.name} · {formatFcfa(z.feeFcfa)}
                  </option>
                ))}
                <option value={OUT_OF_COTONOU}>Autre ville (hors de Cotonou)</option>
              </select>
              {deliveryErrors.zoneId?.message && (
                <p role="alert" className="text-danger text-sm font-semibold">
                  {deliveryErrors.zoneId.message}
                </p>
              )}
            </div>
            <Field
              label="Adresse précise"
              autoComplete="street-address"
              error={deliveryErrors.address?.message}
              {...register("address")}
            />
            <Field
              label="Repère (facultatif)"
              hint="Ex. en face de la pharmacie"
              error={deliveryErrors.landmark?.message}
              {...register("landmark")}
            />
          </div>
        )}
      </fieldset>

      <section className={`${card} flex flex-col gap-3`}>
        <p className={eyebrow}>Récapitulatif</p>
        <ul className="text-muted text-sm">
          {items.map((i) => (
            <li key={`${i.name}-${i.size}`}>
              {i.name} · Taille {i.size}
            </li>
          ))}
        </ul>
        <div className="flex justify-between">
          <span className="text-muted">Sous-total</span>
          <span className="font-semibold">{formatFcfa(subtotal)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted">Frais de livraison</span>
          <span className="font-semibold">
            {method === "pickup" ? "Gratuit" : fee === null ? "À choisir" : formatFcfa(fee)}
          </span>
        </div>
        <hr className="border-line" />
        <div className="flex justify-between text-lg font-bold">
          <span>Total à régler</span>
          <span>{total === null ? "—" : formatFcfa(total)}</span>
        </div>
      </section>

      {serverError && (
        <p role="alert" className="text-danger font-semibold">
          {serverError}
        </p>
      )}

      <div className="grid grid-cols-2 gap-3">
        <ButtonLink href="/panier" variant="outline">
          Revenir au panier
        </ButtonLink>
        <Button type="submit" disabled={pending}>
          {pending ? "Création…" : "Choisir le paiement →"}
        </Button>
      </div>
    </form>
  );
}
