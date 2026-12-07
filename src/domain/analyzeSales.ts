import { abs, roundDivision } from './money'
import { includesDate } from './periods'
import type {
  AnalysisResult, CategoryResult, Comparison, Contributions, PeriodMetrics, ProductResult, Sale,
} from './types'

type Totals = { quantity: bigint; revenue: bigint }
type ProductTotals = Pick<Sale, 'sku' | 'product' | 'category'> & {
  base: Totals
  current: Totals
}

function metrics(totals: Totals): PeriodMetrics {
  return {
    ...totals,
    averageUnitPrice: totals.quantity === 0n ? null : roundDivision(totals.revenue, totals.quantity),
  }
}

function contributions(base: Totals, current: Totals, deltaRevenue: bigint): Contributions {
  if (base.quantity === 0n) return { kind: 'current-only', onePeriod: deltaRevenue }
  if (current.quantity === 0n) return { kind: 'base-only', onePeriod: deltaRevenue }

  const quantity = roundDivision((current.quantity - base.quantity) * base.revenue, base.quantity)
  // The price contribution absorbs the rounding remainder so the factors sum to the exact delta.
  return { kind: 'both-periods', quantity, price: deltaRevenue - quantity }
}

const collator = new Intl.Collator('ru')

function compareChange(left: bigint, right: bigint): number {
  const difference = abs(right) - abs(left)
  return difference === 0n ? 0 : difference > 0n ? 1 : -1
}

function compareProducts(left: ProductResult, right: ProductResult): number {
  return compareChange(left.deltaRevenue, right.deltaRevenue) || collator.compare(left.sku, right.sku)
}

function compareCategories(left: CategoryResult, right: CategoryResult): number {
  return compareChange(left.deltaRevenue, right.deltaRevenue) || collator.compare(left.category, right.category)
}

export function analyzeSales(sales: readonly Sale[], periods: Comparison): AnalysisResult {
  const products = new Map<string, ProductTotals>()
  const hasSales = { base: false, current: false }

  for (const sale of sales) {
    const inBase = includesDate(periods.base, sale.date)
    if (!inBase && !includesDate(periods.current, sale.date)) continue
    const period = inBase ? 'base' : 'current'
    hasSales[period] = true

    let totals = products.get(sale.sku)
    if (!totals) {
      totals = {
        sku: sale.sku,
        product: sale.product,
        category: sale.category,
        base: { quantity: 0n, revenue: 0n },
        current: { quantity: 0n, revenue: 0n },
      }
      products.set(sale.sku, totals)
    }
    totals[period].quantity += sale.quantity
    totals[period].revenue += sale.quantity * sale.unitPrice
  }

  if (!hasSales.base || !hasSales.current) {
    return { kind: 'empty-period', period: hasSales.base ? 'current' : hasSales.current ? 'base' : 'both' }
  }

  const grouped = new Map<string, ProductResult[]>()
  for (const { sku, product, category, base, current } of products.values()) {
    const deltaRevenue = current.revenue - base.revenue
    let group = grouped.get(category)
    if (!group) {
      group = []
      grouped.set(category, group)
    }
    group.push({
      sku, product, category, base: metrics(base), current: metrics(current),
      deltaRevenue, contributions: contributions(base, current, deltaRevenue),
    })
  }

  let baseRevenue = 0n
  let currentRevenue = 0n
  const categories: CategoryResult[] = []
  for (const [category, products] of grouped) {
    let categoryBase = 0n
    let categoryCurrent = 0n
    for (const product of products) {
      categoryBase += product.base.revenue
      categoryCurrent += product.current.revenue
    }
    baseRevenue += categoryBase
    currentRevenue += categoryCurrent
    categories.push({
      category,
      baseRevenue: categoryBase,
      currentRevenue: categoryCurrent,
      deltaRevenue: categoryCurrent - categoryBase,
      products: products.sort(compareProducts),
    })
  }

  return {
    kind: 'ready',
    report: {
      baseRevenue, currentRevenue, deltaRevenue: currentRevenue - baseRevenue,
      categories: categories.sort(compareCategories),
    },
  }
}
