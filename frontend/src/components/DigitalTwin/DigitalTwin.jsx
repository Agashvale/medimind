import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  RefreshCw,
  Download,
  FileJson,
  Activity,
  TrendingUp,
  TrendingDown,
  Minus,
  AlertTriangle,
  Zap,
  CheckCircle2,
  Calendar,
  ChevronRight,
  Info
} from 'lucide-react'
import useDigitalTwin from '../../hooks/useDigitalTwin'
import Tooltip from '../Tooltip'

const getScoreColor = (score) =>
  score >= 80 ? 'var(--green-500)' :
  score >= 60 ? 'var(--blue-400)' :
  score >= 40 ? 'var(--amber-500)' : 'var(--red-500)'

const getInterpretation = (score) =>
  score >= 80 ? 'Excellent' :
  score >= 60 ? 'Good' :
  score >= 40 ? 'Needs Attention' : 'Concerning'

const PRIORITY_COLOR = {
  critical: '#EF4444',
  high:     '#F97316',
  low:      '#10B981',
  info:     '#3B82F6',
}
const getPriorityColor = (p) => PRIORITY_COLOR[p] ?? '#94A3B8'

const TREND_ICON = {
  improving:         TrendingUp,
  declining:         TrendingDown,
  stable:            Minus,
  insufficient_data: Info,
}

const RISK_COLOR = { LOW: '#10B981', MODERATE: '#F59E0B', HIGH: '#EF4444' }
const getRiskColor = (r) => RISK_COLOR[r] ?? '#94A3B8'

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1
    }
  }
}

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] } }
}

export default function DigitalTwin() {
  const { snapshot, insights, carePlan, loading, refresh, downloadHealthReport, downloadFhir } = useDigitalTwin()
  const [displayScore, setDisplayScore] = useState(0)

  useEffect(() => {
    const target = snapshot?.overall_health_score ?? 0
    if (!target) return
    let current = 0
    const step  = target / 60
    const timer = setInterval(() => {
      current = Math.min(current + step, target)
      setDisplayScore(Math.round(current))
      if (current >= target) clearInterval(timer)
    }, 16)
    return () => clearInterval(timer)
  }, [snapshot?.overall_health_score])

  const score    = snapshot?.overall_health_score ?? 0
  const avgMood  = snapshot?.mood?.average_7d ?? '—'
  const trend    = snapshot?.mood?.trend ?? '—'
  const risk     = snapshot?.safety?.risk_level ?? '—'
  const TrendIcon = TREND_ICON[trend] || Info

  if (loading) {
    return (
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
            style={{ width: 40, height: 40, border: '3px solid var(--border)', borderTopColor: 'var(--blue-500)', borderRadius: '50%', margin: '0 auto 16px' }}
          />
          <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-secondary)' }}>Analyzing Bio-data...</div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: '4px' }}>Building your Digital Twin</div>
        </div>
      </div>
    )
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      style={{ flex: 1, overflowY: 'auto', padding: 'var(--content-padding)' }}
      className="custom-scrollbar"
    >
      {/* Header */}
      <motion.div variants={itemVariants} style={{ marginBottom: '32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <span style={{
              background: 'var(--blue-50)',
              color: 'var(--blue-600)',
              fontSize: '10px',
              fontWeight: 800,
              padding: '2px 8px',
              borderRadius: '4px',
              letterSpacing: '0.05em'
            }}>MODULE 00</span>
            <div style={{ width: 4, height: 4, borderRadius: '50%', background: 'var(--border-2)' }} />
            <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 500 }}>Last sync: {new Date().toLocaleTimeString()}</span>
          </div>
          <h1 style={{ fontSize: '32px', letterSpacing: '-0.02em' }}>Digital Twin</h1>
          <p style={{ marginTop: '4px' }}>Unified health intelligence — <Tooltip text="The use of historical data and AI to identify potential future health events.">predictive insights</Tooltip> across all modules</p>
        </div>
        <button
          onClick={refresh}
          className="glass"
          style={{
            display: 'flex', alignItems: 'center', gap: '8px',
            padding: '10px 18px', borderRadius: '12px',
            fontSize: '13px', fontWeight: 600, color: 'var(--navy-900)',
            cursor: 'pointer', transition: 'all 0.2s',
            border: '1px solid var(--border)'
          }}
          onMouseEnter={(e) => e.currentTarget.style.background = '#FFF'}
          onMouseLeave={(e) => e.currentTarget.style.background = 'var(--glass-bg)'}
        >
          <RefreshCw size={16} />
          Refresh Analysis
        </button>
      </motion.div>

      {/* Hero Section: Score & Key Stats */}
      <motion.div variants={itemVariants}
        className="grid-stack-tablet"
        style={{
          background: 'var(--navy-900)',
          borderRadius: '24px',
          padding: '40px',
          display: 'grid',
          gridTemplateColumns: '240px 1fr 1fr 1fr',
          gap: '40px',
          alignItems: 'center',
          marginBottom: '32px',
          position: 'relative',
          overflow: 'hidden',
          boxShadow: '0 20px 50px rgba(4, 9, 17, 0.2)'
        }}
      >
        {/* Background Flourish */}
        <div style={{ position: 'absolute', top: '-100px', right: '-100px', width: '300px', height: '300px', background: 'radial-gradient(circle, rgba(59, 130, 246, 0.1) 0%, transparent 70%)', pointerEvents: 'none' }} />

        {/* Health Score Circle */}
        <div style={{ textAlign: 'center', position: 'relative' }}>
          <div style={{
            width: '160px', height: '160px',
            borderRadius: '50%',
            background: `conic-gradient(${getScoreColor(score)} ${displayScore * 3.6}deg, rgba(255,255,255,0.05) 0deg)`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto',
          }}>
            <div style={{
              width: '144px', height: '144px',
              borderRadius: '50%',
              background: 'var(--navy-900)',
              display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center',
              boxShadow: 'inset 0 0 20px rgba(0,0,0,0.5)'
            }}>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: '48px', fontWeight: 700, color: getScoreColor(score), lineHeight: 1 }}>
                {displayScore}
              </span>
              <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.3)', fontWeight: 600, marginTop: '4px' }}>OVERALL</span>
            </div>
          </div>
          <div style={{ marginTop: '16px' }}>
            <div style={{ fontSize: '16px', fontWeight: 700, color: '#FFF' }}>{getInterpretation(score)}</div>
            <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.4)', fontWeight: 700, letterSpacing: '0.1em', marginTop: '4px', textTransform: 'uppercase' }}>Health Index</div>
          </div>
        </div>

        {/* Stat Tiles */}
        {[
          { label: 'Mood Trend', value: trend, color: '#FFF', icon: TrendIcon, sub: 'Mental Wellness', capitalize: true },
          { label: '7D Average', value: `${avgMood}/10`, color: '#FFF', icon: Activity, sub: 'Mood stability', capitalize: false },
          { label: 'Risk Level', value: risk, color: getRiskColor(risk), icon: Zap, sub: 'Systemic safety', capitalize: false },
        ].map((stat, idx) => (
          <div key={idx} style={{
            background: 'rgba(255,255,255,0.03)',
            borderRadius: '20px',
            padding: '24px',
            border: '1px solid rgba(255,255,255,0.06)',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div className="label" style={{ color: 'rgba(255,255,255,0.3)' }}>{stat.label}</div>
              <stat.icon size={18} color={stat.color === '#FFF' ? 'rgba(255,255,255,0.4)' : stat.color} />
            </div>
            <div style={{ marginTop: '12px' }}>
              <div style={{
                fontFamily: 'var(--font-display)', fontSize: '28px', fontWeight: 700,
                color: stat.color,
                textTransform: stat.capitalize ? 'capitalize' : 'none',
              }}>
                {stat.value}
              </div>
              <div style={{ fontSize: '12px', color: 'rgba(255,255,255,0.25)', marginTop: '4px' }}>{stat.sub}</div>
            </div>
          </div>
        ))}
      </motion.div>

      {/* Main Content Grid */}
      <div className="grid-stack-tablet" style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: '32px', marginBottom: '32px' }}>

        {/* Insights Column */}
        <motion.div variants={itemVariants} className="card-premium" style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: '24px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h3 style={{ fontSize: '18px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Zap size={20} color="var(--amber-500)" fill="var(--amber-500)" />
                Health Insights
              </h3>
              <p style={{ fontSize: '13px', color: 'var(--text-tertiary)', marginTop: '2px' }}>AI-driven predictive analysis</p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: 'var(--green-700)', background: 'var(--green-100)', padding: '4px 10px', borderRadius: '20px', fontWeight: 600 }}>
              <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--green-500)' }} />
              Live Monitoring
            </div>
          </div>

          <div style={{ flex: 1 }}>
            {insights.length === 0 ? (
              <div style={{ padding: '64px', textAlign: 'center' }}>
                <Activity size={48} color="var(--border)" style={{ margin: '0 auto 16px' }} />
                <div style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-secondary)' }}>Initializing Analytics</div>
                <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '4px' }}>Check in with Dr. Maya to generate health insights</div>
              </div>
            ) : (
              insights.map((insight, i) => (
                <div key={i} style={{
                  padding: '24px',
                  borderBottom: i === insights.length - 1 ? 'none' : '1px solid var(--surface-3)',
                  borderLeft: `4px solid ${getPriorityColor(insight.priority)}`,
                  transition: 'background 0.2s',
                  cursor: 'pointer'
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = 'var(--surface-2)'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                        <span style={{ fontSize: '15px', fontWeight: 700, color: 'var(--navy-900)' }}>{insight.title}</span>
                        {insight.priority === 'critical' && <AlertTriangle size={14} color="var(--red-500)" />}
                      </div>
                      <div style={{ display: 'flex', gap: '12px' }}>
                        <span style={{ fontSize: '10px', fontWeight: 700, color: getPriorityColor(insight.priority), textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                          {insight.priority} Priority
                        </span>
                        <span style={{ fontSize: '10px', fontWeight: 600, color: 'var(--text-muted)' }}>
                          Confidence: {Math.round((insight.confidence ?? 0) * 100)}%
                        </span>
                      </div>
                    </div>
                  </div>

                  <p style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: '16px' }}>
                    {insight.message}
                  </p>

                  {insight.factors?.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '16px' }}>
                      {insight.factors.map((f, j) => (
                        <span key={j} style={{ fontSize: '11px', background: 'var(--surface-3)', color: 'var(--text-secondary)', padding: '2px 8px', borderRadius: '4px', fontWeight: 500 }}>
                          {f}
                        </span>
                      ))}
                    </div>
                  )}

                  <div style={{
                    background: 'var(--blue-50)',
                    padding: '12px 16px',
                    borderRadius: '12px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    border: '1px solid var(--blue-100)'
                  }}>
                    <CheckCircle2 size={16} color="var(--blue-600)" />
                    <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--blue-600)' }}>
                      Action: {insight.action}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </motion.div>

        {/* Care Plan Column */}
        <motion.div variants={itemVariants} className="card-premium" style={{ display: 'flex', flexDirection: 'column', border: 'none', background: 'var(--surface-2)' }}>
          <div style={{ background: 'var(--navy-800)', padding: '24px', borderRadius: '24px 24px 0 0' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
              <Calendar size={20} color="var(--blue-300)" />
              <h3 style={{ fontSize: '18px', color: '#FFF' }}>Adaptive Care Plan</h3>
            </div>
            <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.4)' }}>Personalized protocol based on digital twin analysis for this week.</p>
          </div>

          <div style={{ padding: '24px', flex: 1, overflowY: 'auto' }}>
            <div className="label" style={{ marginBottom: '16px' }}>Priority Focus Areas</div>

            {carePlan?.focus_areas?.map((area, i) => (
              <div key={i} style={{
                background: '#FFF',
                borderRadius: '16px',
                padding: '20px',
                marginBottom: '20px',
                boxShadow: '0 4px 12px rgba(0,0,0,0.03)',
                border: '1px solid var(--border)'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--navy-900)' }}>{area.area}</div>
                  <span style={{
                    fontSize: '9px', fontWeight: 800,
                    color: area.priority === 'Urgent' ? 'var(--red-500)' : 'var(--blue-600)',
                    background: area.priority === 'Urgent' ? 'var(--red-100)' : 'var(--blue-100)',
                    padding: '3px 8px', borderRadius: '6px', textTransform: 'uppercase'
                  }}>
                    {area.priority}
                  </span>
                </div>

                <div style={{ fontSize: '12px', color: 'var(--text-tertiary)', fontStyle: 'italic', marginBottom: '16px', lineHeight: 1.5 }}>
                  "{area.rationale}"
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {area.actions?.map((action, j) => (
                    <div key={j} style={{ display: 'flex', gap: '10px', fontSize: '12px', color: 'var(--text-secondary)' }}>
                      <ChevronRight size={14} color="var(--blue-400)" style={{ flexShrink: 0, marginTop: '2px' }} />
                      <span>{action}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}

            {carePlan?.daily_actions?.length > 0 && (
              <div style={{ marginTop: '8px' }}>
                <div className="label" style={{ marginBottom: '16px' }}>Daily Check-list</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {carePlan.daily_actions.map((action, i) => (
                    <label key={i} style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      padding: '12px 16px',
                      background: '#FFF',
                      borderRadius: '12px',
                      cursor: 'pointer',
                      border: '1px solid transparent',
                      transition: 'all 0.2s'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.borderColor = 'var(--blue-200)'}
                    onMouseLeave={(e) => e.currentTarget.style.borderColor = 'transparent'}
                    >
                      <input type="checkbox" style={{ accentColor: 'var(--blue-500)', width: '16px', height: '16px' }} />
                      <span style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: 500 }}>{action}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>

      {/* Export Section */}
      <motion.div variants={itemVariants}
        className="grid-stack-mobile"
        style={{
          background: 'linear-gradient(to right, var(--navy-800), var(--navy-700))',
          borderRadius: '20px',
          padding: '32px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '24px',
          boxShadow: '0 12px 30px rgba(4, 9, 17, 0.15)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div style={{ width: 48, height: 48, borderRadius: '12px', background: 'rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <FileJson size={24} color="var(--blue-300)" />
          </div>
          <div>
            <div style={{ fontSize: '18px', fontWeight: 700, color: '#FFF' }}>Health Portability</div>
            <div style={{ fontSize: '13px', color: 'rgba(255,255,255,0.4)', marginTop: '2px' }}>Download your comprehensive health data in standardized formats.</div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '12px' }}>
          <button
            onClick={downloadHealthReport}
            style={{
              display: 'flex', alignItems: 'center', gap: '8px',
              padding: '12px 24px', background: '#FFF', color: 'var(--navy-900)',
              border: 'none', borderRadius: '12px', fontSize: '14px',
              fontWeight: 700, cursor: 'pointer', transition: 'all 0.2s',
            }}
            onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-2px)'}
            onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
          >
            <Download size={18} />
            JSON Report
          </button>
          <button
            onClick={downloadFhir}
            style={{
              display: 'flex', alignItems: 'center', gap: '8px',
              padding: '12px 24px', background: 'rgba(255,255,255,0.05)',
              color: '#FFF', border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: '12px', fontSize: '14px', fontWeight: 700,
              cursor: 'pointer', transition: 'all 0.2s',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(255,255,255,0.1)';
              e.currentTarget.style.transform = 'translateY(-2px)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(255,255,255,0.05)';
              e.currentTarget.style.transform = 'translateY(0)';
            }}
          >
            <Activity size={18} />
            FHIR Export
          </button>
        </div>
      </motion.div>
    </motion.div>
  )
}
