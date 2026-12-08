import type { Comparison, Sale } from './domain/types'

type SavedReport = {
  name: string
  sales: readonly Sale[]
  periods: Comparison
  selectedCategory: string | undefined
  showWholeStore?: boolean
}

const storeName = 'reports'
const reportKey = 'latest'
const visitKey = 'revenueAnalysisVisit'
let database: Promise<IDBDatabase> | undefined

function currentVisit(): string | undefined {
  const id: unknown = history.state?.[visitKey]
  return typeof id === 'string' ? id : undefined
}

function openDatabase() {
  database ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('revenue-analysis', 1)
    request.onupgradeneeded = () => request.result.createObjectStore(storeName)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
  return database
}

export async function readReport() {
  const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
  const visit = currentVisit()
  if (navigation?.type !== 'reload' || !visit) return undefined

  const db = await openDatabase()
  return new Promise<SavedReport | undefined>((resolve, reject) => {
    const request = db.transaction(storeName).objectStore(storeName).get(reportKey)
    request.onsuccess = () => {
      const saved = request.result as (SavedReport & { visit?: string }) | undefined
      resolve(saved?.visit === visit ? saved : undefined)
    }
    request.onerror = () => reject(request.error)
  })
}

export async function saveReport(report: SavedReport) {
  let visit = currentVisit()
  if (!visit) {
    visit = crypto.getRandomValues(new Uint32Array(4)).join('-')
    history.replaceState({ ...history.state, [visitKey]: visit }, '')
  }

  const db = await openDatabase()
  return new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(storeName, 'readwrite')
    transaction.oncomplete = () => resolve()
    transaction.onabort = () => reject(transaction.error)
    transaction.objectStore(storeName).put({ ...report, visit }, reportKey)
  })
}
