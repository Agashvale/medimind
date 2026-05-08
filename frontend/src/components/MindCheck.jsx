import React, { useState, useEffect } from 'react';
import { Brain, Send, Mic, Download, Trash2, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip } from 'recharts';
import useMindCheck from '../hooks/useMindCheck';
import { deleteMoodHistory } from '../api';

const MOOD_COLORS = {
  GOOD: '#22C55E',
  OKAY: '#F59E0B',
  DISTRESSED: '#F97316',
  CRISIS: '#EF4444',
};

const QUICK_OPTS = [
  { label: 'Feeling Well', text: "I'm feeling really well today — things are going well!" },
  { label: 'Good', text: "I'm feeling pretty good today." },
  { label: 'Okay', text: "I'm feeling okay, just going through the motions." },
  { label: 'Stressed', text: "I'm feeling stressed and overwhelmed right now." },
  { label: 'Low', text: "I'm feeling sad and really low today." },
];

const TypingIndicator = () => (
  <div style={{ display: 'flex', gap: '4px', padding: '12px 16px', background: 'white', borderRadius: '18px 18px 18px 4px', border: '1px solid var(--border)', width: 'fit-content' }}>
    <div className="dot-pulse" style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--navy-600)', animation: 'pulse 1.5s infinite 0s' }} />
    <div className="dot-pulse" style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--navy-600)', animation: 'pulse 1.5s infinite 0.3s' }} />
    <div className="dot-pulse" style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--navy-600)', animation: 'pulse 1.5s infinite 0.6s' }} />
  </div>
);

export default function MindCheck() {
  const {
    messages, input, setInput, loading,
    moodHistory, sessionExpired,
    turnCount, crisisDetected, setCrisis,
    messagesEndRef, sendMessage, clearConversation,
    exportConversation, loadMoodHistory, stats
  } = useMindCheck();

  const [sessionStartTime] = useState(new Date());

  const handleClearHistory = async () => {
    if (window.confirm(`Are you sure you want to clear all ${moodHistory.length} entries?`)) {
      await deleteMoodHistory();
      loadMoodHistory();
    }
  };

  const chartData = [...moodHistory].reverse().map(h => ({
    date: new Date(h.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
    score: h.mood_score
  }));

  if (sessionExpired) {
    return (
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)' }}>
        <div style={{ textAlign: 'center', padding: '40px', background: 'white', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-md)', maxWidth: '400px' }}>
          <div style={{ width: '80px', height: '80px', borderRadius: '50%', background: 'var(--navy)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '32px', margin: '0 auto 20px', fontFamily: 'var(--font-display)' }}>M</div>
          <h2 style={{ fontFamily: 'var(--font-display)', marginBottom: '12px' }}>Session Ended</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '14px', lineHeight: 1.6, marginBottom: '24px' }}>
            Your conversation was cleared to protect your privacy due to inactivity.
          </p>
          <button
            onClick={() => window.location.reload()}
            style={{ background: 'var(--navy)', color: 'white', border: 'none', padding: '12px 24px', borderRadius: 'var(--radius-md)', fontWeight: 600, cursor: 'pointer' }}
          >
            Start New Session
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flex: 1, height: '100%', overflow: 'hidden', padding: '20px', gap: '20px', background: 'var(--bg)' }}>

      {/* Crisis Banner */}
      {crisisDetected && (
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 100, background: '#FEE2E2', borderBottom: '2px solid #EF4444', padding: '16px 40px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', animation: 'slideDown 0.4s ease-out' }}>
          <div>
            <div style={{ fontWeight: 700, color: '#991B1B', fontSize: '16px' }}>We are here for you.</div>
            <div style={{ color: '#991B1B', fontSize: '14px' }}>You are not alone. Real support is available now.</div>
            <div style={{ fontSize: '13px', marginTop: '4px', color: '#B91C1C', fontWeight: 600 }}>
              Korea Crisis Line: 1393 (24/7, free) | Counseling: 1577-0199 | Emergency: 119
            </div>
          </div>
          <button
            onClick={() => setCrisis(false)}
            style={{ background: '#EF4444', color: 'white', border: 'none', padding: '8px 16px', borderRadius: 'var(--radius-md)', fontWeight: 600, cursor: 'pointer' }}
          >
            Continue talking with Dr. Maya
          </button>
        </div>
      )}

      {/* Left Column — Chat */}
      <div style={{ flex: 0.62, display: 'flex', flexDirection: 'column', background: 'white', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-md)', overflow: 'hidden', border: '1px solid var(--border)' }}>

        {/* Doctor Header */}
        <div style={{ background: 'var(--navy)', padding: '16px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={{ width: '42px', height: '42px', borderRadius: '50%', background: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--navy)', position: 'relative', overflow: 'hidden' }}>
              <span style={{ fontWeight: 700, fontSize: '20px', fontFamily: 'var(--font-display)', zIndex: 1 }}>M</span>
              <Brain size={24} style={{ position: 'absolute', opacity: 0.1, right: -4, bottom: -4 }} />
            </div>
            <div>
              <div style={{ color: 'white', fontWeight: 600, fontSize: '16px', fontFamily: 'var(--font-display)' }}>Dr. Maya Chen, MD</div>
              <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: '12px' }}>Psychiatrist · CBT · 15 years experience</div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(34,197,94,0.15)', padding: '6px 12px', borderRadius: '20px', border: '1px solid rgba(34,197,94,0.3)' }}>
            <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#22C55E', boxShadow: '0 0 8px #22C55E' }} />
            <span style={{ color: '#22C55E', fontSize: '11px', fontWeight: 700, letterSpacing: '0.05em' }}>ONLINE</span>
          </div>
        </div>

        {/* Session Bar */}
        <div style={{ padding: '8px 24px', background: 'var(--surface-2)', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', color: 'var(--text-muted)' }}>
          <div>Session 1 · {sessionStartTime.toLocaleDateString()} · {turnCount} turns</div>
          <div style={{ display: 'flex', gap: '16px' }}>
            <button onClick={exportConversation} style={{ background: 'transparent', border: 'none', color: 'var(--blue)', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Download size={12} /> Export
            </button>
            <span>Session ends in 30 min</span>
          </div>
        </div>

        {/* Chat Area */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {messages.length === 0 && !loading ? (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '40px' }}>
              <div style={{ width: '80px', height: '80px', borderRadius: '50%', background: 'var(--navy-light)', color: 'var(--navy)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '32px', marginBottom: '20px', border: '1px solid var(--blue-200)' }}>M</div>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '20px', marginBottom: '8px' }}>Hi, I am Dr. Maya.</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '14px', maxWidth: '280px', lineHeight: 1.6 }}>
                This is a space where you can say whatever is actually on your mind. I am here to listen.
              </p>
            </div>
          ) : (
            <>
              {messages.map((m, i) => (
                <div key={i} className="animate-fade-up" style={{ display: 'flex', flexDirection: 'column', alignItems: m.role === 'user' ? 'flex-end' : 'flex-start', gap: '6px' }}>
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', maxWidth: '85%', flexDirection: m.role === 'user' ? 'row-reverse' : 'row' }}>
                    <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: m.role === 'user' ? 'var(--navy-600)' : 'var(--navy)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: 700, flexShrink: 0 }}>
                      {m.role === 'user' ? 'U' : 'M'}
                    </div>
                    <div style={{
                      padding: '12px 16px',
                      borderRadius: m.role === 'user' ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                      background: m.role === 'user' ? 'var(--navy-700)' : 'white',
                      color: m.role === 'user' ? 'white' : 'var(--text-primary)',
                      border: m.role === 'user' ? 'none' : '1px solid var(--border)',
                      boxShadow: m.role === 'user' ? 'none' : 'var(--shadow-sm)',
                      fontSize: '14px',
                      lineHeight: 1.6,
                      whiteSpace: 'pre-wrap'
                    }}>
                      {m.content}
                    </div>
                  </div>
                  {m.role === 'assistant' && m.mood && (
                    <div style={{ marginLeft: '42px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: MOOD_COLORS[m.mood] }} />
                      <span style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.05em' }}>
                        {m.mood} {m.score}/10
                      </span>
                    </div>
                  )}
                </div>
              ))}
              {loading && (
                <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                  <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--navy)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: 700, flexShrink: 0 }}>M</div>
                  <TypingIndicator />
                </div>
              )}
            </>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input area */}
        <div style={{ padding: '20px 24px', borderTop: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', flexWrap: 'wrap' }}>
            {QUICK_OPTS.map(opt => (
              <button
                key={opt.label}
                onClick={() => sendMessage(opt.text)}
                style={{ padding: '6px 14px', borderRadius: '20px', border: '1px solid var(--border)', background: 'white', fontSize: '12px', color: 'var(--text-secondary)', cursor: 'pointer', transition: 'all 0.2s' }}
                onMouseOver={e => { e.target.style.borderColor = 'var(--blue)'; e.target.style.color = 'var(--blue)'; }}
                onMouseOut={e => { e.target.style.borderColor = 'var(--border)'; e.target.style.color = 'var(--text-secondary)'; }}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: '12px', alignItems: 'center', background: 'var(--surface-2)', padding: '6px 6px 6px 16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)', transition: 'border-color 0.2s' }}>
            <button aria-label="Voice Mode" style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
              <Mic size={18} />
            </button>
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && sendMessage()}
              placeholder="Share how you are feeling..."
              style={{ flex: 1, border: 'none', background: 'transparent', fontSize: '14px', outline: 'none', color: 'var(--text-primary)' }}
            />
            <button
              aria-label="Send"
              onClick={() => sendMessage()}
              disabled={loading || !input.trim()}
              style={{ background: 'var(--navy)', color: 'white', border: 'none', width: '36px', height: '36px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', opacity: (loading || !input.trim()) ? 0.6 : 1 }}
            >
              <Send size={16} />
            </button>
          </div>
          <div style={{ textAlign: 'center', fontSize: '10px', color: 'var(--text-muted)', marginTop: '10px' }}>
            Conversations are private and stored only on device
          </div>
        </div>
      </div>

      {/* Right Column — Wellness Journal */}
      <div style={{ flex: 0.38, display: 'flex', flexDirection: 'column', background: 'white', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-sm)', border: '1px solid var(--border)', padding: '24px' }}>
        <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '4px' }}>Wellness Journal</div>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '24px', marginBottom: '24px', color: 'var(--navy)' }}>Mood Over Time</h2>

        <div style={{ height: '200px', width: '100%', marginBottom: '32px' }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <XAxis dataKey="date" hide />
              <YAxis domain={[0, 10]} hide />
              <Tooltip
                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: 'var(--shadow-md)', fontSize: '12px' }}
                labelStyle={{ fontWeight: 700 }}
              />
              <Line
                type="monotone"
                dataKey="score"
                stroke="var(--navy)"
                strokeWidth={2.5}
                dot={{ r: 4, fill: 'white', stroke: 'var(--navy)', strokeWidth: 2 }}
                activeDot={{ r: 6 }}
                animationDuration={1000}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px', marginBottom: '32px' }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: 700, marginBottom: '4px' }}>AVG</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '24px', color: 'var(--navy)' }}>{stats.avgScore}</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: 700, marginBottom: '4px' }}>TREND</div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px', fontSize: '14px', fontWeight: 700, color: stats.trend === 'improving' ? '#22C55E' : stats.trend === 'declining' ? '#EF4444' : '#F59E0B' }}>
              {stats.trend === 'improving' && <TrendingUp size={16} />}
              {stats.trend === 'declining' && <TrendingDown size={16} />}
              {stats.trend === 'stable' && <Minus size={16} />}
              {stats.trend === 'improving' ? 'Up' : stats.trend === 'declining' ? 'Down' : 'Flat'}
            </div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: 700, marginBottom: '4px' }}>FORECAST</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '24px', color: 'var(--text-secondary)' }}>{stats.forecast}</div>
          </div>
        </div>

        <div style={{ flex: 1, overflowY: 'auto' }}>
          <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '12px' }}>RECENT SESSIONS</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
            {moodHistory.slice(0, 5).map((h, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--surface-2)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: MOOD_COLORS[h.safety_level] }} />
                  <span style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>{new Date(h.timestamp).toLocaleDateString()}</span>
                </div>
                <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                  <span style={{ fontSize: '10px', fontWeight: 700, color: MOOD_COLORS[h.safety_level] }}>{h.safety_level}</span>
                  <span style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', width: '30px', textAlign: 'right' }}>{h.mood_score}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ marginTop: '24px', paddingTop: '24px', borderTop: '1px solid var(--border)' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '24px' }}>
            <div>
              <div style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: 700 }}>Sessions</div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '20px' }}>{stats.sessions}</div>
            </div>
            <div>
              <div style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: 700 }}>Best Score</div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '20px' }}>{stats.bestScore}</div>
            </div>
          </div>
          <button
            onClick={handleClearHistory}
            style={{ width: '100%', padding: '10px', background: 'transparent', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', fontSize: '12px', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
          >
            <Trash2 size={14} /> Clear History
          </button>
        </div>
      </div>

      <style>{`
        @keyframes pulse {
          0% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.2); opacity: 0.7; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes slideDown {
          from { transform: translateY(-100%); }
          to { transform: translateY(0); }
        }
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-up {
          animation: fadeUp 0.3s ease-out forwards;
        }
      `}</style>
    </div>
  );
}
