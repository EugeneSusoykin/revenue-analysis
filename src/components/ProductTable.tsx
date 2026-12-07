import { formatMoney } from '../domain/money'
import type { CategoryResult, Contributions, PeriodMetrics } from '../domain/types'
import { contributionLabels } from './contributionLabels'

const integerFormat = new Intl.NumberFormat('ru-RU')

function Metric({ label, value }: { label: string; value: string }) {
  return <div><dt>{label}</dt><dd>{value}</dd></div>
}

function PeriodCell({ title, metrics }: { title: string; metrics: PeriodMetrics }) {
  const { quantity, revenue, averageUnitPrice } = metrics
  return (
    <td role="cell" className="product-period">
      <span className="product-cell-heading" aria-hidden="true">{title}</span>
      <dl className="product-metrics">
        <Metric label="Выручка" value={formatMoney(revenue)} />
        <Metric label="Единицы" value={integerFormat.format(quantity)} />
        <Metric label="Средняя цена" value={averageUnitPrice === null ? '—' : formatMoney(averageUnitPrice)} />
      </dl>
    </td>
  )
}

function ContributionCell({ contributions }: { contributions: Contributions }) {
  return (
    <td role="cell" className="product-contributions">
      <span className="product-cell-heading" aria-hidden="true">Вклад в изменение</span>
      <dl className="product-metrics">
        {contributions.kind === 'both-periods' ? (
          <>
            <Metric label={contributionLabels.quantity} value={formatMoney(contributions.quantity, true)} />
            <Metric label={contributionLabels.price} value={formatMoney(contributions.price, true)} />
          </>
        ) : (
          <Metric label={contributionLabels.onePeriod} value={formatMoney(contributions.onePeriod, true)} />
        )}
      </dl>
    </td>
  )
}

export function ProductTable({ category }: { category: CategoryResult }) {
  return (
    <section id="product-details" aria-labelledby="product-details-title">
      <h2 id="product-details-title">Товары категории «{category.category}»</h2>
      <div className="product-table-frame">
        <table className="product-table" role="table" aria-labelledby="product-details-title">
          <thead role="rowgroup">
            <tr role="row">
              <th scope="col" role="columnheader">Товар</th>
              <th scope="col" role="columnheader">Базовый период</th>
              <th scope="col" role="columnheader">Сравниваемый период</th>
              <th scope="col" role="columnheader">Изменение выручки</th>
              <th scope="col" role="columnheader">Вклад в изменение</th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            {category.products.map(product => (
              <tr key={product.sku} role="row">
                <th scope="row" role="rowheader">
                  {product.product}
                  <span className="product-sku">{product.sku}</span>
                </th>
                <PeriodCell title="Базовый период" metrics={product.base} />
                <PeriodCell title="Сравниваемый период" metrics={product.current} />
                <td role="cell" className="product-delta">
                  <span className="product-cell-heading" aria-hidden="true">Изменение выручки</span>
                  <strong>{formatMoney(product.deltaRevenue, true)}</strong>
                </td>
                <ContributionCell contributions={product.contributions} />
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
