import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  fetchChatHistory,
  fetchPipelineStatus,
  isBackendUnavailable,
  sendChatQuery,
} from '../src/services/api'
import './style/chat.css'

const categories = ['All', 'Lab Reports', 'Clinical Notes', 'Discharge Summaries']
const numberFormatter = new Intl.NumberFormat('en-US')

function normalizeCitations(sources) {
  if (!Array.isArray(sources)) return []
  return sources
    .filter((source) => source && (source.title || source.filename))
    .map((source) => {
      const pages =
        (Array.isArray(source.page_numbers) && source.page_numbers) ||
        (Array.isArray(source.pages) && source.pages) ||
        []
      return {
        label: source.title || source.filename,
        pages: pages.filter((page) => Number.isFinite(Number(page))),
      }
    })
}

function formatHistoryTime(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatHistoryMeta(entry) {
  const parts = []
  if (entry.provider) parts.push(entry.provider)
  parts.push(`${entry.numResults} ${entry.numResults === 1 ? 'source' : 'sources'}`)
  const time = formatHistoryTime(entry.timestamp)
  if (time) parts.push(time)
  return parts.join(' · ')
}

function formatCitation(citation) {
  if (!citation.pages || citation.pages.length === 0) return citation.label
  return `${citation.label} · ${citation.pages.map((page) => `p. ${page}`).join(', ')}`
}

export default function Chat() {
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState([])
  const [history, setHistory] = useState([])
  const [status, setStatus] = useState(null)
  const [backendState, setBackendState] = useState('loading')
  const [historyState, setHistoryState] = useState('loading')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sending, setSending] = useState(false)
  const [activeHistoryId, setActiveHistoryId] = useState(null)
  const [showJumpLatest, setShowJumpLatest] = useState(false)

  const messagesRef = useRef(null)
  const inputRef = useRef(null)
  const stickToBottomRef = useRef(true)
  const mountedRef = useRef(true)

  const scrollToBottom = useCallback((behavior = 'auto') => {
    const container = messagesRef.current
    if (!container) return
    if (behavior === 'smooth' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' })
    } else {
      container.scrollTop = container.scrollHeight
    }
    stickToBottomRef.current = true
    setShowJumpLatest(false)
  }, [])

  const refreshBackendQuietly = useCallback(async () => {
    try {
      const [nextStatus, nextHistory] = await Promise.all([
        fetchPipelineStatus(),
        fetchChatHistory(20),
      ])
      if (!mountedRef.current) return
      setStatus(nextStatus)
      setBackendState('ready')
      setHistory(nextHistory)
      setHistoryState('ready')
    } catch {
      // A background refresh failing should not erase an existing conversation.
    }
  }, [])

  const loadBackend = useCallback(async () => {
    setBackendState('loading')
    setHistoryState('loading')

    const [statusResult, historyResult] = await Promise.allSettled([
      fetchPipelineStatus(),
      fetchChatHistory(20),
    ])
    if (!mountedRef.current) return

    if (statusResult.status === 'fulfilled') {
      setStatus(statusResult.value)
      setBackendState('ready')
    } else {
      setStatus(null)
      setBackendState('unavailable')
    }

    if (historyResult.status === 'fulfilled') {
      setHistory(historyResult.value)
      setHistoryState('ready')
    } else {
      setHistory([])
      setHistoryState('unavailable')
    }
  }, [])

  useEffect(() => {
    mountedRef.current = true
    let active = true
    async function init() {
      const [statusResult, historyResult] = await Promise.allSettled([
        fetchPipelineStatus(),
        fetchChatHistory(20),
      ])
      if (!active) return

      if (statusResult.status === 'fulfilled') {
        setStatus(statusResult.value)
        setBackendState('ready')
      } else {
        setStatus(null)
        setBackendState('unavailable')
      }

      if (historyResult.status === 'fulfilled') {
        setHistory(historyResult.value)
        setHistoryState('ready')
      } else {
        setHistory([])
        setHistoryState('unavailable')
      }
    }
    init()
    return () => {
      active = false
      mountedRef.current = false
    }
  }, [])

  useEffect(() => {
    if (!stickToBottomRef.current) return
    const container = messagesRef.current
    if (container) container.scrollTop = container.scrollHeight
  }, [messages])

  const handleMessagesScroll = () => {
    const container = messagesRef.current
    if (!container) return
    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight
    const nearBottom = distanceFromBottom < 72
    stickToBottomRef.current = nearBottom
    setShowJumpLatest(!nearBottom && messages.length > 0)
  }

  const resetToEmpty = () => {
    setMessages([])
    setInput('')
    setActiveHistoryId(null)
    setSidebarOpen(false)
    stickToBottomRef.current = true
    setShowJumpLatest(false)
  }

  const submitQuery = async (query, existingAiId = null) => {
    const trimmed = typeof query === 'string' ? query.trim() : ''
    if (!trimmed || sending) return

    const stamp = Date.now()
    const userId = `user-${stamp}`
    const aiId = existingAiId || `ai-${stamp}`

    if (existingAiId) {
      setMessages((prev) =>
        prev.map((message) =>
          message.id === existingAiId
            ? { ...message, kind: 'loading', content: '', grounded: [], suggestions: [] }
            : message
        )
      )
    } else {
      setInput('')
      stickToBottomRef.current = true
      setShowJumpLatest(false)
      setMessages((prev) => [
        ...prev,
        {
          id: userId,
          role: 'user',
          content: trimmed,
          grounded: [],
          suggestions: [],
        },
        {
          id: aiId,
          role: 'ai',
          kind: 'loading',
          content: '',
          grounded: [],
          suggestions: [],
          query: trimmed,
        },
      ])
    }

    setSending(true)
    try {
      const response = await sendChatQuery(trimmed)
      if (!mountedRef.current) return

      const hasAnswer = typeof response.answer === 'string' && response.answer.trim() !== ''
      setMessages((prev) =>
        prev.map((message) =>
          message.id === aiId
            ? {
                ...message,
                kind: hasAnswer ? 'ok' : 'empty',
                content: hasAnswer
                  ? response.answer
                  : 'The backend responded without an answer.',
                grounded: hasAnswer ? normalizeCitations(response.sources) : [],
                suggestions: hasAnswer ? response.suggestions : [],
                provider: response.provider || message.provider,
                query: trimmed,
              }
            : message
        )
      )
      setBackendState('ready')
      refreshBackendQuietly()
    } catch (error) {
      if (!mountedRef.current) return
      const unavailable = isBackendUnavailable(error)
      if (unavailable) setBackendState('unavailable')
      setMessages((prev) =>
        prev.map((message) =>
          message.id === aiId
            ? {
                ...message,
                kind: unavailable ? 'unavailable' : 'error',
                content: unavailable
                  ? 'The chat backend is not reachable, so no answer was generated.'
                  : error?.message || 'The chat request failed.',
                grounded: [],
                suggestions: [],
                retryable: true,
                query: trimmed,
              }
            : message
        )
      )
    } finally {
      if (mountedRef.current) setSending(false)
    }
  }

  const handleRetryMessage = (message) => {
    if (sending || !message?.query) return
    stickToBottomRef.current = true
    submitQuery(message.query, message.id)
  }

  const handleOpenHistory = (entry) => {
    setActiveHistoryId(entry.id)
    const hasSummary = Boolean(entry.summary && entry.summary.trim())
    setMessages([
      {
        id: `hist-user-${entry.id}`,
        role: 'user',
        content: entry.queryText,
        grounded: [],
        suggestions: [],
      },
      {
        id: `hist-ai-${entry.id}`,
        role: 'ai',
        kind: hasSummary ? 'ok' : 'empty',
        content: hasSummary
          ? entry.summary
          : 'The backend stored no response summary for this query.',
        grounded: hasSummary ? normalizeCitations(entry.sources) : [],
        suggestions: [],
        origin: 'history',
        query: entry.queryText,
      },
    ])
    setInput('')
    setSidebarOpen(false)
    stickToBottomRef.current = true
    setShowJumpLatest(false)
  }

  const filteredHistory = useMemo(() => {
    const query = search.trim().toLowerCase()
    return history.filter((entry) => {
      const matchesCategory = category === 'All' || entry.category === category
      if (!matchesCategory) return false
      if (!query) return true
      return (
        entry.queryText.toLowerCase().includes(query) ||
        entry.summary.toLowerCase().includes(query) ||
        entry.provider.toLowerCase().includes(query)
      )
    })
  }, [history, search, category])

  const isLoading = backendState === 'loading'
  const isUnavailable = backendState === 'unavailable'
  const isReady = backendState === 'ready'

  const modelLabel = isLoading
    ? 'Checking backend connection...'
    : isUnavailable
      ? 'Backend unavailable'
      : status?.provider
        ? `Active Model: ${status.provider}`
        : 'Backend connected'

  const docsLabel = isLoading
    ? 'Checking docs...'
    : isUnavailable
      ? 'Backend unavailable'
      : `Docs Connected: ${numberFormatter.format(status?.documentCount ?? 0)}`

  const docsPillOffline = !isReady
  const modelDotClass = isReady
    ? 'status-dot'
    : isLoading
      ? 'status-dot is-loading'
      : 'status-dot is-offline'

  let historyPlaceholder = null
  if (historyState === 'loading') {
    historyPlaceholder = 'Loading chat history...'
  } else if (historyState === 'unavailable') {
    historyPlaceholder = 'Chat history unavailable — backend not connected.'
  } else if (history.length === 0) {
    historyPlaceholder = 'No chats yet. Start a new conversation.'
  } else if (filteredHistory.length === 0) {
    historyPlaceholder = search.trim()
      ? 'No chats match your search.'
      : 'No chats in this category yet.'
  }

  return (
    <div className="chat-page">
      <aside
        id="chat-sidebar"
        className={`sidebar${sidebarOpen ? ' open' : ''}`}
        aria-label="Chat navigation"
      >
        <button type="button" className="btn-new-chat" onClick={resetToEmpty}>
          <span aria-hidden="true">+</span> New Chat
        </button>

        <div className="sidebar-search">
          <span className="sidebar-search-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.2-3.2" />
            </svg>
          </span>
          <label htmlFor="chat-search" className="sr-only">
            Search chats
          </label>
          <input
            id="chat-search"
            type="text"
            placeholder="Search chats..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="chat-categories" aria-label="Chat categories">
          {categories.map((item) => (
            <button
              key={item}
              type="button"
              className={`category-btn${category === item ? ' active' : ''}`}
              onClick={() => setCategory(item)}
              aria-pressed={category === item}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="chat-history">
          <p className="history-label">Recent Chats</p>
          {filteredHistory.length > 0 ? (
            <ul className="history-list">
              {filteredHistory.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`history-item${activeHistoryId === item.id ? ' is-active' : ''}`}
                    onClick={() => handleOpenHistory(item)}
                    aria-current={activeHistoryId === item.id ? 'true' : undefined}
                  >
                    <span className="history-title">{item.queryText}</span>
                    <span className="history-subtitle">{formatHistoryMeta(item)}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="history-placeholder">{historyPlaceholder}</p>
          )}
        </div>
      </aside>

      <section className="chat-panel" aria-label="Chat with Clinical AI">
        <header className="chat-header">
          <div className="chat-header-main">
            <button
              type="button"
              className="sidebar-toggle"
              onClick={() => setSidebarOpen((prev) => !prev)}
              aria-expanded={sidebarOpen}
              aria-controls="chat-sidebar"
            >
              {sidebarOpen ? 'Hide chats' : 'Chats'}
            </button>
            <div>
              <h1>Chat with Clinical AI</h1>
              <p className="model-status">
                <span className={modelDotClass} aria-hidden="true" />
                <span>{modelLabel}</span>
                {isUnavailable && (
                  <button
                    type="button"
                    className="status-retry"
                    onClick={loadBackend}
                  >
                    Retry
                  </button>
                )}
              </p>
            </div>
          </div>
          <span className={`docs-pill${docsPillOffline ? ' is-offline' : ''}`}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
              <path d="M14 2v6h6M8 13h8M8 17h6" />
            </svg>
            {docsLabel}
          </span>
        </header>

        <div className="chat-messages-wrap">
          <div
            className="chat-messages"
            ref={messagesRef}
            onScroll={handleMessagesScroll}
            role="log"
            aria-live="polite"
            aria-relevant="additions text"
          >
            {messages.length === 0 ? (
              <div className="chat-empty">
                {isLoading && (
                  <div className="state-panel chat-state-panel" role="status">
                    <span className="state-spinner" aria-hidden="true" />
                    <span className="state-badge">Loading</span>
                    <h2>Checking backend connection</h2>
                    <p>Loading pipeline status and chat history from the backend.</p>
                  </div>
                )}

                {isUnavailable && (
                  <div className="state-panel chat-state-panel" role="alert">
                    <span className="state-badge is-offline">Backend unavailable</span>
                    <h2>Chat backend is not connected</h2>
                    <p>
                      No answers, citations, or history can be shown until the
                      backend is reachable. Start the FastAPI server and retry.
                    </p>
                    <button
                      type="button"
                      className="button button-outline"
                      onClick={loadBackend}
                    >
                      Retry connection
                    </button>
                  </div>
                )}

                {isReady && (status?.documentCount ?? 0) === 0 && (
                  <div className="state-panel chat-state-panel" role="status">
                    <span className="state-badge">No documents indexed</span>
                    <h2>No indexed documents yet</h2>
                    <p>
                      The backend is connected, but the pipeline currently has no
                      indexed documents. Ingest documents before expecting
                      grounded answers.
                    </p>
                  </div>
                )}

                {isReady && (status?.documentCount ?? 0) > 0 && (
                  <div className="state-panel chat-state-panel" role="status">
                    <span className="state-badge">Backend connected</span>
                    <h2>Start a conversation</h2>
                    <p>
                      Ask a question about the indexed clinical documents.
                      Answers and citations appear here only when returned by
                      the backend.
                    </p>
                  </div>
                )}
              </div>
            ) : (
              messages.map((message) => (
                <div key={message.id} className={`message-row ${message.role}`}>
                  {message.role === 'ai' && (
                    <span className="ai-avatar" aria-hidden="true">
                      AI
                    </span>
                  )}
                  {message.role === 'user' ? (
                    <div className="message-card user">
                      <div className="message-content">{message.content}</div>
                    </div>
                  ) : message.kind === 'loading' ? (
                    <div className="message-card ai message-pending" role="status">
                      <span className="state-spinner" aria-hidden="true" />
                      <span>Searching indexed documents and generating an answer...</span>
                    </div>
                  ) : message.kind === 'unavailable' || message.kind === 'error' ? (
                    <div className="message-card ai message-state" role="alert">
                      <span className="state-badge is-offline">
                        {message.kind === 'unavailable' ? 'Backend unavailable' : 'Request failed'}
                      </span>
                      <p className="message-state-text">{message.content}</p>
                      {message.retryable && message.query && (
                        <button
                          type="button"
                          className="button button-outline message-retry"
                          onClick={() => handleRetryMessage(message)}
                          disabled={sending}
                        >
                          Retry
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="message-card ai">
                      {message.origin === 'history' && (
                        <span className="message-origin">Saved from chat history</span>
                      )}
                      <div className="message-content">{message.content}</div>

                      {message.grounded.length > 0 && (
                        <div className="grounded-citations">
                          <span className="citations-label">Grounded citations</span>
                          <div className="citation-chips">
                            {message.grounded.map((citation, index) => (
                              <span
                                key={`${citation.label}-${index}`}
                                className="citation-chip"
                              >
                                {formatCitation(citation)}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {message.suggestions.length > 0 && (
                        <div className="suggestion-pills">
                          {message.suggestions.map((suggestion, index) => (
                            <button
                              key={`${suggestion}-${index}`}
                              type="button"
                              className="suggestion-pill"
                              onClick={() => {
                                setInput(suggestion)
                                inputRef.current?.focus()
                              }}
                            >
                              {suggestion}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          {showJumpLatest && (
            <button
              type="button"
              className="jump-latest"
              onClick={() => scrollToBottom('smooth')}
            >
              Jump to latest <span aria-hidden="true">&darr;</span>
            </button>
          )}
        </div>

        <div className="floating-input-wrap">
          <form
            className="floating-input-bar"
            onSubmit={(e) => {
              e.preventDefault()
              submitQuery(input)
            }}
          >
            <button
              type="button"
              className="input-icon-btn"
              onClick={resetToEmpty}
              aria-label="Start a new chat"
              title="New chat"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M12 5v14M5 12h14" />
              </svg>
            </button>
            <label htmlFor="chat-message" className="sr-only">
              Ask AI about patient reports
            </label>
            <input
              id="chat-message"
              ref={inputRef}
              type="text"
              placeholder="Ask AI about patient reports..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              autoComplete="off"
            />
            <button
              type="button"
              className="input-icon-btn"
              aria-label="Voice input is not available"
              title="Voice input is not available"
              disabled
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="9" y="2" width="6" height="12" rx="3" />
                <path d="M5 10a7 7 0 0 0 14 0M12 17v4M9 21h6" />
              </svg>
            </button>
            <button
              type="submit"
              className="btn-send"
              aria-label="Send message"
              disabled={sending || input.trim() === ''}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 19V5M5 12l7-7 7 7" />
              </svg>
            </button>
          </form>
          <p className="chat-footnote">
            Cuìdmo AI analyzes source-grounded clinical documents.
          </p>
        </div>
      </section>
    </div>
  )
}
