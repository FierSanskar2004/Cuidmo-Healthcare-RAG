import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchPipelineStatus } from '../src/services/api'
import portalImage from '../src/assets/Media/portal.webp'
import sqlImage from '../src/assets/Media/sql_search.png'
import chatImage from '../src/assets/Media/chat.png'
import sourcesImage from '../src/assets/Media/sources.png'
import sanskarImage from '../src/assets/Media/People/ss.jpg'
import premImage from '../src/assets/Media/People/premnk.png'
import './style/home.css'

const numberFormatter = new Intl.NumberFormat('en-US')

const features = [
  {
    title: 'SQL Search',
    description:
      'Search clinical records using natural-language filters and generated SQL.',
    image: sqlImage,
    imageAlt: 'SQL Search patient database query illustration',
    action: 'Open SQL Explorer',
    to: '/sql',
    buttonClass: 'button-outline',
  },
  {
    title: 'Chat with Clinical AI',
    description:
      'Summarize recent labs and clinical notes with source-grounded answers.',
    image: chatImage,
    imageAlt: 'Chat with Clinical AI illustration',
    action: 'Start Chat',
    to: '/chat',
    buttonClass: 'button-primary',
  },
  {
    title: 'Verified Sources',
    description: 'Connect with medical records and source documents.',
    image: sourcesImage,
    imageAlt: 'Verified sources and clinical documents illustration',
    action: 'View Records',
    to: '/sources',
    buttonClass: 'button-primary',
  },
]

function MetaIcon({ name }) {
  if (name === 'files') {
    return (
      <svg className="meta-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
        <path d="M14 2v6h6M8 13h8M8 17h6" />
      </svg>
    )
  }
  if (name === 'chunks') {
    return (
      <svg className="meta-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="m12 2 9 5-9 5-9-5 9-5Z" />
        <path d="m3 12 9 5 9-5M3 17l9 5 9-5" />
      </svg>
    )
  }
  if (name === 'llm') {
    return (
      <svg className="meta-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="6" y="6" width="12" height="12" rx="2" />
        <path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4" />
      </svg>
    )
  }
  return (
    <svg className="meta-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <ellipse cx="12" cy="5" rx="8" ry="3" />
      <path d="M4 5v6c0 1.66 3.58 3 8 3s8-1.34 8-3V5" />
      <path d="M4 11v6c0 1.66 3.58 3 8 3s8-1.34 8-3v-6" />
    </svg>
  )
}

export default function Home() {
  const [status, setStatus] = useState(null)
  const [statusState, setStatusState] = useState('loading')
  const requestSeq = useRef(0)

  const loadStatus = useCallback(async () => {
    const seq = requestSeq.current + 1
    requestSeq.current = seq
    setStatusState('loading')
    try {
      const result = await fetchPipelineStatus()
      if (requestSeq.current !== seq) return
      setStatus(result)
      setStatusState('ready')
    } catch {
      if (requestSeq.current !== seq) return
      setStatus(null)
      setStatusState('unavailable')
    }
  }, [])

  useEffect(() => {
    let active = true
    async function init() {
      try {
        const result = await fetchPipelineStatus()
        if (!active) return
        setStatus(result)
        setStatusState('ready')
      } catch {
        if (!active) return
        setStatus(null)
        setStatusState('unavailable')
      }
    }
    init()
    return () => {
      active = false
    }
  }, [])

  const isReady = statusState === 'ready'
  const isLoading = statusState === 'loading'
  const isUnavailable = statusState === 'unavailable'

  const heroBadgeText = isLoading
    ? 'Checking backend'
    : isUnavailable
      ? 'Backend unavailable'
      : `Docs Connected: ${numberFormatter.format(status?.documentCount ?? 0)}`

  const heroDotClass = isReady
    ? 'status-dot'
    : isLoading
      ? 'status-dot is-loading'
      : 'status-dot is-offline'

  return (
    <div className="home">
      <section className="home-hero">
        <div className="page-width home-hero-grid">
          <div className="hero-content">
            <h1>Welcome to the Staff Portal</h1>
            <p className="hero-subtitle">
              Prioritize patient health while Cuìdmo manages your clinical records.
            </p>
            <div className="hero-actions">
              <Link to="/sql" className="button button-primary">
                Get Started
              </Link>
              <Link to="/sources" className="button button-outline">
                Explore Database
              </Link>
            </div>
          </div>

          <div className="hero-visual">
            <span className={`hero-status${isReady ? '' : ' is-offline'}`}>
              <span className={heroDotClass} aria-hidden="true" />
              {heroBadgeText}
            </span>
            <img
              src={portalImage}
              alt="Clinician reviewing a clinical document dashboard"
            />
          </div>
        </div>
      </section>

      <section className="home-features" aria-labelledby="portal-features-heading">
        <div className="page-width">
          <h2 id="portal-features-heading" className="sr-only">
            Portal features
          </h2>
          <div className="feature-grid">
            {features.map((feature) => (
              <article className="feature-card" key={feature.title}>
                <div className="feature-media">
                  <img src={feature.image} alt={feature.imageAlt} />
                </div>
                <div className="feature-body">
                  <div className="feature-copy">
                    <h3>{feature.title}</h3>
                    <p>{feature.description}</p>
                  </div>
                  <Link
                    to={feature.to}
                    className={`button feature-action ${feature.buttonClass}`}
                    aria-label={`${feature.action} — ${feature.title}`}
                  >
                    {feature.action}
                    <span aria-hidden="true">&rarr;</span>
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="home-strip" aria-labelledby="team-strip-heading">
        <div className="page-width">
          <div className="team-strip">
            <div className="team-people" aria-label="Project team members">
              <div className="team-person">
                <img src={sanskarImage} alt="Sanskar Shrivas" />
                <span>Sanskar Shrivas</span>
              </div>
              <div className="team-person">
                <img src={premImage} alt="K Prem Naik" />
                <span>K Prem Naik</span>
              </div>
            </div>

            <div className="team-summary">
              <h2 id="team-strip-heading">About the Team &amp; Mission</h2>
              <p>
                Cuìdmo assists with a clinical RAG pipeline and healthcare service
                applet, using Retrieval-Augmented Generation over clinical reports.
              </p>
            </div>

            <Link to="/about" className="team-link">
              About the Project <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>
        </div>
      </section>

      <section className="home-meta" aria-label="Pipeline summary">
        <div className="page-width">
          <ul className="meta-pill">
            {isLoading && (
              <li className="meta-item">
                <span className="status-dot is-loading" aria-hidden="true" />
                Checking pipeline status...
              </li>
            )}
            {isUnavailable && (
              <>
                <li className="meta-item meta-status-item">
                  <span className="status-dot is-offline" aria-hidden="true" />
                  <strong>Backend unavailable</strong>
                </li>
                <li className="meta-item">
                  <button
                    type="button"
                    className="meta-retry"
                    onClick={loadStatus}
                  >
                    Retry
                  </button>
                </li>
              </>
            )}
            {isReady && (
              <>
                <li className="meta-item">
                  <MetaIcon name="files" />
                  Files: <strong>{numberFormatter.format(status.documentCount)}</strong>
                </li>
                <li className="meta-item">
                  <MetaIcon name="chunks" />
                  Chunks: <strong>{numberFormatter.format(status.chunkCount)}</strong>
                </li>
                <li className="meta-item">
                  <MetaIcon name="llm" />
                  Model: <strong>{status.provider || 'Unavailable'}</strong>
                </li>
                <li className="meta-item">
                  <MetaIcon name="database" />
                  DB: <strong>Connected</strong>
                </li>
              </>
            )}
          </ul>
        </div>
      </section>
    </div>
  )
}
