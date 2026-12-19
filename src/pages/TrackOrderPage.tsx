import { Check, Clock, Coffee, Printer, Search } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { ReceiptModal } from '../components/ReceiptModal';
import { useCafe } from '../context/CafeContext';
import {
  formatDateTimeId,
  formatRupiah,
  getOrderTypeLabel,
  getStatusLabel,
  getStatusTone,
} from '../lib/format';
import { subscribeSingleOrder } from '../services/cafeStore';
import type { CafeOrder, OrderStatus } from '../types/cafe';

const STEPS: { id: OrderStatus; label: string; desc: string }[] = [
  { id: 'menunggu', label: 'Menunggu Konfirmasi', desc: 'Pesanan masuk ke antrean kasir' },
  { id: 'diproses', label: 'Sedang Diramu', desc: 'Barista / dapur sedang menyiapkan' },
  { id: 'siap', label: 'Siap Disajikan / Diambil', desc: 'Silakan menuju meja atau bar' },
  { id: 'selesai', label: 'Selesai', desc: 'Terima kasih telah berkunjung' },
];

export function TrackOrderPage({
  orderIdParam,
  onNavigate,
}: {
  orderIdParam?: string;
  onNavigate: (route: string) => void;
}) {
  const { recentOrders } = useCafe();
  const [inputCode, setInputCode] = useState(orderIdParam || '');
  const [activeId, setActiveId] = useState(orderIdParam || '');
  const [order, setOrder] = useState<CafeOrder | null>(null);
  const [loading, setLoading] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);

  useEffect(() => {
    if (orderIdParam) {
      setActiveId(orderIdParam);
      setInputCode(orderIdParam);
    }
  }, [orderIdParam]);

  useEffect(() => {
    if (!activeId) {
      setOrder(null);
      setNotFound(false);
      return;
    }
    setLoading(true);
    setNotFound(false);
    const unsub = subscribeSingleOrder(
      activeId.trim(),
      (data) => {
        setOrder(data);
        setNotFound(!data);
        setLoading(false);
      },
      () => {
        setOrder(null);
        setNotFound(true);
        setLoading(false);
      }
    );
    return unsub;
  }, [activeId]);

  const handleLookup = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = inputCode.trim();
    if (!cleaned) return;
    onNavigate(`/lacak/${cleaned}`);
    setActiveId(cleaned);
  };

  const currentStepIdx = order
    ? order.status === 'dibatalkan'
      ? -1
      : STEPS.findIndex((s) => s.id === order.status)
    : -1;

  return (
    <div className="min-h-screen bg-[#F6F1E7] pt-24 pb-28 md:pb-20">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-10">
        <div className="pb-6 border-b border-[#DDD4C4]">
          <p className="text-xs text-[#6E4730] mb-1">Status Real-Time</p>
          <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#1F1B18]">
            Lacak Pesanan
          </h1>
          <p className="mt-2 text-sm text-[#6B6157]">
            Masukkan ID pesanan Anda untuk memantau status pembuatan secara langsung.
          </p>
        </div>

        <form onSubmit={handleLookup} className="mt-6 flex gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#6B6157] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value)}
              placeholder="Contoh: SK-261219-A8F3K2"
              className="w-full min-h-[48px] pl-10 pr-4 rounded-xl bg-[#FAF7F1] border border-[#DDD4C4] font-mono text-sm text-[#1F1B18] focus:outline-none focus:border-[#234232]"
            />
          </div>
          <button
            type="submit"
            className="min-h-[48px] px-5 rounded-xl bg-[#234232] text-[#F6F1E7] text-sm font-semibold hover:bg-[#183024] shrink-0 transition-colors"
          >
            Lacak
          </button>
        </form>

        {/* Recent orders from this device */}
        {recentOrders.length > 0 && !order && !loading && (
          <div className="mt-8">
            <h2 className="text-xs font-semibold text-[#6B6157] mb-3">
              Pesanan Terakhir di Perangkat Ini
            </h2>
            <div className="divide-y divide-[#DDD4C4] border border-[#DDD4C4] rounded-2xl bg-[#FAF7F1] overflow-hidden">
              {recentOrders.map((ref) => (
                <button
                  key={ref.id}
                  type="button"
                  onClick={() => {
                    setInputCode(ref.id);
                    setActiveId(ref.id);
                    onNavigate(`/lacak/${ref.id}`);
                  }}
                  className="w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-[#EAE0CF]/50 transition-colors"
                >
                  <div>
                    <p className="font-mono text-sm font-semibold text-[#234232]">{ref.orderNumber}</p>
                    <p className="text-xs text-[#6B6157]">
                      {ref.customerName} · {ref.id}
                    </p>
                  </div>
                  <span className="text-xs font-medium text-[#234232]">Lihat →</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="mt-8 p-8 rounded-2xl bg-[#FAF7F1] border border-[#DDD4C4] text-center text-sm text-[#6B6157]">
            Memuat status pesanan...
          </div>
        )}

        {/* Not Found */}
        {notFound && !loading && (
          <div className="mt-8 p-8 rounded-2xl bg-[#FAF7F1] border border-[#DDD4C4] text-center">
            <Clock className="w-8 h-8 text-[#6B6157] mx-auto mb-3" />
            <h2 className="font-display text-xl font-medium text-[#1F1B18] mb-1">
              Pesanan tidak ditemukan
            </h2>
            <p className="text-sm text-[#6B6157]">
              Pastikan kode pelacakan yang dimasukkan sesuai dengan ID pada halaman konfirmasi.
            </p>
          </div>
        )}

        {/* Live Order View */}
        {order && !loading && (
          <div className="mt-8 space-y-6">
            <div className="bg-[#FAF7F1] border border-[#DDD4C4] rounded-2xl p-5 sm:p-7 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-[#EAE0CF]">
                <div>
                  <p className="text-xs text-[#6B6157]">Kode Pesanan</p>
                  <h2 className="font-display text-3xl font-semibold text-[#1F1B18] mt-0.5 tabular-nums">
                    {order.orderNumber}
                  </h2>
                  <p className="font-mono text-xs text-[#6B6157] mt-1">{order.id}</p>
                </div>
                <span
                  className={`inline-flex items-center px-3.5 py-1.5 rounded-lg border text-xs font-semibold self-start ${getStatusTone(
                    order.status
                  )}`}
                >
                  {getStatusLabel(order.status)}
                </span>
              </div>

              {/* Meta */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                <div>
                  <p className="text-xs text-[#6B6157]">Nama</p>
                  <p className="font-medium text-[#1F1B18] mt-0.5">{order.customerName}</p>
                </div>
                <div>
                  <p className="text-xs text-[#6B6157]">Layanan</p>
                  <p className="font-medium text-[#1F1B18] mt-0.5">
                    {getOrderTypeLabel(order.orderType)}
                    {order.tableNumber ? ` · Meja ${order.tableNumber}` : ''}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#6B6157]">Pembayaran</p>
                  <p className="font-medium text-[#1F1B18] mt-0.5">
                    {order.paymentStatus === 'lunas' ? 'Lunas' : 'Bayar di Kasir'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#6B6157]">Waktu</p>
                  <p className="font-medium text-[#1F1B18] mt-0.5 text-xs">
                    {formatDateTimeId(order.createdAt)}
                  </p>
                </div>
              </div>

              {/* Timeline */}
              {order.status !== 'dibatalkan' ? (
                <div className="pt-4 border-t border-[#EAE0CF] space-y-4">
                  <h3 className="text-xs font-semibold text-[#6B6157]">Progres Pesanan</h3>
                  <div className="space-y-3">
                    {STEPS.map((step, i) => {
                      const done = i <= currentStepIdx;
                      const current = i === currentStepIdx;
                      return (
                        <div key={step.id} className="flex items-start gap-3.5">
                          <div
                            className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 border transition-colors ${
                              done
                                ? 'bg-[#234232] border-[#234232] text-[#F6F1E7]'
                                : 'bg-[#F6F1E7] border-[#DDD4C4] text-[#8E8377]'
                            }`}
                          >
                            {done ? (
                              <Check className="w-4 h-4" />
                            ) : (
                              <Coffee className="w-3.5 h-3.5" />
                            )}
                          </div>
                          <div>
                            <p
                              className={`text-sm font-medium ${
                                current
                                  ? 'text-[#234232] font-semibold'
                                  : done
                                    ? 'text-[#1F1B18]'
                                    : 'text-[#8E8377]'
                              }`}
                            >
                              {step.label}
                            </p>
                            <p className="text-xs text-[#6B6157]">{step.desc}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-[#F4DFDC] border border-[#E4BDB7] text-sm text-[#7D2B22]">
                  Pesanan ini telah dibatalkan. Silakan hubungi kasir jika membutuhkan bantuan.
                </div>
              )}

              {/* Items */}
              <div className="pt-4 border-t border-[#EAE0CF]">
                <h3 className="text-xs font-semibold text-[#6B6157] mb-3">Rincian Item</h3>
                <div className="divide-y divide-[#EAE0CF]">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="py-2.5 flex justify-between gap-4 text-sm">
                      <div>
                        <p className="font-medium text-[#1F1B18]">
                          {item.qty}x {item.name}
                        </p>
                        {(item.variant || (item.addons && item.addons.length > 0) || item.note) && (
                          <p className="text-xs text-[#6B6157]">
                            {[item.variant, ...(item.addons || []), item.note].filter(Boolean).join(' · ')}
                          </p>
                        )}
                      </div>
                      <span className="font-mono font-semibold text-[#234232] tabular-nums shrink-0">
                        {formatRupiah(item.price * item.qty)}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mt-3 pt-3 border-t border-[#DDD4C4] flex justify-between items-baseline">
                  <span className="text-sm font-medium text-[#1F1B18]">Total</span>
                  <span className="font-mono text-xl font-semibold text-[#234232] tabular-nums">
                    {formatRupiah(order.total)}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowReceipt(true)}
                  className="min-h-[44px] px-5 rounded-xl border border-[#DDD4C4] bg-[#F6F1E7] text-[#1F1B18] text-sm font-medium inline-flex items-center gap-2 hover:bg-[#EAE0CF]"
                >
                  <Printer className="w-4 h-4" />
                  Lihat / Cetak Struk
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/menu')}
                  className="min-h-[44px] px-5 rounded-xl bg-[#234232] text-[#F6F1E7] text-sm font-medium hover:bg-[#183024]"
                >
                  Pesan Lagi
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <ReceiptModal order={showReceipt ? order : null} onClose={() => setShowReceipt(false)} />
    </div>
  );
}
