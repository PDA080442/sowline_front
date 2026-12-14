export const SLA_WINDOW_MIN = 1
export const SLA_WINDOW_MAX = 90
export const SLA_WINDOW_DEFAULT = 7

export const clampWindowDays = (value: number) => {
  const rounded = Math.round(Number(value))
  if (!Number.isFinite(rounded)) return SLA_WINDOW_DEFAULT
  return Math.min(SLA_WINDOW_MAX, Math.max(SLA_WINDOW_MIN, rounded))
}

export const formatSuccessRate = (rate: number) => `${Math.round(rate * 100)}%`

export const formatDuration = (seconds: number | null | undefined) => {
  if (seconds == null || Number.isNaN(seconds)) return '—'
  if (seconds < 60) return `${seconds.toFixed(1)} с`
  const minutes = Math.floor(seconds / 60)
  const rest = Math.round(seconds % 60)
  return `${minutes} мин ${rest} с`
}
