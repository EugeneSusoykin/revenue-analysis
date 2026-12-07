export type Money = bigint

export type Sale = Readonly<{
  date: string
  sku: string
  product: string
  category: string
  quantity: bigint
  unitPrice: Money
}>

export type DateRange = Readonly<{ from: string; to: string }>
export type Comparison = Readonly<{ base: DateRange; current: DateRange }>

export type PeriodMetrics = Readonly<{
  quantity: bigint
  revenue: Money
  averageUnitPrice: Money | null
}>

export type Contributions =
  | { kind: 'both-periods'; quantity: Money; price: Money }
  | { kind: 'base-only' | 'current-only'; onePeriod: Money }

export type ProductResult = Readonly<{
  sku: string
  product: string
  category: string
  base: PeriodMetrics
  current: PeriodMetrics
  deltaRevenue: Money
  contributions: Contributions
}>

export type CategoryResult = Readonly<{
  category: string
  baseRevenue: Money
  currentRevenue: Money
  deltaRevenue: Money
  products: readonly ProductResult[]
}>

export type RevenueReport = Readonly<{
  baseRevenue: Money
  currentRevenue: Money
  deltaRevenue: Money
  categories: readonly CategoryResult[]
}>

export type AnalysisResult =
  | { kind: 'ready'; report: RevenueReport }
  | { kind: 'empty-period'; period: 'base' | 'current' | 'both' }
