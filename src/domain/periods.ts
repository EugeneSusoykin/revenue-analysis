import type { Comparison, DateRange, Sale } from './types'

export function daysInMonth(year: number, month: number): number {
  if (month === 2) {
    const leapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)
    return leapYear ? 29 : 28
  }
  return [4, 6, 9, 11].includes(month) ? 30 : 31
}

export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.length !== 10) return false
  const [year, month, day] = value.split('-').map(Number)
  return year > 0 && month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth(year, month)
}

type ComparisonValidation =
  | { kind: 'valid'; periods: Comparison }
  | { kind: 'invalid'; message: string }

export function validateComparison(periods: Comparison): ComparisonValidation {
  for (const [label, { from, to }] of [
    ['Базовый период', periods.base],
    ['Сравниваемый период', periods.current],
  ] as const) {
    if (!isIsoDate(from) || !isIsoDate(to)) {
      return { kind: 'invalid', message: `${label}. Укажите даты начала и окончания.` }
    }
    if (from > to) {
      return { kind: 'invalid', message: `${label}. Дата начала должна быть не позже даты окончания.` }
    }
  }
  if (periods.base.from <= periods.current.to && periods.current.from <= periods.base.to) {
    return { kind: 'invalid', message: 'Выберите периоды, которые не пересекаются.' }
  }
  return { kind: 'valid', periods }
}

export function includesDate(range: DateRange, date: string): boolean {
  return date >= range.from && date <= range.to
}

function monthRange(monthKey: string): DateRange {
  const [year, month] = monthKey.split('-').map(Number)
  return { from: `${monthKey}-01`, to: `${monthKey}-${daysInMonth(year, month)}` }
}

export function defaultComparison(sales: readonly Sale[]): Comparison | null {
  const months = [...new Set(sales.map(({ date }) => date.slice(0, 7)))].sort()
  if (months.length < 2) return null
  const [base, current] = months.slice(-2)
  return { base: monthRange(base), current: monthRange(current) }
}
