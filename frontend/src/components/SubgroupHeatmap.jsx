import { useState } from 'react'

const DIMS = ['sex', 'age_group', 'race']
const DIM_LABELS = { sex: 'Sex', age_group: 'Age group', race: 'Race / ethnicity' }

function barColor(delta) {
  if (delta < -0.15) return '#C0392B'
  if (delta < -0.08) return '#E67E22'
  if (delta < 0)     return '#F39C12'
  return '#02A87C'
}

function pct(v) { return (v * 100).toFixed(1) + '%' }

export default function SubgroupHeatmap({ data }) {
  const [dim, setDim] = useState('sex')
  if (!data) return null

  const groups = (data[dim] || []).slice().sort((a, b) => a.delta - b.delta)
  const maxAbs = Math.max(...groups.map(g => Math.abs(g.delta)), 0.01)

  return (
    <div>
      <div className="dim-tabs">
        {DIMS.map(d => (
          <button key={d} className={`dim-tab${dim === d ? ' active' : ''}`} onClick={() => setDim(d)}>
            {DIM_LABELS[d]}
          </button>
        ))}
      </div>

      <div style={{ marginBottom: 6, display: 'flex', fontSize: 10, color: '#6688AA', gap: 8, paddingLeft: 98 }}>
        <span style={{ flex: 1 }}>Accuracy change vs baseline</span>
        <span style={{ width: 52, textAlign: 'right' }}>Delta</span>
        <span style={{ width: 6 }}></span>
      </div>

      {groups.map(g => {
        const barW = Math.abs(g.delta) / maxAbs * 100
        const color = barColor(g.delta)
        return (
          <div key={g.group} className="heatmap-row" title={`Baseline: ${pct(g.baseline_acc)} → Current: ${pct(g.current_acc)}`}>
            <span className="heatmap-label">{g.group}</span>
            <div className="heatmap-bar-wrap">
              <div
                className="heatmap-bar"
                style={{ width: `${barW}%`, background: color + '22', borderLeft: `3px solid ${color}` }}
              >
                <span style={{ fontSize: 10, color, fontWeight: 600 }}>{pct(g.current_acc)}</span>
              </div>
            </div>
            <span className="heatmap-delta" style={{ color }}>{g.delta >= 0 ? '+' : ''}{pct(g.delta)}</span>
            {g.alert ? <div className="heatmap-alert-dot" title="Exceeds FDA bias threshold" /> : <div className="heatmap-ok-dot" />}
          </div>
        )
      })}

      <p style={{ fontSize: 10, color: '#6688AA', marginTop: 8 }}>
        <span style={{ color: '#C0392B', fontWeight: 600 }}>● Alert</span>
        {' '}= accuracy drop exceeds 15% FDA-meaningful threshold
        {'  '}
        <span style={{ color: '#02A87C', fontWeight: 600 }}>● OK</span>
        {' '}= within acceptable range
      </p>
    </div>
  )
}
