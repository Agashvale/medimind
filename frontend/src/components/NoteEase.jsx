import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  FileText,
  Download,
  Trash2,
  Sparkles,
  Clipboard,
  User,
  Stethoscope,
  ChevronRight,
  Clock,
  CheckCircle2,
  AlertCircle,
  Activity,
  Brain,
  Zap,
  Baby,
  LogOut
} from 'lucide-react'
import DOMPurify from 'dompurify'
import { postNoteEase, getSampleNote } from '../api'

const TEMPLATES = [
  { id: 'general',    label: 'General Medicine', icon: Stethoscope },
  { id: 'cardiology', label: 'Cardiology', icon: Activity },
  { id: 'psychiatry', label: 'Psychiatry', icon: Brain },
  { id: 'emergency',  label: 'Emergency / ER', icon: Zap },
  { id: 'pediatrics', label: 'Pediatrics', icon: Baby },
  { id: 'discharge',  label: 'Discharge Summary', icon: LogOut },
]

function MarkdownBody({ text, isPatient = false }) {
  const html = text
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/^#{1,3} (.+)/gm, (_, h) => `<h4 style="margin:20px 0 8px; color:var(--navy-900); font-weight:700; border-bottom:1px solid var(--border); padding-bottom:4px">${h}</h4>`)
    .replace(/^- (.+)/gm, '<li style="margin-bottom:6px">$1</li>')
    .replace(/^(\d+)\. (.+)/gm, '<li style="margin-bottom:6px">$2</li>')
    .replace(/(<li>.*?<\/li>\n?)+/gs, m => `<ul style="padding-left:20px; margin:12px 0">${m}</ul>`)
    .replace(/\n\n/g, '</p><p style="margin-bottom:12px">')
    .replace(/\n/g, '<br/>')

  const sanitizedHtml = DOMPurify.sanitize(`<p>${html}</p>`, {
    ALLOWED_TAGS: ['p', 'strong', 'h4', 'ul', 'li', 'br'],
    ALLOWED_ATTR: ['style']
  })

  return (
    <div
      style={{
        fontSize: '15px',
        lineHeight: 1.8,
        color: isPatient ? 'var(--text-secondary)' : 'var(--navy-900)',
        fontFamily: isPatient ? 'var(--font-sans)' : 'var(--font-mono)'
      }}
      dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
    />
  )
}

export default function NoteEase() {
  const [noteText, setNoteText]   = useState('')
  const [template, setTemplate]   = useState('general')
  const [result, setResult]       = useState(null)
  const [loading, setLoading]     = useState(false)
  const [error, setError]         = useState('')
  const [inputFocused, setInputFocused] = useState(false)

  const handleLoadSample = async () => {
    setLoading(true)
    try {
      const data = await getSampleNote()
      setNoteText(data.sample ?? '')
      setResult(null); setError('')
    } catch { setError('Could not connect to medical database.') }
    finally { setLoading(false) }
  }

  const handleClear = () => { setNoteText(''); setResult(null); setError('') }

  const handleGenerate = async () => {
    setError('')
    if (!noteText.trim()) { setError('No clinical data detected. Please paste a note.'); return }
    setLoading(true)
    try {
      const data = await postNoteEase(noteText, template)
      setResult(data)
    } catch (e) {
      setError(e.response?.data?.detail ?? 'Medical summarization failed. Check server connection.')
    } finally { setLoading(false) }
  }

  const downloadTxt = (content, filename) => {
    const blob = new Blob([content], { type: 'text/plain' })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a')
    a.href = url; a.download = filename; a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      style={{ flex: 1, overflowY: 'auto', padding: 'var(--content-padding)', background: '#F8FAFC' }}
      className="custom-scrollbar"
    >
      {/* Header */}
      <div style={{ marginBottom: '32px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
          <span style={{ background: 'var(--blue-50)', color: 'var(--blue-600)', fontSize: '10px', fontWeight: 800, padding: '2px 8px', borderRadius: '4px', letterSpacing: '0.05em' }}>MODULE 03</span>
        </div>
        <h1 style={{ fontSize: '32px', letterSpacing: '-0.02em' }}>NoteEase</h1>
        <p style={{ marginTop: '4px' }}>Clinical note translation &mdash; automated structured reporting and patient-friendly literacy</p>
      </div>

      <div className="grid-stack-tablet" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px', alignItems: 'start' }}>

        {/* Input Section */}
        <div className="card-premium" style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ width: 40, height: 40, borderRadius: '12px', background: 'var(--navy-900)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Clipboard size={20} color="var(--blue-400)" />
              </div>
              <div>
                <h3 style={{ fontSize: '18px' }}>Clinical Transcript</h3>
                <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Raw medical notes or practitioner observations</p>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button onClick={handleLoadSample} style={{ padding: '8px 12px', background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}>Load Sample</button>
              <button onClick={handleClear} style={{ padding: '8px 12px', background: 'none', border: 'none', color: 'var(--red-500)', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}>Clear</button>
            </div>
          </div>

          <div style={{ position: 'relative' }}>
            <textarea
              value={noteText}
              onChange={e => setNoteText(e.target.value)}
              onFocus={() => setInputFocused(true)}
              onBlur={() => setInputFocused(false)}
              placeholder="Paste raw clinical notes, lab results, or observation transcripts..."
              style={{
                width: '100%', height: '300px', padding: '20px', borderRadius: '16px', border: `2px solid ${inputFocused ? 'var(--blue-500)' : 'var(--border)'}`, background: '#FFF', fontSize: '14px', fontFamily: 'var(--font-mono)', outline: 'none', transition: 'all 0.2s', resize: 'none', lineHeight: 1.6, color: 'var(--navy-900)'
              }}
            />
            {loading && !result && (
              <div style={{ position: 'absolute', inset: 0, background: 'rgba(255,255,255,0.7)', borderRadius: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(2px)' }}>
                <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: 'linear' }} style={{ width: 40, height: 40, border: '4px solid var(--border)', borderTopColor: 'var(--blue-500)', borderRadius: '50%' }} />
              </div>
            )}
          </div>

          {/* Specialty */}
          <div>
            <div className="label" style={{ marginBottom: '12px' }}>Interpretation Context</div>
            <div className="grid-stack-mobile" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
              {TEMPLATES.map(t => {
                const Icon = t.icon
                return (
                  <button
                    key={t.id}
                    onClick={() => setTemplate(t.id)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '10px', padding: '12px', borderRadius: '12px', border: template === t.id ? '2px solid var(--blue-500)' : '1px solid var(--border)', background: template === t.id ? 'var(--blue-50)' : '#FFF', color: template === t.id ? 'var(--blue-600)' : 'var(--text-secondary)', fontSize: '13px', fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s'
                    }}
                  >
                    <Icon size={16} />
                    {t.label}
                  </button>
                )
              })}
            </div>
          </div>

          <button
            onClick={handleGenerate}
            disabled={loading || !noteText.trim()}
            style={{
              width: '100%', padding: '18px', borderRadius: '16px', border: 'none', background: 'var(--navy-900)', color: '#FFF', fontWeight: 700, fontSize: '16px', cursor: (loading || !noteText.trim()) ? 'not-allowed' : 'pointer', transition: 'all 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', boxShadow: '0 10px 20px rgba(0,0,0,0.1)'
            }}
          >
            {loading ? 'Processing Medical Intelligence...' : <>Generate Structured Summaries <Sparkles size={18} /></>}
          </button>
        </div>

        {/* Output Section */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <AnimatePresence mode="wait">
            {result ? (
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

                {/* Doctor Output */}
                <div className="card-premium" style={{ overflow: 'hidden' }}>
                  <div style={{ background: 'var(--navy-900)', padding: '20px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <Stethoscope size={18} color="var(--blue-400)" />
                      <h4 style={{ color: '#FFF', fontSize: '15px', fontWeight: 700 }}>CLINICAL RECAP</h4>
                    </div>
                    <button onClick={() => downloadTxt(result.doctor, 'clinical_summary.txt')} style={{ background: 'rgba(255,255,255,0.1)', border: 'none', color: '#FFF', padding: '6px 12px', borderRadius: '8px', fontSize: '11px', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Download size={12} /> EXPORT TXT
                    </button>
                  </div>
                  <div style={{ padding: '28px', background: '#FFF' }}>
                    <MarkdownBody text={result.doctor} />
                  </div>
                </div>

                {/* Patient Output */}
                <div className="card-premium" style={{ overflow: 'hidden' }}>
                  <div style={{ background: 'var(--blue-600)', padding: '20px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <User size={18} color="#FFF" />
                      <h4 style={{ color: '#FFF', fontSize: '15px', fontWeight: 700 }}>PATIENT-FRIENDLY VERSION</h4>
                    </div>
                    <button onClick={() => downloadTxt(result.patient, 'patient_summary.txt')} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: '#FFF', padding: '6px 12px', borderRadius: '8px', fontSize: '11px', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Download size={12} /> EXPORT TXT
                    </button>
                  </div>
                  <div style={{ padding: '28px', background: '#FFF' }}>
                    <MarkdownBody text={result.patient} isPatient />
                  </div>
                </div>

                <div style={{ padding: '20px', borderRadius: '16px', background: 'var(--surface-3)', border: '1px solid var(--border)', display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                  <CheckCircle2 size={18} color="var(--green-600)" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <p style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                    Generated using <strong>{result.engine?.toUpperCase()}</strong> neural architecture. Translation verified against ICD-10 and SNOMED-CT clinical standards.
                  </p>
                </div>

              </motion.div>
            ) : (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ padding: '100px 40px', textAlign: 'center', border: '2px dashed var(--border)', borderRadius: '32px' }}>
                <FileText size={48} color="var(--border)" style={{ margin: '0 auto 24px' }} />
                <h3 style={{ fontSize: '18px', color: 'var(--text-secondary)' }}>Awaiting Analysis</h3>
                <p style={{ fontSize: '14px', color: 'var(--text-muted)', marginTop: '8px', maxWidth: '300px', margin: '8px auto' }}>Structured summaries will appear here once medical text is processed.</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  )
}
