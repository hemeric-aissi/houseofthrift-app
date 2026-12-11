import Link from "next/link";
import type { ComponentProps } from "react";

type Variant = "primary" | "outline" | "disabled";

const base =
  "inline-flex h-btn w-full items-center justify-center gap-2 rounded-ds px-6 text-base font-semibold transition-colors";

const variants: Record<Variant, string> = {
  primary: "bg-brown text-white hover:bg-brown/90",
  outline: "border border-brown bg-surface text-brown hover:bg-cream",
  disabled: "cursor-not-allowed bg-line text-muted",
};

export function Button({
  variant = "primary",
  className = "",
  disabled,
  ...props
}: ComponentProps<"button"> & { variant?: Variant }) {
  const v = disabled ? "disabled" : variant;
  return (
    <button className={`${base} ${variants[v]} ${className}`} disabled={disabled} {...props} />
  );
}

export function ButtonLink({
  variant = "primary",
  className = "",
  ...props
}: ComponentProps<typeof Link> & { variant?: Exclude<Variant, "disabled"> }) {
  return <Link className={`${base} ${variants[variant]} ${className}`} {...props} />;
}
