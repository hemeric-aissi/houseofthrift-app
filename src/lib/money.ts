/** Formate un prix entier en FCFA : 12000 -> "12 000 FCFA" (espace fine insécable). */
export function formatFcfa(amount: number): string {
  if (!Number.isInteger(amount)) {
    throw new RangeError("Les prix FCFA doivent être des entiers");
  }
  const digits = Math.abs(amount)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, "\u202f");
  return `${amount < 0 ? "-" : ""}${digits} FCFA`;
}
