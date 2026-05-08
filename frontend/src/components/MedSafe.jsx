import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ShieldAlert,
  Pill,
  Search,
  AlertTriangle,
  CheckCircle2,
  Info,
  Activity,
  FileText,
  Trash2,
  Plus
} from 'lucide-react'
import { postMedSafe, getKnownDrugs } from '../api'
import { CardSkeleton } from './Skeleton'
import Tooltip from './Tooltip'

const SEV_MAP = {
  major: {
    color: 'var(--red-500)',
    bg: 'var(--red-100)',
    title: 'High Risk Interaction',
    icon: ShieldAlert,
    recommendation: 'Immediate consultation with a healthcare provider is required.'
  },
  moderate: {
    color: 'var(--amber-500)',
    bg: 'var(--amber-100)',
    title: 'Moderate Risk Interaction',
    icon: AlertTriangle,
    recommendation: 'Requires monitoring. Discuss with your physician or pharmacist.'
  },
  minor: {
    color: 'var(--blue-500)',
    bg: 'var(--blue-100)',
    title: 'Low Risk Interaction',
    icon: Info,
    recommendation: 'Generally safe, but monitor for mild side effects.'
  }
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
  const [inputFocused, setInputFocused] = useState(false)

  useEffect(() => {
    getKnownDrugs().then(d => setKnownDrugs(d.drugs ?? [])).catch(() => {})
  }, [])

  const drugList = mode === 'text'
    ? rawText.split(/[,\n]/).map(d => d.trim()).filter(Boolean)
    : selected

  const handleAnalyze = async () => {
    setError('')
    if (drugList.length < 2) { setError('Minimum 2 medications required for analysis.'); return }
    setLoading(true)
    setResult(null)
    try {
      const data = await postMedSafe(drugList)
      setResult(data)
    } catch (e) {
      setError(e.response?.data?.detail ?? 'Analysis failed. Please check your network.')
    } finally {
      setLoading(false)
    }
  }

  const filteredDrugs = knownDrugs
    .filter(d => d.toLowerCase().includes(search.toLowerCase()) && !selected.includes(d))
    .slice(0, 50)

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      style={{ flex: 1, overflowY: 'auto', padding: 'var(--content-padding)' }}
      className="custom-scrollbar"
    >
      {/* Header */}
      <div style={{ marginBottom: '32px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
          <span style={{ background: 'var(--blue-50)', color: 'var(--blue-600)', fontSize: '10px', fontWeight: 800, padding: '2px 8px', borderRadius: '4px', letterSpacing: '0.05em' }}>MODULE 02</span>
        </div>
        <h1 style={{ fontSize: '32px', letterSpacing: '-0.02em' }}>MedSafe</h1>
        <p style={{ marginTop: '4px' }}>Clinical drug interaction analysis based on <Tooltip text="The Food and Drug Administration, a federal agency of the Department of Health and Human Services.">FDA-validated</Tooltip> data</p>
      </div>

      <div className="grid-stack-tablet" style={{ display: 'grid', gridTemplateColumns: '480px 1fr', gap: '32px', alignItems: 'start' }}>

        {/* Left Column: Input */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div className="card-premium" style={{ padding: '32px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
              <div style={{ width: 40, height: 40, borderRadius: '12px', background: 'var(--navy-900)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Pill size={20} color="var(--blue-400)" />
              </div>
              <h3 style={{ fontSize: '18px' }}>Medication List</h3>
            </div>

            {/* Selector Type */}
            <div style={{ display: 'flex', background: 'var(--surface-2)', padding: '4px', borderRadius: '12px', marginBottom: '24px' }}>
              <button
                onClick={() => setMode('text')}
                style={{ flex: 1, padding: '10px', border: 'none', borderRadius: '8px', background: mode === 'text' ? '#FFF' : 'transparent', color: mode === 'text' ? 'var(--navy-900)' : 'var(--text-muted)', fontSize: '13px', fontWeight: 600, cursor: 'pointer', boxShadow: mode === 'text' ? 'var(--shadow-sm)' : 'none', transition: 'all 0.2s' }}
              >
                Quick Entry
              </button>
              <button
                onClick={() => setMode('select')}
                style={{ flex: 1, padding: '10px', border: 'none', borderRadius: '8px', background: mode === 'select' ? '#FFF' : 'transparent', color: mode === 'select' ? 'var(--navy-900)' : 'var(--text-muted)', fontSize: '13px', fontWeight: 600, cursor: 'pointer', boxShadow: mode === 'select' ? 'var(--shadow-sm)' : 'none', transition: 'all 0.2s' }}
              >
                Database Search
              </button>
            </div>

            {mode === 'text' ? (
              <div style={{ position: 'relative' }}>
                <textarea
                  value={rawText}
                  onChange={e => setRawText(e.target.value)}
                  onFocus={() => setInputFocused(true)}
                  onBlur={() => setInputFocused(false)}
                  placeholder="e.g., Warfarin, Aspirin, Metformin..."
                  style={{
                    width: '100%', height: '140px', padding: '16px', borderRadius: '16px', border: `2px solid ${inputFocused ? 'var(--blue-500)' : 'var(--border)'}`, background: 'var(--surface-2)', fontSize: '15px', outline: 'none', transition: 'all 0.2s', resize: 'none', color: 'var(--navy-900)'
                  }}
                />
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '8px' }}>Separate names with commas or line breaks.</div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ position: 'relative' }}>
                  <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} color="var(--text-muted)" />
                  <input
                    type="text"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="Search thousands of FDA drugs..."
                    style={{ width: '100%', padding: '12px 12px 12px 38px', borderRadius: '12px', border: '1px solid var(--border)', background: 'var(--surface-2)', fontSize: '14px', outline: 'none' }}
                  />
                </div>
                <div style={{ height: '200px', overflowY: 'auto', border: '1px solid var(--border)', borderRadius: '12px', background: '#FFF' }} className="custom-scrollbar">
                  {filteredDrugs.map(d => (
                    <button
                      key={d}
                      onClick={() => setSelected(s => [...s, d])}
                      style={{ width: '100%', textAlign: 'left', padding: '10px 16px', border: 'none', background: 'none', borderBottom: '1px solid var(--surface-3)', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                      className="drug-search-item"
                    >
                      <span style={{ fontSize: '13px', fontWeight: 500 }}>{d}</span>
                      <Plus size={14} color="var(--blue-500)" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Current Pills */}
            <AnimatePresence>
              {drugList.length > 0 && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ marginTop: '20px', display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {drugList.map(d => (
                    <motion.span
                      key={d}
                      layout
                      initial={{ scale: 0.8 }}
                      animate={{ scale: 1 }}
                      style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 12px', background: 'var(--navy-800)', color: '#FFF', borderRadius: '10px', fontSize: '12px', fontWeight: 600 }}
                    >
                      {d}
                      {mode === 'select' && (
                        <button onClick={() => setSelected(s => s.filter(x => x !== d))} style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.5)', cursor: 'pointer', padding: 0 }}>&times;</button>
                      )}
                    </motion.span>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>

            {error && (
              <div style={{ marginTop: '20px', padding: '12px 16px', background: 'var(--red-100)', color: 'var(--red-700)', borderRadius: '10px', fontSize: '13px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <AlertTriangle size={16} />
                {error}
              </div>
            )}

            <button
              onClick={handleAnalyze}
              disabled={loading || drugList.length < 2}
              style={{
                width: '100%', marginTop: '32px', padding: '16px', borderRadius: '16px', border: 'none', background: 'var(--navy-900)', color: '#FFF', fontWeight: 700, fontSize: '15px', cursor: (loading || drugList.length < 2) ? 'not-allowed' : 'pointer', opacity: (loading || drugList.length < 2) ? 0.6 : 1, transition: 'all 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px'
              }}
            >
              {loading ? (
                <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: 'linear' }} style={{ width: 20, height: 20, border: '3px solid rgba(255,255,255,0.2)', borderTopColor: '#FFF', borderRadius: '50%' }} />
              ) : (
                <>Run Interaction Scan <Activity size={18} /></>
              )}
            </button>
          </div>

          {/* Guide Card */}
          <div className="card-premium" style={{ padding: '24px', background: 'var(--surface-2)' }}>
            <h4 style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '16px' }}>Safety Protocol</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                <div style={{ width: 24, height: 24, borderRadius: '6px', background: 'var(--red-500)', flexShrink: 0 }} />
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 700 }}>Major Risk</div>
                  <div style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>Significant clinical threat. Avoid combination.</div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                <div style={{ width: 24, height: 24, borderRadius: '6px', background: 'var(--amber-500)', flexShrink: 0 }} />
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 700 }}>Moderate Risk</div>
                  <div><span style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>Monitor closely for side effects or diminished efficacy.</span></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Results */}
        <div style={{ minHeight: '400px' }}>
          <AnimatePresence mode="wait">
            {loading ? (
              <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <CardSkeleton />
                <div style={{ marginTop: '24px' }}>
                  <CardSkeleton />
                </div>
              </motion.div>
            ) : result ? (
              <motion.div key="results" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                {/* Summary Banner */}
                <div style={{
                  padding: '24px', borderRadius: '24px',
                  background: result.overall_risk === 'MAJOR' ? 'var(--red-500)' : result.overall_risk === 'MODERATE' ? 'var(--amber-500)' : 'var(--green-500)',
                  color: '#FFF', boxShadow: '0 12px 30px rgba(0,0,0,0.1)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                    <ShieldAlert size={28} />
                    <h2 style={{ color: '#FFF', fontSize: '20px' }}>{result.overall_risk} Risk Level Detected</h2>
                  </div>
                  <p style={{ fontSize: '14px', opacity: 0.9 }}>
                    System found {result.interactions?.length || 0} potential interaction(s) across {result.known_drugs?.length || 0} verified drugs.
                  </p>
                </div>

                {/* Interaction Cards */}
                {result.interactions?.length > 0 ? result.interactions.map((ix, i) => {
                  const s = SEV_MAP[ix.severity?.toLowerCase()] || SEV_MAP.moderate
                  const Icon = s.icon
                  return (
                    <motion.div key={i} className="card-premium" style={{ padding: '24px', borderLeft: `6px solid ${s.color}` }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <div style={{ padding: '8px', background: s.bg, borderRadius: '10px' }}>
                            <Icon size={20} color={s.color} />
                          </div>
                          <span style={{ fontSize: '16px', fontWeight: 700, color: 'var(--navy-900)' }}>
                            {ix.drug1} + {ix.drug2}
                          </span>
                        </div>
                        <span style={{ fontSize: '10px', fontWeight: 800, padding: '4px 10px', background: s.bg, color: s.color, borderRadius: '6px', textTransform: 'uppercase' }}>{ix.severity}</span>
                      </div>

                      <p style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: '20px' }}>{ix.description}</p>

                      <div style={{ padding: '16px', background: 'var(--surface-2)', borderRadius: '12px', display: 'flex', gap: '12px', alignItems: 'center' }}>
                        <CheckCircle2 size={16} color="var(--blue-600)" />
                        <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--navy-800)' }}>Protocol: {s.recommendation}</span>
                      </div>
                    </motion.div>
                  )
                }) : (
                  <div className="card-premium" style={{ padding: '48px', textAlign: 'center', background: 'var(--green-50)', border: '2px dashed var(--green-200)' }}>
                    <div style={{ width: 64, height: 64, background: '#FFF', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
                      <CheckCircle2 size={32} color="var(--green-500)" />
                    </div>
                    <h3 style={{ fontSize: '18px', color: 'var(--green-700)' }}>No Interactions Detected</h3>
                    <p style={{ fontSize: '14px', color: 'var(--green-600)', marginTop: '8px' }}>Based on the FDA-validated database, no known risks were found for this combination.</p>
                  </div>
                )}

                {/* AI Commentary */}
                {result.llm_summary && (
                  <div className="card-premium" style={{ padding: '32px', background: 'var(--navy-900)', color: '#FFF' }}>
                    <h4 style={{ fontSize: '12px', fontWeight: 800, color: 'var(--blue-400)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <FileText size={14} /> AI Clinical Summary
                    </h4>
                    <p style={{ fontSize: '15px', lineHeight: 1.7, color: 'rgba(255,255,255,0.85)' }}>{result.llm_summary}</p>
                  </div>
                )}
              </motion.div>
            ) : (
              <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ padding: '80px 40px', textAlign: 'center', color: 'var(--text-muted)' }}>
                <Activity size={48} style={{ margin: '0 auto 24px', opacity: 0.2 }} />
                <h3 style={{ fontSize: '18px', color: 'var(--text-secondary)' }}>Ready for Scanning</h3>
                <p style={{ fontSize: '14px', marginTop: '8px' }}>Add medications in the left panel to begin interaction analysis.</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  )
}
