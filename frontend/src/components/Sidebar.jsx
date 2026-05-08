import { useState, useEffect } from 'react'
import { getDigitalTwin } from '../api'

const MOOD_COLORS = {
  GOOD:      '#22C55E', NORMAL:    '#22C55E',
  OKAY:      '#F59E0B', CONCERN:   '#F59E0B',
  DISTRESSED:'#F97316', CRISIS:    '#EF4444',
}

const MODULES = [
  { id: 'twin',      label: 'Digital Twin',   sub: 'Health Intelligence' },
  { id: 'mindcheck', label: 'MindCheck',      sub: 'Mental Health'       },
  { id: 'medsafe',   label: 'MedSafe',        sub: 'Drug Safety'         },
  { id: 'noteease',  label: 'NoteEase',       sub: 'Clinical Notes'      },
  { id: 'privacy',   label: 'Privacy Center', sub: 'Data & Consent'      },
]

const SCORE_COLOR = (s) =>
  s >= 80 ? '#22C55E' : s >= 60 ? '#3B82F6' : s >= 40 ? '#F59E0B' : '#EF4444'

export default function Sidebar({ status, activeTab, onTabChange }) {
  const [twinScore, setTwinScore] = useState(null)
  const [twinUpdated, setTwinUpdated] = useState(null)

  useEffect(() => {
    const load = () =>
      getDigitalTwin()
        .then(d => {
          setTwinScore(d.snapshot?.overall_health_score ?? null)
          setTwinUpdated(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))
        })
        .catch(() => {})
    load()
    const timer = setInterval(load, 5 * 60 * 1000)
    return () => clearInterval(timer)
  }, [])

  const connected    = status?.connected ?? false
  const engineKey    = status?.engine_key ?? 'rule-based'
  const engineMode   = engineKey === 'groq' ? 'Groq API Active'
                     : engineKey === 'ollama' ? 'Ollama Active'
                     : 'Offline Mode'
  const todayMood    = status?.today_mood
  const streak       = status?.streak ?? 0
  const tip          = status?.wellness_tip ?? ''
  const moodColor    = todayMood ? (MOOD_COLORS[todayMood.mood_level] ?? '#9AA5B4') : null
  const statusDotColor = connected ? '#22C55E' : '#F59E0B'

  return (
    <nav style={{
      width: '208px', flexShrink: 0,
      background: 'var(--navy-900)',
      display: 'flex', flexDirection: 'column',
      height: '100vh', overflowY: 'auto',
      borderRight: '1px solid rgba(255,255,255,0.05)',
    }}>
      {/* Logo */}
      <div style={{ padding: '24px 20px 20px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: '17px', fontWeight: 700, color: '#FFFFFF', letterSpacing: '-0.3px' }}>
          MediMind
        </div>
        <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.3)', marginTop: '2px', fontFamily: 'var(--font-mono)', letterSpacing: '0.08em' }}>
          DIGITAL TWIN
        </div>
      </div>

      {/* System status */}
      <div style={{ padding: '14px 20px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <div className="label" style={{ color: 'rgba(255,255,255,0.2)', marginBottom: '8px' }}>System</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{
            width: '6px', height: '6px', borderRadius: '50%',
            background: statusDotColor,
            boxShadow: connected ? '0 0 6px rgba(34,197,94,0.6)' : '0 0 6px rgba(245,158,11,0.6)',
            animation: 'pulse 2s infinite',
          }} />
          <span style={{ fontSize: '12px', fontWeight: 500, color: 'rgba(255,255,255,0.7)' }}>
            {engineMode}
          </span>
        </div>
      </div>

      {/* Digital Twin live score */}
      {twinScore !== null && (
        <div style={{ padding: '14px 20px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          <div className="label" style={{ color: 'rgba(255,255,255,0.2)', marginBottom: '8px' }}>Health Score</div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '30px', fontWeight: 700, color: SCORE_COLOR(twinScore), lineHeight: 1 }}>
              {twinScore}
            </div>
            <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.3)' }}>/ 100</div>
          </div>
          {twinUpdated && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginTop: '4px' }}>
              <div style={{ width: '5px', height: '5px', borderRadius: '50%', background: '#22C55E', animation: 'pulse 2s infinite' }} />
              <span style={{ fontSize: '10px', color: 'rgba(255,255,255,0.25)', fontFamily: 'var(--font-mono)' }}>
                Live · {twinUpdated}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Today's wellness */}
      <div style={{ padding: '14px 20px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <div className="label" style={{ color: 'rgba(255,255,255,0.2)', marginBottom: '10px' }}>Today&apos;s Mood</div>
        {todayMood ? (
          <>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '30px', fontWeight: 700, color: moodColor, lineHeight: 1 }}>
              {todayMood.mood_score}
            </div>
            <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.3)', marginTop: '2px' }}>out of 10</div>
            <div style={{ fontSize: '11px', fontWeight: 600, color: moodColor, marginTop: '5px' }}>
              {todayMood.mood_level}
            </div>
            {streak > 0 && (
              <div style={{ fontSize: '10px', color: '#F59E0B', fontWeight: 500, marginTop: '6px' }}>
                {streak}-day streak
              </div>
            )}
          </>
        ) : (
          <div style={{ fontSize: '12px', color: 'rgba(255,255,255,0.25)' }}>No check-in yet</div>
        )}
      </div>

      {/* Navigation */}
      <div style={{ padding: '12px 0', flex: 1 }}>
        <div className="label" style={{ padding: '0 20px', color: 'rgba(255,255,255,0.2)', marginBottom: '4px' }}>
          Modules
        </div>
        {MODULES.map(item => {
          const isActive = activeTab === item.id
          const isTwin   = item.id === 'twin'
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              style={{
                display: 'block', width: '100%', textAlign: 'left',
                padding: '10px 20px',
                background: isActive ? 'rgba(33,150,243,0.12)' : 'transparent',
                border: 'none',
                borderLeft: isActive ? '2px solid var(--blue-400)' : '2px solid transparent',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                <div style={{ fontSize: '13px', fontWeight: 500, color: isActive ? '#FFFFFF' : 'rgba(255,255,255,0.5)', transition: 'color 0.15s' }}>
                  {item.label}
                </div>
                {isTwin && (
                  <div style={{ width: '5px', height: '5px', borderRadius: '50%', background: '#22C55E', animation: 'pulse 2s infinite', flexShrink: 0 }} />
                )}
              </div>
              <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.25)', marginTop: '1px' }}>
                {isTwin && twinScore !== null
                  ? `Score ${twinScore}/100`
                  : item.sub}
              </div>
            </button>
          )
        })}
      </div>

      {/* Clinical tip */}
      {tip && (
        <div style={{ padding: '14px 20px', borderTop: '1px solid rgba(255,255,255,0.06)', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          <div className="label" style={{ color: 'rgba(255,255,255,0.2)', marginBottom: '6px' }}>Clinical Tip</div>
          <div style={{ fontSize: '11px', lineHeight: 1.7, color: 'rgba(255,255,255,0.35)', fontStyle: 'italic' }}>
            &ldquo;{tip}&rdquo;
          </div>
        </div>
      )}

      {/* Emergency */}
      <div style={{ padding: '14px 20px' }}>
        <div className="label" style={{ color: 'rgba(185,28,28,0.7)', marginBottom: '8px' }}>
          Emergency &mdash; Korea
        </div>
        {[
          { label: 'Crisis Line', number: '1393',      note: '24/7' },
          { label: 'Counseling',  number: '1577-0199', note: null   },
          { label: 'Emergency',   number: '119',       note: null   },
        ].map(e => (
          <div key={e.number} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '5px' }}>
            <span style={{ fontSize: '10px', color: 'rgba(255,255,255,0.25)' }}>{e.label}</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', fontWeight: 500, color: 'rgba(252,165,165,0.8)' }}>
              {e.number}
              {e.note && <span style={{ fontSize: '9px', color: 'rgba(252,165,165,0.4)', marginLeft: '4px' }}>{e.note}</span>}
            </span>
          </div>
        ))}
      </div>
    </nav>
  )
}
