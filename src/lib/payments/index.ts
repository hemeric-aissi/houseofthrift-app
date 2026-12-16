import { fedapayProvider } from "./fedapay";
import { mockProvider } from "./mock";
import type { PaymentProvider } from "./types";

export function getPaymentProvider(): PaymentProvider {
  const name = process.env.PAYMENT_PROVIDER ?? "mock";
  if (name === "fedapay") return fedapayProvider;
  if (name === "mock") {
    if (process.env.VERCEL_ENV === "production") {
      throw new Error("Le fournisseur mock est interdit en production");
    }
    return mockProvider;
  }
  throw new Error(`Fournisseur de paiement inconnu : ${name}`);
}

export function isMockProvider(): boolean {
  return (process.env.PAYMENT_PROVIDER ?? "mock") === "mock";
}
