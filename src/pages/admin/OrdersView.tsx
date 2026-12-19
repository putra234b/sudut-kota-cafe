import { MessageCircle, Printer, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ReceiptModal } from '../../components/ReceiptModal';
import { useCafe } from '../../context/CafeContext';
import {
  formatDateTimeId,
  formatRupiah,
  getOrderTypeLabel,
  getPaymentMethodLabel,
  getStatusLabel,
  getStatusTone,
} from '../../lib/format';
import { getOrderPrivateContact, updateOrderFields } from '../../services/cafeStore';
import type { CafeOrder, OrderStatus } from '../../types/cafe';

export function OrdersView({ orders }: { orders: CafeOrder[] }) {
  const { showToast } = useCafe();
  const [filter, setFilter] = useState<'aktif' | 'semua' | OrderStatus>('aktif');
  const [search, setSearch] = useState('');
  const [receiptOrder, setReceiptOrder] = useState<CafeOrder | null>(null);
  const [phones, setPhones] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (filter === 'aktif' && !['menunggu', 'diproses', 'siap'].includes(o.status)) return false;
      if (filter !== 'aktif' && filter !== 'semua' && o.status !== filter) return false;
      if (q) {
        const hay = `${o.id} ${o.orderNumber} ${o.customerName} ${o.tableNumber}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, filter, search]);

  const setStatus = async (order: CafeOrder, status: OrderStatus) => {
    setBusyId(order.id);
    try {
      await updateOrderFields(order.id, { status });
      showToast(`Pesanan ${order.orderNumber} diperbarui: ${getStatusLabel(status)}`);
    } catch {
      showToast('Gagal memperbarui status pesanan.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const markPaid = async (order: CafeOrder) => {
    setBusyId(order.id);
    try {
      await updateOrderFields(order.id, {
        paymentStatus: 'lunas',
        paymentMethod: 'tunai',
        cashReceived: order.total,
        changeAmount: 0,
      });
      showToast(`Pembayaran ${order.orderNumber} ditandai lunas.`);
    } catch {
      showToast('Gagal memperbarui status pembayaran.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const loadContact = async (orderId: string) => {
    if (phones[orderId] !== undefined) return;
    const phone = await getOrderPrivateContact(orderId);
    setPhones((prev) => ({ ...prev, [orderId]: phone || 'Tidak dicantumkan' }));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row gap-3 justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#6B6157] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode, nama, atau nomor meja..."
            className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-[#FAF7F1] border border-[#DDD4C4] text-sm focus:outline-none focus:border-[#234232]"
          />
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {([
            { id: 'aktif', label: 'Aktif' },
            { id: 'menunggu', label: 'Menunggu' },
            { id: 'diproses', label: 'Diramu' },
            { id: 'siap', label: 'Siap' },
            { id: 'selesai', label: 'Selesai' },
            { id: 'dibatalkan', label: 'Batal' },
            { id: 'semua', label: 'Semua' },
          ] as const).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilter(t.id)}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 border ${
                filter === t.id
                  ? 'bg-[#234232] text-[#F6F1E7] border-[#234232]'
                  : 'bg-[#FAF7F1] text-[#3A332D] border-[#DDD4C4]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-[#FAF7F1] border border-[#DDD4C4] rounded-2xl p-10 text-center text-sm text-[#6B6157]">
          Tidak ada pesanan pada filter ini.
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {filtered.map((order) => (
            <div
              key={order.id}
              className="bg-[#FAF7F1] border border-[#DDD4C4] rounded-2xl p-4 sm:p-5 space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-baseline gap-2">
                      <h3 className="font-display text-xl font-semibold text-[#1F1B18] tabular-nums">
                        {order.orderNumber}
                      </h3>
                      <span className="text-xs text-[#6B6157]">
                        {order.source === 'kasir' ? 'Kasir POS' : 'Pelanggan Online'}
                      </span>
                    </div>
                    <p className="text-xs text-[#6B6157] mt-0.5">
                      {order.customerName} · {getOrderTypeLabel(order.orderType)}
                      {order.tableNumber ? ` · Meja ${order.tableNumber}` : ''}
                    </p>
                    <p className="text-[11px] text-[#8E8377] mt-0.5">{formatDateTimeId(order.createdAt)}</p>
                  </div>
                  <span className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold shrink-0 ${getStatusTone(order.status)}`}>
                    {getStatusLabel(order.status)}
                  </span>
                </div>

                <div className="divide-y divide-[#EAE0CF] border-y border-[#EAE0CF] py-1">
                  {order.items.map((it, idx) => (
                    <div key={idx} className="py-1.5 flex justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <span className="font-semibold text-[#1F1B18]">{it.qty}x {it.name}</span>
                        {(it.variant || (it.addons && it.addons.length > 0) || it.note) && (
                          <p className="text-[11px] text-[#6B6157]">
                            {[it.variant, ...(it.addons || []), it.note].filter(Boolean).join(' · ')}
                          </p>
                        )}
                      </div>
                      <span className="font-mono text-[#234232] tabular-nums shrink-0">
                        {formatRupiah(it.price * it.qty)}
                      </span>
                    </div>
                  ))}
                </div>

                {order.notes && (
                  <p className="text-xs text-[#6E4730] bg-[#EAE0CF]/60 px-3 py-2 rounded-lg">
                    Catatan: {order.notes}
                  </p>
                )}

                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#6B6157]">
                    {getPaymentMethodLabel(order.paymentMethod)} ·{' '}
                    <strong className={order.paymentStatus === 'lunas' ? 'text-[#234232]' : 'text-[#7A5114]'}>
                      {order.paymentStatus === 'lunas' ? 'Lunas' : 'Belum Bayar'}
                    </strong>
                  </span>
                  <span className="font-mono text-base font-bold text-[#1F1B18] tabular-nums">
                    {formatRupiah(order.total)}
                  </span>
                </div>

                {order.source === 'pelanggan' && (
                  <div className="text-xs">
                    {phones[order.id] === undefined ? (
                      <button
                        type="button"
                        onClick={() => void loadContact(order.id)}
                        className="inline-flex items-center gap-1 text-[#234232] font-medium hover:underline"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        Lihat kontak WhatsApp
                      </button>
                    ) : (
                      <span className="text-[#4B433B]">WhatsApp: {phones[order.id]}</span>
                    )}
                  </div>
                )}
              </div>

              {/* Action buttons */}
              <div className="flex flex-wrap gap-2 pt-2 border-t border-[#EAE0CF]">
                {order.status === 'menunggu' && (
                  <button
                    type="button"
                    disabled={busyId === order.id}
                    onClick={() => setStatus(order, 'diproses')}
                    className="min-h-[38px] px-3.5 rounded-lg bg-[#234232] text-[#F6F1E7] text-xs font-semibold hover:bg-[#183024]"
                  >
                    Proses Pesanan
                  </button>
                )}
                {order.status === 'diproses' && (
                  <button
                    type="button"
                    disabled={busyId === order.id}
                    onClick={() => setStatus(order, 'siap')}
                    className="min-h-[38px] px-3.5 rounded-lg bg-[#234232] text-[#F6F1E7] text-xs font-semibold hover:bg-[#183024]"
                  >
                    Tandai Siap
                  </button>
                )}
                {order.status === 'siap' && (
                  <button
                    type="button"
                    disabled={busyId === order.id}
                    onClick={() => setStatus(order, 'selesai')}
                    className="min-h-[38px] px-3.5 rounded-lg bg-[#4B2E1E] text-[#F6F1E7] text-xs font-semibold hover:bg-[#3A2316]"
                  >
                    Selesaikan
                  </button>
                )}
                {order.paymentStatus !== 'lunas' && order.status !== 'dibatalkan' && (
                  <button
                    type="button"
                    disabled={busyId === order.id}
                    onClick={() => markPaid(order)}
                    className="min-h-[38px] px-3.5 rounded-lg border border-[#234232] text-[#234232] text-xs font-semibold hover:bg-[#E2ECE6]"
                  >
                    Tandai Lunas
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setReceiptOrder(order)}
                  className="min-h-[38px] px-3 rounded-lg border border-[#DDD4C4] text-[#3A332D] text-xs font-medium inline-flex items-center gap-1 hover:bg-[#EAE0CF]"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Struk
                </button>
                {['menunggu', 'diproses'].includes(order.status) && (
                  <button
                    type="button"
                    disabled={busyId === order.id}
                    onClick={() => setStatus(order, 'dibatalkan')}
                    className="min-h-[38px] px-3 rounded-lg text-xs font-medium text-[#7D2B22] hover:bg-[#F4DFDC] ml-auto"
                  >
                    Batalkan
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <ReceiptModal order={receiptOrder} onClose={() => setReceiptOrder(null)} />
    </div>
  );
}
