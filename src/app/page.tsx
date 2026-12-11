import { Badge, orderStatusBadge } from "@/components/ui/badge";
import { BottomNav } from "@/components/ui/bottom-nav";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Header } from "@/components/ui/header";

export default function Home() {
  return (
    <>
      <Header />
      <main className="mx-auto flex max-w-md flex-col gap-6 px-5 pt-6 pb-28">
        <p className="text-brown text-xs font-bold tracking-widest uppercase">Friperie au Bénin</p>
        <h1 className="font-display text-5xl leading-none uppercase">Le style se chine.</h1>
        <p className="text-muted">
          Des vêtements de seconde main choisis un à un. Chaque pièce existe en un seul exemplaire.
        </p>
        <Button>Découvrir les pièces</Button>
        <Button variant="outline">Voir la pièce</Button>
        <Button disabled>Pièce vendue</Button>
        <Field label="Nom complet" placeholder="Ex. Aïcha Hounkpatin" hint="Libellé visible" />
        <div className="flex flex-wrap gap-2">
          {Object.values(orderStatusBadge).map((b) => (
            <Badge key={b.label} tone={b.tone}>
              {b.label}
            </Badge>
          ))}
        </div>
      </main>
      <BottomNav />
    </>
  );
}
