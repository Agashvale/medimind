import { useState, useEffect } from 'react'
import './index.css'
import Sidebar       from './components/Sidebar'
import Header        from './components/Header'
import DigitalTwin   from './components/DigitalTwin/DigitalTwin'
import MindCheck     from './components/MindCheck'
import MedSafe       from './components/MedSafe'
import NoteEase      from './components/NoteEase'
import PrivacyCenter from './components/PrivacyCenter'
import ConsentModal  from './components/ConsentModal'
import { getStatus } from './api'

const TABS = [
  { id: 'twin',      label: 'Digital Twin' },
  { id: 'mindcheck', label: 'MindCheck'    },
  { id: 'medsafe',   label: 'MedSafe'      },
  { id: 'noteease',  label: 'NoteEase'     },
  { id: 'privacy',   label: 'Privacy'      },
]

export default function App() {
  const [tab, setTab]             = useState('twin')
  const [status, setStatus]       = useState(null)
  const [consented, setConsented] = useState(
    localStorage.getItem('hasConsented') === 'true'
  )

  useEffect(() => {
    getStatus()
      .then(setStatus)
      .catch(() => setStatus({ connected: false, engine_label: 'Offline', engine_key: 'rule-based' }))
  }, [])

  if (!consented) {
    return <ConsentModal onAccept={() => setConsented(true)} />
  }

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      <Sidebar status={status} activeTab={tab} onTabChange={setTab} />

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <Header status={status} />

        {/* Disclaimer */}
        <div style={{
          background: '#FFFBEB',
          borderBottom: '1px solid #FDE68A',
          padding: '7px 32px',
          fontSize: '12px',
          color: '#78350F',
          flexShrink: 0,
        }}>
          <strong>Medical Disclaimer:</strong>&nbsp;
          MediMind provides informational support only and does not constitute medical advice,
          diagnosis, or treatment. Always consult a qualified healthcare professional.
        </div>

        {/* Tab bar */}
        <div style={{
          background: 'var(--surface)',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          padding: '0 32px',
          flexShrink: 0,
        }}>
          {TABS.map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              style={{
                fontFamily: 'var(--font-sans)',
                fontSize: '11px', fontWeight: 600,
                letterSpacing: '0.1em', textTransform: 'uppercase',
                padding: '16px 20px',
                background: 'transparent', border: 'none',
                cursor: 'pointer',
                color: tab === t.id ? 'var(--blue-600)' : 'var(--text-muted)',
                borderBottom: tab === t.id ? '2px solid var(--blue-600)' : '2px solid transparent',
                marginBottom: '-1px',
                transition: 'all 0.15s ease',
              }}
            >
              {t.id === 'twin' && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  {t.label}
                  <span style={{ width: '5px', height: '5px', borderRadius: '50%', background: '#22C55E', display: 'inline-block', animation: 'pulse 2s infinite' }} />
                </span>
              )}
              {t.id !== 'twin' && t.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          {tab === 'twin'      && <DigitalTwin />}
          {tab === 'mindcheck' && <MindCheck statusData={status} />}
          {tab === 'medsafe'   && <MedSafe />}
          {tab === 'noteease'  && <NoteEase />}
          {tab === 'privacy'   && <PrivacyCenter />}
        </div>
      </div>
    </div>
  )
}
