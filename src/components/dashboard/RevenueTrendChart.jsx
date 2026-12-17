'use client';

import { AreaChart, Area, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const tick = { fontSize: 11, fill: '#6B5480' };

function Tip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-lilac/30 rounded-lg shadow-lg px-3 py-2 space-y-0.5">
      <p className="text-xs text-plum-muted">{label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} className="text-sm font-semibold" style={{ color: p.color }}>
          {p.name}: ₹{Number(p.value).toLocaleString('en-IN')}
        </p>
      ))}
    </div>
  );
}

// Last 12 months of collected service revenue (invoice payments) next to shop revenue (paid orders).
// data: [{ month: 'YYYY-MM', service, shop }]
export default function RevenueTrendChart({ data }) {
  const rows = data.map((d) => ({ ...d, label: MONTHS[Number(d.month.slice(5)) - 1] }));
  return (
    <div className="bg-white rounded-xl p-5 border border-lilac/30">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-ink">Revenue</h3>
        <p className="text-xs text-plum-muted">Last 12 months, by payment date</p>
      </div>
      <ResponsiveContainer width="100%" height={220}>
        <AreaChart data={rows} margin={{ top: 5, right: 5, left: -10, bottom: 0 }}>
          <XAxis dataKey="label" tick={tick} axisLine={false} tickLine={false} />
          <YAxis tick={tick} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v}`} />
          <Tooltip content={<Tip />} cursor={{ stroke: '#D5C3EA', strokeWidth: 1, strokeDasharray: '4 4' }} />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
          <Area type="monotone" dataKey="service" name="Services" stroke="#6B3FA0" strokeWidth={2} fill="#6B3FA0" fillOpacity={0.12} dot={false} />
          <Area type="monotone" dataKey="shop" name="Shop" stroke="#4F7CAC" strokeWidth={2} strokeDasharray="6 4" fill="#4F7CAC" fillOpacity={0.06} dot={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
