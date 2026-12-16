/** Russian cardinal plural: 1 лист, 2 листа, 5 листов, 11 листов, 21 лист. */
export const ruCount = (count: number, one: string, few: string, many: string) => {
  const value = Math.abs(Math.trunc(count))
  const mod10 = value % 10
  const mod100 = value % 100
  if (mod10 === 1 && mod100 !== 11) return `${count} ${one}`
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return `${count} ${few}`
  return `${count} ${many}`
}

export const sheetCountLabel = (count: number) => ruCount(count, 'лист', 'листа', 'листов')

export const rowCountLabel = (count: number) => ruCount(count, 'строка', 'строки', 'строк')

export const columnCountLabel = (count: number) => ruCount(count, 'колонка', 'колонки', 'колонок')
