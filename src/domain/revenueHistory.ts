import { daysInMonth } from './periods'
import type { DateRange, Sale } from './types'

export type RevenueHistoryData = Readonly<{
  store: ReadonlyMap<number, bigint>
  categories: ReadonlyMap<string, ReadonlyMap<number, bigint>>
  firstMonth: number
  lastMonth: number
}>

function monthIndex(year: number, month: number): number {
  return year * 12 + month - 1
}

export function monthStart(index: number): string {
  const year = String(Math.floor(index / 12)).padStart(4, '0')
  const month = String(index % 12 + 1).padStart(2, '0')
  return `${year}-${month}-01`
}

export function monthlyRevenue(sales: readonly Sale[]): RevenueHistoryData | null {
  const store = new Map<number, bigint>()
  const categories = new Map<string, Map<number, bigint>>()
  let firstMonth = Infinity
  let lastMonth = -Infinity

  for (const sale of sales) {
    const month = monthIndex(Number(sale.date.slice(0, 4)), Number(sale.date.slice(5, 7)))
    const revenue = sale.quantity * sale.unitPrice
    store.set(month, (store.get(month) ?? 0n) + revenue)
    firstMonth = Math.min(firstMonth, month)
    lastMonth = Math.max(lastMonth, month)

    let category = categories.get(sale.category)
    if (!category) {
      category = new Map()
      categories.set(sale.category, category)
    }
    category.set(month, (category.get(month) ?? 0n) + revenue)
  }

  return store.size ? { store, categories, firstMonth, lastMonth } : null
}

function datePosition(date: string, end: boolean): number {
  const [year, month, day] = date.split('-').map(Number)
  return monthIndex(year, month) + (day - (end ? 0 : 1)) / daysInMonth(year, month)
}

export function periodBand(range: DateRange, firstMonth: number, lastMonth: number) {
  const from = Math.max(firstMonth, datePosition(range.from, false))
  const to = Math.min(lastMonth + 1, datePosition(range.to, true))
  if (from >= to) return null

  const monthCount = lastMonth - firstMonth + 1
  return { left: (from - firstMonth) / monthCount, width: (to - from) / monthCount }
}
