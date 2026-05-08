import { useState, useEffect } from 'react'
import { exportData, deleteAllData } from '../api'
import { Shield, Download, Trash2, Activity, CheckCircle, Lock } from 'lucide-react'

function StatCard({ label, value, sub, icon }) {
  return (
    <div className="card-premium" style={{
      padding: '24px',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      border: '1px solid var(--border)',
      boxShadow: 'var(--shadow-sm)'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
        <div style={{ color: 'var(--blue-500)', display: 'flex' }}>{icon}</div>
        <div style={{ fontSize: '11px', fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
          {label}
        </div>
      </div>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: '28px', fontWeight: 700, color: 'var(--navy-800)' }}>
        {value}
      </div>
      {sub && <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>{sub}</div>}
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

  const handleDelete = async () => {
    if (!window.confirm('Permanently delete all your MediMind data? This cannot be undone.')) return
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

  const moodCount   = userData?.mood_history?.length ?? 0
  const drugCount   = userData?.drug_checks?.length ?? 0
  const consentDate = userData?.consent?.[0]?.recorded_at?.slice(0, 10) ?? null

  return (
    <div style={{ flex: 1, overflowY: 'auto', padding: 'var(--content-padding)', maxWidth: '1000px', margin: '0 auto' }}>
      {/* Page title */}
      <div style={{ marginBottom: '40px' }}>
        <div className="label" style={{ marginBottom: '12px', display: 'inline-block' }}>Security & Governance</div>
        <h1 style={{
          fontFamily: 'var(--font-display)',
          fontSize: '2.5rem',
          fontWeight: 700,
          color: 'var(--navy-800)',
          marginBottom: '8px'
        }}>Data Sovereignty</h1>
        <p style={{ fontSize: '16px', color: 'var(--text-secondary)', maxWidth: '600px', lineHeight: 1.5 }}>
          Your health data belongs to you. We provide military-grade transparency and control over your digital medical footprint.
        </p>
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
              <div className="grid-stack-mobile" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px' }}>
                <StatCard
                  label="Cognitive Data"
                  value={moodCount}
                  sub="Encrypted check-ins"
                  icon={<Activity size={16} />}
                />
                <StatCard
                  label="Safety Records"
                  value={drugCount}
                  sub="Interaction audits"
                  icon={<Shield size={16} />}
                />
                <StatCard
                  label="Trust Record"
                  value={consentDate ? 'Verified' : 'Pending'}
                  sub={consentDate ? `Accepted ${consentDate}` : 'Consent required'}
                  icon={<CheckCircle size={16} />}
                />
              </div>
            )}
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

            <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
              <button
                onClick={handleExport}
                disabled={loading || !userData}
                onMouseEnter={() => setExportHov(true)}
                onMouseLeave={() => setExportHov(false)}
                style={{
                  padding: '12px 24px',
                  background: exportHov ? 'var(--navy-700)' : 'var(--navy-800)',
                  color: '#fff', border: 'none',
                  borderRadius: 'var(--r-md)',
                  fontSize: '14px', fontWeight: 600,
                  fontFamily: 'var(--font-sans)',
                  cursor: loading || !userData ? 'not-allowed' : 'pointer',
                  opacity: loading || !userData ? 0.5 : 1,
                  transition: 'all 0.2s ease',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  boxShadow: '0 4px 12px rgba(15, 23, 42, 0.15)'
                }}
              >
                <Download size={18} />
                Export Audit Log
              </button>

              <button
                onClick={handleDelete}
                disabled={deleting}
                onMouseEnter={() => setDeleteHov(true)}
                onMouseLeave={() => setDeleteHov(false)}
                style={{
                  padding: '12px 24px',
                  background: deleteHov ? '#FEF2F2' : 'transparent',
                  color: deleteHov ? '#B91C1C' : 'var(--text-secondary)',
                  border: `1px solid ${deleteHov ? '#FCA5A5' : 'var(--border)'}`,
                  borderRadius: 'var(--r-md)',
                  fontSize: '14px', fontWeight: 600,
                  fontFamily: 'var(--font-sans)',
                  cursor: deleting ? 'not-allowed' : 'pointer',
                  opacity: deleting ? 0.6 : 1,
                  transition: 'all 0.2s ease',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                <Trash2 size={18} />
                {deleting ? 'Purging...' : 'Purge All Records'}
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
