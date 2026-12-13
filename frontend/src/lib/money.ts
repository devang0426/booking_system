const PAISE_PER_RUPEE = 100;

// Whole rupees, optionally with one or two decimal places. No sign, no exponent.
const RUPEES_PATTERN = /^(\d+)(?:\.(\d{1,2}))?$/;

/** Formats whole paise as rupees: ₹1,499, or ₹1,499.50 when the paise aren't zero. */
export function formatPrice(paise: number): string {
  const hasPaise = paise % PAISE_PER_RUPEE !== 0;

  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: hasPaise ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(paise / PAISE_PER_RUPEE);
}

/** Parses typed rupees ("1499.5") into whole paise (149950), or null if it isn't an amount. */
export function rupeesToPaise(text: string): number | null {
  const match = RUPEES_PATTERN.exec(text.trim());
  if (!match) {
    return null;
  }

  // Work in strings, so no float ever touches the amount.
  const [, rupees, fraction = ''] = match;
  const paise = Number(rupees) * PAISE_PER_RUPEE + Number(fraction.padEnd(2, '0'));

  return Number.isSafeInteger(paise) ? paise : null;
}

/** Writes paise as rupees for a form field: "1499" or "1499.50". No symbol, no grouping. */
export function paiseToRupees(paise: number): string {
  const rupees = Math.floor(paise / PAISE_PER_RUPEE);
  const rest = paise % PAISE_PER_RUPEE;

  return rest === 0 ? String(rupees) : `${rupees}.${String(rest).padStart(2, '0')}`;
}
