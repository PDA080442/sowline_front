import { describe, expect, it } from 'vitest'

import { clampWindowDays, formatDuration, formatSuccessRate } from '@/models/sla'

describe('SLA formatting', () => {
  it('renders success rate and duration for the panel', () => {
    expect(formatSuccessRate(0.5)).toBe('50%')
    expect(formatSuccessRate(1)).toBe('100%')
    expect(formatDuration(3)).toBe('3.0 с')
    expect(formatDuration(90)).toBe('1 мин 30 с')
    expect(formatDuration(null)).toBe('—')
  })

  it('keeps the window inside 1..90 days', () => {
    expect(clampWindowDays(0)).toBe(1)
    expect(clampWindowDays(45)).toBe(45)
    expect(clampWindowDays(120)).toBe(90)
  })
})
