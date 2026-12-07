import type { Comparison } from '../domain/types'

const periodsWithLabels = [
  ['base', 'Базовый период'],
  ['current', 'Сравниваемый период'],
] as const

const dateFields = [
  ['from', 'Начало'],
  ['to', 'Окончание'],
] as const

type Props = {
  periods: Comparison
  onChange: (periods: Comparison) => void
}

export function PeriodFilters({ periods, onChange }: Props) {
  return (
    <div className="periods">
      {periodsWithLabels.map(([period, label]) => (
        <fieldset key={period}>
          <legend>{label}</legend>
          {dateFields.map(([field, fieldLabel]) => (
            <label key={field}>
              {fieldLabel}
              <input
                type="date"
                value={periods[period][field]}
                onChange={event => onChange({
                  ...periods,
                  [period]: { ...periods[period], [field]: event.currentTarget.value },
                })}
              />
            </label>
          ))}
        </fieldset>
      ))}
    </div>
  )
}
