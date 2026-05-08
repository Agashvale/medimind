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
import { motion, AnimatePresence } from 'framer-motion'
import { AlertTriangle } from 'lucide-react'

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
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', background: '#F8FAFC' }}>
      <Sidebar status={status} activeTab={tab} onTabChange={setTab} />

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <Header status={status} />

        {/* Disclaimer - Now more subtle and elegant */}
        <div style={{
          background: '#FFFBEB',
          borderBottom: '1px solid #FDE68A',
          padding: '8px 32px',
          fontSize: '11px',
          color: '#92400E',
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          <AlertTriangle size={14} color="#D97706" />
          <span>
            <strong>Medical Disclaimer:</strong>&nbsp;
            MediMind provides informational support only and does not constitute medical advice.
            Consult a qualified healthcare professional for medical decisions.
          </span>
        </div>

        {/* Content Area */}
        <main style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column', position: 'relative' }}>
          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
            >
              {tab === 'twin'      && <DigitalTwin />}
              {tab === 'mindcheck' && <MindCheck statusData={status} />}
              {tab === 'medsafe'   && <MedSafe />}
              {tab === 'noteease'  && <NoteEase />}
              {tab === 'privacy'   && <PrivacyCenter />}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  )
}
