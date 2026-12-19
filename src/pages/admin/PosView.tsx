import { Minus, Plus, Printer, Search, ShoppingCart, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ReceiptModal } from '../../components/ReceiptModal';
import { useCafe } from '../../context/CafeContext';
import { formatRupiah, formatShortPrice } from '../../lib/format';
import { createCashierOrder } from '../../services/cafeStore';
import type { CafeOrder, MenuItem, OrderType, PaymentMethod } from '../../types/cafe';

interface PosLine {
  itemId: string;
  name: string;
  price: number;
  qty: number;
  note: string;
}

export function PosView() {
  const { categories, menuItems, settings, showToast } = useCafe();
  const [search, setSearch] = useState('');
  const [catId, setCatId] = useState('semua');
  const [lines, setLines] = useState<PosLine[]>([]);
  const [orderType, setOrderType] = useState<OrderType>('dine_in');
  const [tableNumber, setTableNumber] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [orderNote, setOrderNote] = useState('');
  const [discountInput, setDiscountInput] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('tunai');
  const [cashInput, setCashInput] = useState('');
  const [processing, setProcessing] = useState(false);
  const [receiptOrder, setReceiptOrder] = useState<CafeOrder | null>(null);
  const [mobileTab, setMobileTab] = useState<'produk' | 'keranjang'>('produk');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menuItems.filter((m) => {
      if (!m.available) return false;
      if (catId !== 'semua' && m.categoryId !== catId) return false;
      if (q && !`${m.name} ${m.categoryName}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [menuItems, catId, search]);

  const addItem = (item: MenuItem) => {
    setLines((prev) => {
      const idx = prev.findIndex((l) => l.itemId === item.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: Math.min(99, next[idx].qty + 1) };
        return next;
      }
      return [...prev, { itemId: item.id, name: item.name, price: item.price, qty: 1, note: '' }];
    });
  };

  const updateQty = (itemId: string, qty: number) => {
    if (qty <= 0) {
      setLines((prev) => prev.filter((l) => l.itemId !== itemId));
    } else {
      setLines((prev) => prev.map((l) => (l.itemId === itemId ? { ...l, qty: Math.min(99, qty) } : l)));
    }
  };

  const updateNote = (itemId: string, note: string) => {
    setLines((prev) => prev.map((l) => (l.itemId === itemId ? { ...l, note } : l)));
  };

  const subtotal = useMemo(() => lines.reduce((s, l) => s + l.price * l.qty, 0), [lines]);
  const discountAmount = Math.max(0, Math.min(subtotal, parseInt(discountInput.replace(/[^0-9]/g, ''), 10) || 0));
  const total = Math.max(0, subtotal - discountAmount);
  const cashReceived =
    paymentMethod === 'tunai' ? parseInt(cashInput.replace(/[^0-9]/g, ''), 10) || 0 : total;
  const changeAmount = paymentMethod === 'tunai' ? Math.max(0, cashReceived - total) : 0;
  const cashInsufficient = paymentMethod === 'tunai' && total > 0 && cashReceived < total;
  const itemCount = useMemo(() => lines.reduce((s, l) => s + l.qty, 0), [lines]);

  const handleCheckout = async () => {
    if (lines.length === 0) {
      showToast('Tambahkan minimal 1 produk ke keranjang kasir.', 'error');
      return;
    }
    if (orderType === 'dine_in' && !tableNumber.trim()) {
      showToast('Masukkan nomor meja untuk pesanan Dine In.', 'error');
      return;
    }
    if (cashInsufficient) {
      showToast('Nominal uang tunai kurang dari total pembayaran.', 'error');
      return;
    }

    setProcessing(true);
    try {
      const orderItems = lines.map((l) => ({
        itemId: l.itemId,
        name: l.name,
        price: l.price,
        qty: l.qty,
        note: l.note.trim(),
        addons: [],
      }));
      const res = await createCashierOrder({
        orderType,
        tableNumber: orderType === 'dine_in' ? tableNumber.trim() : '',
        customerName: customerName.trim() || 'Tamu Kasir',
        items: orderItems,
        discountAmount,
        paymentMethod,
        paymentStatus: 'lunas',
        cashReceived: paymentMethod === 'tunai' ? cashReceived : total,
        status: 'diproses',
        notes: orderNote.trim(),
      });

      const createdForReceipt: CafeOrder = {
        id: res.id,
        orderNumber: res.orderNumber,
        source: 'kasir',
        orderType,
        tableNumber: orderType === 'dine_in' ? tableNumber.trim() : '',
        customerName: customerName.trim() || 'Tamu Kasir',
        items: orderItems,
        subtotal,
        discountAmount,
        total,
        paymentMethod,
        paymentStatus: 'lunas',
        cashReceived: paymentMethod === 'tunai' ? cashReceived : total,
        changeAmount,
        status: 'diproses',
        notes: orderNote.trim(),
        createdAt: new Date(),
      };

      setReceiptOrder(createdForReceipt);
      setLines([]);
      setCustomerName('');
      setTableNumber('');
      setOrderNote('');
      setDiscountInput('');
      setCashInput('');
      setMobileTab('produk');
      showToast(`Transaksi ${res.orderNumber} berhasil disimpan & siap dicetak!`);
    } catch (err) {
      console.error(err);
      showToast('Gagal menyimpan transaksi kasir.', 'error');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Mobile toggle between Product Picker & Cart */}
      <div className="lg:hidden grid grid-cols-2 gap-1 p-1 bg-[#EAE0CF] rounded-xl">
        <button
          type="button"
          onClick={() => setMobileTab('produk')}
          className={`min-h-[42px] rounded-lg text-xs font-semibold transition-colors ${
            mobileTab === 'produk' ? 'bg-[#234232] text-[#F6F1E7]' : 'text-[#3A332D]'
          }`}
        >
          Pilih Menu
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('keranjang')}
          className={`min-h-[42px] rounded-lg text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5 tabular-nums ${
            mobileTab === 'keranjang' ? 'bg-[#234232] text-[#F6F1E7]' : 'text-[#3A332D]'
          }`}
        >
          <ShoppingCart className="w-3.5 h-3.5" />
          Keranjang ({itemCount})
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Product Grid */}
        <div className={`lg:col-span-7 xl:col-span-8 space-y-4 ${mobileTab !== 'produk' ? 'hidden lg:block' : ''}`}>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#6B6157] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari menu kasir..."
                className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-[#FAF7F1] border border-[#DDD4C4] text-sm focus:outline-none focus:border-[#234232]"
              />
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => setCatId('semua')}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 border ${
                catId === 'semua'
                  ? 'bg-[#234232] text-[#F6F1E7] border-[#234232]'
                  : 'bg-[#FAF7F1] text-[#3A332D] border-[#DDD4C4]'
              }`}
            >
              Semua
            </button>
            {categories
              .filter((c) => c.isActive)
              .map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCatId(c.id)}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 border ${
                    catId === c.id
                      ? 'bg-[#234232] text-[#F6F1E7] border-[#234232]'
                      : 'bg-[#FAF7F1] text-[#3A332D] border-[#DDD4C4]'
                  }`}
                >
                  {c.name}
                </button>
              ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
            {filtered.map((item) => {
              const inCart = lines.find((l) => l.itemId === item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => addItem(item)}
                  className={`text-left p-3 rounded-xl border transition-all flex flex-col justify-between min-h-[104px] active:scale-[0.98] ${
                    inCart
                      ? 'bg-[#E2ECE6] border-[#234232]'
                      : 'bg-[#FAF7F1] border-[#DDD4C4] hover:border-[#234232]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold text-[#1F1B18] leading-snug line-clamp-2">
                      {item.name}
                    </p>
                    {inCart && (
                      <span className="min-w-[20px] h-5 px-1 rounded bg-[#234232] text-[#F6F1E7] font-mono text-[11px] flex items-center justify-center shrink-0 tabular-nums">
                        {inCart.qty}
                      </span>
                    )}
                  </div>
                  <div className="pt-2 flex items-baseline justify-between gap-1">
                    <span className="text-[11px] text-[#6B6157] truncate">{item.categoryName}</span>
                    <span className="font-mono text-xs font-semibold text-[#234232] tabular-nums shrink-0">
                      {formatShortPrice(item.price)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* POS Cart & Payment Panel */}
        <div
          className={`lg:col-span-5 xl:col-span-4 bg-[#FAF7F1] border border-[#DDD4C4] rounded-2xl p-4 sm:p-5 space-y-4 lg:sticky lg:top-20 ${
            mobileTab !== 'keranjang' ? 'hidden lg:block' : ''
          }`}
        >
          <div className="flex items-center justify-between pb-3 border-b border-[#EAE0CF]">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#1F1B18]">Transaksi Kasir</h2>
              <p className="text-xs text-[#6B6157] tabular-nums">{itemCount} item dipilih</p>
            </div>
            {lines.length > 0 && (
              <button
                type="button"
                onClick={() => setLines([])}
                className="text-xs font-medium text-[#7D2B22] hover:underline"
              >
                Kosongkan
              </button>
            )}
          </div>

          {/* Order Type */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setOrderType('dine_in')}
              className={`min-h-[40px] rounded-lg text-xs font-semibold border ${
                orderType === 'dine_in'
                  ? 'bg-[#234232] text-[#F6F1E7] border-[#234232]'
                  : 'bg-[#F6F1E7] text-[#3A332D] border-[#DDD4C4]'
              }`}
            >
              Dine In
            </button>
            <button
              type="button"
              onClick={() => setOrderType('take_away')}
              className={`min-h-[40px] rounded-lg text-xs font-semibold border ${
                orderType === 'take_away'
                  ? 'bg-[#234232] text-[#F6F1E7] border-[#234232]'
                  : 'bg-[#F6F1E7] text-[#3A332D] border-[#DDD4C4]'
              }`}
            >
              Take Away
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Nama tamu"
              className="min-h-[40px] px-3 rounded-lg bg-[#F6F1E7] border border-[#DDD4C4] text-xs focus:outline-none focus:border-[#234232]"
            />
            {orderType === 'dine_in' && (
              <input
                type="text"
                value={tableNumber}
                onChange={(e) => setTableNumber(e.target.value)}
                placeholder={`No. Meja (1–${settings.tableCount})`}
                className="min-h-[40px] px-3 rounded-lg bg-[#F6F1E7] border border-[#DDD4C4] text-xs focus:outline-none focus:border-[#234232]"
              />
            )}
          </div>

          {/* Lines */}
          {lines.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#6B6157] border-y border-dashed border-[#DDD4C4]">
              Ketuk produk di sebelah kiri untuk menambahkan ke transaksi.
            </div>
          ) : (
            <div className="max-h-56 overflow-y-auto divide-y divide-[#EAE0CF] pr-1">
              {lines.map((line) => (
                <div key={line.itemId} className="py-2.5 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-semibold text-[#1F1B18] leading-snug">{line.name}</span>
                    <button
                      type="button"
                      onClick={() => updateQty(line.itemId, 0)}
                      className="text-[#8E8377] hover:text-[#7D2B22] p-0.5"
                      aria-label="Hapus item"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center border border-[#DDD4C4] rounded-md bg-[#F6F1E7]">
                      <button
                        type="button"
                        onClick={() => updateQty(line.itemId, line.qty - 1)}
                        className="w-7 h-7 flex items-center justify-center"
                        aria-label="Kurang"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-6 text-center font-mono text-xs font-semibold tabular-nums">
                        {line.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQty(line.itemId, line.qty + 1)}
                        className="w-7 h-7 flex items-center justify-center"
                        aria-label="Tambah"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <span className="font-mono text-xs font-semibold text-[#234232] tabular-nums">
                      {formatRupiah(line.price * line.qty)}
                    </span>
                  </div>
                  <input
                    type="text"
                    value={line.note}
                    onChange={(e) => updateNote(line.itemId, e.target.value)}
                    placeholder="Catatan item (opsional)"
                    className="w-full h-8 px-2.5 rounded-md bg-[#F6F1E7] border border-[#EAE0CF] text-[11px] focus:outline-none focus:border-[#234232]"
                  />
                </div>
              ))}
            </div>
          )}

          {/* Notes & Discount */}
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={orderNote}
              onChange={(e) => setOrderNote(e.target.value)}
              placeholder="Catatan order"
              className="min-h-[38px] px-3 rounded-lg bg-[#F6F1E7] border border-[#DDD4C4] text-xs focus:outline-none focus:border-[#234232]"
            />
            <input
              type="text"
              inputMode="numeric"
              value={discountInput}
              onChange={(e) => setDiscountInput(e.target.value)}
              placeholder="Diskon (Rp)"
              className="min-h-[38px] px-3 rounded-lg bg-[#F6F1E7] border border-[#DDD4C4] font-mono text-xs focus:outline-none focus:border-[#234232]"
            />
          </div>

          {/* Payment Method */}
          <div>
            <p className="text-[11px] font-semibold text-[#6B6157] mb-1.5">Metode Pembayaran</p>
            <div className="grid grid-cols-3 gap-1.5">
              {([
                { id: 'tunai', label: 'Tunai' },
                { id: 'qris', label: 'QRIS' },
                { id: 'transfer', label: 'Transfer' },
              ] as const).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPaymentMethod(m.id)}
                  className={`min-h-[38px] rounded-lg text-xs font-medium border ${
                    paymentMethod === m.id
                      ? 'bg-[#4B2E1E] text-[#F6F1E7] border-[#4B2E1E]'
                      : 'bg-[#F6F1E7] text-[#3A332D] border-[#DDD4C4]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Cash Input & Change */}
          {paymentMethod === 'tunai' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <label htmlFor="pos-cash" className="font-semibold text-[#6B6157]">
                  Uang Diterima (Rp)
                </label>
                <button
                  type="button"
                  onClick={() => setCashInput(String(total))}
                  className="text-[#234232] font-semibold hover:underline"
                >
                  Uang Pas
                </button>
              </div>
              <input
                id="pos-cash"
                type="text"
                inputMode="numeric"
                value={cashInput}
                onChange={(e) => setCashInput(e.target.value)}
                placeholder="0"
                className="w-full min-h-[42px] px-3 rounded-lg bg-white border border-[#DDD4C4] font-mono text-sm font-semibold tabular-nums focus:outline-none focus:border-[#234232]"
              />
              <div className="grid grid-cols-4 gap-1.5">
                {[20000, 50000, 100000, 200000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setCashInput(String(preset))}
                    className="min-h-[32px] rounded-md bg-[#EAE0CF] text-[#3A332D] text-[10px] font-mono font-semibold hover:bg-[#DDD0B9] tabular-nums"
                  >
                    {preset / 1000}rb
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Totals */}
          <div className="pt-3 border-t border-[#DDD4C4] space-y-1.5 text-sm">
            <div className="flex justify-between text-xs text-[#6B6157]">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums">{formatRupiah(subtotal)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-xs text-[#7D2B22]">
                <span>Diskon</span>
                <span className="font-mono tabular-nums">-{formatRupiah(discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between items-baseline pt-1">
              <span className="font-semibold text-[#1F1B18]">Total</span>
              <span className="font-mono text-xl font-bold text-[#234232] tabular-nums">
                {formatRupiah(total)}
              </span>
            </div>
            {paymentMethod === 'tunai' && (
              <div className="flex justify-between items-baseline text-xs pt-1">
                <span className="text-[#6B6157]">Kembalian</span>
                <span
                  className={`font-mono text-sm font-bold tabular-nums ${
                    cashInsufficient ? 'text-[#7D2B22]' : 'text-[#4B2E1E]'
                  }`}
                >
                  {cashInsufficient
                    ? `Kurang ${formatRupiah(total - cashReceived)}`
                    : formatRupiah(changeAmount)}
                </span>
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={processing || lines.length === 0 || cashInsufficient}
            onClick={handleCheckout}
            className="w-full min-h-[48px] px-4 rounded-xl bg-[#234232] text-[#F6F1E7] text-sm font-semibold hover:bg-[#183024] disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
          >
            <Printer className="w-4 h-4" />
            <span>{processing ? 'Menyimpan...' : 'Bayar & Cetak Struk'}</span>
          </button>
        </div>
      </div>

      <ReceiptModal order={receiptOrder} onClose={() => setReceiptOrder(null)} />
    </div>
  );
}
