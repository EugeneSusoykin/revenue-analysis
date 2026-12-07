import Papa from 'papaparse'
import { isIsoDate } from '../domain/periods'
import type { Sale } from '../domain/types'

const fields = ['date', 'sku', 'product', 'category', 'quantity', 'unit_price'] as const

export type ImportIssue = Readonly<{
  record?: number
  field?: (typeof fields)[number]
  message: string
}>

export type ImportResult =
  | { kind: 'success'; sales: readonly Sale[] }
  | { kind: 'invalid'; issues: readonly ImportIssue[] }

function isBlankRow(row: string[]): boolean {
  return row.length === 1 && row[0].trim() === ''
}

export function parseSalesCsv(text: string): ImportResult {
  const { data: rows, errors } = Papa.parse<string[]>(text, {
    delimiter: ';',
    header: false,
    dynamicTyping: false,
    skipEmptyLines: false,
  })

  if (errors.length > 0) {
    return {
      kind: 'invalid',
      issues: errors.map(error => ({
        record: typeof error.row === 'number' ? error.row + 1 : undefined,
        message: 'Неверный синтаксис CSV. Проверьте кавычки и разделители полей.',
      })),
    }
  }

  while (rows.length > 0 && isBlankRow(rows[rows.length - 1])) rows.pop()
  if (rows.length === 0) return { kind: 'invalid', issues: [{ message: 'Файл пуст.' }] }

  const headers = rows[0]
  if (headers.length !== fields.length || !fields.every((field, index) => field === headers[index])) {
    return {
      kind: 'invalid',
      issues: [{ record: 1, message: `Ожидался заголовок ${fields.join(';')}.` }],
    }
  }
  if (rows.length === 1) return { kind: 'invalid', issues: [{ message: 'В файле нет записей о продажах.' }] }

  const sales: Sale[] = []
  const products = new Map<string, Sale>()
  const issues: ImportIssue[] = []

  for (let index = 1; index < rows.length; index += 1) {
    const row = rows[index]
    const record = index + 1
    if (row.length !== fields.length) {
      const message = isBlankRow(row) ? 'Пустая запись между продажами.' : 'Ожидалось шесть полей.'
      issues.push({ record, message })
      continue
    }

    const [date, sku, product, category, quantity, unitPrice] = row.map(field => field.trim())
    const issueCount = issues.length
    if (!isIsoDate(date)) {
      issues.push({ record, field: 'date', message: 'Укажите существующую дату в формате ГГГГ-ММ-ДД.' })
    }
    if (!sku) issues.push({ record, field: 'sku', message: 'Укажите артикул.' })
    if (!product) issues.push({ record, field: 'product', message: 'Укажите название товара.' })
    if (!category) issues.push({ record, field: 'category', message: 'Укажите категорию.' })
    if (!/^\d+$/.test(quantity) || BigInt(quantity) <= 0n) {
      issues.push({ record, field: 'quantity', message: 'Укажите целое положительное количество.' })
    }
    if (!/^\d+(\.\d{1,2})?$/.test(unitPrice)) {
      issues.push({
        record, field: 'unit_price',
        message: 'Укажите неотрицательную цену с точкой и максимум двумя знаками после неё.',
      })
    }
    if (issues.length > issueCount) continue

    const first = products.get(sku)
    if (first && first.product !== product) {
      issues.push({ record, field: 'product', message: 'Название товара отличается от первой записи с этим артикулом.' })
    }
    if (first && first.category !== category) {
      issues.push({ record, field: 'category', message: 'Категория отличается от первой записи с этим артикулом.' })
    }
    if (issues.length > issueCount) continue

    const [rubles, fraction = ''] = unitPrice.split('.')
    const sale = {
      date, sku, product, category,
      quantity: BigInt(quantity),
      unitPrice: BigInt(rubles) * 100n + BigInt(fraction.padEnd(2, '0')),
    }
    if (!first) products.set(sku, sale)
    sales.push(sale)
  }

  if (issues.length > 0) return { kind: 'invalid', issues }
  return { kind: 'success', sales }
}
