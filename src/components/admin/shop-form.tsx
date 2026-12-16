"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { saveShop } from "@/lib/admin/settings-actions";
import type { AdminShop } from "@/lib/admin/settings-queries";
import { shopSchema, type ShopInput } from "@/lib/admin/settings-schema";

export function ShopForm({ shop }: { shop: AdminShop }) {
  const router = useRouter();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ShopInput>({ resolver: zodResolver(shopSchema), defaultValues: shop });

  const onSubmit = handleSubmit((values) => {
    setMessage(null);
    start(async () => {
      const r = await saveShop(values);
      if (r.error) return setMessage({ ok: false, text: r.error });
      setMessage({ ok: true, text: "Boutique enregistrée" });
      router.refresh();
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5 p-6">
      <Field
        label="Adresse de la boutique"
        placeholder="Rue 123, quartier, Cotonou"
        error={errors.address?.message}
        {...register("address")}
      />
      <Field
        label="Horaires d’ouverture"
        placeholder="Lun – Sam : 9h – 18h"
        hint="Affichés au client pour le retrait en boutique."
        error={errors.openingHours?.message}
        {...register("openingHours")}
      />
      <Field
        label="Téléphone"
        inputMode="tel"
        placeholder="+229 01 00 00 00 00"
        error={errors.phone?.message}
        {...register("phone")}
      />
      {message && (
        <p role="alert" className={message.ok ? "text-success text-sm" : "text-danger text-sm"}>
          {message.text}
        </p>
      )}
      <Button type="submit" disabled={pending} className="w-auto self-start">
        {pending ? "Enregistrement…" : "Enregistrer"}
      </Button>
    </form>
  );
}
