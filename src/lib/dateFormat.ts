export function formatDateHeading(iso: string, timeZone = 'UTC', lang = 'en'): string {
  const parsed = new Date(iso)
  if (Number.isNaN(parsed.getTime())) return iso || '—'
  const locale = lang === 'zh_cn' ? 'zh-CN' : lang === 'id' ? 'id-ID' : 'en-GB'
  try {
    return new Intl.DateTimeFormat(locale, {
      timeZone,
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(parsed)
  } catch {
    return parsed.toDateString()
  }
}

export function formatTime24(iso: string, timeZone = 'UTC'): string {
  const parsed = new Date(iso)
  if (Number.isNaN(parsed.getTime())) return '--:--'
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(parsed)
  } catch {
    return '--:--'
  }
}

export function formatDateTimeShort(iso: string, timeZone = 'UTC'): string {
  const parsed = new Date(iso)
  if (Number.isNaN(parsed.getTime())) return iso || '—'
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone,
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(parsed)
  } catch {
    return iso
  }
}
