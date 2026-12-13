const dayFormat = new Intl.DateTimeFormat('en-IN', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
});

const timeFormat = new Intl.DateTimeFormat('en-IN', {
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
});

/** Formats an ISO time in the user's time zone: "Sat, 20 Dec · 7:30 PM". */
export function formatEventDate(iso: string): string {
  const date = new Date(iso);

  // en-IN writes "pm"; the design uses "PM".
  return `${dayFormat.format(date)} · ${timeFormat.format(date).toUpperCase()}`;
}
