import { BottomNav } from "@/components/ui/bottom-nav";
import { Header } from "@/components/ui/header";

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-md px-5 pt-6 pb-28">{children}</main>
      <BottomNav />
    </>
  );
}
