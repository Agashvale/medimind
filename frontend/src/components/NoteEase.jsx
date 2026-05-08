import { useState } from 'react'
import { FileText, Download } from 'lucide-react'
import { postNoteEase, getSampleNote } from '../api'

const TEMPLATES = [
  { id: 'general',    label: 'General'    },
  { id: 'cardiology', label: 'Cardiology' },
  { id: 'psychiatry', label: 'Psychiatry' },
  { id: 'emergency',  label: 'Emergency'  },
  { id: 'pediatrics', label: 'Pediatrics' },
  { id: 'discharge',  label: 'Discharge'  },
]

function MarkdownBody({ text }) {
  const html = text
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/^#{1,3} (.+)/gm, (_, h) => `<strong style="display:block;margin:10px 0 4px;font-size:13px;letter-spacing:0.04em;color:var(--text-primary)">${h}</strong>`)
    .replace(/^- (.+)/gm, '<li>$1</li>')
    .replace(/^(\d+)\. (.+)/gm, '<li>$2</li>')
    .replace(/(<li>.*?<\/li>\n?)+/gs, m => `<ul style="padding-left:16px;margin:6px 0">${m}</ul>`)
    .replace(/\n\n/g, '</p><p>')
    .replace(/\n/g, '<br/>')
  return (
    <div
      style={{ fontSize: '14px', lineHeight: 1.75, color: 'var(--text-secondary)' }}
      dangerouslySetInnerHTML={{ __html: `<p>${html}</p>` }}
    />
  )
}

function GhostBtn({ children, onClick, Icon }) {
  const [hov, setHov] = useState(false)
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: '6px',
        padding: '7px 14px',
        background: hov ? 'var(--surface-3)' : 'transparent',
        border: '1px solid var(--border)',
        borderRadius: 'var(--r-sm)',
        fontSize: '12px', fontWeight: 500,
        color: hov ? 'var(--text-primary)' : 'var(--text-secondary)',
        cursor: 'pointer', fontFamily: 'var(--font-sans)',
        transition: 'all 0.15s',
      }}
    >
      {Icon && <Icon size={13} />}
      {children}
    </button>
  )
}

export default function NoteEase() {
  const [noteText, setNoteText]   = useState('')
  const [template, setTemplate]   = useState('general')
  const [result, setResult]       = useState(null)
  const [loading, setLoading]     = useState(false)
  const [error, setError]         = useState('')
  const [focused, setFocused]     = useState(false)

  const handleLoadSample = async () => {
    try {
      const data = await getSampleNote(template)
      setNoteText(data.sample ?? '')
      setResult(null); setError('')
    } catch { setError('Could not load sample note.') }
  }

  const handleClear = () => { setNoteText(''); setResult(null); setError('') }

  const handleGenerate = async () => {
    setError('')
    if (!noteText.trim()) { setError('Paste a clinical note or click Load Sample first.'); return }
    setLoading(true)
    try {
      const data = await postNoteEase(noteText, template)
      setResult(data)
    } catch (e) {
      setError(e.response?.data?.detail ?? 'Summarization failed. Please try again.')
    } finally { setLoading(false) }
  }

  const downloadTxt = (content, filename) => {
    const blob = new Blob([content], { type: 'text/plain' })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a')
    a.href = url; a.download = filename; a.click()
    URL.revokeObjectURL(url)
  }

  const engineLabel = { ollama: 'Ollama (local)', groq: 'Groq AI', 'rule-based': 'Offline extraction' }[result?.engine] ?? ''

  return (
    <div style={{ flex: 1, overflowY: 'auto', padding: '24px 28px' }}>
      {/* Page title */}
      <div style={{ marginBottom: '24px' }}>
        <div className="label" style={{ marginBottom: '6px' }}>Module 03</div>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: '24px', fontWeight: 700, color: 'var(--text-primary)' }}>NoteEase</div>
        <div style={{ fontSize: '14px', color: 'var(--text-secondary)', marginTop: '4px' }}>
          Clinical note translation &mdash; structured summaries for clinicians and plain-language reports for patients
        </div>
      </div>

      {/* Input card */}
      <div style={{
        background: 'var(--surface)', borderRadius: 'var(--r-lg)',
        border: '1px solid var(--border)', boxShadow: 'var(--shadow-md)',
        padding: '24px', marginBottom: '20px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '32px', height: '32px', borderRadius: 'var(--r-sm)', background: 'var(--surface-2)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <FileText size={16} color="var(--navy-700)" />
            </div>
            <div>
              <div className="label">Clinical Note Input</div>
              <div style={{ fontSize: '12px', color: 'var(--text-tertiary)', marginTop: '2px' }}>Paste a clinical note or load the STEMI sample</div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <GhostBtn onClick={handleLoadSample}>Load Sample</GhostBtn>
            <GhostBtn onClick={handleClear}>Clear</GhostBtn>
          </div>
        </div>

        {/* Specialty selector */}
        <div style={{ marginBottom: '14px' }}>
          <div className="label" style={{ marginBottom: '8px' }}>Specialty Template</div>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {TEMPLATES.map(t => (
              <button
                key={t.id}
                onClick={() => setTemplate(t.id)}
                style={{
                  padding: '5px 12px',
                  background: template === t.id ? 'var(--navy-800)' : 'var(--surface-2)',
                  color: template === t.id ? '#fff' : 'var(--text-secondary)',
                  border: `1px solid ${template === t.id ? 'var(--navy-700)' : 'var(--border)'}`,
                  borderRadius: 'var(--r-full)',
                  fontSize: '12px', fontWeight: 500,
                  fontFamily: 'var(--font-sans)',
                  cursor: 'pointer',
                  transition: 'all 0.15s',
                }}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <textarea
          value={noteText}
          onChange={e => setNoteText(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          rows={9}
          placeholder="Paste a clinical note here, or click Load Sample for a STEMI example...

e.g. Patient: 58 y/o male, chest pain 8/10, BP 158/94, ST elevation V1-V4 on ECG..."
          style={{
            width: '100%', padding: '14px 16px', resize: 'vertical',
            border: `1px solid ${focused ? 'var(--blue-400)' : 'var(--border)'}`,
            borderRadius: 'var(--r-md)',
            background: 'var(--surface-2)',
            fontSize: '13px', fontFamily: 'var(--font-mono)',
            color: 'var(--text-primary)', outline: 'none',
            lineHeight: 1.7, minHeight: '180px',
            transition: 'border-color 0.15s',
            boxShadow: focused ? '0 0 0 3px rgba(33,150,243,0.10)' : 'none',
          }}
        />

        {error && (
          <div style={{ marginTop: '12px', padding: '10px 14px', background: 'var(--amber-100)', border: '1px solid #F59E0B', borderRadius: 'var(--r-sm)', fontSize: '13px', color: 'var(--amber-700)' }}>
            {error}
          </div>
        )}

        <button
          onClick={handleGenerate}
          disabled={loading || !noteText.trim()}
          style={{
            width: '100%', marginTop: '14px', padding: '12px',
            background: loading || !noteText.trim() ? 'var(--navy-400)' : 'var(--navy-800)',
            color: '#fff', border: 'none', borderRadius: 'var(--r-md)',
            fontSize: '14px', fontWeight: 500, fontFamily: 'var(--font-sans)',
            cursor: loading || !noteText.trim() ? 'not-allowed' : 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
            transition: 'background 0.15s',
          }}
        >
          {loading ? (
            <>
              <div style={{ width: '14px', height: '14px', border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
              Generating summaries...
            </>
          ) : (
            <>
              <FileText size={14} />
              Generate Summaries
            </>
          )}
        </button>
      </div>

      {/* Results */}
      {result && (
        <div className="animate-fade-up">
          {engineLabel && (
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginBottom: '14px' }}>
              Generated by: {engineLabel}
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
            {/* Doctor card */}
            <div style={{ borderRadius: 'var(--r-lg)', overflow: 'hidden', boxShadow: 'var(--shadow-md)', border: '1px solid var(--border)' }}>
              <div style={{ background: 'var(--navy-800)', padding: '16px 20px' }}>
                <div style={{ fontSize: '10px', fontWeight: 600, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.35)', marginBottom: '4px' }}>
                  For Clinicians
                </div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '16px', fontWeight: 700, color: '#FFFFFF' }}>
                  Clinical Summary
                </div>
              </div>
              <div style={{ background: 'var(--surface)', padding: '20px', minHeight: '280px' }}>
                <MarkdownBody text={result.doctor} />
              </div>
              <div style={{ background: 'var(--surface-2)', padding: '12px 20px', borderTop: '1px solid var(--border)' }}>
                <GhostBtn Icon={Download} onClick={() => downloadTxt(result.doctor, `clinical_summary_${Date.now()}.txt`)}>
                  Download Clinical Summary
                </GhostBtn>
              </div>
            </div>

            {/* Patient card */}
            <div style={{ borderRadius: 'var(--r-lg)', overflow: 'hidden', boxShadow: 'var(--shadow-md)', border: '1px solid var(--border)' }}>
              <div style={{ background: 'var(--green-500)', padding: '16px 20px' }}>
                <div style={{ fontSize: '10px', fontWeight: 600, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.45)', marginBottom: '4px' }}>
                  For Patients
                </div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '16px', fontWeight: 700, color: '#FFFFFF' }}>
                  Your Health Summary
                </div>
              </div>
              <div style={{ background: 'var(--surface)', padding: '20px', minHeight: '280px' }}>
                <MarkdownBody text={result.patient} />
              </div>
              <div style={{ background: 'var(--surface-2)', padding: '12px 20px', borderTop: '1px solid var(--border)' }}>
                <GhostBtn Icon={Download} onClick={() => downloadTxt(result.patient, `patient_summary_${Date.now()}.txt`)}>
                  Download Patient Summary
                </GhostBtn>
              </div>
            </div>
          </div>

          {result.readability_label && (
            <div style={{ marginTop: '16px', display: 'flex', justifyContent: 'flex-end' }}>
               <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                 Readability: <strong>{result.readability_label}</strong> (Score: {result.readability_score})
               </span>
            </div>
          )}

          <div style={{ marginTop: '16px', padding: '12px 16px', background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 'var(--r-md)', fontSize: '12px', color: 'var(--text-muted)', lineHeight: 1.7 }}>
            These AI-generated summaries are for informational purposes only and do not constitute medical advice.
            Always review with your healthcare provider before making clinical or personal health decisions.
          </div>
        </div>
      )}
    </div>
  )
}
