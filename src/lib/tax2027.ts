// Russian progressive personal income tax scale from 1 Jan 2027 (bill passed 2nd reading 19 Nov).
export const BRACKETS_2027: { upTo: number; rate: number }[] = [
  { upTo: 2_400_000, rate: 0.13 },
  { upTo: 5_000_000, rate: 0.15 },
  { upTo: 20_000_000, rate: 0.18 },
  { upTo: 50_000_000, rate: 0.2 },
  { upTo: Infinity, rate: 0.22 },
];

export function progressiveTax2027(income: number): number {
  if (income <= 0) return 0;
  let tax = 0;
  let prev = 0;
  for (const b of BRACKETS_2027) {
    if (income <= prev) break;
    tax += (Math.min(income, b.upTo) - prev) * b.rate;
    prev = b.upTo;
  }
  return tax;
}

/** Tax attributable to `extra` income stacked on top of `base` income. */
export function marginalTax2027(base: number, extra: number): number {
  if (extra <= 0) return 0;
  return progressiveTax2027(Math.max(0, base) + extra) - progressiveTax2027(Math.max(0, base));
}

export function topRate2027(income: number): number {
  for (const b of BRACKETS_2027) if (income <= b.upTo) return b.rate;
  return 0.22;
}

export const NON_RESIDENT_DIVIDEND_RATE_2027 = 0.3;
