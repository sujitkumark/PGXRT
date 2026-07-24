export function formatDateTime(iso?: string | null, timezone?: string): string {
  if (!iso) return '—'
  try {
    return new Intl.DateTimeFormat(undefined, {
      timeZone: timezone,
      year:   'numeric',
      month:  'short',
      day:    'numeric',
      hour:   '2-digit',
      minute: '2-digit',
    }).format(new Date(iso))
  } catch {
    return new Date(iso).toISOString().replace('T', ' ').slice(0, 16) + ' UTC'
  }
}
