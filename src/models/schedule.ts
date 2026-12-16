/** Python `datetime.weekday()`: Monday is 0, Sunday is 6. Publish windows use the same scale. */
export const WEEKDAY_LABELS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'] as const

export const formatWeekdays = (days: number[]) =>
  [...days]
    .sort((left, right) => left - right)
    .map((day) => WEEKDAY_LABELS[day] ?? String(day))
    .join(', ')
