/**
 * Date utility stubs for ISO date and time formatting.
 */
export function getTodayISODate() {
  return new Date().toISOString().slice(0, 10);
}

export function getCurrent24hTime() {
  const d = new Date();
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}
