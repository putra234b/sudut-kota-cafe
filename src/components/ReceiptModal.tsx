import { Printer, X } from 'lucide-react';
import { useCafe } from '../context/CafeContext';
import {
  formatDateTimeId,
  formatRupiah,
  getOrderTypeLabel,
  getPaymentMethodLabel,
} from '../lib/format';
import type { CafeOrder } from '../types/cafe';

interface ReceiptModalProps {
  order: CafeOrder | null;
  onClose: () => void;
}

export function ReceiptModal({ order, onClose }: ReceiptModalProps) {
  const { settings } = useCafe();
  if (!order) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Struk Transaksi"
    >
      <div className="bg-[#FAF7F1] border border-[#DDD4C4] rounded-2xl w-full max-w-sm max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#DDD4C4]">
          <h3 className="font-display text-lg font-semibold text-[#1F1B18]">Struk Transaksi</h3>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-full flex items-center justify-center text-[#6B6157] hover:bg-[#EAE0CF] transition-colors"
            aria-label="Tutup struk"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 bg-[#EAE0CF]/50">
          <div
            id="thermal-receipt-print"
            className="bg-white text-[#111111] p-5 rounded-lg border border-[#DDD4C4] font-mono text-xs leading-relaxed"
          >
            <div className="text-center pb-3 border-b border-dashed border-neutral-400">
              <img
                src="/assets/cropped/logo-dark.png"
                alt="Sudut Kota Coffee & Space"
                className="h-14 mx-auto mb-2 object-contain"
              />
              <p className="font-semibold text-sm tracking-tight">{settings.cafeName}</p>
              <p className="text-[11px] text-neutral-600 mt-0.5">{settings.address}</p>
              {settings.phone && <p className="text-[11px] text-neutral-600">{settings.phone}</p>}
            </div>

            <div className="py-2.5 border-b border-dashed border-neutral-400 space-y-1 text-[11px]">
              <div className="flex justify-between gap-2">
                <span>Kode Pesanan</span>
                <span className="font-semibold">{order.orderNumber}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span>ID Pelacakan</span>
                <span>{order.id}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Waktu</span>
                <span>{formatDateTimeId(order.createdAt)}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Pelanggan</span>
                <span className="truncate max-w-[140px]">{order.customerName}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Layanan</span>
                <span>
                  {getOrderTypeLabel(order.orderType)}
                  {order.orderType === 'dine_in' && order.tableNumber ? ` · Meja ${order.tableNumber}` : ''}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Sumber</span>
                <span>{order.source === 'kasir' ? 'Kasir POS' : 'Pemesanan Online'}</span>
              </div>
            </div>

            <div className="py-2.5 border-b border-dashed border-neutral-400 space-y-2">
              {order.items.map((item, idx) => (
                <div key={`${item.itemId}-${idx}`} className="text-[11px]">
                  <div className="flex justify-between gap-2 font-medium">
                    <span className="flex-1">{item.name}</span>
                    <span className="tabular-nums shrink-0">{formatRupiah(item.price * item.qty)}</span>
                  </div>
                  <div className="text-neutral-600 pl-0.5 tabular-nums">
                    {item.qty} x {formatRupiah(item.price)}
                    {item.variant ? ` · ${item.variant}` : ''}
                    {item.addons && item.addons.length > 0 ? ` · ${item.addons.join(', ')}` : ''}
                  </div>
                  {item.note && <div className="text-neutral-500 italic">Catatan: {item.note}</div>}
                </div>
              ))}
            </div>

            <div className="py-2.5 border-b border-dashed border-neutral-400 space-y-1 text-[11px]">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatRupiah(order.subtotal)}</span>
              </div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between">
                  <span>Diskon</span>
                  <span className="tabular-nums">-{formatRupiah(order.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-sm pt-1">
                <span>Total</span>
                <span className="tabular-nums">{formatRupiah(order.total)}</span>
              </div>
              <div className="flex justify-between pt-1">
                <span>Metode</span>
                <span>{getPaymentMethodLabel(order.paymentMethod)}</span>
              </div>
              <div className="flex justify-between">
                <span>Status Bayar</span>
                <span>{order.paymentStatus === 'lunas' ? 'Lunas' : 'Belum Bayar'}</span>
              </div>
              {order.paymentMethod === 'tunai' && order.cashReceived > 0 && (
                <>
                  <div className="flex justify-between">
                    <span>Tunai Diterima</span>
                    <span className="tabular-nums">{formatRupiah(order.cashReceived)}</span>
                  </div>
                  <div className="flex justify-between font-semibold">
                    <span>Kembalian</span>
                    <span className="tabular-nums">{formatRupiah(order.changeAmount)}</span>
                  </div>
                </>
              )}
            </div>

            {order.notes && (
              <div className="py-2 border-b border-dashed border-neutral-400 text-[11px]">
                <span className="font-semibold">Catatan: </span>
                {order.notes}
              </div>
            )}

            <div className="pt-3 text-center text-[11px] text-neutral-600 space-y-0.5">
              <p className="font-medium text-neutral-800">Terima kasih atas kunjungan Anda</p>
              <p>Instagram: {settings.instagram || '@sudutkotacoffee'}</p>
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-[#DDD4C4] flex gap-3 bg-[#FAF7F1]">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[44px] px-4 rounded-xl border border-[#DDD4C4] text-[#1F1B18] text-sm font-medium hover:bg-[#EAE0CF] transition-colors"
          >
            Tutup
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#234232] text-[#F6F1E7] text-sm font-medium flex items-center justify-center gap-2 hover:bg-[#183024] transition-colors"
          >
            <Printer className="w-4 h-4" />
            Cetak Struk
          </button>
        </div>
      </div>
    </div>
  );
}
