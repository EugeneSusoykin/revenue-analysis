import { expect, test } from 'vitest'
import { parseSalesCsv } from '../src/importing/parseSalesCsv'

const header = 'date;sku;product;category;quantity;unit_price'
const valid = '2026-10-05;0001;Товар;Категория;1;20'

test('supports BOM, CRLF, quoted delimiters and trailing blank records', () => {
  const row = '2026-10-05;0001;"Товар; ""А""";Категория;02;20.5'
  expect(parseSalesCsv(`\ufeff${header}\r\n${row}\r\n\r\n`)).toEqual({
    kind: 'success',
    sales: [{
      date: '2026-10-05', sku: '0001', product: 'Товар; "А"', category: 'Категория',
      quantity: 2n, unitPrice: 2050n,
    }],
  })
})

test('counts CSV records when a quoted field contains a line break', () => {
  const row = '2026-10-05;0001;"Товар\nА";Категория;1;20'
  const invalid = '2026-10-05;0002;Товар;Категория;0;20'
  expect(parseSalesCsv([header, row, invalid].join('\n')))
    .toMatchObject({ kind: 'invalid', issues: [{ record: 3, field: 'quantity' }] })
})

test.each([
  ['', undefined],
  [header, undefined],
  ['sku;date;product;category;quantity;unit_price\n' + valid, 1],
  [[header, valid, '', valid].join('\n'), 3],
  [[header, '2026-10-05;0001;"Незакрытые кавычки;Категория;1;20'].join('\n'), 2],
])('rejects malformed or empty data %#', (text, record) => {
  const result = parseSalesCsv(text)
  expect(result.kind).toBe('invalid')
  if (result.kind === 'invalid') expect(result.issues[0].record).toBe(record)
})

test('reports invalid fields and mismatched product information', () => {
  const invalid = '2026-02-29;0002;Товар;Категория;-2;20,5'
  const conflict = '2026-10-05;0001;Другое название;Другая категория;1;20'
  const result = parseSalesCsv([header, valid, invalid, conflict].join('\n'))
  expect(result).toMatchObject({
    kind: 'invalid',
    issues: [
      { record: 3, field: 'date' }, { record: 3, field: 'quantity' }, { record: 3, field: 'unit_price' },
      { record: 4, field: 'product' }, { record: 4, field: 'category' },
    ],
  })
})

test('accepts duplicate records as separate sales', () => {
  const result = parseSalesCsv([header, valid, valid].join('\n'))
  expect(result.kind === 'success' && result.sales.length).toBe(2)
})
