import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ReferenceLine, ResponsiveContainer
} from 'recharts'

export default function AccuracyChart({ data }) {
  if (!data || data.length === 0) return null

  const chartData = data.map(d => ({
    month: `M${d.month}`,
    accuracy: parseFloat((d.accuracy * 100).toFixed(1)),
  }))

  return (
    <div className="chart-wrap">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 8, right: 16, left: -10, bottom: 0 }}>
          <defs>
            <linearGradient id="accGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#02A87C" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#02A87C" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#E5EFF5" />
          <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#6688AA' }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 11, fill: '#6688AA' }} axisLine={false} tickLine={false} domain={[60, 100]} tickFormatter={v => v + '%'} />
          <Tooltip formatter={(v) => [v + '%', 'Accuracy']} contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #D0E4EE' }} />
          <ReferenceLine y={94.2} stroke="#028090" strokeDasharray="5 3" strokeWidth={1}
            label={{ value: 'Baseline 94.2%', position: 'insideTopRight', fontSize: 10, fill: '#028090' }} />
          <Area type="monotone" dataKey="accuracy" stroke="#02A87C" strokeWidth={2.5}
            fill="url(#accGrad)" dot={{ r: 3, fill: '#02A87C' }} activeDot={{ r: 6 }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
