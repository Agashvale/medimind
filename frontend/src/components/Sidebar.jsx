import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Activity,
  Brain,
  ShieldAlert,
  FileText,
  Lock,
  ChevronLeft,
  ChevronRight,
  Zap,
  TrendingUp,
  AlertCircle,
  Phone
} from 'lucide-react'
import { getDigitalTwin } from '../api'

const MOOD_COLORS = {
  GOOD:      '#10B981', NORMAL:    '#10B981',
  OKAY:      '#F59E0B', CONCERN:   '#F59E0B',
  DISTRESSED:'#EF4444', CRISIS:    '#B91C1C',
}

const MODULES = [
  { id: 'twin',      label: 'Digital Twin',   sub: 'Health Intelligence', icon: Activity },
  { id: 'mindcheck', label: 'MindCheck',      sub: 'Mental Health',       icon: Brain },
  { id: 'medsafe',   label: 'MedSafe',        sub: 'Drug Safety',         icon: ShieldAlert },
  { id: 'noteease',  label: 'NoteEase',       sub: 'Clinical Notes',      icon: FileText },
  { id: 'privacy',   label: 'Privacy Center', sub: 'Data & Consent',      icon: Lock },
]

const SCORE_COLOR = (s) =>
  s >= 80 ? '#10B981' : s >= 60 ? '#3B82F6' : s >= 40 ? '#F59E0B' : '#EF4444'

export default function Sidebar({ status, activeTab, onTabChange }) {
  const [twinScore, setTwinScore] = useState(null)
  const [twinUpdated, setTwinUpdated] = useState(null)
  const [collapsed, setCollapsed] = useState(false)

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
  const engineMode   = engineKey === 'groq' ? 'Groq AI'
                     : engineKey === 'ollama' ? 'Ollama'
                     : 'Offline'
  const todayMood    = status?.today_mood
  const streak       = status?.streak ?? 0
  const tip          = status?.wellness_tip ?? ''
  const moodColor    = todayMood ? (MOOD_COLORS[todayMood.mood_level] ?? '#94A3B8') : null
  const statusDotColor = connected ? '#10B981' : '#F59E0B'

  return (
    <motion.nav
      animate={{ width: collapsed ? 80 : 260 }}
      transition={{ type: 'spring', damping: 20, stiffness: 100 }}
      style={{
        flexShrink: 0,
        background: 'var(--navy-900)',
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        overflow: 'hidden',
        borderRight: '1px solid rgba(255,255,255,0.08)',
        position: 'relative',
        zIndex: 50,
        boxShadow: '4px 0 24px rgba(0,0,0,0.3)'
      }}
    >
      {/* Collapse Toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        style={{
          position: 'absolute',
          right: -12,
          top: 32,
          width: 24,
          height: 24,
          borderRadius: '50%',
          background: 'var(--navy-700)',
          border: '1px solid rgba(255,255,255,0.1)',
          color: '#FFF',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          zIndex: 100,
          boxShadow: '0 2px 8px rgba(0,0,0,0.4)'
        }}
      >
        {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
      </button>

      {/* Logo Section */}
      <div style={{ padding: '32px 24px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            width: 32, height: 32,
            borderRadius: '8px',
            background: 'linear-gradient(135deg, var(--blue-600), var(--blue-400))',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexShrink: 0
          }}>
            <Activity size={18} color="#FFF" />
          </div>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              style={{ overflow: 'hidden', whiteSpace: 'nowrap' }}
            >
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '18px', fontWeight: 700, color: '#FFFFFF', letterSpacing: '-0.5px' }}>
                MediMind
              </div>
              <div style={{ fontSize: '10px', color: 'var(--blue-400)', fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                Precision Health
              </div>
            </motion.div>
          )}
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden' }} className="custom-scrollbar">
        {/* System Status */}
        {!collapsed && (
          <div style={{ padding: '20px 24px 10px' }}>
            <div className="label" style={{ color: 'rgba(255,255,255,0.3)', marginBottom: '12px', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Intelligence
            </div>
            <div style={{
              display: 'flex', alignItems: 'center', gap: '10px',
              padding: '10px 12px', background: 'rgba(255,255,255,0.03)',
              borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)'
            }}>
              <div style={{
                width: '8px', height: '8px', borderRadius: '50%',
                background: statusDotColor,
                boxShadow: `0 0 10px ${statusDotColor}66`,
                animation: 'pulse 2s infinite',
              }} />
              <span style={{ fontSize: '12px', fontWeight: 600, color: 'rgba(255,255,255,0.8)' }}>
                {engineMode}
              </span>
              <Zap size={12} color="var(--blue-400)" style={{ marginLeft: 'auto' }} />
            </div>
          </div>
        )}

        {/* Modules Navigation */}
        <div style={{ padding: '20px 0' }}>
          {!collapsed && (
            <div className="label" style={{ padding: '0 24px', color: 'rgba(255,255,255,0.3)', marginBottom: '8px', fontSize: '10px', textTransform: 'uppercase' }}>
              Health Suite
            </div>
          )}
          {MODULES.map(item => {
            const isActive = activeTab === item.id
            const Icon = item.icon
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  width: '100%',
                  textAlign: 'left',
                  padding: collapsed ? '12px 0' : '12px 24px',
                  justifyContent: collapsed ? 'center' : 'flex-start',
                  background: isActive ? 'rgba(59,130,246,0.1)' : 'transparent',
                  border: 'none',
                  borderLeft: isActive ? '3px solid var(--blue-500)' : '3px solid transparent',
                  cursor: 'pointer',
                  transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                  color: isActive ? '#FFF' : 'rgba(255,255,255,0.5)',
                }}
                className="sidebar-item"
              >
                <Icon size={20} style={{
                  flexShrink: 0,
                  color: isActive ? 'var(--blue-400)' : 'inherit',
                  transition: 'color 0.2s'
                }} />
                {!collapsed && (
                  <div style={{ marginLeft: '12px', overflow: 'hidden' }}>
                    <div style={{ fontSize: '14px', fontWeight: 500, whiteSpace: 'nowrap' }}>
                      {item.label}
                    </div>
                    <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.3)', marginTop: '2px', whiteSpace: 'nowrap' }}>
                      {item.id === 'twin' && twinScore ? `Health Score: ${twinScore}` : item.sub}
                    </div>
                  </div>
                )}
                {isActive && !collapsed && (
                  <motion.div
                    layoutId="active-pill"
                    style={{ marginLeft: 'auto', width: 4, height: 4, borderRadius: '50%', background: 'var(--blue-400)' }}
                  />
                )}
              </button>
            )
          })}
        </div>

        {/* Vital Metrics - Only when expanded */}
        <AnimatePresence>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              style={{ padding: '0 24px 20px' }}
            >
              <div className="label" style={{ color: 'rgba(255,255,255,0.3)', marginBottom: '12px', fontSize: '10px', textTransform: 'uppercase' }}>
                Vitals Snapshot
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div style={{ padding: '12px', background: 'rgba(255,255,255,0.03)', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)' }}>
                  <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.4)', marginBottom: '4px' }}>Mood</div>
                  <div style={{ fontSize: '16px', fontWeight: 700, color: moodColor || '#FFF', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    {todayMood?.mood_score || '--'}
                    <TrendingUp size={12} />
                  </div>
                </div>
                <div style={{ padding: '12px', background: 'rgba(255,255,255,0.03)', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)' }}>
                  <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.4)', marginBottom: '4px' }}>Streak</div>
                  <div style={{ fontSize: '16px', fontWeight: 700, color: '#F59E0B' }}>
                    {streak} <span style={{ fontSize: '10px', fontWeight: 500 }}>days</span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Footer info */}
      <div style={{ padding: '20px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
        {!collapsed ? (
          <div style={{ background: 'rgba(185,28,28,0.05)', padding: '12px', borderRadius: '10px', border: '1px solid rgba(185,28,28,0.1)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#EF4444', marginBottom: '8px' }}>
              <Phone size={12} />
              <span style={{ fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Emergency Line</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '14px', fontWeight: 700, color: '#FFF', fontFamily: 'var(--font-mono)' }}>119</span>
              <span style={{ fontSize: '9px', color: 'rgba(255,255,255,0.4)' }}>Korea 24/7</span>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <AlertCircle size={20} color="#EF4444" />
          </div>
        )}
      </div>
    </motion.nav>
  )
}
