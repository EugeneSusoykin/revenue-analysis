import { expect, test } from 'vitest'
import { monthStart, monthlyRevenue, periodBand } from '../src/domain/revenueHistory'
import type { Sale } from '../src/domain/types'

test('groups all sales by month and category without filling gaps', () => {
  const item = { sku: '0001', product: 'Кабель', category: 'Аксессуары', quantity: 2n, unitPrice: 19990n }
  const sales: Sale[] = [
    { ...item, date: '2026-03-14' },
    { ...item, date: '2025-12-30' },
    { ...item, date: '2025-12-31', category: 'Мониторы', sku: '0002', quantity: 1n, unitPrice: 245000n },
    { ...item, date: '2026-03-31', quantity: 3n },
  ]
  const result = monthlyRevenue(sales)!
  expect(monthStart(result.firstMonth)).toBe('2025-12-01')
  expect(monthStart(result.lastMonth)).toBe('2026-03-01')
  expect(result.store.get(result.firstMonth)).toBe(284980n)
  expect(result.store.get(result.lastMonth)).toBe(99950n)
  expect(result.store.has(result.firstMonth + 1)).toBe(false)
  expect(result.categories.get('Аксессуары')?.get(result.firstMonth)).toBe(39980n)
  expect(result.categories.get('Мониторы')?.has(result.lastMonth)).toBe(false)
})

test('clips period bands to the chart and includes the last day of a partial month', () => {
  const february = 2024 * 12 + 1
  const march = february + 1
  expect(periodBand({ from: '2024-01-28', to: '2024-02-29' }, february, march)).toEqual({ left: 0, width: .5 })
  const leapDay = periodBand({ from: '2024-02-29', to: '2024-02-29' }, february, march)
  expect(leapDay?.left).toBeCloseTo(14 / 29, 10)
  expect(leapDay?.width).toBeCloseTo(1 / 58, 10)
  expect(periodBand({ from: '2024-04-01', to: '2024-04-30' }, february, march)).toBeNull()
})
