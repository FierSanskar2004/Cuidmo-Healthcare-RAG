import { useRef, useState } from 'react'
import { isBackendUnavailable, searchPatientRecords } from '../src/services/api'
import './style/sqlfinder.css'

const initialForm = {
  patientName: '',
  ageRange: '',
  gender: 'All Genders',
  doctor: '',
  hospital: '',
  condition: '',
  dateFrom: '',
  dateTo: '',
}

const escapeSql = (value) => value.trim().replace(/'/g, "''")

function buildSql(formData) {
  const conditions = []

  if (formData.patientName.trim()) {
    conditions.push(`patient_name ILIKE '%${escapeSql(formData.patientName)}%'`)
  }

  if (formData.ageRange.trim()) {
    const age = formData.ageRange.trim()
    const range = age.match(/^(\d{1,3})\s*-\s*(\d{1,3})$/)
    if (range) {
      conditions.push(`age BETWEEN ${Number(range[1])} AND ${Number(range[2])}`)
    } else if (/^\d{1,3}$/.test(age)) {
      conditions.push(`age = ${Number(age)}`)
    } else {
      conditions.push(`CAST(age AS TEXT) LIKE '%${escapeSql(age)}%'`)
    }
  }

  if (formData.gender !== 'All Genders') {
    conditions.push(`gender = '${escapeSql(formData.gender)}'`)
  }

  if (formData.doctor.trim()) {
    conditions.push(`doctor ILIKE '%${escapeSql(formData.doctor)}%'`)
  }

  if (formData.hospital.trim()) {
    conditions.push(`hospital ILIKE '%${escapeSql(formData.hospital)}%'`)
  }

  if (formData.condition.trim()) {
    conditions.push(`condition ILIKE '%${escapeSql(formData.condition)}%'`)
  }

  if (formData.dateFrom && formData.dateTo) {
    conditions.push(
      `admission_date BETWEEN '${formData.dateFrom}' AND '${formData.dateTo}'`
    )
  } else if (formData.dateFrom) {
    conditions.push(`admission_date >= '${formData.dateFrom}'`)
  } else if (formData.dateTo) {
    conditions.push(`admission_date <= '${formData.dateTo}'`)
  }

  return [
    'SELECT *',
    'FROM patients',
    `WHERE ${conditions.join('\n  AND ')}`,
    'ORDER BY admission_date DESC;',
  ].join('\n')
}

function ResultsState({ badge, offline = false, title, children, action }) {
  return (
    <div className="state-panel results-state" role={offline ? 'alert' : 'status'}>
      {badge && (
        <span className={`state-badge${offline ? ' is-offline' : ''}`}>{badge}</span>
      )}
      <h3>{title}</h3>
      <p>{children}</p>
      {action}
    </div>
  )
}

export default function SqlExplorerForm() {
  const [formData, setFormData] = useState(initialForm)
  const [showSQL, setShowSQL] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [searchState, setSearchState] = useState('idle')
  const [results, setResults] = useState([])
  const [resultMessage, setResultMessage] = useState('')
  const [expandedRow, setExpandedRow] = useState(null)
  const requestSeq = useRef(0)

  const hasFilter =
    [
      formData.patientName,
      formData.ageRange,
      formData.doctor,
      formData.hospital,
      formData.condition,
      formData.dateFrom,
      formData.dateTo,
    ].some((value) => value.trim() !== '') ||
    formData.gender !== 'All Genders'
  const generatedSQL = hasFilter ? buildSql(formData) : ''

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    if (error) setError('')
  }

  const handleClear = () => {
    requestSeq.current += 1
    setFormData(initialForm)
    setShowSQL(false)
    setError('')
    setCopied(false)
    setSearchState('idle')
    setResults([])
    setResultMessage('')
    setExpandedRow(null)
  }

  const handleSearch = async () => {
    if (!hasFilter) {
      setError('Please fill in at least one search field.')
      return
    }

    setShowSQL(true)
    setError('')
    setExpandedRow(null)

    const seq = requestSeq.current + 1
    requestSeq.current = seq
    setSearchState('loading')
    setResults([])
    setResultMessage('')

    try {
      const rows = await searchPatientRecords()
      if (requestSeq.current !== seq) return

      const normalizedRows = Array.isArray(rows) ? rows : []
      if (normalizedRows.length === 0) {
        setSearchState('empty')
        return
      }
      setResults(normalizedRows)
      setSearchState('success')
    } catch (searchError) {
      if (requestSeq.current !== seq) return
      if (isBackendUnavailable(searchError)) {
        setSearchState('unavailable')
        setResultMessage(
          searchError.message || 'Patient record search backend is not connected.'
        )
      } else {
        setSearchState('error')
        setResultMessage(searchError?.message || 'The search request failed.')
      }
    }
  }

  const handleToggleSql = () => {
    setShowSQL((prev) => !prev)
  }

  const handleCopy = async () => {
    if (!generatedSQL) return
    try {
      await navigator.clipboard.writeText(generatedSQL)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      setCopied(false)
    }
  }

  const renderResults = () => {
    if (searchState === 'idle') {
      return (
        <ResultsState badge="Search not run" title="No search yet">
          Fill in at least one patient filter and select Search Database.
          Verified rows will appear only when the backend returns them.
        </ResultsState>
      )
    }

    if (searchState === 'loading') {
      return (
        <div className="state-panel results-state" role="status" aria-live="polite">
          <span className="state-spinner" aria-hidden="true" />
          <span className="state-badge">Loading</span>
          <h3>Searching patient records</h3>
          <p>Waiting for the backend to return verified rows.</p>
        </div>
      )
    }

    if (searchState === 'unavailable') {
      return (
        <ResultsState
          badge="Backend unavailable"
          offline
          title="Patient search is not connected"
          action={
            <button
              type="button"
              className="button button-outline"
              onClick={handleSearch}
            >
              Retry search
            </button>
          }
        >
          {resultMessage} No result rows are shown until the patient search
          backend is available.
        </ResultsState>
      )
    }

    if (searchState === 'error') {
      return (
        <ResultsState
          badge="Search failed"
          offline
          title="Search request failed"
          action={
            <button
              type="button"
              className="button button-outline"
              onClick={handleSearch}
            >
              Try again
            </button>
          }
        >
          {resultMessage}
        </ResultsState>
      )
    }

    if (searchState === 'empty') {
      return (
        <ResultsState badge="No results" title="No matching patient records">
          The backend returned zero rows for these filters. Adjust the filters
          and search again.
        </ResultsState>
      )
    }

    return (
      <div className="results-shell">
        <table className="results-table">
          <thead>
            <tr>
              <th scope="col">Patient Name</th>
              <th scope="col">Age</th>
              <th scope="col">Sex</th>
              <th scope="col">Attending Doctor</th>
              <th scope="col">Hospital</th>
              <th scope="col">Condition</th>
              <th scope="col">Admission Date</th>
              <th scope="col">Actions</th>
            </tr>
          </thead>
          <tbody>
            {results.map((row, index) => (
              <FragmentRow
                key={`${row.patientName || 'row'}-${index}`}
                row={row}
                index={index}
                expanded={expandedRow === index}
                onToggle={() =>
                  setExpandedRow((current) => (current === index ? null : index))
                }
              />
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  return (
    <div className="sqlfinder-page">
      <div className="sqlfinder-inner">
        <header className="sqlfinder-head">
          <span className="eyebrow">SQL Search</span>
          <h1>Search Patient Records</h1>
          <p>
            Use human-readable clinical fields to generate a SQL query preview
            for the patient database.
          </p>
        </header>

        <section className="sqlfinder-card" aria-labelledby="sql-form-heading">
          <div className="sql-card-heading">
            <h2 id="sql-form-heading">Patient Filters</h2>
            <span className="soft-badge">No patient IDs required</span>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              handleSearch()
            }}
            noValidate
          >
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="sql-patient-name">Patient Name</label>
                <input
                  id="sql-patient-name"
                  type="text"
                  name="patientName"
                  value={formData.patientName}
                  onChange={handleChange}
                  placeholder="e.g., Jane Doe"
                  autoComplete="off"
                />
              </div>

              <div className="form-group">
                <label htmlFor="sql-age-range">Age Range</label>
                <input
                  id="sql-age-range"
                  type="text"
                  name="ageRange"
                  value={formData.ageRange}
                  onChange={handleChange}
                  placeholder="e.g., 25-40"
                  inputMode="numeric"
                  autoComplete="off"
                />
              </div>

              <div className="form-group">
                <label htmlFor="sql-gender">Sex / Gender</label>
                <select
                  id="sql-gender"
                  name="gender"
                  value={formData.gender}
                  onChange={handleChange}
                >
                  <option value="All Genders">All Genders</option>
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="sql-doctor">Attending Doctor</label>
                <input
                  id="sql-doctor"
                  type="text"
                  name="doctor"
                  value={formData.doctor}
                  onChange={handleChange}
                  placeholder="e.g., Dr. A. Sharma"
                  autoComplete="off"
                />
              </div>

              <div className="form-group">
                <label htmlFor="sql-hospital">Hospital / Facility</label>
                <input
                  id="sql-hospital"
                  type="text"
                  name="hospital"
                  value={formData.hospital}
                  onChange={handleChange}
                  placeholder="e.g., City General Hospital"
                  autoComplete="off"
                />
              </div>

              <div className="form-group">
                <label htmlFor="sql-condition">
                  Primary Condition / Diagnosis
                </label>
                <input
                  id="sql-condition"
                  type="text"
                  name="condition"
                  value={formData.condition}
                  onChange={handleChange}
                  placeholder="e.g., Diabetes"
                  autoComplete="off"
                />
              </div>

              <div className="form-group form-group-wide">
                <span className="field-label" id="admission-date-label">
                  Admission Date Range
                </span>
                <div
                  className="date-range"
                  role="group"
                  aria-labelledby="admission-date-label"
                >
                  <input
                    type="date"
                    name="dateFrom"
                    value={formData.dateFrom}
                    onChange={handleChange}
                    aria-label="Admission date from"
                  />
                  <span className="date-range-sep" aria-hidden="true">
                    to
                  </span>
                  <input
                    type="date"
                    name="dateTo"
                    value={formData.dateTo}
                    onChange={handleChange}
                    aria-label="Admission date to"
                  />
                </div>
              </div>
            </div>

            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}

            <div className="form-actions">
              <button
                type="submit"
                className="button button-primary"
                disabled={searchState === 'loading'}
              >
                {searchState === 'loading' ? 'Searching...' : 'Search Database'}
              </button>
              <button
                type="button"
                className="button button-outline"
                onClick={handleClear}
              >
                Clear Filters
              </button>
              <button
                type="button"
                className="button button-ghost toggle-sql-btn"
                onClick={handleToggleSql}
                aria-expanded={showSQL}
                aria-controls="sql-preview-panel"
              >
                {showSQL ? 'Hide SQL Query' : 'View Generated SQL Query'}
              </button>
            </div>
          </form>
        </section>

        {showSQL && (
          <section
            id="sql-preview-panel"
            className="sql-preview"
            aria-labelledby="sql-preview-heading"
          >
            <div className="sql-preview-head">
              <h2 id="sql-preview-heading">Generated SQL Query</h2>
              {generatedSQL && (
                <button
                  type="button"
                  className="copy-btn"
                  onClick={handleCopy}
                >
                  {copied ? 'Copied' : 'Copy'}
                </button>
              )}
            </div>
            {generatedSQL ? (
              <pre>
                <code>{generatedSQL}</code>
              </pre>
            ) : (
              <p className="sql-preview-empty">
                Fill in at least one filter and select Search Database to
                generate a SQL query.
              </p>
            )}
          </section>
        )}

        <section
          className="results-card"
          aria-labelledby="results-heading"
          aria-busy={searchState === 'loading'}
        >
          <div className="results-head">
            <h2 id="results-heading">Search Results</h2>
            <span className="results-note">
              {searchState === 'success'
                ? `${results.length} ${results.length === 1 ? 'record' : 'records'} returned by the backend.`
                : 'Rows are shown only when returned by the backend.'}
            </span>
          </div>
          {renderResults()}
        </section>
      </div>
    </div>
  )
}

function FragmentRow({ row, index, expanded, onToggle }) {
  const valueOrDash = (value) =>
    value === null || value === undefined || value === '' ? '—' : value

  return (
    <>
      <tr>
        <td>{valueOrDash(row.patientName)}</td>
        <td>{valueOrDash(row.age)}</td>
        <td>{valueOrDash(row.sex)}</td>
        <td>{valueOrDash(row.doctor)}</td>
        <td>{valueOrDash(row.hospital)}</td>
        <td>{valueOrDash(row.condition)}</td>
        <td>{valueOrDash(row.admissionDate)}</td>
        <td className="results-actions">
          <button
            type="button"
            className="row-action"
            onClick={onToggle}
            aria-expanded={expanded}
            aria-controls={`result-detail-${index}`}
          >
            {expanded ? 'Hide Record' : 'View Record'}
          </button>
        </td>
      </tr>
      {expanded && (
        <tr className="results-detail-row" id={`result-detail-${index}`}>
          <td colSpan="8">
            <dl className="result-detail">
              <div>
                <dt>Patient Name</dt>
                <dd>{valueOrDash(row.patientName)}</dd>
              </div>
              <div>
                <dt>Age</dt>
                <dd>{valueOrDash(row.age)}</dd>
              </div>
              <div>
                <dt>Sex</dt>
                <dd>{valueOrDash(row.sex)}</dd>
              </div>
              <div>
                <dt>Attending Doctor</dt>
                <dd>{valueOrDash(row.doctor)}</dd>
              </div>
              <div>
                <dt>Hospital</dt>
                <dd>{valueOrDash(row.hospital)}</dd>
              </div>
              <div>
                <dt>Condition</dt>
                <dd>{valueOrDash(row.condition)}</dd>
              </div>
              <div>
                <dt>Admission Date</dt>
                <dd>{valueOrDash(row.admissionDate)}</dd>
              </div>
            </dl>
          </td>
        </tr>
      )}
    </>
  )
}
