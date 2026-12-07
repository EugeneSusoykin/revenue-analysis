export function abs(value: bigint): bigint {
  return value < 0n ? -value : value
}

export function roundDivision(numerator: bigint, denominator: bigint): bigint {
  const magnitude = (abs(numerator) * 2n + denominator) / (denominator * 2n)
  return numerator < 0n ? -magnitude : magnitude
}

const integerFormat = new Intl.NumberFormat('ru-RU')

export function formatMoney(kopecks: bigint, showPositiveSign = false): string {
  const sign = kopecks < 0n ? '−' : showPositiveSign && kopecks > 0n ? '+' : ''
  const magnitude = abs(kopecks)
  const rubles = integerFormat.format(magnitude / 100n)
  const fraction = String(magnitude % 100n).padStart(2, '0')
  return `${sign}${rubles},${fraction}\u00a0₽`
}
