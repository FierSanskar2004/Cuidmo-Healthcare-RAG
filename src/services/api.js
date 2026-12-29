/**
 * Backend integration points for the Cuìdmo React frontend.
 *
 * These functions call the documented FastAPI endpoints that already exist in
 * `after/Nah/backend/app.py`. When the backend is not reachable, or when an
 * endpoint has not been connected yet, the helpers throw typed errors so each
 * page can render its loading, unavailable, error, empty, or success state
 * without fabricating data.
 */

const DEFAULT_API_BASE = 'http://localhost:8000'
const REQUEST_TIMEOUT_MS = 8000

const API_BASE = (import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE).replace(/\/$/, '')

export class BackendUnavailableError extends Error {
  constructor(message = 'Backend unavailable') {
    super(message)
    this.name = 'BackendUnavailableError'
  }
}

export class BackendRequestError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'BackendRequestError'
    this.status = status
  }
}

async function request(path, options = {}) {
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

  let response
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      cache: 'no-store',
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers,
      },
    })
  } catch {
    throw new BackendUnavailableError()
  } finally {
    window.clearTimeout(timeout)
  }

  if (!response.ok) {
    let detail = ''
    try {
      const body = await response.json()
      detail = typeof body?.detail === 'string' ? body.detail : ''
    } catch {
      // Response had no JSON error body; fall back to the status code.
    }
    if (response.status >= 500) {
      throw new BackendUnavailableError(detail || 'Backend unavailable')
    }
    throw new BackendRequestError(detail || `Request failed (${response.status})`, response.status)
  }

  const contentType = response.headers.get('content-type') || ''
  if (!contentType.includes('application/json')) {
    throw new BackendUnavailableError('Unexpected response from backend')
  }

  try {
    return await response.json()
  } catch {
    throw new BackendUnavailableError('Invalid response from backend')
  }
}

export function isBackendUnavailable(error) {
  return error instanceof BackendUnavailableError
}

function toFiniteNumber(value) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

/** GET /api/status — real document/chunk counts and embedding provider. */
export async function fetchPipelineStatus() {
  const data = await request('/api/status')
  return {
    provider: typeof data?.provider === 'string' ? data.provider : '',
    dimensions: toFiniteNumber(data?.dimensions),
    chunkCount: toFiniteNumber(data?.chunk_count) ?? 0,
    documentCount: toFiniteNumber(data?.document_count) ?? 0,
  }
}

function fileTypeFromName(filename) {
  const extension = filename.includes('.')
    ? filename.split('.').pop().toLowerCase()
    : ''
  if (extension === 'pdf') return 'PDF'
  if (['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'svg'].includes(extension)) return 'Images'
  if (['txt', 'md', 'csv', 'json', 'rtf'].includes(extension)) return 'TXT'
  return extension ? extension.toUpperCase() : 'FILE'
}

/**
 * Sources view data: GET /api/status + GET /api/files + GET /api/documents.
 * Chunks are grouped by filename to build real table rows and previews.
 */
export async function fetchSourcesData() {
  const [statusData, filesData, chunksData] = await Promise.all([
    request('/api/status'),
    request('/api/files'),
    request('/api/documents?limit=2000'),
  ])

  const chunksByFile = new Map()
  if (Array.isArray(chunksData)) {
    for (const chunk of chunksData) {
      if (!chunk || typeof chunk.filename !== 'string') continue
      if (!chunksByFile.has(chunk.filename)) chunksByFile.set(chunk.filename, [])
      chunksByFile.get(chunk.filename).push({
        chunkIndex: toFiniteNumber(chunk.chunk_index),
        text: typeof chunk.text === 'string' ? chunk.text : '',
        pageNumbers: Array.isArray(chunk.page_numbers)
          ? chunk.page_numbers.filter((page) => Number.isFinite(Number(page)))
          : [],
      })
    }
  }
  for (const chunks of chunksByFile.values()) {
    chunks.sort((a, b) => (a.chunkIndex ?? 0) - (b.chunkIndex ?? 0))
  }

  const fileNames = new Set()
  if (Array.isArray(filesData?.files)) {
    for (const name of filesData.files) {
      if (typeof name === 'string' && name) fileNames.add(name)
    }
  }
  for (const name of chunksByFile.keys()) fileNames.add(name)

  const documents = [...fileNames]
    .sort((a, b) => a.localeCompare(b))
    .map((filename) => ({
      filename,
      type: fileTypeFromName(filename),
      chunks: (chunksByFile.get(filename) || []).length,
    }))

  const chunkCountFromChunks = [...chunksByFile.values()].reduce(
    (total, chunks) => total + chunks.length,
    0
  )

  return {
    stats: {
      totalFiles: toFiniteNumber(statusData?.document_count) ?? documents.length,
      totalChunks: toFiniteNumber(statusData?.chunk_count) ?? chunkCountFromChunks,
      provider: typeof statusData?.provider === 'string' ? statusData.provider : '',
      dimensions: toFiniteNumber(statusData?.dimensions),
    },
    documents,
    chunksByFile,
  }
}

/** GET /api/history — real previous chat entries logged by the backend. */
function classifyHistoryEntry(queryText, summary) {
  const haystack = `${queryText} ${summary}`.toLowerCase()
  if (/\b(discharge|discharged)\b/.test(haystack)) return 'Discharge Summaries'
  if (/\b(lab|labs|laboratory|blood|hemoglobin|cbc|panel|biopsy|radiology|imaging)\b/.test(haystack)) {
    return 'Lab Reports'
  }
  if (/\b(note|notes|clinical|assessment|medication|prescription|diagnosis)\b/.test(haystack)) {
    return 'Clinical Notes'
  }
  return ''
}

export async function fetchChatHistory(limit = 20) {
  const data = await request(`/api/history?limit=${limit}`)
  if (!Array.isArray(data?.entries)) return []

  return data.entries
    .map((entry) => {
      const queryText = typeof entry?.query_text === 'string' ? entry.query_text : ''
      const summary =
        typeof entry?.response_summary === 'string' ? entry.response_summary : ''
      return {
        id: entry?.id,
        queryText,
        timestamp: typeof entry?.timestamp === 'string' ? entry.timestamp : '',
        provider: typeof entry?.provider_used === 'string' ? entry.provider_used : '',
        numResults: toFiniteNumber(entry?.num_results) ?? 0,
        summary,
        sources: Array.isArray(entry?.sources) ? entry.sources : [],
        category: classifyHistoryEntry(queryText, summary),
      }
    })
    .filter((entry) => entry.queryText)
}

/** POST /api/chat — grounded chat response with citations from the backend. */
export async function sendChatQuery(query) {
  const data = await request('/api/chat', {
    method: 'POST',
    body: JSON.stringify({
      query,
      num_chunks: 5,
      use_sql_filter: true,
      filename: null,
    }),
  })

  return {
    answer: typeof data?.answer === 'string' ? data.answer : '',
    sources: Array.isArray(data?.sources) ? data.sources : [],
    provider: typeof data?.provider === 'string' ? data.provider : '',
    suggestions: Array.isArray(data?.suggestions)
      ? data.suggestions.filter((item) => typeof item === 'string' && item.trim())
      : [],
  }
}

/**
 * Patient SQL search integration point.
 *
 * No patient-record search endpoint exists in the repository backend yet, so
 * this placeholder always reports the backend as unavailable rather than
 * fabricating rows. When a FastAPI handler is added, replace the throw below
 * with a request to it and resolve to an array of normalized rows:
 *   { patientName, age, sex, doctor, hospital, condition, admissionDate }
 */
export async function searchPatientRecords() {
  throw new BackendUnavailableError(
    'The patient record search backend is not connected yet.'
  )
}
