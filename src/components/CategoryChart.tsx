import { abs, formatMoney, roundDivision } from '../domain/money'
import type { CategoryResult } from '../domain/types'

type Props = {
  categories: readonly CategoryResult[]
  selectedCategory: string | undefined
  onSelect: (category: string) => void
}

export function CategoryChart({ categories, selectedCategory, onSelect }: Props) {
  const maximum = categories.reduce((largest, { deltaRevenue }) => {
    const magnitude = abs(deltaRevenue)
    return magnitude > largest ? magnitude : largest
  }, 0n)

  return (
    <div className="category-chart">
      {maximum > 0n && (
        <div className="category-axis" aria-hidden="true">
          <span>{formatMoney(-maximum)}</span>
          <span>0 ₽</span>
          <span>{formatMoney(maximum, true)}</span>
        </div>
      )}
      <ul className="category-list">
        {categories.map(({ category, deltaRevenue }) => {
          const width = maximum === 0n ? 0 : Number(roundDivision(abs(deltaRevenue) * 10_000n, maximum)) / 100
          return (
            <li key={category}>
              <button
                type="button"
                className="category-button"
                aria-pressed={category === selectedCategory}
                aria-controls="product-details"
                onClick={() => onSelect(category)}
              >
                <span className="category-label">{category}</span>
                <span className="category-amount">{formatMoney(deltaRevenue, true)}</span>
                <span className="category-track" aria-hidden="true">
                  {deltaRevenue !== 0n && (
                    <span className={deltaRevenue < 0n ? 'category-half loss' : 'category-half gain'}>
                      <span className="category-bar" style={{ width: `${width}%` }} />
                    </span>
                  )}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
