import { useEffect, useMemo, useRef, useState } from 'react'
import { CategoryChart } from './components/CategoryChart'
import { PeriodFilters } from './components/PeriodFilters'
import { ProductTable } from './components/ProductTable'
import { RevenueBridge } from './components/RevenueBridge'
import { RevenueHistory } from './components/RevenueHistory'
import { analyzeSales } from './domain/analyzeSales'
import { formatMoney } from './domain/money'
import { defaultComparison, validateComparison } from './domain/periods'
import { monthlyRevenue } from './domain/revenueHistory'
import type { Comparison, Sale } from './domain/types'
import { parseSalesCsv } from './importing/parseSalesCsv'
import type { ImportIssue } from './importing/parseSalesCsv'
import { readReport, saveReport } from './reportStorage'

type FileStatus =
  | { kind: 'idle' }
  | { kind: 'loading'; name: string }
  | { kind: 'invalid'; name: string; issues: readonly ImportIssue[] }
  | { kind: 'ready'; name: string; sales: readonly Sale[] }

const emptyPeriods: Comparison = {
  base: { from: '', to: '' },
  current: { from: '', to: '' },
}

const emptyPeriodMessages = {
  base: 'В базовом периоде нет продаж.',
  current: 'В сравниваемом периоде нет продаж.',
  both: 'В обоих периодах нет продаж.',
}

async function importFile(file: File): Promise<FileStatus> {
  const name = file.name
  let bytes: ArrayBuffer
  try {
    bytes = await file.arrayBuffer()
  } catch {
    return { kind: 'invalid', name, issues: [{ message: 'Не удалось прочитать файл.' }] }
  }

  let text: string
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return { kind: 'invalid', name, issues: [{ message: 'Сохраните файл в кодировке UTF-8.' }] }
  }

  const result = parseSalesCsv(text)
  if (result.kind === 'invalid') return { kind: 'invalid', name, issues: result.issues }
  return { kind: 'ready', name, sales: result.sales }
}

function App() {
  const [fileStatus, setFileStatus] = useState<FileStatus>({ kind: 'idle' })
  const [periods, setPeriods] = useState<Comparison>(emptyPeriods)
  const [selectedCategory, setSelectedCategory] = useState<string>()
  const [showWholeStore, setShowWholeStore] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const latestUpload = useRef(0)

  useEffect(() => {
    let cancelled = false
    void readReport().then(saved => {
      if (cancelled || latestUpload.current !== 0 || !saved) return
      setFileStatus({ kind: 'ready', name: saved.name, sales: saved.sales })
      setPeriods(saved.periods)
      setSelectedCategory(saved.selectedCategory)
      setShowWholeStore(saved.showWholeStore ?? false)
    }, () => undefined)
    return () => { cancelled = true }
  }, [])

  function persistReport(file: Extract<FileStatus, { kind: 'ready' }>, periods: Comparison, category?: string, wholeStore = false) {
    const upload = latestUpload.current
    void saveReport({ name: file.name, sales: file.sales, periods, selectedCategory: category, showWholeStore: wholeStore }).then(
      () => { if (upload === latestUpload.current) setSaveFailed(false) },
      () => { if (upload === latestUpload.current) setSaveFailed(true) },
    )
  }

  async function loadFile(file: File) {
    const upload = ++latestUpload.current
    setFileStatus({ kind: 'loading', name: file.name })
    setPeriods(emptyPeriods)
    setSelectedCategory(undefined)
    setShowWholeStore(false)
    setSaveFailed(false)
    const result = await importFile(file)
    if (upload !== latestUpload.current) return
    if (result.kind === 'ready') {
      const suggestedPeriods = defaultComparison(result.sales) ?? emptyPeriods
      setPeriods(suggestedPeriods)
      persistReport(result, suggestedPeriods)
    }
    setFileStatus(result)
  }

  function selectCategory(category: string | undefined) {
    if (fileStatus.kind !== 'ready') return
    const nextCategory = category ?? selectedCategory
    const wholeStore = category === undefined
    setSelectedCategory(nextCategory)
    setShowWholeStore(wholeStore)
    persistReport(fileStatus, periods, nextCategory, wholeStore)
  }

  const history = useMemo(() => fileStatus.kind === 'ready' ? monthlyRevenue(fileStatus.sales) : null, [fileStatus])
  const categories = useMemo(() => history
    ? [...history.categories.keys()].sort((left, right) => left.localeCompare(right, 'ru'))
    : [], [history])
  const comparison = useMemo(() => validateComparison(periods), [periods])
  const analysis = useMemo(() => {
    if (fileStatus.kind !== 'ready' || comparison.kind !== 'valid') return null
    return analyzeSales(fileStatus.sales, comparison.periods)
  }, [fileStatus, comparison])
  const report = analysis?.kind === 'ready' ? analysis.report : null
  const activeCategory = selectedCategory === undefined
    ? report?.categories[0]
    : report?.categories.find(({ category }) => category === selectedCategory)
  const chartCategory = showWholeStore ? undefined : selectedCategory

  return (
    <main>
      <h1>Анализ выручки</h1>
      <section aria-labelledby="upload-title">
        <h2 id="upload-title">{fileStatus.kind === 'ready' ? 'Файл продаж' : 'Добавьте файл продаж'}</h2>
        <p id="file-format">Подходят файлы CSV в UTF-8 с разделителем «;» и заголовком:</p>
        <code className="csv-header-example">date;sku;product;category;quantity;unit_price</code>
        <button type="button" className="file-button" aria-describedby="file-format" onClick={() => fileInput.current?.click()}>
          {fileStatus.kind === 'ready' ? 'Загрузить другой CSV' : 'Загрузить CSV'}
        </button>
        <input
          ref={fileInput}
          type="file"
          accept=".csv,text/csv"
          hidden
          onChange={event => {
            const file = event.currentTarget.files?.[0]
            event.currentTarget.value = ''
            if (file) void loadFile(file)
          }}
        />
        <div role="status">
          {fileStatus.kind === 'loading' && <p>Читаем файл {fileStatus.name}…</p>}
          {fileStatus.kind === 'ready' && (
            <>
              <p>{fileStatus.name} · Записей о продажах: {fileStatus.sales.length}</p>
              {saveFailed && <p>Не удалось сохранить данные в браузере. После обновления может потребоваться снова загрузить файл.</p>}
            </>
          )}
        </div>
        {fileStatus.kind === 'invalid' && (
          <div className="error" role="alert">
            <p>Проверьте файл {fileStatus.name}.</p>
            <ul>
              {fileStatus.issues.slice(0, 20).map(({ record, field, message }, index) => (
                <li key={index}>
                  {record !== undefined && `Запись ${record}`}
                  {field && `, поле ${field}`}
                  {record !== undefined && '. '}
                  {message}
                </li>
              ))}
            </ul>
            {fileStatus.issues.length > 20 && <p>Всего ошибок: {fileStatus.issues.length}.</p>}
          </div>
        )}
      </section>

      {fileStatus.kind === 'ready' && (
        <section aria-labelledby="periods-title">
          <h2 id="periods-title">Периоды сравнения</h2>
          <PeriodFilters periods={periods} onChange={nextPeriods => {
            setPeriods(nextPeriods)
            persistReport(fileStatus, nextPeriods, selectedCategory, showWholeStore)
          }} />
          <div role="status">
            {comparison.kind === 'invalid' && <p>{comparison.message}</p>}
            {analysis?.kind === 'empty-period' && <p>{emptyPeriodMessages[analysis.period]}</p>}
          </div>
        </section>
      )}

      {history && (
        <RevenueHistory
          history={history}
          periods={comparison.kind === 'valid' ? comparison.periods : undefined}
          categories={categories}
          category={chartCategory}
          onCategoryChange={selectCategory}
        />
      )}

      {fileStatus.kind === 'ready' && report && (
        <section aria-labelledby="result-title">
          <h2 id="result-title">Результаты сравнения</h2>
          <dl className="summary">
            <div><dt>Базовый период</dt><dd>{formatMoney(report.baseRevenue)}</dd></div>
            <div><dt>Сравниваемый период</dt><dd>{formatMoney(report.currentRevenue)}</dd></div>
            <div><dt>Изменение</dt><dd>{formatMoney(report.deltaRevenue, true)}</dd></div>
          </dl>
          <RevenueBridge
            report={chartCategory === undefined ? report : activeCategory}
            categories={categories}
            category={chartCategory}
            onCategoryChange={selectCategory}
          />
          <h3>Изменение по категориям</h3>
          <p>Выберите категорию, чтобы посмотреть расчёты по её товарам.</p>
          <CategoryChart
            categories={report.categories}
            selectedCategory={activeCategory?.category}
            onSelect={selectCategory}
          />
        </section>
      )}
      {activeCategory && <ProductTable category={activeCategory} />}
      {report && selectedCategory !== undefined && !activeCategory && (
        <section id="product-details" aria-labelledby="product-details-title">
          <h2 id="product-details-title">Товары категории «{selectedCategory}»</h2>
          <p role="status">За выбранные периоды продаж в этой категории не было.</p>
        </section>
      )}
    </main>
  )
}

export default App
