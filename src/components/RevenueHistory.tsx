import { useState } from 'react'
import { formatMoney } from '../domain/money'
import { monthStart, periodBand } from '../domain/revenueHistory'
import type { RevenueHistoryData } from '../domain/revenueHistory'
import type { Comparison } from '../domain/types'
import { CategoryPicker } from './CategoryPicker'
import type { CategoryPickerProps } from './CategoryPicker'

type Props = CategoryPickerProps & {
  history: RevenueHistoryData
  periods: Comparison | undefined
}

const monthLabel = new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const tickLabel = new Intl.DateTimeFormat('ru-RU', { month: 'short', timeZone: 'UTC' })
const compactAmount = new Intl.NumberFormat('ru-RU', { notation: 'compact', maximumFractionDigits: 1 })
const periodsWithLabels = [['base', 'Базовый период'], ['current', 'Сравниваемый период']] as const

function axisAmount(kopecks: bigint): string {
  return kopecks < 100_000n ? formatMoney(kopecks) : `${compactAmount.format(kopecks / 100n)} ₽`
}

function capitalizeMonth(label: string): string {
  return label.charAt(0).toLocaleUpperCase('ru-RU') + label.slice(1)
}

export function RevenueHistory({ history, periods, ...picker }: Props) {
  const [inspectedMonth, setInspectedMonth] = useState<number>()

  const { store, categories, firstMonth, lastMonth } = history
  const series = (picker.category && categories.get(picker.category)) || store
  const monthCount = lastMonth - firstMonth + 1
  const month = Math.max(firstMonth, Math.min(inspectedMonth ?? lastMonth, lastMonth))
  const monthDate = new Date(monthStart(month))
  const maximum = [...series.values()].reduce((largest, revenue) => revenue > largest ? revenue : largest, 0n)
  const tickCount = Math.min(monthCount, 5)
  const ticks = Array.from({ length: tickCount }, (_, i) => firstMonth + Math.round(i * (monthCount - 1) / Math.max(1, tickCount - 1)))

  return (
    <section aria-labelledby="history-title">
      <div className="chart-heading">
        <h2 id="history-title">Выручка по месяцам</h2>
        <CategoryPicker {...picker} />
      </div>
      <div className="history-inspector">
        <div className="history-value" aria-live="polite" aria-atomic="true">
          <time dateTime={monthStart(month).slice(0, 7)}>{capitalizeMonth(monthLabel.format(monthDate))}</time>
          <strong>{formatMoney(series.get(month) ?? 0n)}</strong>
        </div>
        <div className="history-navigation">
          <button type="button" aria-label="Предыдущий месяц" disabled={month === firstMonth} onClick={() => setInspectedMonth(month - 1)}>‹</button>
          <button type="button" aria-label="Следующий месяц" disabled={month === lastMonth} onClick={() => setInspectedMonth(month + 1)}>›</button>
        </div>
      </div>
      <div className="history-chart" aria-hidden="true">
        <div className="history-axis">
          <span>{maximum > 0n && axisAmount(maximum)}</span>
          <span>{maximum > 1n && axisAmount(maximum / 2n)}</span>
          <span>0 ₽</span>
        </div>
        <div
          className="history-plot"
          onClick={event => {
            const { left, width } = event.currentTarget.getBoundingClientRect()
            const offset = Math.floor((event.clientX - left) / width * monthCount)
            setInspectedMonth(firstMonth + Math.min(monthCount - 1, Math.max(0, offset)))
          }}
        >
          {periods && periodsWithLabels.map(([key]) => {
            const band = periodBand(periods[key], firstMonth, lastMonth)
            return band && <span key={key} className={`history-band history-${key}`} style={{ left: `${band.left * 100}%`, width: `${band.width * 100}%` }} />
          })}
          <span className="history-cursor" style={{ left: `${(month - firstMonth) / monthCount * 100}%`, width: `${100 / monthCount}%` }} />
          {Array.from(series, ([index, revenue]) => revenue > 0n && (
            <span
              key={index}
              className={index === month ? 'history-bar history-bar-active' : 'history-bar'}
              style={{
                left: `${(index - firstMonth + .17) / monthCount * 100}%`,
                width: `${66 / monthCount}%`,
                height: `${Number(revenue * 10_000n / maximum) / 100}%`,
              }}
            />
          ))}
        </div>
        <div className="history-ticks" data-dense={tickCount > 3}>
          {ticks.map(index => {
            const date = monthStart(index)
            return <span key={index}>{capitalizeMonth(tickLabel.format(new Date(date)))} {date.slice(0, 4)}</span>
          })}
        </div>
      </div>
      {periods && (
        <ul className="history-legend">
          {periodsWithLabels.map(([key, label]) => <li key={key}><span className={`history-${key}`} />{label}</li>)}
        </ul>
      )}
    </section>
  )
}
