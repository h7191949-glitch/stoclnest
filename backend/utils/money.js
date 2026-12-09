export function hasAtMostTwoDecimalPlaces(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) return false;
  const cents = value * 100;
  return Number.isSafeInteger(Math.round(cents)) && Math.abs(cents - Math.round(cents)) < 1e-8;
}
