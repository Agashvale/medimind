import { useState, useEffect } from 'react'
import { exportData, deleteAllData } from '../api'

function StatCard({ label, value, sub }) {
  return (
    <div style={{
      background: 'var(--surface-2)',
      border: '1px solid var(--border)',
      borderRadius: 'var(--r-md)',
      padding: '16px 20px',
    }}>
      <div style={{ fontSize: '10px', fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '6px' }}>
        {label}
      </div>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: '24px', fontWeight: 700, color: 'var(--navy-700)' }}>
        {value}
      </div>
      {sub && <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '3px' }}>{sub}</div>}
    </div>
  )
}

export default function PrivacyCenter() {
  const [userData, setUserData]   = useState(null)
  const [loading, setLoading]     = useState(true)
  const [deleting, setDeleting]   = useState(false)
  const [deleted, setDeleted]     = useState(false)
  const [exportHov, setExportHov] = useState(false)
  const [deleteHov, setDeleteHov] = useState(false)

  useEffect(() => {
    exportData()
      .then(d => { setUserData(d); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  const handleExport = () => {
    if (!userData) return
    const blob = new Blob([JSON.stringify(userData, null, 2)], { type: 'application/json' })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a')
    a.href = url
    a.download = `medimind_data_${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const moodCount   = userData?.mood_history?.length ?? 0
  const drugCount   = userData?.drug_checks?.length ?? 0

  const handleDelete = async () => {
    const msg = `Permanently delete all your MediMind data? This includes ${moodCount} sessions and ${drugCount} drug checks. This cannot be undone.`
    if (!window.confirm(msg)) return
    setDeleting(true)
    try {
      await deleteAllData()
      localStorage.removeItem('hasConsented')
      setDeleted(true)
      setUserData(null)
    } catch {
      alert('Delete failed. Please try again.')
    } finally {
      setDeleting(false)
    }
  }

  const consentDate = userData?.consent?.[0]?.recorded_at?.slice(0, 10) ?? null

  return (
    <div style={{ flex: 1, overflowY: 'auto', padding: '24px 28px' }}>
      {/* Page title */}
      <div style={{ marginBottom: '24px' }}>
        <div className="label" style={{ marginBottom: '6px' }}>Module 04</div>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: '24px', fontWeight: 700, color: 'var(--text-primary)' }}>Privacy Center</div>
        <div style={{ fontSize: '14px', color: 'var(--text-secondary)', marginTop: '4px' }}>
          Full transparency and control over your data &mdash; export, review, or delete at any time
        </div>
      </div>

      {deleted ? (
        <div style={{
          background: 'var(--surface)', border: '1px solid var(--border)',
          borderRadius: 'var(--r-lg)', padding: '40px', textAlign: 'center',
          boxShadow: 'var(--shadow-md)',
        }}>
          <div style={{ fontSize: '32px', marginBottom: '16px' }}>✓</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>
            All data deleted
          </div>
          <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '20px' }}>
            Your consent record and all session data have been permanently removed.
            Reload the page to start a fresh session.
          </div>
          <button
            onClick={() => window.location.reload()}
            style={{
              padding: '10px 24px', background: 'var(--navy-800)', color: '#fff',
              border: 'none', borderRadius: 'var(--r-md)', fontSize: '14px',
              fontWeight: 500, fontFamily: 'var(--font-sans)', cursor: 'pointer',
            }}
          >
            Reload
          </button>
        </div>
      ) : (
        <>
          {/* Data summary */}
          <div style={{
            background: 'var(--surface)', border: '1px solid var(--border)',
            borderRadius: 'var(--r-lg)', padding: '24px', marginBottom: '20px',
            boxShadow: 'var(--shadow-md)',
          }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '16px' }}>
              Your Data Summary
            </div>

            {loading ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '24px' }}>
                <div style={{ width: 18, height: 18, border: '2px solid var(--border)', borderTopColor: 'var(--blue-500)', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
                <StatCard label="Mood Sessions" value={moodCount} sub="check-ins recorded" />
                <StatCard label="Drug Checks"   value={drugCount} sub="safety checks run" />
                <StatCard label="Consent Given" value={consentDate ?? '—'} sub="privacy accepted" />
              </div>
            )}
          </div>

          {/* AI Transparency */}
          <div style={{
            background: 'var(--surface)', border: '1px solid var(--border)',
            borderRadius: 'var(--r-lg)', padding: '24px', marginBottom: '20px',
            boxShadow: 'var(--shadow-md)',
          }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '12px' }}>
              AI Transparency
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
              <div>
                <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>Model & Engine</div>
                <div style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                  MediMind uses Groq-hosted LLaMA-3 (8B/70B) for clinical reasoning and Dr. Maya's therapeutic dialogue.
                </div>
              </div>
              <div>
                <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>Privacy Protocol</div>
                <div style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                  Data is processed transiently. No personal health information is used to train these models.
                </div>
              </div>
            </div>
          </div>

          {/* Rights actions */}
          <div style={{
            background: 'var(--surface)', border: '1px solid var(--border)',
            borderRadius: 'var(--r-lg)', padding: '24px', marginBottom: '20px',
            boxShadow: 'var(--shadow-md)',
          }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '6px' }}>
              Your Data Rights
            </div>
            <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '20px', lineHeight: 1.6 }}>
              Under GDPR and applicable privacy frameworks, you have the right to access, export, and permanently erase your data.
            </div>

            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <button
                onClick={handleExport}
                disabled={loading || !userData}
                onMouseEnter={() => setExportHov(true)}
                onMouseLeave={() => setExportHov(false)}
                style={{
                  padding: '11px 20px',
                  background: exportHov ? 'var(--navy-700)' : 'var(--navy-800)',
                  color: '#fff', border: 'none',
                  borderRadius: 'var(--r-md)',
                  fontSize: '13px', fontWeight: 500,
                  fontFamily: 'var(--font-sans)',
                  cursor: loading || !userData ? 'not-allowed' : 'pointer',
                  opacity: loading || !userData ? 0.5 : 1,
                  transition: 'background 0.15s',
                }}
              >
                Export My Data (JSON)
              </button>

              <button
                onClick={handleDelete}
                disabled={deleting}
                onMouseEnter={() => setDeleteHov(true)}
                onMouseLeave={() => setDeleteHov(false)}
                style={{
                  padding: '11px 20px',
                  background: deleteHov ? '#FEF2F2' : 'transparent',
                  color: deleteHov ? '#B91C1C' : 'var(--text-secondary)',
                  border: `1px solid ${deleteHov ? '#FCA5A5' : 'var(--border)'}`,
                  borderRadius: 'var(--r-md)',
                  fontSize: '13px', fontWeight: 500,
                  fontFamily: 'var(--font-sans)',
                  cursor: deleting ? 'not-allowed' : 'pointer',
                  opacity: deleting ? 0.6 : 1,
                  transition: 'all 0.15s',
                }}
              >
                {deleting ? 'Deleting...' : 'Delete All My Data'}
              </button>
            </div>
          </div>

          {/* Privacy notice */}
          <div style={{
            padding: '16px 20px',
            background: 'var(--surface-2)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--r-md)',
            fontSize: '12px', color: 'var(--text-muted)', lineHeight: 1.75,
          }}>
            <strong style={{ color: 'var(--text-secondary)' }}>Data storage:</strong> All data is stored in a local SQLite database on your device. No data is sent to external servers except for AI processing (anonymized conversation text sent to Groq API when configured). Voice recordings are processed transiently and not stored.
          </div>
        </>
      )}
    </div>
  )
}
