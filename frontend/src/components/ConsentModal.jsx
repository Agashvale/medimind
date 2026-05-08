import { useState } from 'react'
import { recordConsent } from '../api'

export default function ConsentModal({ onAccept }) {
  const [checked, setChecked] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleAccept = async () => {
    if (!checked) return
    setLoading(true)
    try {
      await recordConsent('1.0')
    } catch {}
    localStorage.setItem('hasConsented', 'true')
    setLoading(false)
    onAccept()
  }

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 9999,
      background: 'rgba(6,13,24,0.85)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '20px',
    }}>
      <div style={{
        background: 'var(--surface)',
        borderRadius: 'var(--r-lg)',
        border: '1px solid var(--border)',
        boxShadow: '0 24px 64px rgba(6,13,24,0.5)',
        maxWidth: '520px', width: '100%',
        overflow: 'hidden',
      }}>
        {/* Header */}
        <div style={{ background: 'var(--navy-800)', padding: '28px 32px 24px' }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '22px', fontWeight: 700, color: '#FFFFFF', marginBottom: '6px' }}>
            Welcome to MediMind
          </div>
          <div style={{ fontSize: '13px', color: 'rgba(255,255,255,0.45)', lineHeight: 1.6 }}>
            Before we begin, please review how your information is used.
          </div>
        </div>

        {/* Body */}
        <div style={{ padding: '28px 32px' }}>
          <div style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.75, marginBottom: '20px' }}>
            MediMind is an educational AI wellness tool. By continuing you acknowledge:
          </div>

          {[
            'Conversations and mood data are stored locally on your device only.',
            'No personal data is transmitted to or stored on external servers.',
            'MediMind is not a substitute for professional medical or psychiatric care.',
            'In a crisis, please contact a qualified healthcare provider immediately.',
            'You can export or permanently delete all your data at any time from the Privacy tab.',
          ].map((item, i) => (
            <div key={i} style={{ display: 'flex', gap: '12px', marginBottom: '12px', alignItems: 'flex-start' }}>
              <div style={{
                width: '18px', height: '18px', borderRadius: '50%',
                background: 'rgba(34,197,94,0.12)', border: '1px solid rgba(34,197,94,0.3)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0, marginTop: '1px',
              }}>
                <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#22C55E' }} />
              </div>
              <span style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.65 }}>{item}</span>
            </div>
          ))}

          {/* Consent checkbox */}
          <label style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', cursor: 'pointer', marginTop: '24px', padding: '16px', background: 'var(--surface-2)', borderRadius: 'var(--r-md)', border: `1px solid ${checked ? 'rgba(34,197,94,0.3)' : 'var(--border)'}`, transition: 'border-color 0.15s' }}>
            <input
              type="checkbox"
              checked={checked}
              onChange={e => setChecked(e.target.checked)}
              style={{ marginTop: '2px', accentColor: '#22C55E', width: '16px', height: '16px', flexShrink: 0 }}
            />
            <span style={{ fontSize: '13px', color: 'var(--text-primary)', lineHeight: 1.6, fontWeight: 500 }}>
              I understand that MediMind is an educational AI tool, not a medical service, and I accept the above privacy terms.
            </span>
          </label>
        </div>

        {/* Footer */}
        <div style={{ padding: '0 32px 28px', display: 'flex', gap: '12px' }}>
          <button
            onClick={handleAccept}
            disabled={!checked || loading}
            style={{
              flex: 1, padding: '13px',
              background: !checked || loading ? 'var(--navy-400)' : 'var(--navy-800)',
              color: '#fff', border: 'none',
              borderRadius: 'var(--r-md)',
              fontSize: '14px', fontWeight: 600,
              fontFamily: 'var(--font-sans)',
              cursor: !checked || loading ? 'not-allowed' : 'pointer',
              transition: 'background 0.15s',
            }}
          >
            {loading ? 'Setting up...' : 'Begin Session'}
          </button>
        </div>
      </div>
    </div>
  )
}
