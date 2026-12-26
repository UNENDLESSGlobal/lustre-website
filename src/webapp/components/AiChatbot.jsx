import { useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import 'katex/dist/katex.min.css'
import { useWebApp } from '../WebAppContext'
import { askLustreAi } from '../aiClient'
import { IconSend, IconSparkle, IconClose, IconRefresh } from '../icons'

const CHART_COLORS = ['#0b6b5d', '#e8b04b', '#35a992', '#d97745', '#5b7fa6', '#8a6bb3']

const QUICK_PROMPTS = [
  'Sales summary for last 30 days',
  'Top selling items & slow movers',
  'Customer retention breakdown',
  'Loyalty points health & liability',
  'Menu pricing & dietary audit',
  "What's left to set up?",
]

function formatChartVal(v, unit) {
  const num = Number(v) || 0
  const fmt = Math.abs(num) >= 1000 ? `${(num / 1000).toFixed(1)}k` : String(Math.round(num * 10) / 10)
  if (unit === '₹') return `₹${fmt}`
  if (unit === '%') return `${fmt}%`
  return fmt
}

function AiChartBlock({ spec }) {
  if (!spec || !Array.isArray(spec.labels) || !Array.isArray(spec.series) || spec.labels.length === 0) {
    return null
  }
  const labels = spec.labels
  const series = spec.series[0] || { name: 'Value', data: [] }
  const data = labels.map((_, i) => Number(series.data?.[i] || 0))
  const maxVal = Math.max(1, ...data)
  const total = Math.max(1, data.reduce((a, b) => a + Math.max(0, b), 0))

  if (spec.type === 'pie') {
    let cum = 0
    const r = 46
    const c = 2 * Math.PI * r
    return (
      <div className="wa-ai-chart">
        <div className="wa-ai-chart-title">{spec.title || 'Distribution'}</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <svg width={120} height={120} viewBox="0 0 120 120" aria-label={spec.title}>
            {data.map((val, idx) => {
              const frac = Math.max(0, val) / total
              const dash = frac * c
              const offset = -cum * c
              cum += frac
              return (
                <circle
                  key={idx}
                  cx="60"
                  cy="60"
                  r={r}
                  fill="none"
                  stroke={CHART_COLORS[idx % CHART_COLORS.length]}
                  strokeWidth="18"
                  strokeDasharray={`${dash} ${c}`}
                  strokeDashoffset={offset}
                  transform="rotate(-90 60 60)"
                />
              )
            })}
            <text x="60" y="64" textAnchor="middle" fill="var(--w-ink)" fontSize="13" fontWeight="700">
              {formatChartVal(total, spec.unit)}
            </text>
          </svg>
          <div style={{ display: 'grid', gap: 6, fontSize: 12, flex: 1, minWidth: 120 }}>
            {labels.map((lbl, idx) => {
              const pct = Math.round((Math.max(0, data[idx]) / total) * 100)
              return (
                <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <span
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: 999,
                      background: CHART_COLORS[idx % CHART_COLORS.length],
                      flexShrink: 0,
                    }}
                  />
                  <span style={{ flex: 1, color: 'var(--w-ink-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {lbl}
                  </span>
                  <strong style={{ color: 'var(--w-ink)' }}>{formatChartVal(data[idx], spec.unit)}</strong>
                  <span style={{ color: 'var(--w-ink-muted)', fontSize: 10.5, minWidth: 28, textAlign: 'right' }}>
                    {pct}%
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    )
  }

  if (spec.type === 'line') {
    const w = 320
    const h = 132
    const padX = 14
    const padY = 18
    const pts = data.map((v, i) => {
      const x = labels.length === 1 ? w / 2 : padX + (i / (labels.length - 1)) * (w - padX * 2)
      const y = h - padY - (v / maxVal) * (h - padY * 2)
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    const areaPts = `${padX},${h - padY} ${pts.join(' ')} ${w - padX},${h - padY}`
    return (
      <div className="wa-ai-chart">
        <div className="wa-ai-chart-title">{spec.title || 'Trend'}</div>
        <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 132 }} aria-label={spec.title}>
          {[0.25, 0.5, 0.75, 1].map((g) => {
            const gy = (h - padY - g * (h - padY * 2)).toFixed(1)
            return <line key={g} x1={padX} y1={gy} x2={w - padX} y2={gy} stroke="var(--w-border)" strokeDasharray="3 3" strokeWidth="1" />
          })}
          <polygon points={areaPts} fill="rgba(11, 107, 93, 0.14)" />
          <polyline fill="none" stroke="var(--w-emerald)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" points={pts.join(' ')} />
          {data.map((v, i) => {
            const [x, y] = pts[i].split(',')
            return (
              <circle key={i} cx={x} cy={y} r="3.2" fill="var(--w-emerald)">
                <title>{`${labels[i]}: ${formatChartVal(v, spec.unit)}`}</title>
              </circle>
            )
          })}
        </svg>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5, color: 'var(--w-ink-muted)', marginTop: 2 }}>
          <span>{labels[0]}</span>
          {labels.length > 2 && <span>{labels[Math.floor(labels.length / 2)]}</span>}
          {labels.length > 1 && <span>{labels[labels.length - 1]}</span>}
        </div>
      </div>
    )
  }

  // Bar chart (default)
  return (
    <div className="wa-ai-chart">
      <div className="wa-ai-chart-title">{spec.title || 'Breakdown'}</div>
      <div style={{ display: 'grid', gap: 7 }}>
        {labels.slice(0, 8).map((lbl, idx) => {
          const val = Math.max(0, data[idx])
          const pct = Math.max(4, Math.round((val / maxVal) * 100))
          return (
            <div key={idx} style={{ display: 'grid', gridTemplateColumns: 'minmax(68px, 110px) 1fr auto', gap: 8, alignItems: 'center', fontSize: 12 }}>
              <span style={{ color: 'var(--w-ink-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {lbl}
              </span>
              <div style={{ height: 10, borderRadius: 999, background: 'var(--w-surface)', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${pct}%`,
                    height: '100%',
                    borderRadius: 999,
                    background: CHART_COLORS[idx % CHART_COLORS.length],
                    transition: 'width 420ms cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                />
              </div>
              <strong style={{ color: 'var(--w-ink)', minWidth: 42, textAlign: 'right' }}>
                {formatChartVal(val, spec.unit)}
              </strong>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function stripAnyChartJson(text) {
  return String(text || '')
    .replace(/```(?:chart|json)?\s*\{[\s\S]*?"labels"[\s\S]*?"series"[\s\S]*?\}\s*```/gi, '')
    .replace(/^\s*\{"type"\s*:\s*"(?:bar|line|pie)"[\s\S]*?"series"\s*:\s*\[[\s\S]*?\]\s*\}\s*$/gim, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function AiKpiStrip({ kpis }) {
  if (!Array.isArray(kpis) || kpis.length === 0) return null
  return (
    <div className="wa-ai-kpi-grid">
      {kpis.map((k, idx) => (
        <div key={idx} className="wa-ai-kpi">
          <div className="wa-ai-kpi-label">{k.label}</div>
          <div className="wa-ai-kpi-value">{k.value}</div>
          {k.sub && <div className="wa-ai-kpi-sub">{k.sub}</div>}
        </div>
      ))}
    </div>
  )
}

function AiMessageBody({ content }) {
  const cleaned = stripAnyChartJson(content)
  return (
    <div className="wa-ai-md">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={{
          code({ className, children, ...props }) {
            const lang = String(className || '').replace('language-', '')
            const raw = String(children || '').trim()
            if (lang === 'chart' || (raw.includes('"labels"') && raw.includes('"series"'))) {
              try {
                const parsed = JSON.parse(raw)
                return <AiChartBlock spec={parsed} />
              } catch {
                return null
              }
            }
            return (
              <code className={className} {...props}>
                {children}
              </code>
            )
          },
          pre({ children }) {
            return <div className="wa-ai-pre-wrap">{children}</div>
          },
        }}
      >
        {cleaned}
      </ReactMarkdown>
    </div>
  )
}

export default function AiChatbot() {
  const { shop } = useWebApp()
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [remaining, setRemaining] = useState(null)
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Hi! I am **Lustre AI**. Ask me about your **sales, top items, customer retention, loyalty health**, or **setup steps** — I pull only the compact metrics needed to answer.',
      skill: 'ready',
      cached: false,
    },
  ])
  const scrollRef = useRef(null)

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [open, messages, busy])

  async function sendQuestion(rawText) {
    const q = String(rawText ?? input).trim()
    if (!q || busy || !shop?.id) return
    setInput('')
    const userMsg = { id: `u_${Date.now()}`, role: 'user', content: q }
    const nextHistory = [...messages, userMsg]
      .filter((m) => m.id !== 'welcome')
      .map((m) => ({ role: m.role, content: m.content }))
    setMessages((prev) => [...prev, userMsg])
    setBusy(true)
    try {
      const res = await askLustreAi(shop.id, q, nextHistory)
      if (typeof res.remainingToday === 'number') setRemaining(res.remainingToday)
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          content: res.answer,
          charts: res.charts || [],
          kpis: res.kpis || [],
          skill: res.skill,
          cached: res.cached,
        },
      ])
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e_${Date.now()}`,
          role: 'assistant',
          content: `⚠️ ${err?.message || 'Could not reach Lustre AI right now.'}`,
          skill: 'error',
          cached: false,
        },
      ])
    } finally {
      setBusy(false)
    }
  }

  function resetChat() {
    setMessages([
      {
        id: 'welcome',
        role: 'assistant',
        content: 'New chat ready! Ask about your shop insights, formulas, graphs, or setup.',
        skill: 'ready',
        cached: false,
      },
    ])
  }

  return (
    <>
      {/* Floating circular AI chatbot button (above mobile floating nav bar & desktop bottom-right) */}
      <button
        type="button"
        className={`wa-ai-fab ${open ? 'is-open' : ''}`}
        aria-label={open ? 'Close Lustre AI assistant' : 'Open Lustre AI assistant'}
        onClick={() => setOpen((v) => !v)}
      >
        {open ? <IconClose size={22} /> : <IconSparkle size={23} />}
      </button>

      {open && (
        <div className="wa-ai-panel" role="dialog" aria-label="Lustre AI Assistant">
          <div className="wa-ai-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span className="wa-ai-avatar">
                <IconSparkle size={16} />
              </span>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14.5, lineHeight: 1.15 }}>Lustre AI</div>
                <div style={{ fontSize: 11, color: 'var(--w-ink-muted)' }}>
                  Insights &amp; setup{remaining != null ? ` · ${remaining} left today` : ''}
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className="wa-btn wa-btn-secondary wa-btn-sm"
                style={{ padding: '6px 9px' }}
                title="New chat"
                onClick={resetChat}
              >
                <IconRefresh size={14} />
              </button>
              <button
                type="button"
                className="wa-btn wa-btn-secondary wa-btn-sm"
                style={{ padding: '6px 9px' }}
                aria-label="Close"
                onClick={() => setOpen(false)}
              >
                <IconClose size={14} />
              </button>
            </div>
          </div>

          <div ref={scrollRef} className="wa-ai-messages">
            {messages.map((m) => (
              <div key={m.id} className={`wa-ai-msg is-${m.role}`}>
                {m.role === 'assistant' ? (
                  <>
                    <AiKpiStrip kpis={m.kpis} />
                    <AiMessageBody content={m.content} />
                    {Array.isArray(m.charts) && m.charts.length > 0 && (
                      <div className="wa-ai-chart-stack">
                        {m.charts.map((ch, idx) => (
                          <AiChartBlock key={`${ch.title}_${idx}`} spec={ch} />
                        ))}
                      </div>
                    )}
                    {m.skill && m.skill !== 'ready' && m.skill !== 'error' && (
                      <div className="wa-ai-meta">
                        <span className="wa-badge wa-badge-emerald" style={{ fontSize: 10, padding: '2px 7px' }}>
                          skill: {m.skill}
                        </span>
                        {m.cached && (
                          <span className="wa-badge" style={{ fontSize: 10, padding: '2px 7px' }}>
                            0-token cache
                          </span>
                        )}
                      </div>
                    )}
                  </>
                ) : (
                  <div>{m.content}</div>
                )}
              </div>
            ))}
            {busy && (
              <div className="wa-ai-msg is-assistant">
                <div className="wa-ai-typing">
                  <span /><span /><span />
                </div>
              </div>
            )}
          </div>

          {messages.length <= 2 && !busy && (
            <div className="wa-ai-chips">
              {QUICK_PROMPTS.map((p) => (
                <button key={p} type="button" className="wa-ai-chip" onClick={() => sendQuestion(p)}>
                  {p}
                </button>
              ))}
            </div>
          )}

          <form
            className="wa-ai-input-bar"
            onSubmit={(e) => {
              e.preventDefault()
              sendQuestion()
            }}
          >
            <input
              className="wa-input"
              style={{ flex: 1, padding: '9px 14px', fontSize: 13.5 }}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about sales, items, setup..."
              disabled={busy}
            />
            <button
              type="submit"
              className="wa-btn wa-btn-primary wa-btn-sm"
              style={{ width: 38, height: 38, padding: 0, flexShrink: 0 }}
              disabled={busy || !input.trim()}
              aria-label="Send"
            >
              <IconSend size={15} />
            </button>
          </form>
        </div>
      )}
    </>
  )
}
