import type { CategoryResult, RevenueReport } from './types'

export function revenueBridge(report: RevenueReport | CategoryResult) {
  const categories = 'products' in report ? [report] : report.categories
  let quantity = 0n
  let price = 0n
  let onePeriod = 0n

  for (const { products } of categories) {
    for (const { contributions } of products) {
      if (contributions.kind === 'both-periods') {
        quantity += contributions.quantity
        price += contributions.price
      } else {
        onePeriod += contributions.onePeriod
      }
    }
  }

  const base = report.baseRevenue
  const afterQuantity = base + quantity
  const afterPrice = afterQuantity + price
  return [
    { key: 'base', from: 0n, to: base },
    { key: 'quantity', from: base, to: afterQuantity },
    { key: 'price', from: afterQuantity, to: afterPrice },
    { key: 'onePeriod', from: afterPrice, to: afterPrice + onePeriod },
    { key: 'current', from: 0n, to: report.currentRevenue },
  ] as const
}
