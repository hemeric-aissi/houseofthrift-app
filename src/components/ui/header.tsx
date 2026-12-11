import Link from "next/link";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex flex-col leading-none text-white ${className}`}
      aria-label="House of Thrift"
    >
      <span className="font-display text-4xl tracking-wide">HOUSE</span>
      <span className="font-script -mt-1 ml-6 text-lg">of thrift</span>
    </span>
  );
}

export function CartIcon({ className = "size-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      className={className}
      aria-hidden
    >
      <path
        d="M3 4h2l2.2 10.2a1 1 0 0 0 1 .8h8.6a1 1 0 0 0 1-.8L19 8H6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="9" cy="19" r="1.2" />
      <circle cx="17" cy="19" r="1.2" />
    </svg>
  );
}

export function Header() {
  return (
    <header className="bg-brown flex h-[70px] items-center justify-between px-5">
      <Link href="/" aria-label="House of Thrift, accueil">
        <Logo />
      </Link>
      <Link href="/panier" aria-label="Panier" className="text-white">
        <CartIcon />
      </Link>
    </header>
  );
}
