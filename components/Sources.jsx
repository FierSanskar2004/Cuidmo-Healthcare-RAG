import { useCallback, useEffect, useMemo, useState } from 'react'
import { fetchSourcesData, isBackendUnavailable } from '../src/services/api'
import './style/sources.css'

const initialFilter = {
  name: '',
  type: 'all',
  sort: 'name-asc',
}

const EMPTY_DOCUMENTS = []

const numberFormatter = new Intl.NumberFormat('en-US')

function formatCount(value) {
  return numberFormatter.format(Number.isFinite(value) ? value : 0)
}

function formatSourcesError(error) {
  if (isBackendUnavailable(error)) {
    const message = error?.message
    if (message && message !== 'Backend unavailable') return message
    return 'The sources backend is not reachable.'
  }
  return 'The sources backend request failed.'
}

function StatIcon({ name }) {
  if (name === 'files') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
        <path d="M14 2v6h6M8 13h8M8 17h6" />
      </svg>
    )
  }
  if (name === 'chunks') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="m12 2 9 5-9 5-9-5 9-5Z" />
        <path d="m3 12 9 5 9-5M3 17l9 5 9-5" />
      </svg>
    )
  }
  if (name === 'llm') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3c2.5 2.6 3.8 5.7 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3Z" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3 4 6v6c0 4.5 3.4 7.8 8 9 4.6-1.2 8-4.5 8-9V6l-8-3Z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  )
}

function buildStats(data) {
  if (!data) return []
  const { totalFiles, totalChunks, provider, dimensions } = data.stats
  const fileLabel = totalFiles === 1 ? 'document' : 'documents'
  const chunkLabel = totalChunks === 1 ? 'chunk' : 'chunks'

  return [
    {
      label: 'Total Indexed Documents',
      value: formatCount(totalFiles),
      sub: totalFiles === 0 ? 'No documents indexed yet' : `${fileLabel} in the index`,
      icon: 'files',
    },
    {
      label: 'Extracted Text Chunks',
      value: formatCount(totalChunks),
      sub: totalChunks === 0 ? 'No chunks stored yet' : `${chunkLabel} in the RAG store`,
      icon: 'chunks',
    },
    {
      label: 'RAG Embedding Model',
      value: provider || 'Unavailable',
      sub: dimensions ? `${formatCount(dimensions)} dim` : 'Provider reported by backend',
      icon: 'llm',
      compact: true,
    },
    {
      label: 'Pipeline Status',
      value: 'Connected',
      sub: 'Backend reachable',
      icon: 'pipeline',
    },
  ]
}

export default function Sources() {
  const [filter, setFilter] = useState(initialFilter)
  const [loadState, setLoadState] = useState('loading')
  const [errorMessage, setErrorMessage] = useState('')
  const [data, setData] = useState(null)
  const [selectedDoc, setSelectedDoc] = useState(null)

  const loadSources = useCallback(async () => {
    setLoadState('loading')
    setErrorMessage('')
    try {
      const result = await fetchSourcesData()
      setData(result)
      setLoadState('ready')
    } catch (error) {
      setData(null)
      setErrorMessage(formatSourcesError(error))
      setLoadState('unavailable')
    }
  }, [])

  useEffect(() => {
    let active = true
    async function start() {
      try {
        const result = await fetchSourcesData()
        if (!active) return
        setData(result)
        setLoadState('ready')
      } catch (error) {
        if (!active) return
        setData(null)
        setErrorMessage(formatSourcesError(error))
        setLoadState('unavailable')
      }
    }
    start()
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!selectedDoc) return undefined
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setSelectedDoc(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [selectedDoc])

  const stats = useMemo(() => buildStats(data), [data])
  const documents = data?.documents ?? EMPTY_DOCUMENTS

  const filteredDocuments = useMemo(() => {
    const query = filter.name.trim().toLowerCase()
    const matches = documents.filter((doc) => {
      const matchesName = doc.filename.toLowerCase().includes(query)
      const matchesType = filter.type === 'all' || doc.type === filter.type
      return matchesName && matchesType
    })
    return filter.sort === 'name-desc' ? [...matches].reverse() : matches
  }, [documents, filter])

  const clearFilters = () => setFilter(initialFilter)

  const activeDocument = selectedDoc
    ? documents.find((doc) => doc.filename === selectedDoc.filename)
    : null
  const activeChunks = selectedDoc
    ? data?.chunksByFile.get(selectedDoc.filename) || []
    : []

  return (
    <div className="sources-page">
      <header className="sources-head">
        <h1>Verified Sources &amp; Documents</h1>
        <p>
          Search and review the clinical source documents indexed in the RAG
          pipeline.
        </p>
      </header>

      {loadState === 'loading' && (
        <div className="state-panel sources-state" role="status" aria-live="polite">
          <span className="state-spinner" aria-hidden="true" />
          <span className="state-badge">Loading</span>
          <h2>Loading indexed sources</h2>
          <p>Checking the backend for real document statistics and chunks.</p>
        </div>
      )}

      {loadState === 'unavailable' && (
        <div className="state-panel sources-state" role="alert">
          <span className="state-badge is-offline">Backend unavailable</span>
          <h2>Sources are not connected</h2>
          <p>{errorMessage}</p>
          <p>
            Document counts, statistics, and rows are shown only when the
            backend responds.
          </p>
          <button type="button" className="button button-outline" onClick={loadSources}>
            Retry
          </button>
        </div>
      )}

      {loadState === 'ready' && data && (
        <>
          <section className="stat-bar" aria-label="Sources summary">
            {stats.map((stat) => (
              <article
                className={`stat-card${stat.compact ? ' stat-card-compact' : ''}`}
                key={stat.label}
              >
                <div className="stat-card-top">
                  <span className="stat-label">{stat.label}</span>
                  <span className="stat-icon" aria-hidden="true">
                    <StatIcon name={stat.icon} />
                  </span>
                </div>
                <div className="stat-value">{stat.value}</div>
                <div className="stat-sub">{stat.sub}</div>
              </article>
            ))}
          </section>

          <div className="filter-bar" role="search" aria-label="Document filters">
            <div className="filter-field filter-search-field">
              <label htmlFor="document-filter-name" className="sr-only">
                Filter by name
              </label>
              <span className="filter-search-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.2-3.2" />
                </svg>
              </span>
              <input
                id="document-filter-name"
                type="text"
                placeholder="Filter by name..."
                value={filter.name}
                onChange={(e) => setFilter((prev) => ({ ...prev, name: e.target.value }))}
              />
            </div>

            <div className="filter-field">
              <label htmlFor="document-filter-type">File Type</label>
              <select
                id="document-filter-type"
                value={filter.type}
                onChange={(e) => setFilter((prev) => ({ ...prev, type: e.target.value }))}
              >
                <option value="all">All Types</option>
                <option value="PDF">PDF</option>
                <option value="TXT">TXT</option>
                <option value="Images">Images</option>
              </select>
            </div>

            <div className="filter-field">
              <label htmlFor="document-filter-sort">Sort by</label>
              <select
                id="document-filter-sort"
                value={filter.sort}
                onChange={(e) => setFilter((prev) => ({ ...prev, sort: e.target.value }))}
              >
                <option value="name-asc">Name (A–Z)</option>
                <option value="name-desc">Name (Z–A)</option>
              </select>
            </div>

            <button
              type="button"
              onClick={clearFilters}
              className="clear-filters-btn"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                <path d="M3 3v5h5" />
              </svg>
              Clear Filters
            </button>
          </div>

          <section className="documents-section" aria-labelledby="documents-heading">
            <h2 id="documents-heading">Documents</h2>
            <div className="table-shell">
              <table className="documents-table">
                <thead>
                  <tr>
                    <th scope="col">File Name</th>
                    <th scope="col">Type</th>
                    <th scope="col">Chunks</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDocuments.length > 0 ? (
                    filteredDocuments.map((doc) => (
                      <tr key={doc.filename}>
                        <td className="file-name">{doc.filename}</td>
                        <td>
                          <span className="type-badge">{doc.type}</span>
                        </td>
                        <td className="chunks">{formatCount(doc.chunks)} chunks</td>
                        <td className="actions">
                          <button
                            type="button"
                            className="view-file"
                            aria-label={`View file ${doc.filename}`}
                            onClick={() =>
                              setSelectedDoc({ filename: doc.filename, view: 'file' })
                            }
                          >
                            View File
                          </button>
                          <button
                            type="button"
                            className="view-chunks"
                            aria-label={`View chunks for ${doc.filename}`}
                            onClick={() =>
                              setSelectedDoc({ filename: doc.filename, view: 'chunks' })
                            }
                          >
                            View Chunks
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td className="empty-cell" colSpan="4">
                        {documents.length === 0
                          ? 'No documents are indexed yet.'
                          : 'No documents match the current filters.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {selectedDoc && activeDocument && (
        <div
          className="doc-modal-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) setSelectedDoc(null)
          }}
        >
          <section
            className="doc-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="doc-modal-title"
          >
            <header className="doc-modal-head">
              <div>
                <h2 id="doc-modal-title">{activeDocument.filename}</h2>
                <p>
                  {activeDocument.type} · {formatCount(activeDocument.chunks)} chunks
                  {selectedDoc.view === 'chunks' ? ' · Chunk view' : ' · File view'}
                </p>
              </div>
              <button
                type="button"
                className="doc-modal-close"
                onClick={() => setSelectedDoc(null)}
                aria-label="Close document details"
              >
                &times;
              </button>
            </header>
            <div className="doc-modal-body">
              {selectedDoc.view === 'file' && (
                <dl className="doc-meta">
                  <div>
                    <dt>File Name</dt>
                    <dd>{activeDocument.filename}</dd>
                  </div>
                  <div>
                    <dt>Type</dt>
                    <dd>{activeDocument.type}</dd>
                  </div>
                  <div>
                    <dt>Indexed Chunks</dt>
                    <dd>{formatCount(activeDocument.chunks)}</dd>
                  </div>
                </dl>
              )}
              {activeChunks.length === 0 ? (
                <p className="doc-modal-empty">
                  No indexed chunks are available for this document.
                </p>
              ) : (
                <ol className="chunk-list">
                  {activeChunks.map((chunk, index) => (
                    <li className="chunk-item" key={`${chunk.chunkIndex ?? 'chunk'}-${index}`}>
                      <div className="chunk-item-head">
                        <span className="chunk-index">
                          Chunk {chunk.chunkIndex ?? index}
                        </span>
                        {chunk.pageNumbers.length > 0 && (
                          <span className="chunk-pages">
                            {chunk.pageNumbers.length === 1
                              ? `Page ${chunk.pageNumbers[0]}`
                              : `Pages ${chunk.pageNumbers.join(', ')}`}
                          </span>
                        )}
                      </div>
                      <p className="chunk-text">{chunk.text || 'No text returned for this chunk.'}</p>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
