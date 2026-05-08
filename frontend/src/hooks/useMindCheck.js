import { useState, useRef, useEffect, useCallback } from 'react';
import { sendChat, getMoodHistory } from '../api';

export default function useMindCheck() {
  const [messages, setMessages]     = useState([]);
  const [input, setInput]           = useState('');
  const [loading, setLoading]       = useState(false);
  const [moodHistory, setMoodHistory] = useState([]);
  const [sessionExpired, setExpired]  = useState(false);
  const [turnCount, setTurnCount]     = useState(0);
  const [lastMood, setLastMood]       = useState(null);
  const [crisisDetected, setCrisis]   = useState(false);
  const messagesEndRef = useRef(null);
  const timerRef = useRef(null);

  const SESSION_TIMEOUT = 30 * 60 * 1000;

  const resetTimer = useCallback(() => {
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setMessages([]);
      setExpired(true);
    }, SESSION_TIMEOUT);
  }, []);

  useEffect(() => {
    loadMoodHistory();
    resetTimer();
    const handleActivity = () => resetTimer();
    window.addEventListener('mousemove', handleActivity);
    window.addEventListener('keypress', handleActivity);
    return () => {
      clearTimeout(timerRef.current);
      window.removeEventListener('mousemove', handleActivity);
      window.removeEventListener('keypress', handleActivity);
    };
  }, [resetTimer]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: 'smooth'
    });
  }, [messages, loading]);

  const loadMoodHistory = async () => {
    try {
      const res = await getMoodHistory();
      setMoodHistory(res.history || []);
    } catch(e) {
      console.error('History load failed:', e);
    }
  };

  const sendMessage = async (text) => {
    const userMsg = (text || input).trim();
    if (!userMsg || loading) return;

    const userEntry = { role:'user', content:userMsg };
    const historySnapshot = [...messages];

    setMessages(prev => [...prev, userEntry]);
    setInput('');
    setLoading(true);
    setTurnCount(prev => prev + 1);
    resetTimer();

    try {
      const res = await sendChat(userMsg, historySnapshot);
      const { response, mood_level, mood_score } = res.data;

      const assistantEntry = {
        role: 'assistant',
        content: response,
        mood: mood_level,
        score: mood_score,
        timestamp: new Date().toISOString(),
      };

      setMessages(prev => [...prev, assistantEntry]);
      setLastMood({ level: mood_level, score: mood_score });

      if (mood_level === 'CRISIS') setCrisis(true);

      loadMoodHistory();
    } catch(err) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: 'I am having trouble connecting. '
                 + 'Please try again in a moment.',
        mood: 'OKAY', score: 5.0,
        timestamp: new Date().toISOString(),
      }]);
    } finally {
      setLoading(false);
    }
  };

  const clearConversation = () => {
    setMessages([]);
    setTurnCount(0);
    setLastMood(null);
    setCrisis(false);
    setExpired(false);
    resetTimer();
  };

  const exportConversation = () => {
    const lines = [
      'MediMind Session — Dr. Maya Chen, MD',
      `Date: ${new Date().toLocaleDateString()}`,
      `Turns: ${turnCount}`,
      '='.repeat(40),
      '',
      ...messages.map(m => {
        const who = m.role === 'user' ? 'YOU' : 'DR. MAYA';
        const mood = m.mood
          ? ` | Mood: ${m.mood} | Score: ${m.score}/10`
          : '';
        return `${who}:${mood}\n${m.content}\n`;
      }),
      '='.repeat(40),
      'MediMind Digital Twin — AI-Assisted Wellness',
      'Not a substitute for professional medical care.',
    ];
    const blob = new Blob(
      [lines.join('\n')],
      { type: 'text/plain' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dr_maya_session_${
      new Date().toISOString().split('T')[0]
    }.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Computed stats
  const scores = moodHistory.map(h => h.mood_score).filter(s => s != null);
  const avgScore = scores.length
    ? +(scores.reduce((a,b)=>a+b,0)/scores.length).toFixed(1)
    : 0;
  const bestScore = scores.length ? Math.max(...scores) : 0;
  const lowestScore = scores.length ? Math.min(...scores) : 0;

  const trend = (() => {
    if (scores.length < 3) return 'insufficient_data';
    const half = Math.floor(scores.length / 2);
    // history is sorted by id DESC (newest first)
    const recentScores = scores.slice(0, half);
    const olderScores = scores.slice(half);
    const recentAvg = recentScores.reduce((a,b)=>a+b,0) / recentScores.length;
    const olderAvg = olderScores.reduce((a,b)=>a+b,0) / olderScores.length;
    if (recentAvg > olderAvg + 0.3) return 'improving';
    if (recentAvg < olderAvg - 0.3) return 'declining';
    return 'stable';
  })();

  const forecast = (() => {
    if (scores.length < 3) return avgScore;
    const n = scores.length;
    // Simple linear regression forecast for next point
    // Using indices from n-1 down to 0 for oldest to newest
    const xMean = (n-1)/2;
    const yMean = avgScore;
    const reversedScores = [...scores].reverse();
    const num = reversedScores.reduce(
      (acc, s, i) => acc + (i - xMean) * (s - yMean), 0
    );
    const den = Array.from({length: n}, (_, i) => Math.pow(i - xMean, 2)).reduce((a,b)=>a+b,0);
    const slope = den !== 0 ? num/den : 0;
    return +Math.min(10, Math.max(1,
      reversedScores[n-1] + slope
    )).toFixed(1);
  })();

  return {
    messages, input, setInput, loading,
    moodHistory, sessionExpired, setExpired,
    turnCount, lastMood, crisisDetected, setCrisis,
    messagesEndRef, sendMessage, clearConversation,
    exportConversation, loadMoodHistory,
    stats: {
      avgScore, bestScore, lowestScore,
      trend, forecast,
      sessions: moodHistory.length
    }
  };
}
