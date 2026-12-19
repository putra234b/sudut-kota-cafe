import { Download, Printer } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ReceiptModal } from '../../components/ReceiptModal';
import {
  formatDateTimeId,
  formatRupiah,
  getOrderTypeLabel,
  getPaymentMethodLabel,
  getStatusLabel,
  toDate,
} from '../../lib/format';
import type { CafeOrder } from '../../types/cafe';

type Period = 'harian' | 'mingguan' | 'bulanan';

export function ReportsView({ orders }: { orders: CafeOrder[] }) {
  const [period, setPeriod] = useState<Period>('harian');
  const [receiptOrder, setReceiptOrder] = useState<CafeOrder | null>(null);

  const periodOrders = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const start =
      period === 'harian'
        ? startOfToday
        : period === 'mingguan'
          ? startOfToday - 6 * 86400000
          : new Date(now.getFullYear(), now.getMonth(), 1).getTime();

    return orders.filter((o) => {
      const d = toDate(o.createdAt);
      if (!d) return false;
      return d.getTime() >= start && o.status !== 'dibatalkan';
    });
  }, [orders, period]);

  const paidRevenue = useMemo(
    () =>
      periodOrders
        .filter((o) => o.paymentStatus === 'lunas')
        .reduce((s, o) => s + o.total, 0),
    [periodOrders]
  );

  const totalItemsSold = useMemo(
    () =>
      periodOrders.reduce(
        (s, o) => s + o.items.reduce((sum, it) => sum + it.qty, 0),
        0
      ),
    [periodOrders]
  );

  const avgOrder = periodOrders.length > 0 ? paidRevenue / Math.max(1, periodOrders.filter((o) => o.paymentStatus === 'lunas').length) : 0;

  // Chart data
  const chartData = useMemo(() => {
    const buckets = new Map<string, number>();
    if (period === 'harian') {
      for (let h = 8; h <= 23; h++) {
        buckets.set(`${String(h).padStart(2, '0')}:00`, 0);
      }
      for (const o of periodOrders) {
        if (o.paymentStatus !== 'lunas') continue;
        const d = toDate(o.createdAt);
        if (!d) continue;
        const label = `${String(d.getHours()).padStart(2, '0')}:00`;
        buckets.set(label, (buckets.get(label) || 0) + o.total);
      }
    } else if (period === 'mingguan') {
      const now = new Date();
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
        const label = d.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric' });
        buckets.set(label, 0);
      }
      for (const o of periodOrders) {
        if (o.paymentStatus !== 'lunas') continue;
        const d = toDate(o.createdAt);
        if (!d) continue;
        const label = d.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric' });
        buckets.set(label, (buckets.get(label) || 0) + o.total);
      }
    } else {
      const now = new Date();
      const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
      for (let day = 1; day <= daysInMonth; day++) {
        buckets.set(String(day), 0);
      }
      for (const o of periodOrders) {
        if (o.paymentStatus !== 'lunas') continue;
        const d = toDate(o.createdAt);
        if (!d) continue;
        const label = String(d.getDate());
        buckets.set(label, (buckets.get(label) || 0) + o.total);
      }
    }
    return Array.from(buckets.entries()).map(([label, total]) => ({ label, total }));
  }, [periodOrders, period]);

  // Top menu ranking
  const topItems = useMemo(() => {
    const map = new Map<string, { name: string; qty: number; revenue: number }>();
    for (const o of periodOrders) {
      for (const it of o.items) {
        const cur = map.get(it.name) || { name: it.name, qty: 0, revenue: 0 };
        cur.qty += it.qty;
        cur.revenue += it.price * it.qty;
        map.set(it.name, cur);
      }
    }
    return Array.from(map.values())
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 8);
  }, [periodOrders]);

  const exportCsv = () => {
    const headers = ['ID', 'Kode', 'Waktu', 'Sumber', 'Layanan', 'Meja', 'Pelanggan', 'Metode', 'Status Bayar', 'Status Order', 'Total'];
    const rows = periodOrders.map((o) => [
      o.id,
      o.orderNumber,
      formatDateTimeId(o.createdAt),
      o.source,
      getOrderTypeLabel(o.orderType),
      o.tableNumber,
      `"${o.customerName.replace(/"/g, '""')}"`,
      getPaymentMethodLabel(o.paymentMethod),
      o.paymentStatus,
      getStatusLabel(o.status),
      o.total,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `laporan-sudut-kota-${period}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Period switch + Export */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#EAE0CF] rounded-xl">
          {([
            { id: 'harian', label: 'Harian' },
            { id: 'mingguan', label: 'Mingguan (7 Hari)' },
            { id: 'bulanan', label: 'Bulanan' },
          ] as const).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPeriod(p.id)}
              className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold whitespace-nowrap ${
                period === p.id ? 'bg-[#234232] text-[#F6F1E7]' : 'text-[#3A332D]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={exportCsv}
          className="min-h-[40px] px-4 rounded-xl border border-[#234232] text-[#234232] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#E2ECE6]"
        >
          <Download className="w-4 h-4" />
          Unduh CSV
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#FAF7F1] border border-[#DDD4C4] rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-[#6B6157]">Total Pemasukan Lunas</p>
          <p className="font-mono text-xl sm:text-2xl font-bold text-[#234232] mt-1 tabular-nums">
            {formatRupiah(paidRevenue)}
          </p>
        </div>
        <div className="bg-[#FAF7F1] border border-[#DDD4C4] rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-[#6B6157]">Total Pesanan</p>
          <p className="font-mono text-xl sm:text-2xl font-bold text-[#1F1B18] mt-1 tabular-nums">
            {periodOrders.length}
          </p>
        </div>
        <div className="bg-[#FAF7F1] border border-[#DDD4C4] rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-[#6B6157]">Rata-rata Transaksi</p>
          <p className="font-mono text-xl sm:text-2xl font-bold text-[#4B2E1E] mt-1 tabular-nums">
            {formatRupiah(avgOrder)}
          </p>
        </div>
        <div className="bg-[#FAF7F1] border border-[#DDD4C4] rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-[#6B6157]">Total Item Terjual</p>
          <p className="font-mono text-xl sm:text-2xl font-bold text-[#1F1B18] mt-1 tabular-nums">
            {totalItemsSold}
          </p>
        </div>
      </div>

      {/* Chart + Top Products */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-[#FAF7F1] border border-[#DDD4C4] rounded-2xl p-5">
          <h3 className="font-display text-lg font-medium text-[#1F1B18] mb-4">
            Grafik Pendapatan ({period === 'harian' ? 'Per Jam Hari Ini' : period === 'mingguan' ? '7 Hari Terakhir' : 'Bulan Ini'})
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5DCCB" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#6B6157' }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#6B6157' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${Math.round(Number(v) / 1000)}rb`}
                />
                <Tooltip
                  formatter={(value) => [formatRupiah(Number(value)), 'Pendapatan']}
                  contentStyle={{
                    backgroundColor: '#FAF7F1',
                    borderColor: '#DDD4C4',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="total" fill="#234232" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-[#FAF7F1] border border-[#DDD4C4] rounded-2xl p-5">
          <h3 className="font-display text-lg font-medium text-[#1F1B18] mb-4">Menu Terlaris</h3>
          {topItems.length === 0 ? (
            <p className="text-xs text-[#6B6157]">Belum ada penjualan pada periode ini.</p>
          ) : (
            <div className="divide-y divide-[#EAE0CF]">
              {topItems.map((it, idx) => (
                <div key={it.name} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-medium text-[#1F1B18] truncate">
                      {idx + 1}. {it.name}
                    </p>
                    <p className="text-[11px] text-[#6B6157] tabular-nums">{it.qty} porsi/cup</p>
                  </div>
                  <span className="font-mono font-semibold text-[#234232] tabular-nums shrink-0">
                    {formatRupiah(it.revenue)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Transaction History Table */}
      <div className="bg-[#FAF7F1] border border-[#DDD4C4] rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#EAE0CF]">
          <h3 className="font-display text-lg font-medium text-[#1F1B18]">Riwayat Transaksi</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#EAE0CF]/50 border-b border-[#DDD4C4] text-[#6B6157]">
              <tr>
                <th className="py-3 px-4 font-semibold">Kode</th>
                <th className="py-3 px-4 font-semibold">Waktu</th>
                <th className="py-3 px-4 font-semibold">Pelanggan</th>
                <th className="py-3 px-4 font-semibold">Layanan</th>
                <th className="py-3 px-4 font-semibold">Bayar</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Total</th>
                <th className="py-3 px-4 font-semibold text-right">Struk</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAE0CF]">
              {periodOrders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-[#6B6157]">
                    Belum ada transaksi pada periode ini.
                  </td>
                </tr>
              ) : (
                periodOrders.map((o) => (
                  <tr key={o.id} className="hover:bg-[#F6F1E7]/70">
                    <td className="py-3 px-4 font-mono font-semibold text-[#234232] whitespace-nowrap">
                      {o.orderNumber}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-[#4B433B]">
                      {formatDateTimeId(o.createdAt)}
                    </td>
                    <td className="py-3 px-4 text-[#1F1B18]">{o.customerName}</td>
                    <td className="py-3 px-4 whitespace-nowrap text-[#4B433B]">
                      {getOrderTypeLabel(o.orderType)}
                      {o.tableNumber ? ` · Meja ${o.tableNumber}` : ''}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {getPaymentMethodLabel(o.paymentMethod)} ({o.paymentStatus === 'lunas' ? 'Lunas' : 'Belum'})
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">{getStatusLabel(o.status)}</td>
                    <td className="py-3 px-4 font-mono font-semibold text-right tabular-nums whitespace-nowrap">
                      {formatRupiah(o.total)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setReceiptOrder(o)}
                        className="inline-flex items-center justify-center w-8 h-8 rounded-lg hover:bg-[#EAE0CF] text-[#3A332D]"
                        aria-label="Cetak struk"
                      >
                        <Printer className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ReceiptModal order={receiptOrder} onClose={() => setReceiptOrder(null)} />
    </div>
  );
}
