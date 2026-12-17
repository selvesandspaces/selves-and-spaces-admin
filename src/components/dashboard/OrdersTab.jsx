'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Clock, Truck, PackageCheck, IndianRupee, Package } from 'lucide-react';
import StatCard from './StatCard';
import Panel from './Panel';
import RecentOrdersTable from './RecentOrdersTable';
import { RevenueChart, OrderStatusChart } from './lazyCharts';
import { formatCurrency, formatDate, shortId, timeAgo, addMoney } from '@/lib/utils';

const DAY_MS = 86_400_000;

function byOldest(a, b) {
  return new Date(a.createdAt) - new Date(b.createdAt);
}

function topProducts(orders, limit = 5) {
  const map = new Map();
  orders.forEach((o) =>
    o.items.forEach((i) => {
      const row = map.get(i.productTitle) ?? { title: i.productTitle, units: 0, revenue: 0 };
      row.units += i.quantity;
      row.revenue = addMoney(row.revenue, i.lineTotal);
      map.set(i.productTitle, row);
    })
  );
  return [...map.values()].sort((a, b) => b.revenue - a.revenue).slice(0, limit);
}

export default function OrdersTab({ orders }) {
  const placed = orders.filter((o) => o.deliveryStatus === 'order_placed').sort(byOldest);
  const inTransit = orders.filter((o) => o.deliveryStatus === 'in_transit').sort(byOldest);
  const delivered = orders.filter((o) => o.deliveryStatus === 'delivered');

  const revenue = orders.reduce((sum, o) => addMoney(sum, o.total), 0);
  const avgOrder = orders.length ? revenue / orders.length : 0;

  const deliveryDays = delivered
    .filter((o) => o.deliveredAt)
    .map((o) => (new Date(o.deliveredAt) - new Date(o.paidAt)) / DAY_MS);
  const avgDeliveryDays = deliveryDays.length
    ? deliveryDays.reduce((a, b) => a + b, 0) / deliveryDays.length
    : null;

  const stats = [
    {
      title: 'To Ship',
      value: placed.length.toString(),
      delta: {
        label: placed.length ? `oldest placed ${timeAgo(placed[0].createdAt)}` : 'nothing waiting',
        positive: placed.length === 0,
      },
      icon: Clock,
      accentColor: 'text-info',
    },
    {
      title: 'In Transit',
      value: inTransit.length.toString(),
      delta: { label: 'on the way to customers', positive: true },
      icon: Truck,
      accentColor: 'text-plum-muted',
    },
    {
      title: 'Delivered',
      value: delivered.length.toString(),
      delta: {
        label: avgDeliveryDays !== null ? `avg ${avgDeliveryDays.toFixed(1)} days to deliver` : 'no deliveries yet',
        positive: true,
      },
      icon: PackageCheck,
      accentColor: 'text-brand',
    },
    {
      title: 'Avg Order Value',
      value: formatCurrency(avgOrder),
      delta: { label: `across ${orders.length} order${orders.length !== 1 ? 's' : ''}`, positive: true },
      icon: IndianRupee,
      accentColor: 'text-plum',
    },
  ];

  const products = topProducts(orders);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => <StatCard key={s.title} {...s} />)}
      </div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="grid grid-cols-1 lg:grid-cols-3 gap-4"
      >
        <div className="lg:col-span-2"><RevenueChart orders={orders} /></div>
        <OrderStatusChart orders={orders} />
      </motion.div>

      <RecentOrdersTable orders={orders} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Panel title="Waiting to ship" href="/orders" empty="No orders waiting to ship.">
          {placed.slice(0, 6).map((o) => (
            <Link key={o.id} href={`/orders/${o.id}`}
              className="flex items-center justify-between gap-3 px-5 py-3 border-b border-lilac/10 last:border-0 hover:bg-mist/50 transition-colors">
              <div className="min-w-0">
                <p className="text-sm text-ink truncate">{o.customer.name}</p>
                <p className="text-xs text-plum-muted">
                  <span className="font-mono text-brand">#{shortId(o.id)}</span> · {formatDate(o.createdAt)}
                </p>
              </div>
              <span className="text-sm font-semibold text-ink shrink-0">{formatCurrency(o.total)}</span>
            </Link>
          ))}
        </Panel>

        <Panel title="Top products" empty="No sales yet." icon={Package}>
          {products.map((p) => (
            <div key={p.title}
              className="flex items-center justify-between gap-3 px-5 py-3 border-b border-lilac/10 last:border-0">
              <div className="min-w-0">
                <p className="text-sm text-ink truncate">{p.title}</p>
                <p className="text-xs text-plum-muted">{p.units} unit{p.units !== 1 ? 's' : ''} sold</p>
              </div>
              <span className="text-sm font-semibold text-plum shrink-0">{formatCurrency(p.revenue)}</span>
            </div>
          ))}
        </Panel>
      </div>
    </div>
  );
}
