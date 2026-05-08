import { useState, useRef, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Brain,
  Mic,
  MicOff,
  Send,
  Trash2,
  Volume2,
  VolumeX,
  Sparkles,
  History,
  TrendingUp,
  TrendingDown,
  Minus,
  Calendar,
  AlertCircle,
  Phone
} from 'lucide-react'
import {
  ResponsiveContainer, AreaChart, Area,
  XAxis, YAxis, Tooltip,
} from 'recharts'
import DOMPurify from 'dompurify'
import { sendChat, postTranscribe, getMoodHistory, deleteMoodHistory, getWeeklyReport } from '../api'

const MOOD_COLORS = {
  GOOD: '#10B981', NORMAL: '#10B981',
  OKAY: '#F59E0B', CONCERN: '#F59E0B',
  DISTRESSED: '#EF4444', CRISIS: '#B91C1C',
}

const QUICK_OPTS = [
  { label: 'Feeling Well', text: "I'm feeling really well today — things are going well!" },
  { label: 'Good',         text: "I'm feeling pretty good today." },
  { label: 'Okay',         text: "I'm feeling okay, just going through the motions." },
  { label: 'Stressed',     text: "I'm feeling stressed and overwhelmed right now." },
  { label: 'Low',          text: "I'm feeling sad and really low today." },
]

const SESSION_TIMEOUT_MS = 30 * 60 * 1000

const TREND_ICON = { improving: TrendingUp, declining: TrendingDown, stable: Minus }
const TREND_COLOR = { improving: '#10B981', declining: '#EF4444', stable: '#64748B' }

function MsgContent({ text }) {
  const html = text
    .replace(/\[MOOD_DATA:.*?\]/g, '')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/^#{1,3} (.+)/gm, '<strong>$1</strong>')
    .replace(/\n\n/g, '</p><p>')
    .replace(/\n/g, '<br/>')

  const sanitizedHtml = DOMPurify.sanitize(`<p>${html}</p>`, {
    ALLOWED_TAGS: ['p', 'strong', 'em', 'br'],
    ALLOWED_ATTR: []
  })

  return (
    <div
      style={{ fontSize: '15px', lineHeight: 1.7 }}
      dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
    />
  )
}

function TypingDots() {
  return (
    <div style={{ display: 'flex', gap: '5px', padding: '10px 4px', alignItems: 'center' }}>
      {[0, 1, 2].map(i => (
        <motion.div
          key={i}
          animate={{ scale: [0.7, 1.1, 0.7], opacity: [0.4, 1, 0.4] }}
          transition={{ repeat: Infinity, duration: 1.2, delay: i * 0.2 }}
          style={{ width: '7px', height: '7px', borderRadius: '50%', background: 'var(--blue-400)' }}
        />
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

  const bottomRef       = useRef(null)
  const mediaRecRef     = useRef(null)
  const chunksRef       = useRef([])
  const sessionTimerRef = useRef(null)

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages, loading])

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

    const userMsg = { role: 'user', content: msg }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setLoading(true)
    try {
      const res  = await sendChat(msg, messages)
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
        setMessages(prev => [...prev, { role: 'assistant', content: "I'm not able to respond to that message. If you're in distress, please reach out to a crisis line." }])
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
        } catch { setMicAlert('error') }
        finally { setLoading(false) }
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
  }))

  const avgScore = history.length
    ? (history.reduce((s, e) => s + (e.mood_score ?? 0), 0) / history.length).toFixed(1)
    : '—'

  const showCrisisBanner = messages.some(m => m.mood === 'CRISIS')

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      style={{ flex: 1, overflowY: 'auto', padding: 'var(--content-padding)', background: '#F8FAFC', display: 'flex', flexDirection: 'column' }}
      className="custom-scrollbar"
    >
      <AnimatePresence>
        {showCrisisBanner && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            style={{ overflow: 'hidden', marginBottom: '24px' }}
          >
            <div style={{
              background: 'var(--red-500)',
              color: '#FFF',
              borderRadius: '16px',
              padding: '24px',
              display: 'flex',
              gap: '20px',
              alignItems: 'center',
              boxShadow: '0 12px 24px rgba(239, 68, 68, 0.2)'
            }}>
              <div style={{ background: 'rgba(255,255,255,0.2)', width: 56, height: 56, borderRadius: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Phone size={32} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: '18px', fontWeight: 700, marginBottom: '4px' }}>Immediate Support Available</div>
                <div style={{ fontSize: '14px', opacity: 0.9 }}>You are not alone. Please consider reaching out to the Korea Crisis Line at <strong style={{ textDecoration: 'underline' }}>1393</strong> (available 24/7).</div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid-stack-tablet" style={{ display: 'grid', gridTemplateColumns: '1fr 400px', gap: '32px', flex: 1, minHeight: 0 }}>

        {/* Main Chat Interface */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div className="card-premium" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            {/* Dr. Maya Header */}
            <div style={{ padding: '24px', background: 'var(--navy-900)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <div style={{ position: 'relative' }}>
                  <div style={{ width: 52, height: 52, borderRadius: '18px', background: 'linear-gradient(135deg, var(--navy-600), var(--navy-800))', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(255,255,255,0.1)' }}>
                    <Brain size={28} color="var(--blue-400)" />
                  </div>
                  <div style={{ position: 'absolute', bottom: -2, right: -2, width: 14, height: 14, borderRadius: '50%', background: '#10B981', border: '3px solid var(--navy-900)' }} />
                </div>
                <div>
                  <h3 style={{ color: '#FFF', fontSize: '18px' }}>Dr. Maya Chen</h3>
                  <div style={{ fontSize: '12px', color: 'rgba(255,255,255,0.4)', marginTop: '2px', fontWeight: 500 }}>Mental Health & Emotional Intelligence</div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  onClick={() => setVoiceMode(!voiceMode)}
                  style={{ background: voiceMode ? 'rgba(59, 130, 246, 0.2)' : 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', padding: '10px', borderRadius: '12px', cursor: 'pointer', color: voiceMode ? 'var(--blue-300)' : '#FFF' }}
                >
                  {voiceMode ? <Volume2 size={20} /> : <VolumeX size={20} />}
                </button>
                <button
                  onClick={clearChat}
                  style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', padding: '10px', borderRadius: '12px', cursor: 'pointer', color: '#FFF' }}
                >
                  <Trash2 size={20} />
                </button>
              </div>
            </div>

            {/* Chat Body */}
            <div style={{ flex: 1, overflowY: 'auto', padding: 'var(--content-padding)', display: 'flex', flexDirection: 'column', gap: '24px', background: 'var(--surface-2)' }} className="custom-scrollbar">
              <AnimatePresence>
                {messages.length === 0 && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}
                  >
                    <div style={{ maxWidth: '340px' }}>
                      <div style={{ width: 80, height: 80, borderRadius: '32px', background: 'var(--surface)', margin: '0 auto 24px', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 8px 30px rgba(0,0,0,0.04)' }}>
                        <Sparkles size={40} color="var(--blue-400)" />
                      </div>
                      <h2 style={{ fontSize: '20px', marginBottom: '12px' }}>How are you feeling today?</h2>
                      <p style={{ fontSize: '14px', color: 'var(--text-tertiary)', lineHeight: 1.6 }}>Share whatever is on your mind. This is a private, judgement-free space for your emotional well-being.</p>
                    </div>
                  </motion.div>
                )}

                {messages.map((msg, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 10, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    style={{
                      display: 'flex',
                      flexDirection: msg.role === 'user' ? 'row-reverse' : 'row',
                      gap: '16px',
                      alignItems: 'flex-start'
                    }}
                  >
                    <div style={{
                      width: 36, height: 36, borderRadius: '12px', flexShrink: 0,
                      background: msg.role === 'user' ? 'var(--blue-600)' : 'var(--navy-900)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: '#FFF', fontSize: '12px', fontWeight: 700
                    }}>
                      {msg.role === 'user' ? 'U' : 'M'}
                    </div>
                    <div style={{
                      maxWidth: '75%',
                      padding: '16px 20px',
                      borderRadius: '20px',
                      background: msg.role === 'user' ? 'linear-gradient(135deg, var(--blue-600), var(--blue-700))' : '#FFF',
                      boxShadow: msg.role === 'user' ? '0 8px 20px rgba(37, 99, 235, 0.2)' : '0 4px 15px rgba(0,0,0,0.03)',
                      color: msg.role === 'user' ? '#FFF' : 'var(--text-primary)',
                      border: msg.role === 'assistant' ? '1px solid var(--border)' : 'none',
                    }}>
                      <MsgContent text={msg.content} />
                      {msg.mood && (
                        <div style={{
                          marginTop: '12px', paddingTop: '12px',
                          borderTop: `1px solid ${msg.role === 'user' ? 'rgba(255,255,255,0.1)' : 'var(--surface-3)'}`,
                          display: 'flex', alignItems: 'center', gap: '8px'
                        }}>
                          <div style={{ width: 8, height: 8, borderRadius: '50%', background: MOOD_COLORS[msg.mood] || 'var(--blue-400)' }} />
                          <span style={{ fontSize: '10px', fontWeight: 700, letterSpacing: '0.05em', color: msg.role === 'user' ? '#FFF' : 'var(--text-tertiary)', textTransform: 'uppercase' }}>
                            {msg.mood} &mdash; {msg.score}/10
                          </span>
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))}

                {loading && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ display: 'flex', gap: '16px' }}>
                    <div style={{ width: 36, height: 36, borderRadius: '12px', background: 'var(--navy-900)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FFF', fontWeight: 700 }}>M</div>
                    <div style={{ background: '#FFF', borderRadius: '20px', padding: '12px 16px', border: '1px solid var(--border)' }}>
                      <TypingDots />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
              <div ref={bottomRef} />
            </div>

            {/* Input Area */}
            <div style={{ padding: '24px 32px 32px', background: '#FFF', borderTop: '1px solid var(--border)' }}>
              {/* Quick Actions */}
              <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', marginBottom: '20px', paddingBottom: '4px' }} className="no-scrollbar">
                {QUICK_OPTS.map((opt, idx) => (
                  <button
                    key={idx}
                    onClick={() => sendMessage(opt.text)}
                    disabled={loading}
                    style={{
                      whiteSpace: 'nowrap',
                      padding: '8px 16px',
                      background: 'var(--surface-2)',
                      border: '1px solid var(--border)',
                      borderRadius: '12px',
                      fontSize: '13px',
                      fontWeight: 600,
                      color: 'var(--text-secondary)',
                      cursor: 'pointer',
                      transition: 'all 0.2s'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = 'var(--blue-400)';
                      e.currentTarget.style.background = '#FFF';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = 'var(--border)';
                      e.currentTarget.style.background = 'var(--surface-2)';
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                <div style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  background: 'var(--surface-2)',
                  border: `2px solid ${inputFocused ? 'var(--blue-500)' : 'transparent'}`,
                  borderRadius: '16px',
                  padding: '6px 12px',
                  transition: 'all 0.2s'
                }}>
                  <input
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onFocus={() => setInputFocused(true)}
                    onBlur={() => setInputFocused(false)}
                    onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
                    placeholder="Describe your current state..."
                    style={{ flex: 1, border: 'none', background: 'transparent', padding: '10px', fontSize: '15px', outline: 'none', color: 'var(--text-primary)' }}
                  />
                  {voiceMode && (
                    <button
                      onClick={recording ? stopRecording : startRecording}
                      style={{ background: recording ? 'var(--red-500)' : 'var(--blue-500)', border: 'none', width: 36, height: 36, borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#FFF' }}
                    >
                      {recording ? <MicOff size={18} /> : <Mic size={18} />}
                    </button>
                  )}
                </div>
                <button
                  onClick={() => sendMessage()}
                  disabled={!input.trim() || loading}
                  style={{
                    background: 'var(--navy-900)',
                    color: '#FFF',
                    border: 'none',
                    padding: '16px 24px',
                    borderRadius: '16px',
                    fontWeight: 700,
                    fontSize: '14px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    cursor: (!input.trim() || loading) ? 'not-allowed' : 'pointer',
                    opacity: (!input.trim() || loading) ? 0.6 : 1,
                    transition: 'transform 0.2s'
                  }}
                  onMouseEnter={(e) => !loading && (e.currentTarget.style.transform = 'translateY(-2px)')}
                  onMouseLeave={(e) => !loading && (e.currentTarget.style.transform = 'translateY(0)')}
                >
                  Send <Send size={16} />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar: Analytics & History */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

          {/* Trend Card */}
          <div className="card-premium" style={{ padding: '24px' }}>
            <h3 style={{ fontSize: '16px', display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '24px' }}>
              <TrendingUp size={20} color="var(--blue-600)" />
              Mood Analysis
            </h3>

            {histLoading ? (
              <div style={{ height: 180, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div style={{ width: 30, height: 30, border: '3px solid var(--border)', borderTopColor: 'var(--blue-500)', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
              </div>
            ) : history.length > 0 ? (
              <>
                <div style={{ height: 180, width: '100%', marginBottom: '24px' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                      <defs>
                        <linearGradient id="colorMood" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="var(--blue-600)" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="var(--blue-600)" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="date" hide />
                      <YAxis hide domain={[0, 10]} />
                      <Tooltip
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 25px rgba(0,0,0,0.1)', fontSize: '12px' }}
                      />
                      <Area type="monotone" dataKey="score" stroke="var(--blue-600)" strokeWidth={3} fillOpacity={1} fill="url(#colorMood)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div style={{ padding: '16px', background: 'var(--surface-2)', borderRadius: '16px', border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', marginBottom: '4px' }}>Avg Score</div>
                    <div style={{ fontSize: '20px', fontWeight: 700, color: 'var(--navy-900)' }}>{avgScore}</div>
                  </div>
                  <div style={{ padding: '16px', background: 'var(--surface-2)', borderRadius: '16px', border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', marginBottom: '4px' }}>Trend</div>
                    {weeklyReport ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '20px', fontWeight: 700, color: TREND_COLOR[weeklyReport.trend] }}>
                        {weeklyReport.trend === 'improving' ? <TrendingUp size={20} /> : weeklyReport.trend === 'declining' ? <TrendingDown size={20} /> : <Minus size={20} />}
                        {weeklyReport.avg_score}
                      </div>
                    ) : <div style={{ fontSize: '20px', fontWeight: 700 }}>--</div>}
                  </div>
                </div>
              </>
            ) : (
              <div style={{ height: 180, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
                <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Complete more sessions to unlock advanced analytics.</p>
              </div>
            )}
          </div>

          {/* History Card */}
          <div className="card-premium" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <div style={{ padding: '24px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: '16px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <History size={20} color="var(--text-tertiary)" />
                Session History
              </h3>
              <button
                onClick={async () => { if(confirm('Wipe history?')) { await deleteMoodHistory(); loadHistory(); loadWeeklyReport(); } }}
                style={{ background: 'none', border: 'none', color: 'var(--red-500)', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
              >
                Clear
              </button>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: '12px' }} className="custom-scrollbar">
              {history.length === 0 ? (
                <div style={{ padding: '40px 24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
                  No historical data found.
                </div>
              ) : (
                history.map((item, idx) => (
                  <div key={idx} style={{
                    padding: '16px',
                    borderRadius: '12px',
                    marginBottom: '8px',
                    background: '#FFF',
                    border: '1px solid var(--border)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{ width: 10, height: 10, borderRadius: '50%', background: MOOD_COLORS[item.mood_level] || 'var(--blue-400)' }} />
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--navy-900)' }}>{item.mood_level}</div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Calendar size={10} /> {new Date(item.timestamp).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                    <div style={{ fontSize: '16px', fontWeight: 700, color: 'var(--blue-600)' }}>{item.mood_score}<span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>/10</span></div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  )
}
