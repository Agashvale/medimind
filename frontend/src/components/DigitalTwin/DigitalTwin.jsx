import { useState, useEffect } from 'react'
import useDigitalTwin from '../../hooks/useDigitalTwin'

const getScoreColor = (score) =>
  score >= 70 ? '#22C55E' :
  score >= 40 ? '#F59E0B' : '#EF4444'

const getInterpretation = (score) =>
  score >= 70 ? 'Optimal' :
  score >= 40 ? 'Needs Attention' : 'Concerning'

const PRIORITY_COLOR = {
  critical: '#EF4444',
  high:     '#F97316',
  low:      '#22C55E',
  info:     '#3B82F6',
}
const getPriorityColor = (p) => PRIORITY_COLOR[p] ?? '#9AA5B4'

const TREND_COLOR = {
  improving:         '#22C55E',
  declining:         '#EF4444',
  stable:            '#F59E0B',
  insufficient_data: '#9AA5B4',
}
const getTrendColor = (t) => TREND_COLOR[t] ?? '#9AA5B4'

const RISK_COLOR = { LOW: '#22C55E', MODERATE: '#F59E0B', HIGH: '#EF4444' }
const getRiskColor = (r) => RISK_COLOR[r] ?? '#9AA5B4'

export default function DigitalTwin() {
  const { snapshot, insights, carePlan, loading, error, refresh, downloadHealthReport, downloadFhir } = useDigitalTwin()
  const [displayScore, setDisplayScore] = useState(0)

  // Animate health score counter on load
  useEffect(() => {
    const target = snapshot?.overall_health_score ?? 0
    if (!target) return
    let current = 0
    const step  = target / 40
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

  if (loading) {
    return (
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: 32, height: 32, border: '3px solid var(--border)', borderTopColor: 'var(--blue-500)', borderRadius: '50%', animation: 'spin 0.7s linear infinite', margin: '0 auto 12px' }} />
          <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Building your Digital Twin...</div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center', maxWidth: '300px' }}>
          <div style={{ fontSize: '32px', marginBottom: '16px' }}>⚠️</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>
            Fetch Failed
          </div>
          <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '20px', lineHeight: 1.6 }}>
            Dr. Maya is having trouble retrieving your health data. This might be a temporary connection issue.
          </div>
          <button
            onClick={refresh}
            style={{
              padding: '10px 24px', background: 'var(--navy-800)', color: '#fff',
              border: 'none', borderRadius: 'var(--r-md)', fontSize: '14px',
              fontWeight: 500, fontFamily: 'var(--font-sans)', cursor: 'pointer',
            }}
          >
            Retry Connection
          </button>
        </div>
      </div>
    )
  }

  return (
    <div style={{ flex: 1, overflowY: 'auto', padding: '24px 28px' }}>

      {/* Page header */}
      <div style={{ marginBottom: '20px', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <div>
          <div className="label" style={{ marginBottom: '6px' }}>Module 00</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '24px', fontWeight: 700, color: 'var(--text-primary)' }}>
            Digital Twin
          </div>
          <div style={{ fontSize: '14px', color: 'var(--text-secondary)', marginTop: '4px' }}>
            Unified health intelligence — predictive insights across all modules
          </div>
        </div>
        <button
          onClick={refresh}
          style={{
            padding: '7px 14px', background: 'var(--surface-2)',
            border: '1px solid var(--border)', borderRadius: 'var(--r-sm)',
            fontSize: 12, color: 'var(--text-secondary)',
            cursor: 'pointer', fontFamily: 'var(--font-sans)',
          }}
        >
          Refresh
        </button>
      </div>

      {/* ZONE 1 — Health Score bar */}
      <div style={{
        background: 'var(--navy-800)',
        borderRadius: 'var(--r-lg)',
        padding: '28px 32px',
        display: 'grid',
        gridTemplateColumns: '200px 1fr 1fr 1fr',
        gap: '32px',
        alignItems: 'center',
        marginBottom: '24px',
      }}>
        {/* Conic-gradient score circle */}
        <div style={{ textAlign: 'center' }}>
          <div style={{
            width: '120px', height: '120px',
            borderRadius: '50%',
            background: `conic-gradient(${getScoreColor(score)} ${displayScore * 3.6}deg, rgba(255,255,255,0.08) 0deg)`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto', position: 'relative',
          }}>
            <div style={{
              position: 'absolute', inset: '8px',
              borderRadius: '50%',
              background: 'var(--navy-800)',
              display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center',
            }}>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: '28px', fontWeight: 700, color: getScoreColor(score) }}>
                {displayScore}
              </span>
              <span style={{ fontSize: '10px', color: 'rgba(255,255,255,0.4)', fontWeight: 500 }}>/ 100</span>
            </div>
          </div>
          <div style={{ marginTop: '10px', fontSize: '12px', fontWeight: 600, color: getScoreColor(score), letterSpacing: '0.06em' }}>
            {getInterpretation(score)}
          </div>
          <div className="label" style={{ color: 'rgba(255,255,255,0.3)', marginTop: '2px' }}>HEALTH SCORE</div>
        </div>

        {/* Stat tiles */}
        {[
          { label: 'Mood Trend',    value: trend,          color: getTrendColor(trend), capitalize: true  },
          { label: '7-Day Average', value: `${avgMood}/10`, color: '#FFFFFF',            capitalize: false },
          { label: 'Risk Level',    value: risk,           color: getRiskColor(risk),   capitalize: false },
        ].map(stat => (
          <div key={stat.label} style={{
            background: 'rgba(255,255,255,0.05)',
            borderRadius: 'var(--r-md)',
            padding: '20px 24px',
            border: '1px solid rgba(255,255,255,0.08)',
          }}>
            <div className="label" style={{ color: 'rgba(255,255,255,0.3)', marginBottom: '8px' }}>{stat.label}</div>
            <div style={{
              fontFamily: 'var(--font-display)', fontSize: '24px', fontWeight: 700,
              color: stat.color,
              textTransform: stat.capitalize ? 'capitalize' : 'none',
            }}>
              {stat.value}
            </div>
          </div>
        ))}
      </div>

      {/* ZONE 2 + 3 — Insights (60%) + Care Plan (40%) */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '20px', marginBottom: '16px' }}>

        {/* ZONE 2 — Predictive Insights */}
        <div style={{ background: 'var(--surface)', borderRadius: 'var(--r-lg)', border: '1px solid var(--border)', overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div className="label" style={{ marginBottom: '4px' }}>AI Predictions</div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '17px', fontWeight: 700, color: 'var(--text-primary)' }}>Health Insights</div>
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', background: 'var(--surface-2)', padding: '4px 10px', borderRadius: 'var(--r-full)', border: '1px solid var(--border)' }}>
              Updated just now
            </div>
          </div>

          {insights.length === 0 ? (
            <div style={{ padding: '48px 20px', textAlign: 'center' }}>
              <div style={{ fontSize: '28px', color: 'var(--border-2)', marginBottom: '10px' }}>◌</div>
              <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '4px' }}>No predictions yet</div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Check in with Dr. Maya to generate health insights</div>
            </div>
          ) : (
            insights.map((insight, i) => (
              <div key={i} className="animate-fade-up" style={{
                padding: '16px 20px',
                borderBottom: '1px solid var(--surface-3)',
                borderLeft: `4px solid ${getPriorityColor(insight.priority)}`,
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '6px' }}>
                  <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>{insight.title}</div>
                  <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexShrink: 0, marginLeft: '12px' }}>
                    <span style={{
                      fontSize: '10px', fontWeight: 700,
                      color: getPriorityColor(insight.priority),
                      background: `${getPriorityColor(insight.priority)}18`,
                      padding: '2px 8px', borderRadius: 'var(--r-full)',
                      letterSpacing: '0.06em',
                    }}>
                      {insight.priority?.toUpperCase()}
                    </span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-muted)' }}>
                      {Math.round((insight.confidence ?? 0) * 100)}% confidence
                    </span>
                  </div>
                </div>

                <div style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: '10px' }}>
                  {insight.message}
                </div>

                {/* Explainability — Contributing Factors */}
                {insight.factors?.length > 0 && (
                  <div style={{ background: 'var(--surface-2)', borderRadius: 'var(--r-sm)', padding: '8px 12px', marginBottom: '8px' }}>
                    <div className="label" style={{ marginBottom: '4px' }}>Contributing Factors</div>
                    {insight.factors.map((f, j) => (
                      <div key={j} style={{ fontSize: '12px', color: 'var(--text-tertiary)', padding: '2px 0' }}>• {f}</div>
                    ))}
                  </div>
                )}

                <div style={{ fontSize: '12px', fontWeight: 500, color: getPriorityColor(insight.priority), paddingTop: '6px', borderTop: '1px solid var(--surface-3)' }}>
                  Recommended: {insight.action}
                </div>
              </div>
            ))
          )}
        </div>

        {/* ZONE 3 — Adaptive Care Plan */}
        <div style={{ background: 'var(--surface)', borderRadius: 'var(--r-lg)', border: '1px solid var(--border)', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <div style={{ background: 'var(--navy-700)', padding: '16px 20px', flexShrink: 0 }}>
            <div className="label" style={{ color: 'rgba(255,255,255,0.4)', marginBottom: '4px' }}>This Week</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '17px', fontWeight: 700, color: '#FFFFFF' }}>
              Adaptive Care Plan
            </div>
            <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.4)', marginTop: '4px' }}>
              Updated based on your Digital Twin
            </div>
          </div>

          <div style={{ padding: '16px 20px', overflowY: 'auto', flex: 1 }}>
            {carePlan?.focus_areas?.map((area, i) => (
              <div key={i} style={{ marginBottom: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>{area.area}</div>
                  <span style={{
                    fontSize: '9px', fontWeight: 700, letterSpacing: '0.06em',
                    color: area.priority === 'Urgent' ? '#B91C1C' : 'var(--blue-600)',
                    background: area.priority === 'Urgent' ? '#FEF2F2' : '#EFF6FF',
                    padding: '2px 8px', borderRadius: 'var(--r-full)',
                  }}>
                    {area.priority?.toUpperCase()}
                  </span>
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontStyle: 'italic', marginBottom: '8px' }}>
                  {area.rationale}
                </div>
                {area.actions?.map((action, j) => (
                  <div key={j} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '5px 0', borderBottom: '1px solid var(--surface-3)', fontSize: '12px', color: 'var(--text-secondary)' }}>
                    <div style={{ width: '5px', height: '5px', borderRadius: '50%', background: 'var(--blue-400)', flexShrink: 0 }} />
                    {action}
                  </div>
                ))}
              </div>
            ))}

            {/* Daily actions with checkboxes */}
            {carePlan?.daily_actions?.length > 0 && (
              <div style={{ marginTop: '16px' }}>
                <div className="label" style={{ marginBottom: '10px' }}>Daily Actions</div>
                {carePlan.daily_actions.map((action, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '7px 0', borderBottom: '1px solid var(--surface-3)' }}>
                    <input type="checkbox" style={{ accentColor: 'var(--blue-500)', flexShrink: 0 }} />
                    <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{action}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ZONE 4 — Report download bar */}
      <div style={{
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--r-md)',
        padding: '16px 24px',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      }}>
        <div>
          <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>
            Weekly Health Report Ready
          </div>
          <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
            Includes mood analysis, AI predictions, care plan, and FHIR-compatible data
          </div>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            onClick={downloadHealthReport}
            style={{
              padding: '8px 18px', background: 'var(--navy-800)', color: 'white',
              border: 'none', borderRadius: 'var(--r-sm)', fontSize: '13px',
              fontWeight: 500, cursor: 'pointer', fontFamily: 'var(--font-sans)',
              transition: 'background 0.15s',
            }}
          >
            Download JSON Report
          </button>
          <button
            onClick={downloadFhir}
            style={{
              padding: '8px 18px', background: 'transparent',
              color: 'var(--blue-600)', border: '1px solid var(--blue-400)',
              borderRadius: 'var(--r-sm)', fontSize: '13px', fontWeight: 500,
              cursor: 'pointer', fontFamily: 'var(--font-sans)',
              transition: 'all 0.15s',
            }}
          >
            Export FHIR Format
          </button>
        </div>
      </div>
    </div>
  )
}
