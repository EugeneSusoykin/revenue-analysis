import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { analyzeSales } from '../src/domain/analyzeSales'
import { defaultComparison } from '../src/domain/periods'
import { revenueBridge } from '../src/domain/revenueBridge'
import { parseSalesCsv } from '../src/importing/parseSalesCsv'

test('reconciles all three factors with the final revenue for the store and a category', () => {
  const csv = readFileSync(new URL('./fixtures/factor-sales.csv', import.meta.url), 'utf-8')
  const imported = parseSalesCsv(csv)
  if (imported.kind !== 'success') throw new Error('Invalid factor fixture')
  const periods = defaultComparison(imported.sales)
  if (!periods) throw new Error('Missing comparison periods')
  const result = analyzeSales(imported.sales, periods)
  if (result.kind !== 'ready') throw new Error('Missing revenue report')

  const store = revenueBridge(result.report)
  expect(store.map(({ from, to }) => to - from)).toEqual([
    85_000_000n, -6_000_000n, 12_400_000n, 2_000_000n, 93_400_000n,
  ])
  expect(store.slice(0, -1).map(({ to }) => to)).toEqual([
    85_000_000n, 79_000_000n, 91_400_000n, 93_400_000n,
  ])

  const tvs = result.report.categories.find(({ category }) => category === 'Телевизоры')!
  expect(revenueBridge(tvs).map(({ from, to }) => to - from)).toEqual([
    16_000_000n, -3_000_000n, -600_000n, 2_000_000n, 14_400_000n,
  ])
})
