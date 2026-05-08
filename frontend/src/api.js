import axios from 'axios'

const API = axios.create({ baseURL: '/api' })

export const getStatus       = ()           => API.get('/status').then(r => r.data)
export const getMoodHistory  = (limit = 30) => API.get('/mood-history', { params: { limit } }).then(r => r.data)
export const deleteMoodHistory = ()         => API.delete('/mood-history').then(r => r.data)
export const getKnownDrugs   = ()           => API.get('/known-drugs').then(r => r.data)
export const getSampleNote   = (template = 'cardiology') => API.get('/noteease/sample', { params: { template } }).then(r => r.data)

// Send a chat message. history = all previous {role, content} turns
// (NOT including the current message — the API appends it).
export const sendChat = (message, history = []) =>
  API.post('/mindcheck', {
    message,
    history: history.map(m => ({
      role:    m.role,
      content: m.content || '',
    })),
  })

export const postMedSafe  = (medications) => {
  const meds = Array.isArray(medications) ? medications : medications.split(/[,\n]/).map(d => d.trim()).filter(Boolean);
  return API.post('/medsafe',  { medications: meds }).then(r => r.data)
}
export const postNoteEase = (notes, template = 'general') =>
  API.post('/noteease', { notes, template }).then(r => r.data)

// Digital Twin
export const getDigitalTwin  = () => API.get('/digital-twin/snapshot').then(r => r.data)
export const getCarePlan     = () => API.get('/digital-twin/care-plan').then(r => r.data)
export const getHealthReport = () => API.get('/digital-twin/report').then(r => r.data)
export const explainInsight  = (type) => API.get(`/digital-twin/explainability/${type}`).then(r => r.data)

export const recordConsent = (version = '1.0') =>
  API.post('/consent/record', { version }).then(r => r.data)
export const getWeeklyReport = () => API.get('/weekly-report').then(r => r.data)
export const exportData      = () => API.get('/data-export').then(r => r.data)
export const deleteAllData   = () => API.delete('/data/all').then(r => r.data)

export const postTranscribe = (audioBlob) => {
  const form = new FormData()
  form.append('audio', audioBlob, 'recording.wav')
  return API.post('/transcribe', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }).then(r => r.data)
}
