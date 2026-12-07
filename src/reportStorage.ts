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
let database: Promise<IDBDatabase> | undefined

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
  const db = await openDatabase()
  return new Promise<SavedReport | undefined>((resolve, reject) => {
    const request = db.transaction(storeName).objectStore(storeName).get(reportKey)
    request.onsuccess = () => resolve(request.result as SavedReport | undefined)
    request.onerror = () => reject(request.error)
  })
}

export async function saveReport(report: SavedReport) {
  const db = await openDatabase()
  return new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(storeName, 'readwrite')
    transaction.oncomplete = () => resolve()
    transaction.onabort = () => reject(transaction.error)
    transaction.objectStore(storeName).put(report, reportKey)
  })
}
