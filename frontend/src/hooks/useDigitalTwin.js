import { useState, useEffect, useCallback } from 'react'
import { getDigitalTwin, getCarePlan, getHealthReport } from '../api'

export default function useDigitalTwin() {
  const [snapshot, setSnapshot] = useState(null)
  const [insights, setInsights] = useState([])
  const [carePlan, setCarePlan] = useState(null)
  const [loading, setLoading]   = useState(true)
  const [error, setError]       = useState(null)

  const loadAll = useCallback(async () => {
    try {
      setLoading(true)
      const [twinData, planData] = await Promise.all([
        getDigitalTwin(),
        getCarePlan(),
      ])
      setSnapshot(twinData.snapshot)
      setInsights(twinData.insights ?? [])
      setCarePlan(planData)
      setError(null)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadAll()
    const timer = setInterval(loadAll, 5 * 60 * 1000)
    return () => clearInterval(timer)
  }, [loadAll])

  const downloadHealthReport = async () => {
    const report = await getHealthReport()
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a')
    a.href     = url
    a.download = `medimind_report_${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const downloadFhir = async () => {
    const report = await getHealthReport()
    const blob = new Blob([JSON.stringify(report.fhir_ready, null, 2)], { type: 'application/json' })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a')
    a.href     = url
    a.download = `medimind_fhir_${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  return {
    snapshot,
    insights,
    carePlan,
    loading,
    error,
    refresh:              loadAll,
    downloadHealthReport,
    downloadFhir,
  }
}
