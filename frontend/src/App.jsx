import { useState, useEffect, useCallback } from 'react'
import axios from 'axios'
import DriftChart from './components/DriftChart.jsx'
import SubgroupHeatmap from './components/SubgroupHeatmap.jsx'
import AlertPanel from './components/AlertPanel.jsx'
import AccuracyChart from './components/AccuracyChart.jsx'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'

function statusBadge(s) {
  const cls = { alert: 'badge-alert', monitoring: 'badge-monitoring', stable: 'badge-stable' }
  return <span className={`badge ${cls[s] || 'badge-stable'}`}><span className="badge-dot" />{s?.toUpperCase()}</span>
}

export default function App() {
  const [data, setData]         = useState(null)
  const [loading, setLoading]   = useState(true)
  const [report, setReport]     = useState('')
  const [repLoading, setRepL]   = useState(false)
  const [question, setQuestion] = useState('')
  const [answer, setAnswer]     = useState('')
  const [askLoading, setAskL]   = useState(false)
  const [error, setError]       = useState('')

  const loadData = useCallback(async () => {
    setLoading(true); setError('')
    try {
      const res = await axios.get(`${API}/api/full-analysis`)
      setData(res.data)
    } catch (e) {
      setError('Cannot connect to backend. Is the server running on port 8000?')
    } finally { setLoading(false) }
  }, [])

  useEffect(() => { loadData() }, [loadData])

  const generateReport = async () => {
    setRepL(true); setReport('')
    try {
      const res = await axios.post(`${API}/api/generate-report`, { device_name: 'DiagnoAI v1.0' })
      setReport(res.data.report)
    } catch (e) {
      setReport(e.response?.data?.detail || 'Set ANTHROPIC_API_KEY in backend .env to enable AI reporting.')
    } finally { setRepL(false) }
  }

  const askClaude = async () => {
    if (!question.trim()) return
    setAskL(true); setAnswer('')
    try {
      const res = await axios.post(`${API}/api/ask`, { question })
      setAnswer(res.data.answer)
    } catch (e) {
      setAnswer(e.response?.data?.detail || 'Set ANTHROPIC_API_KEY in backend .env to enable Q&A.')
    } finally { setAskL(false) }
  }

  const s = data?.summary
  const tl = data?.psi_timeline || []
  const sg = data?.subgroup_analysis

  return (
    <div className="app">

      {/* Header */}
      <header className="header">
        <div className="header-brand">
          <div>
            <div className="header-logo">Vab<span>Vigilance</span></div>
            <div className="header-sub">by VabGenRx · Post-Market AI Drift Surveillance</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {s && statusBadge(s.drift_status)}
          <span className="header-tag">SaMD · FDA TPLC</span>
        </div>
      </header>

      <main className="main">
        {error && (
          <div className="alert-item alert-crit" style={{ marginBottom: '1rem' }}>
            <strong>Connection Error</strong> — {error}
          </div>
        )}

        {loading ? (
          <div style={{ textAlign: 'center', padding: '4rem', color: '#6688AA' }}>
            <div className="spinner spinner-dark" style={{ width: 24, height: 24, margin: '0 auto 12px' }} />
            <p>Loading drift analysis...</p>
          </div>
        ) : (
          <>
            {/* Metric cards */}
            <div className="metrics-row">
              <div className="metric-card">
                <div className="metric-label">Current PSI score</div>
                <div className={`metric-value ${s?.latest_psi >= 0.2 ? 'val-red' : s?.latest_psi >= 0.1 ? 'val-amber' : 'val-green'}`}>
                  {s?.latest_psi?.toFixed(3)}
                </div>
                <div className="metric-sub">Threshold: 0.20 (alert)</div>
              </div>
              <div className="metric-card">
                <div className="metric-label">Baseline accuracy</div>
                <div className="metric-value val-teal">{((s?.baseline_accuracy || 0) * 100).toFixed(1)}%</div>
                <div className="metric-sub">Months 1–3 reference</div>
              </div>
              <div className="metric-card">
                <div className="metric-label">Current accuracy</div>
                <div className={`metric-value ${(s?.accuracy_delta || 0) < -0.1 ? 'val-red' : 'val-amber'}`}>
                  {((s?.current_accuracy || 0) * 100).toFixed(1)}%
                </div>
                <div className="metric-sub">Delta: {((s?.accuracy_delta || 0) * 100).toFixed(1)}%</div>
              </div>
              <div className="metric-card">
                <div className="metric-label">Drift onset</div>
                <div className={`metric-value ${s?.drift_onset_month ? 'val-red' : 'val-green'}`}>
                  {s?.drift_onset_month ? `Month ${s.drift_onset_month}` : 'None'}
                </div>
                <div className="metric-sub">{s?.n_alert_months || 0} alert months recorded</div>
              </div>
              <div className="metric-card">
                <div className="metric-label">PCCP status</div>
                <div className={`metric-value ${s?.pccp_triggered ? 'val-red' : 'val-green'}`} style={{ fontSize: 18 }}>
                  {s?.pccp_triggered ? 'TRIGGERED' : 'COMPLIANT'}
                </div>
                <div className="metric-sub">{s?.months_monitored} months monitored</div>
              </div>
            </div>

            {/* Charts row */}
            <div className="grid-2">
              <div className="panel">
                <div className="panel-title">
                  PSI drift timeline
                  <span style={{ fontSize: 11, color: '#6688AA', textTransform: 'none', fontWeight: 400 }}>Population Stability Index by month</span>
                </div>
                <DriftChart data={tl} />
              </div>
              <div className="panel">
                <div className="panel-title">
                  Model accuracy trend
                  <span style={{ fontSize: 11, color: '#6688AA', textTransform: 'none', fontWeight: 400 }}>vs 94.2% FDA-cleared baseline</span>
                </div>
                <AccuracyChart data={tl} />
              </div>
            </div>

            {/* Subgroup + Alerts */}
            <div className="grid-2">
              <div className="panel">
                <div className="panel-title">Demographic bias analysis</div>
                <SubgroupHeatmap data={sg} />
              </div>
              <div className="panel">
                <div className="panel-title">Active alerts</div>
                <AlertPanel summary={s} subgroups={sg} />
              </div>
            </div>

            {/* Ask Claude */}
            <div className="panel grid-full">
              <div className="panel-title">Ask VabVigilance <span style={{ fontSize: 11, color: '#6688AA', textTransform: 'none', fontWeight: 400 }}>powered by Claude (requires ANTHROPIC_API_KEY)</span></div>
              <div className="ask-row">
                <input
                  className="ask-input"
                  placeholder="e.g. Which subgroup is most at risk? What triggered the PCCP?"
                  value={question}
                  onChange={e => setQuestion(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && askClaude()}
                />
                <button className="btn btn-primary" onClick={askClaude} disabled={askLoading || !question.trim()}>
                  {askLoading ? <span className="spinner" /> : 'Ask →'}
                </button>
              </div>
              {answer && <div className="ask-answer">{answer}</div>}
            </div>

            {/* Report generator */}
            <div className="panel grid-full">
              <div className="panel-title" style={{ marginBottom: '.75rem' }}>
                PMSR report generator
                <button className="btn btn-primary" onClick={generateReport} disabled={repLoading} style={{ marginLeft: 'auto' }}>
                  {repLoading ? <><span className="spinner" /> Generating...</> : '⚡ Generate FDA Report'}
                </button>
              </div>
              {report ? (
                <div className="report-body">{report}</div>
              ) : (
                <div className="report-placeholder">
                  Click "Generate FDA Report" to have VabVigilance write a PMSR-aligned regulatory report
                  using the current drift analysis data. Requires ANTHROPIC_API_KEY.
                </div>
              )}
            </div>
          </>
        )}
      </main>

      <footer className="footer">
        VabVigilance by VabGenRx · FDA TPLC · PCCP · ISO 14971 · Built at Agents Unleashed Hack #BOSTechWeek 2025
      </footer>
    </div>
  )
}
