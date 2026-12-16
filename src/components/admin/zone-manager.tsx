"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { deleteZone, saveZone } from "@/lib/admin/settings-actions";
import type { AdminZone } from "@/lib/admin/settings-queries";
import { formatFcfa } from "@/lib/money";

type Draft = { id?: string; name: string; fee: string; active: boolean };

const input = "h-11 rounded-ds border-line bg-surface w-full border px-3";

function ZoneRow({ zone }: { zone: AdminZone }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Draft>({
    id: zone.id,
    name: zone.name,
    fee: String(zone.feeFcfa),
    active: zone.active,
  });
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function run(action: () => Promise<{ error?: string }>, after?: () => void) {
    setError(null);
    start(async () => {
      const r = await action();
      if (r.error) return setError(r.error);
      after?.();
      router.refresh();
    });
  }

  if (!editing) {
    return (
      <li className="border-line flex flex-wrap items-center gap-4 border-t px-6 py-4">
        <span className="min-w-40 flex-1 font-semibold">{zone.name}</span>
        <span className="w-32 font-semibold">{formatFcfa(zone.feeFcfa)}</span>
        <span
          className={`w-24 text-sm font-semibold ${zone.active ? "text-success" : "text-muted"}`}
        >
          {zone.active ? "Active" : "Désactivée"}
        </span>
        <div className="flex gap-4 text-sm font-semibold">
          <button type="button" onClick={() => setEditing(true)} className="text-brown underline">
            Modifier
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              if (confirm(`Supprimer la zone « ${zone.name} » ?`)) run(() => deleteZone(zone.id));
            }}
            className="text-danger underline"
          >
            Supprimer
          </button>
        </div>
        {error && (
          <p role="alert" className="text-danger w-full text-sm">
            {error}
          </p>
        )}
      </li>
    );
  }

  return (
    <li className="border-line flex flex-col gap-3 border-t px-6 py-4">
      <ZoneFields draft={draft} onChange={setDraft} />
      {error && (
        <p role="alert" className="text-danger text-sm">
          {error}
        </p>
      )}
      <div className="flex gap-3">
        <Button
          type="button"
          className="w-auto"
          disabled={pending}
          onClick={() =>
            run(
              () => saveZone(draft),
              () => setEditing(false),
            )
          }
        >
          Enregistrer
        </Button>
        <Button
          type="button"
          variant="outline"
          className="w-auto"
          onClick={() => setEditing(false)}
        >
          Annuler
        </Button>
      </div>
    </li>
  );
}

function ZoneFields({ draft, onChange }: { draft: Draft; onChange: (d: Draft) => void }) {
  return (
    <div className="flex flex-wrap items-end gap-3">
      <label className="min-w-48 flex-1 text-sm font-semibold">
        Zone
        <input
          className={`${input} mt-1 font-normal`}
          value={draft.name}
          onChange={(e) => onChange({ ...draft, name: e.target.value })}
          placeholder="Cadjèhoun"
        />
      </label>
      <label className="w-40 text-sm font-semibold">
        Tarif (FCFA)
        <input
          className={`${input} mt-1 font-normal`}
          inputMode="numeric"
          value={draft.fee}
          onChange={(e) => onChange({ ...draft, fee: e.target.value })}
          placeholder="1 000"
        />
      </label>
      <label className="flex h-11 items-center gap-2 text-sm font-semibold">
        <input
          type="checkbox"
          checked={draft.active}
          onChange={(e) => onChange({ ...draft, active: e.target.checked })}
        />
        Active
      </label>
    </div>
  );
}

export function ZoneManager({ zones }: { zones: AdminZone[] }) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft>({ name: "", fee: "", active: true });
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function add() {
    setError(null);
    start(async () => {
      const r = await saveZone(draft);
      if (r.error) return setError(r.fieldErrors ? Object.values(r.fieldErrors)[0] : r.error);
      setDraft({ name: "", fee: "", active: true });
      router.refresh();
    });
  }

  return (
    <div>
      {zones.length === 0 ? (
        <p className="text-muted border-line border-t px-6 py-4">Aucune zone de livraison.</p>
      ) : (
        <ul>
          {zones.map((z) => (
            <ZoneRow key={z.id + z.name + z.feeFcfa + z.active} zone={z} />
          ))}
        </ul>
      )}
      <div className="border-line bg-cream flex flex-col gap-3 border-t px-6 py-5">
        <p className="font-semibold">Ajouter une zone</p>
        <ZoneFields draft={draft} onChange={setDraft} />
        {error && (
          <p role="alert" className="text-danger text-sm">
            {error}
          </p>
        )}
        <Button type="button" className="w-auto self-start" disabled={pending} onClick={add}>
          + Ajouter la zone
        </Button>
      </div>
    </div>
  );
}
