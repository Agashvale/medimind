import {
  Search,
  Bell,
  User,
  Settings,
  HelpCircle,
  Command
} from 'lucide-react'

export default function Header({ status }) {
  const engineKey  = status?.engine_key ?? ''
  const connected  = status?.connected ?? false
  const dotColor   = connected ? '#10B981' : '#F59E0B'
  const badgeLabel = engineKey === 'groq'   ? 'GROQ AI ACTIVE'
                   : engineKey === 'ollama' ? 'OLLAMA ACTIVE'
                   : 'OFFLINE MODE'

  return (
    <header style={{
      background: 'rgba(255, 255, 255, 0.8)',
      backdropFilter: 'blur(12px)',
      padding: '0 32px',
      height: '72px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      borderBottom: '1px solid rgba(0, 0, 0, 0.05)',
      flexShrink: 0,
      position: 'sticky',
      top: 0,
      zIndex: 40,
    }}>
      {/* Left Section: Search */}
      <div style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
        <div style={{
          position: 'relative',
          width: '100%',
          maxWidth: '400px',
        }}>
          <Search
            size={16}
            color="#64748B"
            style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }}
          />
          <input
            type="text"
            placeholder="Search health records, insights..."
            style={{
              width: '100%',
              padding: '10px 12px 10px 40px',
              borderRadius: '10px',
              border: '1px solid rgba(0, 0, 0, 0.08)',
              background: '#F8FAFC',
              fontSize: '14px',
              outline: 'none',
              transition: 'all 0.2s',
            }}
            onFocus={(e) => {
              e.target.style.background = '#FFF';
              e.target.style.borderColor = 'var(--blue-400)';
              e.target.style.boxShadow = '0 0 0 3px rgba(59, 130, 246, 0.1)';
            }}
            onBlur={(e) => {
              e.target.style.background = '#F8FAFC';
              e.target.style.borderColor = 'rgba(0, 0, 0, 0.08)';
              e.target.style.boxShadow = 'none';
            }}
          />
          <div style={{
            position: 'absolute',
            right: '10px',
            top: '50%',
            transform: 'translateY(-50%)',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            background: '#FFF',
            border: '1px solid rgba(0, 0, 0, 0.1)',
            padding: '2px 6px',
            borderRadius: '4px',
            fontSize: '10px',
            color: '#64748B',
            fontWeight: 700
          }}>
            <Command size={10} /> K
          </div>
        </div>
      </div>

      {/* Right Section: Actions & Profile */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
        {/* Status Badge */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: '8px',
          padding: '6px 14px',
          background: connected ? 'rgba(16, 185, 129, 0.08)' : 'rgba(245, 158, 11, 0.08)',
          border: `1px solid ${connected ? 'rgba(16, 185, 129, 0.1)' : 'rgba(245, 158, 11, 0.1)'}`,
          borderRadius: '20px',
        }}>
          <div style={{
            width: '6px',
            height: '6px',
            borderRadius: '50%',
            background: dotColor,
            animation: 'pulse 2s infinite'
          }} />
          <span style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '10px',
            fontWeight: 700,
            color: dotColor,
            letterSpacing: '0.05em'
          }}>
            {badgeLabel}
          </span>
        </div>

        {/* Utility Icons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: '#64748B' }}>
          <button style={{ background: 'none', border: 'none', padding: '6px', cursor: 'pointer', color: 'inherit' }}>
            <HelpCircle size={20} />
          </button>
          <button style={{ background: 'none', border: 'none', padding: '6px', cursor: 'pointer', color: 'inherit', position: 'relative' }}>
            <Bell size={20} />
            <div style={{ position: 'absolute', top: 6, right: 6, width: 8, height: 8, background: '#EF4444', borderRadius: '50%', border: '2px solid #FFF' }} />
          </button>
          <button style={{ background: 'none', border: 'none', padding: '6px', cursor: 'pointer', color: 'inherit' }}>
            <Settings size={20} />
          </button>
        </div>

        {/* Divider */}
        <div style={{ width: '1px', height: '24px', background: 'rgba(0,0,0,0.08)' }} />

        {/* Profile */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--navy-900)' }}>Alex Rivera</div>
            <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 500 }}>Pro Plan</div>
          </div>
          <div style={{
            width: 40,
            height: 40,
            borderRadius: '12px',
            background: 'linear-gradient(135deg, #E2E8F0, #CBD5E1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            border: '2px solid #FFF',
            boxShadow: '0 4px 12px rgba(0,0,0,0.05)'
          }}>
            <User size={24} color="#64748B" />
          </div>
        </div>
      </div>
    </header>
  )
}
