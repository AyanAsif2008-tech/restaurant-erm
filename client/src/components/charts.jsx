// The dashboard graphics that follow the reference design.
import { useState } from 'react';
import { Area, Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });

export function RevenueChart({ data, money }) {
  const [active, setActive] = useState(null);
  const highlighted = active ?? data.length - 1;
  const max = Math.max(1, ...data.flatMap((d) => [d.revenue, d.cost])) * 1.1;
  const rows = data.map((d) => ({
    ...d, max,
    day: new Date(`${d.date}T00:00:00Z`).toLocaleDateString('en-GB', data.length > 7 ? { day: 'numeric', month: 'short', timeZone: 'UTC' } : { weekday: 'short', timeZone: 'UTC' }),
  }));

  const Column = ({ x, y, width, height, index }) => (
    <rect x={x} y={y} width={width} height={height} rx={Math.min(14, width / 2)} fill={index === highlighted ? 'url(#column)' : '#fff'} />
  );
  const Tick = ({ x, y, payload, index }) => (
    <text x={x} y={y + 12} textAnchor="middle" fontSize={11} fill={index === highlighted ? '#c2400a' : '#6f6865'}>{payload.value}</text>
  );

  return (
    <div className="h-64 sm:h-72">
      <ResponsiveContainer>
        <ComposedChart data={rows} margin={{ top: 8, right: 4, left: -8, bottom: 0 }} onMouseMove={(s) => s?.activeTooltipIndex != null && setActive(Number(s.activeTooltipIndex))} onMouseLeave={() => setActive(null)}>
          <defs><linearGradient id="column" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ea5212" stopOpacity="0.04" /><stop offset="1" stopColor="#ea5212" stopOpacity="0.85" /></linearGradient></defs>
          <CartesianGrid vertical={false} stroke="transparent" />
          <XAxis dataKey="day" axisLine={false} tickLine={false} tick={<Tick />} interval={data.length > 7 ? 'preserveStartEnd' : 0} />
          <YAxis domain={[0, max]} tickFormatter={(v) => compact.format(v)} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#6f6865' }} />
          <Tooltip cursor={false} contentStyle={{ background: '#171312', border: 0, borderRadius: 10, fontSize: 12 }} labelStyle={{ color: '#fff' }} itemStyle={{ color: '#fff' }} formatter={(value, name) => [money(value), name]} />
          <Bar dataKey="max" barSize={data.length > 7 ? 14 : 38} shape={<Column />} isAnimationActive={false} tooltipType="none" />
          <Area dataKey="revenue" type="monotone" fill="none" stroke="none" tooltipType="none" />
          <Line dataKey="revenue" name="Sales" type="monotone" stroke="#5c6478" strokeWidth={2} dot={false} activeDot={{ r: 5, fill: '#171312', stroke: '#fff' }} />
          <Line dataKey="cost" name="Operating cost" type="monotone" stroke="#ea5212" strokeWidth={2} dot={false} activeDot={{ r: 5, fill: '#171312', stroke: '#fff' }} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

const arc = (r) => `M ${100 - r} 100 A ${r} ${r} 0 0 1 ${100 + r} 100`;

/** Nested half rings, one per status. */
export function StaffGauge({ rings, total }) {
  return (
    <svg viewBox="0 0 200 106" className="w-full max-w-52" role="img" aria-label={rings.map((r) => `${r.label} ${r.value}`).join(', ')}>
      {rings.map((ring, i) => {
        const radius = 88 - i * 19;
        const share = total ? ring.value / total : 0;
        return (
          <g key={ring.label} fill="none" strokeWidth="14" strokeLinecap="round">
            <path d={arc(radius)} stroke="#fff" />
            {share > 0 && <path d={arc(radius)} stroke={ring.color} pathLength="100" strokeDasharray={`${share * 100} 200`} />}
          </g>
        );
      })}
    </svg>
  );
}

/** A half circle of tick marks split by payment method. */
export function TickGauge({ parts, center, caption }) {
  const total = parts.reduce((n, p) => n + p.value, 0);
  const ticks = 44;
  const colorAt = (i) => {
    let edge = 0;
    for (const p of parts) {
      edge += total ? p.value / total : 0;
      if ((i + 0.5) / ticks <= edge) return p.color;
    }
    return '#dcd7d4';
  };
  return (
    <svg viewBox="0 0 200 108" className="w-full max-w-60" role="img" aria-label={`${center} ${caption}`}>
      {Array.from({ length: ticks }, (_, i) => (
        <line key={i} x1="10" y1="100" x2="27" y2="100" stroke={colorAt(i)} strokeWidth="2.6" strokeLinecap="round" transform={`rotate(${(i / (ticks - 1)) * 180} 100 100)`} />
      ))}
      <text x="100" y="82" textAnchor="middle" fontSize="28" fontWeight="500" fill="#171312">{center}</text>
      <text x="100" y="100" textAnchor="middle" fontSize="11" fill="#6f6865">{caption}</text>
    </svg>
  );
}
