/**
 * Currency and financial precision utilities.
 * Handles paise conversion and exact 2-decimal arithmetic.
 */

export const roundCurrency = (amount) => {
  const num = Number(amount) || 0;
  return Math.round((num + Number.EPSILON) * 100) / 100;
};

export const toPaise = (amount) => {
  const num = Number(amount) || 0;
  return Math.round((num + Number.EPSILON) * 100);
};

export const fromPaise = (paise) => {
  const p = Number(paise) || 0;
  return Math.round(p) / 100;
};

export const formatINR = (amount, includeSymbol = true) => {
  const num = roundCurrency(amount);
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(num);

  return includeSymbol ? `₹${formatted}` : formatted;
};
