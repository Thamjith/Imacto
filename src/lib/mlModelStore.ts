export interface ModelStoreRecord {
  consented: boolean
  version: string | null
  downloadedAt: number | null
}

export interface ModelStatus {
  consented: boolean
  downloaded: boolean
  version: string | null
  downloadedAt: number | null
}

export interface DownloadProgress {
  phase: "fetch" | "compute"
  ratio: number
  label: string
}

export function createModelStore(key: string) {
  const empty = (): ModelStoreRecord => ({
    consented: false,
    version: null,
    downloadedAt: null,
  })

  const read = (): ModelStoreRecord => {
    try {
      const raw = localStorage.getItem(key)
      if (!raw) return empty()
      const parsed = JSON.parse(raw) as Partial<ModelStoreRecord>
      return {
        consented: Boolean(parsed.consented),
        version: parsed.version ?? null,
        downloadedAt: parsed.downloadedAt ?? null,
      }
    } catch {
      return empty()
    }
  }

  const write = (store: ModelStoreRecord): void => {
    try {
      localStorage.setItem(key, JSON.stringify(store))
    } catch {
      // Storage may be unavailable (private mode); model still works for the session.
    }
  }

  const getStatus = (): ModelStatus => {
    const store = read()
    return {
      consented: store.consented,
      downloaded: store.consented && Boolean(store.version),
      version: store.version,
      downloadedAt: store.downloadedAt,
    }
  }

  const forget = (): void => {
    write(empty())
  }

  return { read, write, empty, getStatus, forget }
}

export function isNewerVersion(latest: string | null, current: string | null): boolean {
  if (!latest) return false
  if (!current || current === "bundled") return true
  const a = latest.split(".").map(Number)
  const b = current.split(".").map(Number)
  for (let i = 0; i < 3; i += 1) {
    const x = a[i] || 0
    const y = b[i] || 0
    if (x !== y) return x > y
  }
  return false
}
