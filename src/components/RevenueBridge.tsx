import type { CSSProperties } from 'react'
import { abs, formatMoney, roundDivision } from '../domain/money'
import { revenueBridge } from '../domain/revenueBridge'
import type { CategoryResult, RevenueReport } from '../domain/types'
import { CategoryPicker } from './CategoryPicker'
import type { CategoryPickerProps } from './CategoryPicker'
import { contributionLabels } from './contributionLabels'

const labels = {
  base: 'Базовый период',
  ...contributionLabels,
  current: 'Сравниваемый период',
}

type Props = CategoryPickerProps & { report: RevenueReport | CategoryResult | undefined }

function BridgeSteps({ report }: { report: RevenueReport | CategoryResult }) {
  const steps = revenueBridge(report)
  const maximum = steps.reduce((highest, step) => step.to > highest ? step.to : highest, 0n)
  const percent = (value: bigint) => `${Number(roundDivision(value * 10_000n, maximum || 1n)) / 100}%`

  return (
    <ol className="bridge-steps" aria-label="От базовой выручки к сравниваемой">
      {steps.map(({ key, from, to }) => {
        const change = to - from
        const isTotal = key === 'base' || key === 'current'
        const tone = isTotal ? 'total' : change > 0n ? 'gain' : change < 0n ? 'loss' : 'zero'
        const position = {
          '--bridge-offset': percent(from < to ? from : to),
          '--bridge-size': percent(abs(change)),
          '--bridge-level': percent(to),
        } as CSSProperties

        return (
          <li key={key} className="bridge-step" data-tone={tone}>
            <div className="bridge-track" style={position} aria-hidden="true">
              <span className="bridge-bar" />
              {key !== 'current' && <span className="bridge-connector" />}
            </div>
            <div className="bridge-label">
              <span>{labels[key]}</span>
              <strong>{formatMoney(change, !isTotal)}</strong>
            </div>
          </li>
        )
      })}
    </ol>
  )
}

export function RevenueBridge({ report, ...picker }: Props) {
  return (
    <div className="revenue-bridge" role="region" aria-labelledby="bridge-title">
      <div className="chart-heading">
        <h3 id="bridge-title">Вклад в изменение выручки</h3>
        <CategoryPicker {...picker} />
      </div>
      {report ? (
        <>
          <BridgeSteps report={report} />
          <p className="bridge-note">Для товаров, проданных только в одном периоде, выручка сравниваемого периода прибавляется, а выручка базового вычитается.</p>
        </>
      ) : <p role="status">За выбранные периоды продаж в этой категории не было.</p>}
    </div>
  )
}
