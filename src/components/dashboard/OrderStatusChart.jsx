'use client';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';

const COLORS = {
  'Order placed': '#AE7ACF',
  'In transit': '#6B3FA0',
  Delivered: '#3B1F4F',
};

function CustomTooltip({ active, payload, label }) {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white border border-lilac/30 rounded-lg shadow-lg px-3 py-2">
        <p className="text-xs text-plum-muted">{label}</p>
        <p className="text-sm font-semibold text-ink">{payload[0].value} orders</p>
      </div>
    );
  }
  return null;
}

export default function OrderStatusChart({ orders }) {
  const counts = {
    'Order placed': orders.filter((o) => o.deliveryStatus === 'order_placed').length,
    'In transit': orders.filter((o) => o.deliveryStatus === 'in_transit').length,
    Delivered: orders.filter((o) => o.deliveryStatus === 'delivered').length,
  };

  const data = Object.entries(counts).map(([name, value]) => ({ name, value }));

  return (
    <div className="bg-white rounded-xl p-5 border border-lilac/30">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-ink">Orders by Delivery Status</h3>
        <p className="text-xs text-plum-muted">All time</p>
      </div>
      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={data} margin={{ top: 5, right: 5, left: -20, bottom: 0 }} barSize={32}>
          <XAxis
            dataKey="name"
            tick={{ fontSize: 11, fill: '#6B5480', opacity: 0.7 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 11, fill: '#6B5480', opacity: 0.6 }}
            axisLine={false}
            tickLine={false}
            allowDecimals={false}
          />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: '#FAF7FD' }} />
          <Bar dataKey="value" radius={[6, 6, 0, 0]}>
            {data.map((entry) => (
              <Cell key={entry.name} fill={COLORS[entry.name]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
