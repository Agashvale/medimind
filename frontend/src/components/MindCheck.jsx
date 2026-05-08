import { useState, useRef, useEffect, useCallback } from 'react'
import { Brain, Mic, MicOff, Send, Trash2 } from 'lucide-react'
import {
  ResponsiveContainer, LineChart, Line,
  XAxis, YAxis, Tooltip,
} from 'recharts'
import { sendChat, postTranscribe, getMoodHistory, deleteMoodHistory, getWeeklyReport } from '../api'

const MOOD_COLORS = {
  GOOD: '#22C55E', NORMAL: '#22C55E',
  OKAY: '#F59E0B', CONCERN: '#F59E0B',
  DISTRESSED: '#F97316', CRISIS: '#EF4444',
}

const QUICK_OPTS = [
  { label: 'Feeling Well', text: "I'm feeling really well today — things are going well!" },
  { label: 'Good',         text: "I'm feeling pretty good today." },
  { label: 'Okay',         text: "I'm feeling okay, just going through the motions." },
  { label: 'Stressed',     text: "I'm feeling stressed and overwhelmed right now." },
  { label: 'Low',          text: "I'm feeling sad and really low today." },
]

const SESSION_TIMEOUT_MS = 30 * 60 * 1000

const TREND_ARROW = { improving: '↑', declining: '↓', stable: '→' }
const TREND_COLOR = { improving: '#22C55E', declining: '#F97316', stable: '#9AA5B4' }

function QuickBtn({ label, onClick, disabled }) {
  const [hov, setHov] = useState(false)
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        padding: '5px 12px',
        background: hov ? 'var(--blue-50)' : 'var(--surface-2)',
        border: `1px solid ${hov ? 'var(--blue-400)' : 'var(--border)'}`,
        borderRadius: 'var(--r-full)',
        fontSize: '12px', fontWeight: 500,
        color: hov ? 'var(--blue-600)' : 'var(--text-secondary)',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.5 : 1,
        transition: 'all 0.15s',
        whiteSpace: 'nowrap',
        fontFamily: 'var(--font-sans)',
      }}
    >
      {label}
    </button>
  )
}

function MsgContent({ text }) {
  const html = text
    .replace(/\[MOOD_DATA:.*?\]/g, '')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/^#{1,3} (.+)/gm, '<strong>$1</strong>')
    .replace(/\n\n/g, '</p><p>')
    .replace(/\n/g, '<br/>')
  return (
    <div
      style={{ fontSize: '14px', lineHeight: 1.7 }}
      dangerouslySetInnerHTML={{ __html: `<p>${html}</p>` }}
    />
  )
}

function TypingDots() {
  return (
    <div style={{ display: 'flex', gap: '4px', padding: '6px 2px', alignItems: 'center' }}>
      {[0, 1, 2].map(i => (
        <div key={i} style={{
          width: '6px', height: '6px', borderRadius: '50%',
          background: 'var(--text-muted)',
          animation: `dotBounce 1.2s ease ${i * 0.2}s infinite`,
        }} />
      ))}
    </div>
  )
}

export default function MindCheck({ statusData = null }) {
  const [messages, setMessages]         = useState([])
  const [input, setInput]               = useState('')
  const [loading, setLoading]           = useState(false)
  const [voiceMode, setVoiceMode]       = useState(false)
  const [autoSpeak, setAutoSpeak]       = useState(true)
  const [recording, setRecording]       = useState(false)
  const [micAlert, setMicAlert]         = useState('')
  const [history, setHistory]           = useState([])
  const [histStats, setHistStats]       = useState(null)
  const [histLoading, setHistLoading]   = useState(true)
  const [weeklyReport, setWeeklyReport] = useState(null)
  const [sessionEnded, setSessionEnded] = useState(false)
  const [inputFocused, setInputFocused] = useState(false)
  const [sendHov, setSendHov]           = useState(false)
  const [clearHov, setClearHov]         = useState(false)
  const [clearHistHov, setClearHistHov] = useState(false)
  const [micHov, setMicHov]             = useState(false)

  const bottomRef       = useRef(null)
  const mediaRecRef     = useRef(null)
  const chunksRef       = useRef([])
  const sessionTimerRef = useRef(null)

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages, loading])

  // Session timeout — starts on first message, resets on each subsequent message
  const resetSessionTimer = useCallback(() => {
    clearTimeout(sessionTimerRef.current)
    sessionTimerRef.current = setTimeout(() => {
      setSessionEnded(true)
      window.speechSynthesis?.cancel()
    }, SESSION_TIMEOUT_MS)
  }, [])

  useEffect(() => () => clearTimeout(sessionTimerRef.current), [])

  const loadHistory = useCallback(async () => {
    setHistLoading(true)
    try {
      const d = await getMoodHistory(20)
      setHistory(d.history ?? [])
      setHistStats(d.stats ?? null)
    } catch { /* offline */ }
    finally { setHistLoading(false) }
  }, [])

  const loadWeeklyReport = useCallback(async () => {
    try {
      const d = await getWeeklyReport()
      setWeeklyReport(d)
    } catch {}
  }, [])

  useEffect(() => { loadHistory() }, [loadHistory])
  useEffect(() => { loadWeeklyReport() }, [loadWeeklyReport])

  const speak = (text) => {
    if (!autoSpeak || !voiceMode) return
    window.speechSynthesis?.cancel()
    const clean = text.replace(/\[MOOD_DATA:.*?\]/g, '').replace(/[*#_`]/g, '').slice(0, 600)
    const utt   = new SpeechSynthesisUtterance(clean)
    utt.lang    = 'en-GB'
    utt.rate    = 1.0
    window.speechSynthesis?.speak(utt)
  }

  const sendMessage = async (text) => {
    const msg = (text ?? input).trim()
    if (!msg || loading) return

    const priorMessages = messages
    const userMsg = { role: 'user', content: msg }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setLoading(true)
    try {
      const res  = await sendChat(msg, priorMessages)
      const data = res.data
      setMessages(prev => [...prev, {
        role:    'assistant',
        content: data.response,
        mood:    data.mood_level,
        score:   data.mood_score,
      }])
      speak(data.response)
      loadHistory()
      loadWeeklyReport()
      resetSessionTimer()
    } catch (err) {
      const detail = err.response?.data?.detail
      if (detail === 'content_filtered') {
        setMessages(prev => [...prev, { role: 'assistant', content: "I'm not able to respond to that message. If you're in distress, please reach out to a crisis line — Korea: 1393 (24/7)." }])
      } else if (err.response?.status === 429) {
        setMessages(prev => [...prev, { role: 'assistant', content: 'You have sent a lot of messages recently. Please take a short break and try again in a few minutes.' }])
      } else {
        setMessages(prev => [...prev, { role: 'assistant', content: 'Something went wrong. Please try again.' }])
      }
    } finally {
      setLoading(false)
    }
  }

  const startRecording = async () => {
    setMicAlert('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mr = new MediaRecorder(stream)
      chunksRef.current = []
      mr.ondataavailable = e => { if (e.data.size > 0) chunksRef.current.push(e.data) }
      mr.onstop = async () => {
        stream.getTracks().forEach(t => t.stop())
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' })
        if (blob.size < 8000) { setMicAlert('too_short'); return }
        setLoading(true)
        try {
          const data = await postTranscribe(blob)
          if (data.transcript) sendMessage(data.transcript)
        } catch (err) {
          const detail = err.response?.data?.detail
          setMicAlert(detail === 'too_short' ? 'too_short' : 'error')
        } finally { setLoading(false) }
      }
      mr.start()
      mediaRecRef.current = mr
      setRecording(true)
    } catch { setMicAlert('permission') }
  }

  const stopRecording = () => { mediaRecRef.current?.stop(); setRecording(false) }

  const clearChat = () => {
    setMessages([])
    setSessionEnded(false)
    clearTimeout(sessionTimerRef.current)
    window.speechSynthesis?.cancel()
  }

  const chartData = [...history].reverse().map(e => ({
    date:  e.timestamp?.slice(5, 10) ?? '',
    score: e.mood_score,
    level: e.mood_level,
  }))

  const avgScore = history.length
    ? (history.reduce((s, e) => s + (e.mood_score ?? 0), 0) / history.length).toFixed(1)
    : '—'

  const cardH           = 'calc(100vh - 170px)'
  const showCrisisBanner = messages.some(m => m.mood === 'CRISIS')
  const showTrendBanner  = statusData?.crisis_trend === true && !showCrisisBanner

  return (
    <div style={{ flex: 1, overflowY: 'auto', padding: '24px 28px', display: 'flex', flexDirection: 'column' }}>

      {/* Active crisis banner */}
      {showCrisisBanner && (
        <div className="animate-fade-up" style={{
          background: 'var(--red-100)', border: '1px solid var(--red-500)',
          borderLeft: '4px solid var(--red-700)',
          borderRadius: 'var(--r-lg)', padding: '16px 20px', marginBottom: '20px',
        }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--red-700)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 6 }}>
            Crisis Alert
          </div>
          <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 8 }}>
            You are not alone. Real support is available right now.
          </div>
          <div style={{ display: 'flex', gap: 24, fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 500, color: 'var(--red-700)', flexWrap: 'wrap' }}>
            <span>Crisis Line: 1393 (24/7)</span>
            <span>Counseling: 1577-0199</span>
            <span>Emergency: 119</span>
          </div>
        </div>
      )}

      {/* Declining trend banner */}
      {showTrendBanner && (
        <div className="animate-fade-up" style={{
          background: '#FFFBEB', border: '1px solid #FDE68A',
          borderLeft: '4px solid #F59E0B',
          borderRadius: 'var(--r-lg)', padding: '12px 18px', marginBottom: '20px',
          display: 'flex', alignItems: 'center', gap: '12px',
        }}>
          <span style={{ fontSize: '18px' }}>💛</span>
          <div>
            <div style={{ fontSize: '12px', fontWeight: 600, color: '#92400E', marginBottom: '2px' }}>
              We've noticed a pattern
            </div>
            <div style={{ fontSize: '12px', color: '#92400E', lineHeight: 1.5 }}>
              Your recent check-ins suggest you've been going through a difficult stretch. Dr. Maya is here whenever you're ready to talk.
            </div>
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: '24px', flex: 1, minHeight: 0 }}>

        {/* ── Chat card ── */}
        <div style={{
          background: 'var(--surface)',
          borderRadius: 'var(--r-lg)',
          boxShadow: 'var(--shadow-md)',
          border: '1px solid var(--border)',
          display: 'flex', flexDirection: 'column',
          height: cardH, overflow: 'hidden',
        }}>
          {/* Doctor header */}
          <div style={{
            background: 'var(--navy-800)',
            padding: '16px 20px',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            flexShrink: 0,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{
                width: '38px', height: '38px', borderRadius: '50%',
                background: 'var(--navy-600)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                border: '1.5px solid rgba(255,255,255,0.15)', flexShrink: 0,
              }}>
                <Brain size={18} color="rgba(255,255,255,0.8)" />
              </div>
              <div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '14px', fontWeight: 700, color: '#FFFFFF' }}>
                  Dr. Maya Chen, MD
                </div>
                <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.4)', marginTop: '2px' }}>
                  Psychiatrist &middot; Emotional Intelligence Specialist
                </div>
              </div>
            </div>
            <div style={{
              display: 'flex', alignItems: 'center', gap: '6px',
              background: 'rgba(34,197,94,0.12)',
              border: '1px solid rgba(34,197,94,0.25)',
              borderRadius: 'var(--r-full)',
              padding: '4px 10px',
            }}>
              <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#22C55E', animation: 'pulse 2s infinite' }} />
              <span style={{ fontSize: '10px', fontWeight: 600, color: '#22C55E', letterSpacing: '0.08em' }}>ONLINE</span>
            </div>
          </div>

          {/* Voice controls */}
          <div style={{
            padding: '10px 20px', borderBottom: '1px solid var(--border)',
            display: 'flex', alignItems: 'center', gap: '20px',
            background: 'var(--surface-2)', flexShrink: 0,
          }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
              <div style={{ position: 'relative', width: '34px', height: '18px' }}>
                <input
                  type="checkbox"
                  checked={voiceMode}
                  onChange={e => { setVoiceMode(e.target.checked); if (!e.target.checked) window.speechSynthesis?.cancel() }}
                  style={{ opacity: 0, width: 0, height: 0 }}
                />
                <div style={{
                  position: 'absolute', inset: 0, borderRadius: '9px',
                  background: voiceMode ? 'var(--blue-500)' : 'var(--border-2)',
                  transition: 'background 0.2s', cursor: 'pointer',
                }}>
                  <div style={{
                    position: 'absolute', top: '2px',
                    left: voiceMode ? '17px' : '2px',
                    width: '14px', height: '14px', borderRadius: '50%',
                    background: '#fff', transition: 'left 0.2s',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                  }} />
                </div>
              </div>
              <span style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>Voice Mode</span>
            </label>

            {voiceMode && (
              <>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                  <div style={{ position: 'relative', width: '34px', height: '18px' }}>
                    <input
                      type="checkbox"
                      checked={autoSpeak}
                      onChange={e => { setAutoSpeak(e.target.checked); if (!e.target.checked) window.speechSynthesis?.cancel() }}
                      style={{ opacity: 0, width: 0, height: 0 }}
                    />
                    <div style={{
                      position: 'absolute', inset: 0, borderRadius: '9px',
                      background: autoSpeak ? 'var(--blue-500)' : 'var(--border-2)',
                      transition: 'background 0.2s', cursor: 'pointer',
                    }}>
                      <div style={{
                        position: 'absolute', top: '2px',
                        left: autoSpeak ? '17px' : '2px',
                        width: '14px', height: '14px', borderRadius: '50%',
                        background: '#fff', transition: 'left 0.2s',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                      }} />
                    </div>
                  </div>
                  <span style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>Auto-Speak</span>
                </label>

                <button
                  onMouseEnter={() => setMicHov(true)}
                  onMouseLeave={() => setMicHov(false)}
                  onClick={recording ? stopRecording : startRecording}
                  disabled={loading}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '6px',
                    padding: '5px 12px',
                    background: recording ? 'var(--red-100)' : micHov ? 'var(--blue-50)' : 'transparent',
                    border: `1px solid ${recording ? 'var(--red-500)' : micHov ? 'var(--blue-400)' : 'var(--border)'}`,
                    borderRadius: 'var(--r-sm)',
                    fontSize: '12px', fontWeight: 500,
                    color: recording ? 'var(--red-700)' : micHov ? 'var(--blue-600)' : 'var(--text-secondary)',
                    cursor: loading ? 'not-allowed' : 'pointer',
                    transition: 'all 0.15s',
                  }}
                >
                  {recording ? <MicOff size={13} /> : <Mic size={13} />}
                  {recording ? 'Stop Recording' : 'Record'}
                </button>
              </>
            )}
          </div>

          {/* Mic alerts */}
          {micAlert && (
            <div style={{ padding: '8px 20px', background: 'var(--red-100)', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
              <span style={{ fontSize: 12, color: 'var(--red-700)' }}>
                {micAlert === 'too_short' && 'Recording too short — hold while speaking, then click Stop.'}
                {micAlert === 'error' && 'Transcription failed. Please try again.'}
                {micAlert === 'permission' && 'Microphone permission denied. Please allow access in browser settings.'}
              </span>
            </div>
          )}

          {/* Quick check-in */}
          <div style={{ padding: '12px 20px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
            <div className="label" style={{ marginBottom: '8px' }}>Quick Check-In</div>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {QUICK_OPTS.map(o => (
                <QuickBtn key={o.label} label={o.label} disabled={loading} onClick={() => sendMessage(o.text)} />
              ))}
            </div>
          </div>

          {/* Messages */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {sessionEnded ? (
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div style={{ textAlign: 'center', maxWidth: '320px' }}>
                  <div style={{ fontSize: '28px', marginBottom: '12px' }}>⏱</div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>
                    Session Ended
                  </div>
                  <div style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.7, marginBottom: '20px' }}>
                    Your session ended after 30 minutes of inactivity. Your conversation has been kept private — it was not saved to the server.
                  </div>
                  <button
                    onClick={clearChat}
                    style={{
                      padding: '10px 24px',
                      background: 'var(--navy-800)', color: '#fff',
                      border: 'none', borderRadius: 'var(--r-md)',
                      fontSize: '13px', fontWeight: 500,
                      fontFamily: 'var(--font-sans)', cursor: 'pointer',
                    }}
                  >
                    Start New Session
                  </button>
                </div>
              </div>
            ) : (
              <>
                {messages.length === 0 && !loading && (
                  <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <div style={{ textAlign: 'center', maxWidth: '300px' }}>
                      <div style={{
                        width: '44px', height: '44px', borderRadius: '50%',
                        background: 'var(--surface-3)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        margin: '0 auto 12px',
                      }}>
                        <Brain size={20} color="var(--text-muted)" />
                      </div>
                      <div style={{ fontSize: '14px', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px' }}>
                        Hi, I&apos;m Dr. Maya.
                      </div>
                      <div style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.7 }}>
                        This is a space where you can say what&apos;s actually on your mind.
                        Whatever you&apos;re carrying today, I&apos;m here to listen.
                      </div>
                    </div>
                  </div>
                )}

                {messages.map((msg, i) => (
                  <div key={i} className="animate-fade-up" style={{
                    display: 'flex',
                    justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
                    gap: '10px', alignItems: 'flex-start',
                  }}>
                    {msg.role === 'assistant' && (
                      <div style={{
                        width: '30px', height: '30px', borderRadius: '50%',
                        background: 'var(--navy-700)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        flexShrink: 0, fontSize: '12px',
                        color: 'rgba(255,255,255,0.7)',
                        fontFamily: 'var(--font-display)', fontWeight: 700,
                      }}>M</div>
                    )}
                    <div style={{
                      maxWidth: '72%',
                      padding: '12px 16px',
                      borderRadius: msg.role === 'user'
                        ? 'var(--r-lg) var(--r-lg) var(--r-xs) var(--r-lg)'
                        : 'var(--r-lg) var(--r-lg) var(--r-lg) var(--r-xs)',
                      background: msg.role === 'user' ? 'var(--navy-700)' : 'var(--surface-2)',
                      border: msg.role === 'user' ? 'none' : '1px solid var(--border)',
                      boxShadow: 'var(--shadow-xs)',
                      color: msg.role === 'user' ? '#FFFFFF' : 'var(--text-primary)',
                    }}>
                      <MsgContent text={msg.content} />
                      {msg.mood && (
                        <div style={{
                          marginTop: '8px', paddingTop: '8px',
                          borderTop: `1px solid ${msg.role === 'user' ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.06)'}`,
                          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        }}>
                          <span style={{ fontSize: '10px', fontWeight: 600, letterSpacing: '0.08em', color: MOOD_COLORS[msg.mood] ?? 'var(--text-muted)' }}>
                            {msg.mood}
                          </span>
                          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: msg.role === 'user' ? 'rgba(255,255,255,0.5)' : 'var(--text-muted)' }}>
                            {msg.score}/10
                          </span>
                        </div>
                      )}
                    </div>
                    {msg.role === 'user' && (
                      <div style={{
                        width: '30px', height: '30px', borderRadius: '50%',
                        background: 'var(--surface-3)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        flexShrink: 0, fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 600,
                      }}>U</div>
                    )}
                  </div>
                ))}

                {loading && (
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                    <div style={{
                      width: '30px', height: '30px', borderRadius: '50%',
                      background: 'var(--navy-700)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '12px', color: 'rgba(255,255,255,0.7)',
                      fontFamily: 'var(--font-display)', fontWeight: 700,
                    }}>M</div>
                    <div style={{
                      padding: '12px 16px', background: 'var(--surface-2)',
                      borderRadius: 'var(--r-lg)', border: '1px solid var(--border)',
                    }}>
                      <TypingDots />
                    </div>
                  </div>
                )}
                <div ref={bottomRef} />
              </>
            )}
          </div>

          {/* Input bar */}
          {!sessionEnded && (
            <div style={{ padding: '12px 16px', borderTop: '1px solid var(--border)', background: 'var(--surface)', flexShrink: 0 }}>
              <div style={{
                display: 'flex', gap: '8px', alignItems: 'center',
                background: 'var(--surface-2)',
                border: `1px solid ${inputFocused ? 'var(--blue-400)' : 'var(--border)'}`,
                borderRadius: 'var(--r-md)',
                padding: '4px 4px 4px 14px',
                transition: 'border-color 0.15s',
                boxShadow: inputFocused ? '0 0 0 3px rgba(33,150,243,0.10)' : 'none',
              }}>
                <input
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage() } }}
                  onFocus={() => setInputFocused(true)}
                  onBlur={() => setInputFocused(false)}
                  placeholder="Share how you are feeling with Dr. Maya..."
                  style={{
                    flex: 1, border: 'none', background: 'transparent',
                    fontSize: '14px', color: 'var(--text-primary)',
                    fontFamily: 'var(--font-sans)', outline: 'none',
                    padding: '8px 0',
                  }}
                />
                <div style={{ display: 'flex', gap: '4px', flexShrink: 0 }}>
                  <button
                    onClick={() => sendMessage()}
                    disabled={!input.trim() || loading}
                    onMouseEnter={() => setSendHov(true)}
                    onMouseLeave={() => setSendHov(false)}
                    style={{
                      padding: '8px 14px',
                      background: sendHov && input.trim() && !loading ? 'var(--navy-600)' : 'var(--navy-800)',
                      color: 'white', border: 'none',
                      borderRadius: 'var(--r-sm)',
                      cursor: !input.trim() || loading ? 'not-allowed' : 'pointer',
                      opacity: !input.trim() || loading ? 0.4 : 1,
                      transition: 'all 0.15s',
                      display: 'flex', alignItems: 'center', gap: '6px',
                      fontSize: '13px', fontWeight: 500,
                    }}
                  >
                    <Send size={13} />
                    Send
                  </button>
                  <button
                    onClick={clearChat}
                    onMouseEnter={() => setClearHov(true)}
                    onMouseLeave={() => setClearHov(false)}
                    title="Clear conversation"
                    style={{
                      padding: '8px 10px',
                      background: clearHov ? 'var(--surface-3)' : 'transparent',
                      border: `1px solid ${clearHov ? 'var(--border-2)' : 'transparent'}`,
                      borderRadius: 'var(--r-sm)',
                      cursor: 'pointer',
                      color: 'var(--text-muted)',
                      transition: 'all 0.15s',
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', textAlign: 'center', marginTop: '6px' }}>
                Conversations are private and stored only on your device
              </div>
            </div>
          )}
        </div>

        {/* ── Wellness journal ── */}
        <div style={{
          background: 'var(--surface)',
          borderRadius: 'var(--r-lg)',
          border: '1px solid var(--border)',
          boxShadow: 'var(--shadow-sm)',
          overflow: 'hidden',
          height: cardH,
          display: 'flex', flexDirection: 'column',
        }}>
          <div style={{ padding: '20px 20px 16px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
            <div className="label" style={{ marginBottom: '4px' }}>Wellness Journal</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)' }}>
              Mood Over Time
            </div>
          </div>

          <div style={{ flex: 1, overflowY: 'auto' }}>
            {histLoading ? (
              <div style={{ padding: '32px', display: 'flex', justifyContent: 'center' }}>
                <div style={{ width: 18, height: 18, border: '2px solid var(--border)', borderTopColor: 'var(--blue-500)', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
              </div>
            ) : history.length === 0 ? (
              <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
                <div style={{ fontSize: '28px', color: 'var(--border-2)', marginBottom: 8 }}>&mdash;</div>
                <div style={{ fontSize: '13px', marginBottom: 4 }}>No entries yet</div>
                <div style={{ fontSize: '12px' }}>Start chatting to begin tracking your wellness</div>
              </div>
            ) : (
              <>
                <div style={{ padding: '16px 4px 8px' }}>
                  <ResponsiveContainer width="100%" height={150}>
                    <LineChart data={chartData} margin={{ top: 4, right: 12, left: -24, bottom: 4 }}>
                      <XAxis dataKey="date" tick={{ fontSize: 9, fontFamily: 'var(--font-mono)', fill: 'var(--text-muted)' }} tickLine={false} axisLine={false} />
                      <YAxis domain={[0, 10]} tick={{ fontSize: 9, fontFamily: 'var(--font-mono)', fill: 'var(--text-muted)' }} tickLine={false} axisLine={false} ticks={[2, 5, 8]} />
                      <Tooltip
                        formatter={v => [`${v}/10`, 'Mood']}
                        contentStyle={{ fontFamily: 'var(--font-sans)', fontSize: 12, borderRadius: 8, border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)' }}
                      />
                      <Line
                        type="monotone" dataKey="score"
                        stroke="var(--navy-700)" strokeWidth={2.5}
                        dot={{ r: 4, fill: 'white', stroke: 'var(--navy-700)', strokeWidth: 2 }}
                        activeDot={{ r: 5 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                {/* Weekly report panel */}
                {weeklyReport && weeklyReport.sessions > 0 && (
                  <div style={{ margin: '0 12px 12px', padding: '14px 16px', background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 'var(--r-md)' }}>
                    <div className="label" style={{ marginBottom: '10px' }}>This Week</div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
                      <div>
                        <div style={{ fontSize: '9px', color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '3px' }}>Avg</div>
                        <div style={{ fontFamily: 'var(--font-display)', fontSize: '18px', fontWeight: 700, color: 'var(--navy-700)' }}>
                          {weeklyReport.avg_score ?? '—'}
                        </div>
                      </div>
                      <div>
                        <div style={{ fontSize: '9px', color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '3px' }}>Trend</div>
                        <div style={{ fontSize: '18px', fontWeight: 700, color: TREND_COLOR[weeklyReport.trend] ?? 'var(--text-muted)' }}>
                          {TREND_ARROW[weeklyReport.trend] ?? '→'}
                          <span style={{ fontSize: '10px', marginLeft: '4px', textTransform: 'capitalize', fontFamily: 'var(--font-sans)', fontWeight: 500 }}>
                            {weeklyReport.trend}
                          </span>
                        </div>
                      </div>
                      <div>
                        <div style={{ fontSize: '9px', color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '3px' }}>Forecast</div>
                        <div style={{ fontFamily: 'var(--font-display)', fontSize: '18px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                          {weeklyReport.prediction ?? '—'}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <div style={{ padding: '0 20px 16px', borderTop: '1px solid var(--border)', paddingTop: 16 }}>
                  <div className="label" style={{ marginBottom: '12px' }}>Recent Sessions</div>
                  {history.slice(0, 5).map((e, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--surface-3)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div style={{
                          width: '7px', height: '7px', borderRadius: '50%', flexShrink: 0,
                          background: MOOD_COLORS[e.mood_level] ?? '#9AA5B4',
                        }} />
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-tertiary)' }}>
                          {e.timestamp?.slice(0, 10)}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '10px', fontWeight: 600, letterSpacing: '0.06em', color: MOOD_COLORS[e.mood_level] ?? 'var(--text-muted)' }}>
                          {e.mood_level}
                        </span>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-muted)' }}>
                          {e.mood_score}/10
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Stats */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1px', background: 'var(--border)', borderTop: '1px solid var(--border)', flexShrink: 0 }}>
            {[
              { label: 'Sessions',  value: history.length },
              { label: 'Avg Score', value: avgScore !== '—' ? `${avgScore}/10` : '—' },
            ].map(s => (
              <div key={s.label} style={{ padding: '14px 16px', background: 'var(--surface-2)' }}>
                <div className="label" style={{ marginBottom: '4px' }}>{s.label}</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '22px', fontWeight: 700, color: 'var(--navy-700)' }}>
                  {s.value}
                </div>
              </div>
            ))}
          </div>

          <div style={{ padding: '10px 16px', flexShrink: 0 }}>
            <button
              onClick={async () => { await deleteMoodHistory(); loadHistory(); loadWeeklyReport() }}
              onMouseEnter={() => setClearHistHov(true)}
              onMouseLeave={() => setClearHistHov(false)}
              style={{
                width: '100%', padding: '8px',
                background: clearHistHov ? 'var(--surface-3)' : 'transparent',
                border: '1px solid var(--border)',
                borderRadius: 'var(--r-sm)',
                fontSize: '12px', fontWeight: 500,
                color: 'var(--text-tertiary)', cursor: 'pointer',
                transition: 'all 0.15s',
              }}
            >
              Clear History
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
