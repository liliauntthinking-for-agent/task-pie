export function formatDate(date: string | null | undefined): string {
  if (!date) return '-'
  const d = date.endsWith('Z') ? new Date(date) : new Date(date + 'Z')
  return d.toLocaleString('zh-CN', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatDateTime(date: string | null | undefined): string {
  if (!date) return '-'
  const d = date.endsWith('Z') ? new Date(date) : new Date(date + 'Z')
  return d.toLocaleString('zh-CN', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

export function formatDuration(start: string, end: string | null): string {
  if (!end) return '-'
  const startTime = start.endsWith('Z') ? new Date(start) : new Date(start + 'Z')
  const endTime = end.endsWith('Z') ? new Date(end) : new Date(end + 'Z')
  const duration = endTime.getTime() - startTime.getTime()
  if (duration < 1000) return `${duration}ms`
  if (duration < 60000) return `${Math.round(duration / 1000)}s`
  return `${Math.round(duration / 60000)}m`
}