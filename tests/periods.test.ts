import { expect, test } from 'vitest'
import { defaultComparison, isIsoDate, validateComparison } from '../src/domain/periods'
import type { Sale } from '../src/domain/types'

test.each([
  ['2024-02-29', true], ['2000-02-29', true], ['1900-02-29', false],
  ['2026-04-31', false], ['2026-2-01', false], ['0000-01-01', false],
])('checks calendar date %s', (value, valid) => {
  expect(isIsoDate(value)).toBe(valid)
})

test('requires complete, ordered ranges with no shared day', () => {
  const base = { from: '2026-10-01', to: '2026-10-31' }
  const current = { from: '2026-11-01', to: '2026-11-30' }
  expect(validateComparison({ base, current }).kind).toBe('valid')
  expect(validateComparison({ base: current, current: base }).kind).toBe('valid')
  expect(validateComparison({ base, current: { ...current, from: base.to } }).kind).toBe('invalid')
  expect(validateComparison({ base, current: { ...current, from: '' } }).kind).toBe('invalid')
  expect(validateComparison({ base, current: { ...current, to: base.to } }).kind).toBe('invalid')
})

test('selects the two latest months with sales and fills their calendar boundaries', () => {
  const sales: Sale[] = ['2024-02-14', '2024-04-22', '2023-12-01', '2024-04-24'].map(date => ({
    date, sku: 'A', product: 'Товар', category: 'Категория', quantity: 1n, unitPrice: 1n,
  }))
  expect(defaultComparison(sales)).toEqual({
    base: { from: '2024-02-01', to: '2024-02-29' },
    current: { from: '2024-04-01', to: '2024-04-30' },
  })
  expect(defaultComparison(sales.slice(0, 1))).toBeNull()
})
