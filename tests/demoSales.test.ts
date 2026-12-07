import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { analyzeSales } from '../src/domain/analyzeSales'
import { defaultComparison } from '../src/domain/periods'
import { parseSalesCsv } from '../src/importing/parseSalesCsv'

test('reproduces all control figures from the factor analysis fixture', () => {
  const csv = readFileSync(new URL('./fixtures/factor-sales.csv', import.meta.url), 'utf-8')
  const imported = parseSalesCsv(csv)
  expect(imported.kind).toBe('success')
  if (imported.kind !== 'success') return
  expect(imported.sales).toHaveLength(12)
  const periods = defaultComparison(imported.sales)
  expect(periods).not.toBeNull()
  if (!periods) return

  const result = analyzeSales(imported.sales, periods)
  expect(result.kind).toBe('ready')
  if (result.kind !== 'ready') return
  const { report } = result
  expect(report).toMatchObject({
    baseRevenue: 85_000_000n,
    currentRevenue: 93_400_000n,
    deltaRevenue: 8_400_000n,
  })
  expect(report.categories.map(({ category, deltaRevenue }) => [category, deltaRevenue])).toEqual([
    ['Ноутбуки', 9_000_000n], ['Телевизоры', -1_600_000n], ['Аксессуары', 1_000_000n],
  ])
  const products = report.categories.flatMap(category => category.products)
  expect(products).toHaveLength(6)
  expect(products.find(product => product.sku === 'NB100')).toMatchObject({
    deltaRevenue: 4_000_000n, contributions: { kind: 'both-periods', quantity: -8_000_000n, price: 12_000_000n },
  })
  expect(products.find(product => product.sku === 'TV200')).toMatchObject({
    current: { averageUnitPrice: null }, contributions: { kind: 'base-only', onePeriod: -4_000_000n },
  })
  expect(products.find(product => product.sku === 'TV300')).toMatchObject({
    base: { averageUnitPrice: null }, contributions: { kind: 'current-only', onePeriod: 6_000_000n },
  })
})
