import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

const axis = { stroke: 'var(--muted)', fontSize: 11, tickLine: false, axisLine: false }
const tooltip = {
  contentStyle: { background: 'var(--raised)', border: '1px solid var(--line)', borderRadius: 12, fontSize: 12 },
  labelStyle: { color: 'var(--ink)', fontWeight: 600 },
  itemStyle: { color: 'var(--ink)' },
  cursor: { fill: 'var(--line)', stroke: 'var(--line)' },
}
const grid = <CartesianGrid stroke="var(--line)" vertical={false} />

export function Bars({ data, x = 'label', y, name, unit = '', layout = 'horizontal', height = 220 }) {
  const vertical = layout === 'vertical'
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout={layout} margin={{ top: 6, right: 6, bottom: 0, left: vertical ? 8 : -12 }}>
          {grid}
          {vertical ? <XAxis type="number" allowDecimals={false} {...axis} /> : <XAxis dataKey={x} {...axis} />}
          {vertical ? <YAxis type="category" dataKey={x} width={76} {...axis} /> : <YAxis allowDecimals={false} width={52} {...axis} />}
          <Tooltip {...tooltip} formatter={(v) => [`${v.toLocaleString()}${unit}`, name]} />
          <Bar dataKey={y} fill="var(--accent-text)" radius={vertical ? [0, 6, 6, 0] : [6, 6, 0, 0]} maxBarSize={34} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

export function Lines({ data, series, height = 240 }) {
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 6, right: 10, bottom: 0, left: -14 }}>
          {grid}
          <XAxis dataKey="label" {...axis} />
          <YAxis width={52} domain={['auto', 'auto']} {...axis} />
          <Tooltip {...tooltip} />
          {series.map((s) => (
            <Line key={s.key} type="monotone" dataKey={s.key} name={s.name} stroke={s.color} strokeWidth={2.5} strokeDasharray={s.dash} dot={{ r: 3.5, fill: s.color }} isAnimationActive={false} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
