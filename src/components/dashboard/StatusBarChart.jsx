'use client';

import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

// Bars are already labelled on the x axis, so colour carries no extra meaning: one brand colour keeps them distinguishable for everyone.
const COLORS = ['#6B3FA0'];
const tick = { fontSize: 11, fill: '#6B5480' };

function Tip({ active, payload, label, unit }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-lilac/30 rounded-lg shadow-lg px-3 py-2">
      <p className="text-xs text-plum-muted">{label}</p>
      <p className="text-sm font-semibold text-ink">{payload[0].value} {unit}</p>
    </div>
  );
}

// A generic count-per-label bar chart. data: [{ name, value }].
export default function StatusBarChart({ title, subtitle, data, unit = 'items' }) {
  return (
    <div className="bg-white rounded-xl p-5 border border-lilac/30">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-ink">{title}</h3>
        {subtitle && <p className="text-xs text-plum-muted">{subtitle}</p>}
      </div>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data} margin={{ top: 5, right: 5, left: -20, bottom: 0 }} barSize={28}>
          <XAxis dataKey="name" tick={tick} axisLine={false} tickLine={false} />
          <YAxis tick={tick} axisLine={false} tickLine={false} allowDecimals={false} />
          <Tooltip content={<Tip unit={unit} />} cursor={{ fill: '#FAF7FD' }} />
          <Bar dataKey="value" radius={[6, 6, 0, 0]}>
            {data.map((d, i) => <Cell key={d.name} fill={COLORS[i % COLORS.length]} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
