type Tone =
  "unique" | "sold" | "good" | "pending" | "accepted" | "shipping" | "delivered" | "refused";

const tones: Record<Tone, string> = {
  unique: "bg-brown text-white",
  sold: "bg-danger text-white",
  good: "bg-success text-white",
  pending: "bg-line text-muted",
  accepted: "border border-brown bg-surface text-brown",
  shipping: "bg-brown text-white",
  delivered: "bg-success text-white",
  refused: "bg-danger text-white",
};

export function Badge({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

export const orderStatusBadge = {
  pending: { tone: "pending", label: "En attente" },
  accepted: { tone: "accepted", label: "Acceptée" },
  out_for_delivery: { tone: "shipping", label: "En livraison" },
  ready_for_pickup: { tone: "shipping", label: "Prête à retirer" },
  delivered: { tone: "delivered", label: "Livrée" },
  picked_up: { tone: "delivered", label: "Retirée" },
  refused: { tone: "refused", label: "Refusée" },
} as const satisfies Record<string, { tone: Tone; label: string }>;
