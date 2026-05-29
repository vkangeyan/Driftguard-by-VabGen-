import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ReferenceLine, ResponsiveContainer, Legend
} from 'recharts'

const THRESHOLD = 0.20

function statusColor(psi) {
  if (psi >= 0.20) return '#C0392B'
  if (psi >= 0.10) return '#E67E22'
  return '#02A87C'
}

const CustomDot = (props) => {
  const { cx, cy, payload } = props
  const color = statusColor(payload.psi)
  return <circle cx={cx} cy={cy} r={4} fill={color} stroke="white" strokeWidth={1.5} />
}

export default function DriftChart({ data }) {
  if (!data || data.length === 0) return null

  const chartData = data.map(d => ({
    month:    `M${d.month}`,
    psi:      parseFloat(d.psi.toFixed(4)),
    accuracy: parseFloat((d.accuracy * 100).toFixed(1)),
    status:   d.status,
    date:     d.date,
  }))

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null
    const d = payload[0].payload
    return (
      <div style={{ background: '#0D1B2A', border: '1px solid #1C7293', borderRadius: 8, padding: '8px 12px', fontSize: 12 }}>
        <p style={{ color: '#7AAABB', marginBottom: 4 }}>{label} · {d.date}</p>
        <p style={{ color: '#fff' }}>PSI: <strong style={{ color: statusColor(d.psi) }}>{d.psi}</strong></p>
        <p style={{ color: '#fff' }}>Accuracy: <strong style={{ color: '#02C39A' }}>{d.accuracy}%</strong></p>
        <p style={{ color: statusColor(d.psi), fontWeight: 600, textTransform: 'uppercase', fontSize: 10, marginTop: 4 }}>{d.status}</p>
      </div>
    )
  }

  return (
    <div className="chart-wrap">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData} margin={{ top: 8, right: 16, left: -10, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E5EFF5" />
          <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#6688AA' }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 11, fill: '#6688AA' }} axisLine={false} tickLine={false} domain={[0, 0.5]} />
          <Tooltip content={<CustomTooltip />} />
          <ReferenceLine y={THRESHOLD} stroke="#C0392B" strokeDasharray="6 3" strokeWidth={1.5}
            label={{ value: 'Alert threshold (PSI 0.20)', position: 'insideTopRight', fontSize: 10, fill: '#C0392B' }} />
          <Line
            type="monotone" dataKey="psi" stroke="#028090" strokeWidth={2.5}
            dot={<CustomDot />} activeDot={{ r: 6 }} name="PSI score"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
