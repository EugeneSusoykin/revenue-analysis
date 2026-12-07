import { expect, test } from 'vitest'
import { analyzeSales } from '../src/domain/analyzeSales'
import { formatMoney, roundDivision } from '../src/domain/money'
import type { Comparison, Sale } from '../src/domain/types'

const periods: Comparison = {
  base: { from: '2026-10-01', to: '2026-10-31' },
  current: { from: '2026-11-01', to: '2026-11-30' },
}

function sale(date: string, quantity: bigint, unitPrice: bigint, sku = 'A'): Sale {
  return { date, sku, quantity, unitPrice, category: 'Товары', product: sku }
}

test('rounds half away from zero and formats exact sums', () => {
  expect(roundDivision(201n, 2n)).toBe(101n)
  expect(roundDivision(-201n, 2n)).toBe(-101n)
  expect(formatMoney(-900719925474099301n).replace(/\s/g, ' ')).toBe('−9 007 199 254 740 993,01 ₽')
})

test('allocates the rounding remainder to the price contribution', () => {
  const result = analyzeSales([
    sale('2026-10-01', 1n, 100n),
    sale('2026-10-31', 1n, 101n),
    sale('2026-11-01', 3n, 102n),
    sale('2026-12-01', 1n, 100n),
  ], periods)

  expect(result.kind).toBe('ready')
  if (result.kind !== 'ready') return
  expect(result.report.deltaRevenue).toBe(105n)
  expect(result.report.categories[0].products[0].contributions)
    .toEqual({ kind: 'both-periods', quantity: 101n, price: 4n })
})

test('counts zero-price records and distinguishes empty periods', () => {
  const free = sale('2026-10-01', 1n, 0n)
  const paid = sale('2026-11-30', 1n, 100n)
  expect(analyzeSales([], periods)).toEqual({ kind: 'empty-period', period: 'both' })
  expect(analyzeSales([free], periods)).toEqual({ kind: 'empty-period', period: 'current' })
  expect(analyzeSales([paid], periods)).toEqual({ kind: 'empty-period', period: 'base' })
  expect(analyzeSales([free, paid], periods)).toMatchObject({ kind: 'ready', report: { deltaRevenue: 100n } })
  expect(analyzeSales([free, paid], { base: periods.current, current: periods.base }))
    .toMatchObject({ kind: 'ready', report: { deltaRevenue: -100n } })
})
