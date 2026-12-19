import { ArrowLeft, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useCafe } from '../context/CafeContext';
import { formatRupiah } from '../lib/format';
import { createCustomerOrder } from '../services/cafeStore';
import type { OrderType } from '../types/cafe';

interface CheckoutPageProps {
  onNavigate: (route: string) => void;
  onOrderCreated: (orderId: string) => void;
}

export function CheckoutPage({ onNavigate, onOrderCreated }: CheckoutPageProps) {
  const {
    cart,
    cartSubtotal,
    updateCartQty,
    removeFromCart,
    clearCart,
    rememberOrder,
    settings,
    showToast,
  } = useCafe();

  const [orderType, setOrderType] = useState<OrderType>('dine_in');
  const [tableNumber, setTableNumber] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const quickTables = Array.from({ length: Math.min(24, Math.max(8, settings.tableCount || 20)) }, (_, i) =>
    String(i + 1)
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (cart.length === 0) {
      setError('Keranjang masih kosong.');
      return;
    }
    if (!customerName.trim()) {
      setError('Mohon masukkan nama Anda agar barista mudah memanggil pesanan.');
      return;
    }
    if (orderType === 'dine_in' && !tableNumber.trim()) {
      setError('Mohon masukkan nomor meja untuk layanan Dine In.');
      return;
    }

    setSubmitting(true);
    try {
      const { id, orderNumber } = await createCustomerOrder({
        orderType,
        tableNumber: orderType === 'dine_in' ? tableNumber.trim() : '',
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim() || undefined,
        notes: notes.trim() || undefined,
        items: cart.map((c) => ({
          itemId: c.itemId,
          name: c.name,
          price: c.unitPrice,
          qty: c.qty,
          variant: c.variant,
          addons: c.addons,
          note: c.note,
        })),
      });

      rememberOrder({
        id,
        orderNumber,
        customerName: customerName.trim(),
        createdAtIso: new Date().toISOString(),
      });
      clearCart();
      showToast(`Pesanan ${orderNumber} berhasil dikirim!`);
      onOrderCreated(id);
    } catch (err) {
      console.error(err);
      setError('Gagal mengirim pesanan. Periksa koneksi internet Anda lalu coba kembali.');
    } finally {
      setSubmitting(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="min-h-screen bg-[#F6F1E7] pt-28 pb-24 px-5 flex flex-col items-center justify-center text-center">
        <div className="w-16 h-16 rounded-full bg-[#EAE0CF] flex items-center justify-center mb-4">
          <ShoppingBag className="w-7 h-7 text-[#4B2E1E]" />
        </div>
        <h1 className="font-display text-2xl font-medium text-[#1F1B18] mb-2">
          Belum ada menu di keranjang
        </h1>
        <p className="text-sm text-[#6B6157] mb-6 max-w-sm">
          Pilih minuman atau makanan terlebih dahulu sebelum melakukan checkout.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('/menu')}
          className="min-h-[46px] px-6 rounded-xl bg-[#234232] text-[#F6F1E7] text-sm font-semibold"
        >
          Kembali ke Menu
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F1E7] pt-24 pb-28 md:pb-20">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-10">
        <button
          type="button"
          onClick={() => onNavigate('/menu')}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#4B433B] hover:text-[#1F1B18] mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Menu
        </button>

        <div className="pb-6 border-b border-[#DDD4C4]">
          <p className="text-xs text-[#6E4730] mb-1">Checkout Tanpa Login</p>
          <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#1F1B18]">
            Konfirmasi Pesanan
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          {/* Left: Form Details */}
          <div className="lg:col-span-7 space-y-7">
            {/* Dine In / Take Away */}
            <div>
              <label className="block text-sm font-semibold text-[#1F1B18] mb-3">
                Pilih Jenis Layanan
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setOrderType('dine_in')}
                  className={`min-h-[52px] px-4 rounded-xl border text-sm font-semibold transition-colors ${
                    orderType === 'dine_in'
                      ? 'bg-[#234232] text-[#F6F1E7] border-[#234232]'
                      : 'bg-[#FAF7F1] text-[#1F1B18] border-[#DDD4C4] hover:border-[#234232]'
                  }`}
                >
                  Dine In (Makan di Tempat)
                </button>
                <button
                  type="button"
                  onClick={() => setOrderType('take_away')}
                  className={`min-h-[52px] px-4 rounded-xl border text-sm font-semibold transition-colors ${
                    orderType === 'take_away'
                      ? 'bg-[#234232] text-[#F6F1E7] border-[#234232]'
                      : 'bg-[#FAF7F1] text-[#1F1B18] border-[#DDD4C4] hover:border-[#234232]'
                  }`}
                >
                  Take Away (Bawa Pulang)
                </button>
              </div>
            </div>

            {/* Table Number when Dine In */}
            {orderType === 'dine_in' && (
              <div className="space-y-3">
                <label htmlFor="table-number" className="block text-sm font-semibold text-[#1F1B18]">
                  Nomor Meja <span className="text-[#7D2B22]">*</span>
                </label>
                <input
                  id="table-number"
                  type="text"
                  maxLength={20}
                  value={tableNumber}
                  onChange={(e) => setTableNumber(e.target.value)}
                  placeholder="Contoh: 05 atau Outdoor 2"
                  className="w-full min-h-[48px] px-4 rounded-xl bg-[#FAF7F1] border border-[#DDD4C4] text-sm text-[#1F1B18] focus:outline-none focus:border-[#234232]"
                />
                <div className="flex flex-wrap gap-1.5">
                  {quickTables.map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setTableNumber(num)}
                      className={`min-w-[40px] min-h-[38px] px-2.5 rounded-lg text-xs font-mono font-medium border transition-colors tabular-nums ${
                        tableNumber === num
                          ? 'bg-[#4B2E1E] text-[#F6F1E7] border-[#4B2E1E]'
                          : 'bg-[#FAF7F1] text-[#3A332D] border-[#DDD4C4] hover:border-[#4B2E1E]'
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="customer-name" className="block text-sm font-semibold text-[#1F1B18] mb-2">
                  Nama Pemesan <span className="text-[#7D2B22]">*</span>
                </label>
                <input
                  id="customer-name"
                  type="text"
                  maxLength={100}
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Nama panggilan Anda"
                  className="w-full min-h-[48px] px-4 rounded-xl bg-[#FAF7F1] border border-[#DDD4C4] text-sm text-[#1F1B18] focus:outline-none focus:border-[#234232]"
                />
              </div>
              <div>
                <label htmlFor="customer-phone" className="block text-sm font-semibold text-[#1F1B18] mb-2">
                  WhatsApp (Opsional)
                </label>
                <input
                  id="customer-phone"
                  type="tel"
                  maxLength={30}
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="08xxxxxxxxxx"
                  className="w-full min-h-[48px] px-4 rounded-xl bg-[#FAF7F1] border border-[#DDD4C4] text-sm text-[#1F1B18] focus:outline-none focus:border-[#234232]"
                />
                <p className="text-[11px] text-[#6B6157] mt-1">
                  Disimpan terpisah dan hanya terlihat oleh tim kasir.
                </p>
              </div>
            </div>

            <div>
              <label htmlFor="order-notes" className="block text-sm font-semibold text-[#1F1B18] mb-2">
                Catatan Pesanan (Opsional)
              </label>
              <textarea
                id="order-notes"
                rows={3}
                maxLength={400}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Contoh: minuman diantar duluan, minta sedotan tambahan..."
                className="w-full p-4 rounded-xl bg-[#FAF7F1] border border-[#DDD4C4] text-sm text-[#1F1B18] focus:outline-none focus:border-[#234232]"
              />
            </div>

            {error && (
              <p className="text-sm text-[#7D2B22] bg-[#F4DFDC] border border-[#E4BDB7] rounded-xl px-4 py-3">
                {error}
              </p>
            )}
          </div>

          {/* Right: Summary */}
          <div className="lg:col-span-5">
            <div className="bg-[#FAF7F1] border border-[#DDD4C4] rounded-2xl p-5 sm:p-6 space-y-5 lg:sticky lg:top-24">
              <h2 className="font-display text-xl font-medium text-[#1F1B18] pb-3 border-b border-[#EAE0CF]">
                Ringkasan Pesanan
              </h2>

              <div className="divide-y divide-[#EAE0CF] max-h-80 overflow-y-auto pr-1">
                {cart.map((item) => (
                  <div key={item.key} className="py-3 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-[#1F1B18]">{item.name}</p>
                        {(item.variant || item.addons.length > 0 || item.note) && (
                          <p className="text-xs text-[#6B6157] mt-0.5">
                            {[item.variant, ...item.addons, item.note].filter(Boolean).join(' · ')}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.key)}
                        className="p-1 text-[#8E8377] hover:text-[#7D2B22]"
                        aria-label={`Hapus ${item.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center border border-[#DDD4C4] rounded-lg bg-[#F6F1E7]">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.key, item.qty - 1)}
                          className="w-8 h-8 flex items-center justify-center"
                          aria-label="Kurangi"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-7 text-center font-mono text-xs font-semibold tabular-nums">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.key, item.qty + 1)}
                          className="w-8 h-8 flex items-center justify-center"
                          aria-label="Tambah"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <span className="font-mono text-sm font-semibold text-[#234232] tabular-nums">
                        {formatRupiah(item.unitPrice * item.qty)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-[#DDD4C4] space-y-2">
                <div className="flex justify-between text-sm text-[#6B6157]">
                  <span>Pembayaran</span>
                  <span className="font-medium text-[#1F1B18]">Bayar di Kasir</span>
                </div>
                <div className="flex justify-between items-baseline pt-2">
                  <span className="text-base font-medium text-[#1F1B18]">Total Pembayaran</span>
                  <span className="font-mono text-2xl font-semibold text-[#234232] tabular-nums">
                    {formatRupiah(cartSubtotal)}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[50px] px-5 rounded-xl bg-[#234232] text-[#F6F1E7] text-sm font-semibold hover:bg-[#183024] disabled:opacity-60 transition-colors"
              >
                {submitting ? 'Mengirim Pesanan...' : 'Kirim Pesanan Sekarang'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
