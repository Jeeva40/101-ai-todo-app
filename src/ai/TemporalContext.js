/**
 * TemporalContext utility for aggregating browser-local date/time/timezone context.
 * Accepts optional customDate for deterministic testing environments.
 */
export function getBrowserTemporalContext(customDate = null) {
  const d = customDate ? new Date(customDate) : new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const date = String(d.getDate()).padStart(2, '0');
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');

  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const dayOfWeek = days[d.getDay()];

  const offsetMinutes = -d.getTimezoneOffset();
  const sign = offsetMinutes >= 0 ? '+' : '-';
  const absOffset = Math.abs(offsetMinutes);
  const offsetHours = String(Math.floor(absOffset / 60)).padStart(2, '0');
  const offsetMins = String(absOffset % 60).padStart(2, '0');
  const timezoneOffset = `${sign}${offsetHours}:${offsetMins}`;

  let ianaTimezone = 'UTC';
  try {
    ianaTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch (e) {
    // Fallback to UTC if unresolved
  }

  return {
    currentLocalDate: `${year}-${month}-${date}`,
    currentLocalTime: `${hours}:${minutes}`,
    dayOfWeek,
    ianaTimezone,
    timezoneOffset
  };
}
