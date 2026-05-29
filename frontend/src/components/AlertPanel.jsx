export default function AlertPanel({ summary, subgroups }) {
  if (!summary || !subgroups) return null

  const alerts = []

  if (summary.pccp_triggered) {
    alerts.push({
      level: 'crit',
      text: `PCCP TRIGGERED — PSI score ${summary.latest_psi} exceeds threshold of 0.20. Algorithm Change Control review required per FDA Jan 2025 draft guidance.`,
    })
  }

  if (summary.accuracy_delta < -0.10) {
    alerts.push({
      level: 'crit',
      text: `Accuracy degradation of ${(Math.abs(summary.accuracy_delta) * 100).toFixed(1)}% detected. Baseline: ${(summary.baseline_accuracy * 100).toFixed(1)}% → Current: ${(summary.current_accuracy * 100).toFixed(1)}%. Clinical review recommended.`,
    })
  }

  // Demographic alerts
  for (const [dim, groups] of Object.entries(subgroups)) {
    for (const g of groups) {
      if (g.alert) {
        alerts.push({
          level: 'crit',
          text: `Demographic bias — ${dim}: ${g.group} subgroup accuracy dropped ${(Math.abs(g.delta) * 100).toFixed(1)}% (${(g.baseline_acc * 100).toFixed(1)}% → ${(g.current_acc * 100).toFixed(1)}%). Exceeds FDA 15% bias threshold.`,
        })
      }
    }
  }

  if (summary.drift_onset_month) {
    alerts.push({
      level: 'warn',
      text: `Drift first detected at Month ${summary.drift_onset_month}. ${summary.n_alert_months} alert-level months recorded in the monitoring period.`,
    })
  }

  alerts.push({
    level: 'info',
    text: `Monitoring active — ${summary.months_monitored} months of data collected. PSI baseline window: months 1–3. KS-test running alongside PSI for distribution validation.`,
  })

  const cls = { crit: 'alert-crit', warn: 'alert-warn', info: 'alert-info' }
  const prefix = { crit: '🔴 CRITICAL', warn: '🟡 WARNING', info: '🔵 INFO' }

  return (
    <div>
      {alerts.map((a, i) => (
        <div key={i} className={`alert-item ${cls[a.level]}`}>
          <strong>{prefix[a.level]}</strong> — {a.text}
        </div>
      ))}
    </div>
  )
}
