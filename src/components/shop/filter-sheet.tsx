"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { PRICE_RANGES, type CatalogueFilters, type PriceKey } from "@/lib/catalogue/filters";

type Props = {
  sizes: string[];
  categories: { name: string; slug: string }[];
  current: CatalogueFilters;
};

function Chip({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`rounded-ds h-12 border px-2 text-sm font-semibold ${
        selected ? "border-brown bg-cream text-brown" : "border-line bg-surface text-ink"
      }`}
    >
      {children}
    </button>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="text-brown mb-3 text-xs font-bold tracking-widest uppercase">
        {title}
      </legend>
      <div className="grid grid-cols-3 gap-3">{children}</div>
    </fieldset>
  );
}

export function FilterSheet({ sizes, categories, current }: Props) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [q, setQ] = useState(current.q ?? "");
  const [taille, setTaille] = useState(current.taille);
  const [categorie, setCategorie] = useState(current.categorie);
  const [prix, setPrix] = useState<PriceKey | undefined>(current.prix);

  const open = () => {
    setQ(current.q ?? "");
    setTaille(current.taille);
    setCategorie(current.categorie);
    setPrix(current.prix);
    dialog.current?.showModal();
  };
  const close = () => dialog.current?.close();

  const apply = () => {
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (taille) params.set("taille", taille);
    if (categorie) params.set("categorie", categorie);
    if (prix) params.set("prix", prix);
    const qs = params.toString();
    router.push(qs ? `/boutique?${qs}` : "/boutique");
    close();
  };

  const reset = () => {
    setQ("");
    setTaille(undefined);
    setCategorie(undefined);
    setPrix(undefined);
    router.push("/boutique");
    close();
  };

  return (
    <>
      <Button variant="outline" onClick={open}>
        Rechercher et filtrer
      </Button>
      <dialog
        ref={dialog}
        aria-labelledby="filtres-titre"
        onClick={(e) => e.target === dialog.current && close()}
        className="rounded-t-ds fixed inset-x-0 top-auto bottom-0 m-0 max-h-[90dvh] w-full max-w-none overflow-y-auto bg-white p-5 backdrop:bg-black/40"
      >
        <div className="mx-auto flex max-w-md flex-col gap-5">
          <div className="bg-line mx-auto h-1 w-10 rounded-full" aria-hidden />
          <div className="flex items-center justify-between">
            <h2 id="filtres-titre" className="font-display text-3xl uppercase">
              Filtres
            </h2>
            <button
              type="button"
              onClick={close}
              aria-label="Fermer les filtres"
              className="rounded-ds bg-cream flex size-12 items-center justify-center text-2xl"
            >
              ×
            </button>
          </div>
          <hr className="border-line" />
          <div className="flex flex-col gap-2">
            <label
              htmlFor="recherche"
              className="text-brown text-xs font-bold tracking-widest uppercase"
            >
              Recherche
            </label>
            <input
              id="recherche"
              type="search"
              value={q}
              maxLength={60}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Nom de la pièce"
              className="rounded-ds border-line h-12 border px-4 text-base"
            />
          </div>
          <Group title="Taille">
            <Chip selected={!taille} onClick={() => setTaille(undefined)}>
              Toutes
            </Chip>
            {sizes.map((s) => (
              <Chip key={s} selected={taille === s} onClick={() => setTaille(s)}>
                {s}
              </Chip>
            ))}
          </Group>
          <Group title="Catégorie">
            <Chip selected={!categorie} onClick={() => setCategorie(undefined)}>
              Toutes
            </Chip>
            {categories.map((c) => (
              <Chip
                key={c.slug}
                selected={categorie === c.slug}
                onClick={() => setCategorie(c.slug)}
              >
                {c.name}
              </Chip>
            ))}
          </Group>
          <Group title="Prix (FCFA)">
            <Chip selected={!prix} onClick={() => setPrix(undefined)}>
              Tous
            </Chip>
            {(Object.keys(PRICE_RANGES) as PriceKey[]).map((k) => (
              <Chip key={k} selected={prix === k} onClick={() => setPrix(k)}>
                {PRICE_RANGES[k].label}
              </Chip>
            ))}
          </Group>
          <hr className="border-line" />
          <div className="grid grid-cols-2 gap-3">
            <Button variant="outline" onClick={reset}>
              Réinitialiser
            </Button>
            <Button onClick={apply}>Appliquer</Button>
          </div>
        </div>
      </dialog>
    </>
  );
}
