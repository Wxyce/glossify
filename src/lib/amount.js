export function parseClampedInteger(value, min, max) {
  const parsed = Number.parseInt(String(value).trim(), 10);

  if (!Number.isFinite(parsed)) return null;

  return Math.min(Math.max(parsed, min), max);
}
