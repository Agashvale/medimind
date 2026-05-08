export default function Header({ status }) {
  const engineKey  = status?.engine_key ?? ''
  const connected  = status?.connected ?? false
  const dotColor   = connected ? '#22C55E' : '#F59E0B'
  const badgeLabel = engineKey === 'groq'   ? 'GROQ ACTIVE'
                   : engineKey === 'ollama' ? 'OLLAMA ACTIVE'
                   : 'OFFLINE MODE'

  return (
    <header style={{
      background: 'var(--navy-800)',
      padding: '0 32px',
      height: '56px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      borderBottom: '1px solid rgba(255,255,255,0.07)',
      flexShrink: 0,
    }}>
      <div>
        <span style={{ fontFamily: 'var(--font-display)', fontSize: '16px', fontWeight: 700, color: '#FFFFFF', letterSpacing: '-0.2px' }}>
          MediMind Health Portal
        </span>
        <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.3)', marginLeft: '12px', fontWeight: 300 }}>
          AI-assisted wellness platform
        </span>
      </div>
      <div style={{
        display: 'flex', alignItems: 'center', gap: '6px',
        padding: '5px 12px',
        background: 'rgba(255,255,255,0.05)',
        border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: 'var(--r-sm)',
      }}>
        <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: dotColor, animation: 'pulse 2s infinite' }} />
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', fontWeight: 500, color: dotColor, letterSpacing: '0.06em' }}>
          {badgeLabel}
        </span>
      </div>
    </header>
  )
}
