import { useState, useEffect } from 'react'
import { Activity, AlertTriangle, CheckCircle, XCircle } from 'lucide-react'
import { postMedSafe, getKnownDrugs } from '../api'

const SEV = {
  major:    { color: 'var(--red-700)',   bg: 'var(--red-100)',   border: '#C62828', action: 'Consult your doctor immediately',   Icon: XCircle },
  moderate: { color: 'var(--amber-700)', bg: 'var(--amber-100)', border: '#E65100', action: 'Inform your doctor at next visit',   Icon: AlertTriangle },
  minor:    { color: 'var(--green-700)', bg: 'var(--green-100)', border: '#2E7D32', action: 'Routine monitoring advised',          Icon: CheckCircle },
  safe:     { color: 'var(--green-700)', bg: 'var(--green-100)', border: '#2E7D32', action: 'No action required',                 Icon: CheckCircle },
}

const BANNER = {
  MAJOR:    { bg: 'var(--red-100)',   border: '#C62828', color: 'var(--red-700)',   title: 'MAJOR INTERACTION DETECTED' },
  MODERATE: { bg: 'var(--amber-100)', border: '#E65100', color: 'var(--amber-700)', title: 'MODERATE INTERACTION — MONITOR CLOSELY' },
  MINOR:    { bg: 'var(--green-100)', border: '#2E7D32', color: 'var(--green-700)', title: 'MINOR INTERACTION ONLY' },
  SAFE:     { bg: 'var(--green-100)', border: '#2E7D32', color: 'var(--green-700)', title: 'NO INTERACTIONS FOUND' },
}

function HovBtn({ children, onClick, primary, small, disabled, style = {} }) {
  const [hov, setHov] = useState(false)
  const base = {
    fontFamily: 'var(--font-sans)',
    fontSize: small ? '12px' : '13px',
    fontWeight: 500,
    padding: small ? '6px 14px' : '9px 18px',
    borderRadius: 'var(--r-sm)',
    cursor: disabled ? 'not-allowed' : 'pointer',
    opacity: disabled ? 0.5 : 1,
    transition: 'all 0.15s',
    border: 'none',
    ...style,
  }
  const theme = primary
    ? { background: hov ? 'var(--navy-600)' : 'var(--navy-800)', color: '#fff' }
    : { background: hov ? 'var(--surface-3)' : 'var(--surface-2)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{ ...base, ...theme }}
    >
      {children}
    </button>
  )
}

export default function MedSafe() {
  const [mode, setMode]         = useState('text')
  const [rawText, setRawText]   = useState('')
  const [selected, setSelected] = useState([])
  const [search, setSearch]     = useState('')
  const [knownDrugs, setKnownDrugs] = useState([])
  const [result, setResult]     = useState(null)
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState('')
  const [focusedInput, setFocusedInput] = useState(false)

  useEffect(() => {
    getKnownDrugs().then(d => setKnownDrugs(d.drugs ?? [])).catch(() => {})
  }, [])

  const drugList = mode === 'text'
    ? rawText.split(/[,\n]/).map(d => d.trim()).filter(Boolean)
    : selected

  const handleAnalyze = async () => {
    setError('')
    if (drugList.length < 2) { setError('Please enter at least 2 medications.'); return }
    setLoading(true)
    setResult(null)
    try {
      const data = await postMedSafe(drugList)
      setResult(data)
    } catch (e) {
      setError(e.response?.data?.detail ?? 'Analysis failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const filteredDrugs = knownDrugs
    .filter(d => d.toLowerCase().includes(search.toLowerCase()) && !selected.includes(d))
    .slice(0, 60)

  const banner = result ? (BANNER[result.overall_risk] ?? { bg: 'var(--surface-3)', border: 'var(--border-2)', color: 'var(--text-secondary)', title: 'ANALYSIS COMPLETE' }) : null

  return (
    <div style={{ flex: 1, overflowY: 'auto', padding: '24px 28px' }}>
      {/* Page title */}
      <div style={{ marginBottom: '24px' }}>
        <div className="label" style={{ marginBottom: '6px' }}>Module 02</div>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: '24px', fontWeight: 700, color: 'var(--text-primary)' }}>
          MedSafe
        </div>
        <div style={{ fontSize: '14px', color: 'var(--text-secondary)', marginTop: '4px' }}>
          Clinical drug interaction analysis based on FDA-validated data
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '420px 1fr', gap: '24px', alignItems: 'start' }}>
        {/* Input column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Input card */}
          <div style={{
            background: 'var(--surface)', borderRadius: 'var(--r-lg)',
            border: '1px solid var(--border)', boxShadow: 'var(--shadow-md)',
            padding: '24px',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
              <div style={{
                width: '32px', height: '32px', borderRadius: 'var(--r-sm)',
                background: 'var(--surface-2)', border: '1px solid var(--border)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <Activity size={16} color="var(--navy-700)" />
              </div>
              <div>
                <div className="label">Medication Input</div>
                <div style={{ fontSize: '12px', color: 'var(--text-tertiary)', marginTop: '2px' }}>Enter 2 or more medications to check</div>
              </div>
            </div>

            {/* Mode toggle */}
            <div style={{ display: 'flex', gap: '1px', marginBottom: '16px', background: 'var(--surface-3)', borderRadius: 'var(--r-sm)', padding: '2px' }}>
              {[['text', 'Enter names'], ['select', 'Select from list']].map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => setMode(id)}
                  style={{
                    flex: 1, padding: '6px', fontSize: '12px', fontWeight: 500,
                    fontFamily: 'var(--font-sans)',
                    background: mode === id ? 'var(--surface)' : 'transparent',
                    border: 'none',
                    borderRadius: 'var(--r-xs)',
                    color: mode === id ? 'var(--text-primary)' : 'var(--text-muted)',
                    cursor: 'pointer',
                    boxShadow: mode === id ? 'var(--shadow-xs)' : 'none',
                    transition: 'all 0.15s',
                  }}
                >
                  {label}
                </button>
              ))}
            </div>

            {mode === 'text' ? (
              <textarea
                value={rawText}
                onChange={e => setRawText(e.target.value)}
                placeholder={'warfarin, aspirin, ibuprofen\n\nKorean names also accepted: 타이레놀, 이부프로펜'}
                rows={4}
                onFocus={() => setFocusedInput(true)}
                onBlur={() => setFocusedInput(false)}
                style={{
                  width: '100%', padding: '12px 14px', resize: 'vertical',
                  border: `1px solid ${focusedInput ? 'var(--blue-400)' : 'var(--border)'}`,
                  borderRadius: 'var(--r-md)', background: 'var(--surface-2)',
                  fontSize: '14px', fontFamily: 'var(--font-sans)',
                  color: 'var(--text-primary)', outline: 'none',
                  transition: 'border-color 0.15s',
                  boxShadow: focusedInput ? '0 0 0 3px rgba(33,150,243,0.10)' : 'none',
                  minHeight: '100px',
                }}
              />
            ) : (
              <div>
                <input
                  type="text"
                  placeholder="Search medications..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  style={{
                    width: '100%', padding: '10px 14px', marginBottom: '8px',
                    border: '1px solid var(--border)', borderRadius: 'var(--r-md)',
                    background: 'var(--surface-2)', fontSize: '14px',
                    fontFamily: 'var(--font-sans)', color: 'var(--text-primary)', outline: 'none',
                  }}
                />
                <div style={{ maxHeight: '160px', overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 'var(--r-md)', background: 'var(--surface)' }}>
                  {filteredDrugs.length === 0 ? (
                    <div style={{ padding: '12px', fontSize: '13px', color: 'var(--text-muted)', textAlign: 'center' }}>No matches</div>
                  ) : filteredDrugs.map(d => (
                    <DrugRow key={d} name={d} onClick={() => setSelected(s => [...s, d])} />
                  ))}
                </div>
                {selected.length > 0 && (
                  <div style={{ marginTop: '8px', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    {selected.map(d => (
                      <span key={d} style={{
                        display: 'inline-flex', alignItems: 'center', gap: '4px',
                        padding: '3px 8px',
                        background: 'var(--navy-800)', color: '#fff',
                        borderRadius: 'var(--r-full)', fontSize: '11px',
                        fontFamily: 'var(--font-mono)', fontWeight: 500,
                      }}>
                        {d}
                        <button
                          onClick={() => setSelected(s => s.filter(x => x !== d))}
                          style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.6)', cursor: 'pointer', padding: '0 2px', lineHeight: 1, fontSize: '13px' }}
                        >&times;</button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Drug tag preview (text mode) */}
            {mode === 'text' && drugList.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '10px' }}>
                {drugList.map(d => (
                  <span key={d} style={{
                    padding: '3px 10px', background: 'var(--navy-800)', color: '#fff',
                    borderRadius: 'var(--r-full)', fontSize: '11px',
                    fontFamily: 'var(--font-mono)', fontWeight: 500,
                  }}>{d}</span>
                ))}
              </div>
            )}

            {error && (
              <div style={{ marginTop: '12px', padding: '10px 14px', background: 'var(--amber-100)', border: '1px solid #F59E0B', borderRadius: 'var(--r-sm)', fontSize: '13px', color: 'var(--amber-700)' }}>
                {error}
              </div>
            )}

            <button
              onClick={handleAnalyze}
              disabled={loading || drugList.length < 2}
              style={{
                width: '100%', marginTop: '16px', padding: '11px',
                background: loading || drugList.length < 2 ? 'var(--navy-400)' : 'var(--navy-800)',
                color: '#fff', border: 'none', borderRadius: 'var(--r-md)',
                fontSize: '14px', fontWeight: 500, fontFamily: 'var(--font-sans)',
                cursor: loading || drugList.length < 2 ? 'not-allowed' : 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                transition: 'background 0.15s',
              }}
            >
              {loading ? (
                <>
                  <div style={{ width: '14px', height: '14px', border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
                  Analyzing...
                </>
              ) : (
                <>
                  <Activity size={14} />
                  Analyze Interactions
                </>
              )}
            </button>
          </div>

          {/* Risk guide */}
          <div style={{ background: 'var(--surface)', borderRadius: 'var(--r-lg)', border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)', padding: '20px' }}>
            <div className="label" style={{ marginBottom: '14px' }}>Risk Classification</div>
            {[
              { sev: 'Major',    border: '#C62828', bg: 'var(--red-100)',   color: 'var(--red-700)',   desc: 'Contraindicated — discontinue immediately' },
              { sev: 'Moderate', border: '#E65100', bg: 'var(--amber-100)', color: 'var(--amber-700)', desc: 'Requires monitoring and dose adjustment' },
              { sev: 'Minor',    border: '#2E7D32', bg: 'var(--green-100)', color: 'var(--green-700)', desc: 'Low risk — routine monitoring advised' },
            ].map(r => (
              <div key={r.sev} style={{
                display: 'flex', alignItems: 'flex-start', gap: '12px',
                padding: '10px 14px', background: r.bg,
                borderRadius: 'var(--r-sm)', borderLeft: `3px solid ${r.border}`, marginBottom: '8px',
              }}>
                <span style={{ fontSize: '11px', fontWeight: 700, color: r.color, minWidth: '58px', letterSpacing: '0.04em' }}>{r.sev}</span>
                <span style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>{r.desc}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Results column */}
        <div>
          {!result && !loading && (
            <div style={{
              background: 'var(--surface)', border: '1px dashed var(--border)',
              borderRadius: 'var(--r-lg)', padding: '60px 40px', textAlign: 'center',
            }}>
              <div style={{ width: '44px', height: '44px', borderRadius: '50%', background: 'var(--surface-2)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
                <Activity size={20} color="var(--text-muted)" />
              </div>
              <div style={{ fontSize: '15px', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                Enter medications and click Analyze
              </div>
              <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Results will appear here</div>
            </div>
          )}

          {loading && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '60px', gap: '12px', color: 'var(--text-muted)', fontSize: '14px' }}>
              <div style={{ width: '18px', height: '18px', border: '2px solid var(--border)', borderTopColor: 'var(--blue-500)', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
              Analyzing drug interactions...
            </div>
          )}

          {result && banner && (
            <div className="animate-fade-up">
              {/* Overall banner */}
              <div style={{
                background: banner.bg,
                borderLeft: `4px solid ${banner.border}`,
                borderRadius: 'var(--r-md)',
                padding: '14px 20px',
                marginBottom: '16px',
                border: `1px solid ${banner.border}30`,
              }}>
                <div style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.08em', color: banner.color }}>
                  {banner.title}
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                  Analyzed {result.known_drugs?.length ?? 0} recognized medications
                  &nbsp;&middot;&nbsp;
                  {result.interactions?.length ?? 0} interaction pair(s) found
                </div>
              </div>

              {/* Interaction cards */}
              {result.interactions?.length > 0 ? result.interactions.map((ix, i) => {
                const sev  = ix.severity?.toLowerCase()
                const s    = SEV[sev] ?? { color: 'var(--text-secondary)', bg: 'var(--surface-2)', border: 'var(--border-2)', action: 'Review with your pharmacist', Icon: AlertTriangle }
                const d1   = ix.drug1?.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
                const d2   = ix.drug2?.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
                return (
                  <div key={i} style={{
                    background: s.bg, borderRadius: 'var(--r-md)',
                    border: `1px solid ${s.border}22`,
                    borderLeft: `4px solid ${s.border}`,
                    padding: '16px 20px', marginBottom: '10px',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                      <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>{d1} + {d2}</span>
                      <span style={{
                        fontSize: '10px', fontWeight: 700, letterSpacing: '0.06em',
                        padding: '3px 10px', borderRadius: 'var(--r-full)',
                        color: s.color, background: `${s.border}18`, border: `1px solid ${s.border}33`,
                      }}>
                        {sev?.toUpperCase()}
                      </span>
                    </div>
                    <div style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.65, marginBottom: '10px' }}>
                      {ix.description}
                    </div>
                    <div style={{ fontSize: '11px', fontWeight: 600, color: s.color, paddingTop: '8px', borderTop: `1px solid ${s.border}20` }}>
                      Recommendation: {s.action}
                    </div>
                  </div>
                )
              }) : (
                <div style={{ background: 'var(--green-100)', borderLeft: '4px solid var(--green-500)', borderRadius: 'var(--r-md)', padding: '16px 20px', marginBottom: '10px' }}>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--green-700)' }}>No known interactions found</div>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                    This database may not cover all combinations. Always confirm with your pharmacist.
                  </div>
                </div>
              )}

              {/* AI commentary */}
              {result.llm_summary && (
                <div style={{
                  background: 'var(--surface-2)', border: '1px solid var(--border)',
                  borderRadius: 'var(--r-md)', padding: '16px 20px', marginTop: '8px',
                }}>
                  <div className="label" style={{ marginBottom: '8px' }}>AI Clinical Commentary</div>
                  <div style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                    {result.llm_summary}
                  </div>
                </div>
              )}

              <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '14px', paddingTop: '12px', borderTop: '1px solid var(--border)', lineHeight: 1.6 }}>
                This analysis is for informational purposes only. Always consult your pharmacist or physician before making any medication changes.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function DrugRow({ name, onClick }) {
  const [hov, setHov] = useState(false)
  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        padding: '8px 12px', fontSize: '13px',
        color: hov ? 'var(--blue-600)' : 'var(--text-primary)',
        background: hov ? 'var(--blue-50)' : 'transparent',
        cursor: 'pointer', borderBottom: '1px solid var(--border)',
        transition: 'all 0.1s',
      }}
    >
      {name}
    </div>
  )
}
