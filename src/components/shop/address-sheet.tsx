"use client";

import { useRef } from "react";
import { Button } from "@/components/ui/button";

type Props = { address: { name: string; phone: string; line: string } | null };

export function AddressSheet({ address }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="flex w-full items-center justify-between px-4 py-4 text-left font-semibold"
      >
        Adresses
        <span aria-hidden className="text-muted">
          ›
        </span>
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="adresses-titre"
        onClick={(e) => e.target === dialog.current && close()}
        className="rounded-t-ds fixed inset-x-0 top-auto bottom-0 m-0 max-h-[90dvh] w-full max-w-none overflow-y-auto bg-white p-5 backdrop:bg-black/40"
      >
        <div className="mx-auto flex max-w-md flex-col gap-5">
          <div className="bg-line mx-auto h-1 w-10 rounded-full" aria-hidden />
          <div className="flex items-center justify-between">
            <h2 id="adresses-titre" className="font-display text-3xl uppercase">
              Adresses
            </h2>
            <button
              type="button"
              onClick={close}
              aria-label="Fermer"
              className="rounded-ds bg-cream flex size-12 items-center justify-center text-2xl"
            >
              ×
            </button>
          </div>
          {address ? (
            <div className="rounded-ds border-line flex flex-col gap-1 border p-4">
              <p className="text-brown text-xs font-bold tracking-widest uppercase">
                Dernière adresse de livraison
              </p>
              <p className="font-semibold">{address.name}</p>
              <p className="text-muted">{address.line}</p>
              <p className="text-muted text-sm">{address.phone}</p>
            </div>
          ) : (
            <p className="text-muted">
              Aucune adresse enregistrée. Elle apparaîtra après votre première livraison.
            </p>
          )}
          <Button variant="outline" onClick={close}>
            Retour au compte
          </Button>
        </div>
      </dialog>
    </>
  );
}
