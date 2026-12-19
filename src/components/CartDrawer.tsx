import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useCafe } from '../context/CafeContext';
import { formatRupiah } from '../lib/format';
import { EASE_EDITORIAL } from './MotionPrimitives';

interface CartDrawerProps {
  onCheckout: () => void;
  onBrowseMenu: () => void;
}

export function CartDrawer({ onCheckout, onBrowseMenu }: CartDrawerProps) {
  const { cart, cartOpen, setCartOpen, cartSubtotal, cartCount, updateCartQty, removeFromCart } = useCafe();

  return (
    <AnimatePresence>
      {cartOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex justify-end"
          onClick={() => setCartOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Keranjang Belanja"
        >
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.34, ease: EASE_EDITORIAL }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#FAF7F1] h-full flex flex-col border-l border-[#DDD4C4] shadow-2xl"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#DDD4C4]">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#1F1B18]">Keranjang Pesanan</h2>
                <p className="text-xs text-[#6B6157] tabular-nums">{cartCount} item dipilih</p>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="w-11 h-11 rounded-full flex items-center justify-center text-[#3A332D] hover:bg-[#EAE0CF] transition-colors"
                aria-label="Tutup keranjang"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {cart.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
                <div className="w-16 h-16 rounded-full bg-[#EAE0CF] flex items-center justify-center mb-4">
                  <ShoppingBag className="w-7 h-7 text-[#4B2E1E]" />
                </div>
                <h3 className="font-display text-lg font-semibold text-[#1F1B18] mb-1">
                  Keranjang masih kosong
                </h3>
                <p className="text-sm text-[#6B6157] mb-6 max-w-xs">
                  Pilih kopi favorit, mocktail segar, pasta, atau camilan hangat dari menu Sudut Kota.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setCartOpen(false);
                    onBrowseMenu();
                  }}
                  className="min-h-[46px] px-6 rounded-xl bg-[#234232] text-[#F6F1E7] text-sm font-medium hover:bg-[#183024] transition-colors"
                >
                  Lihat Menu Digital
                </button>
              </div>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto divide-y divide-[#EAE0CF] px-5">
                  {cart.map((item) => (
                    <div key={item.key} className="py-4 flex gap-3.5 items-start">
                      {item.imageUrl ? (
                        <div className="w-16 h-16 rounded-xl bg-white border border-[#EAE0CF] overflow-hidden shrink-0 flex items-center justify-center p-1">
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            referrerPolicy="no-referrer"
                            className={`w-full h-full ${
                              item.imageUrl.includes('pasta') || item.imageUrl.includes('hero-food')
                                ? 'object-cover rounded-lg'
                                : 'object-contain'
                            }`}
                          />
                        </div>
                      ) : (
                        <div className="w-16 h-16 rounded-xl bg-[#EAE0CF]/70 flex items-center justify-center shrink-0">
                          <img
                            src="/assets/cropped/emblem-forest.png"
                            alt=""
                            className="w-8 h-8 object-contain opacity-70"
                          />
                        </div>
                      )}

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="font-medium text-sm text-[#1F1B18] leading-snug">{item.name}</h4>
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.key)}
                            className="p-1.5 text-[#8E8377] hover:text-[#7D2B22] transition-colors shrink-0"
                            aria-label={`Hapus ${item.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        {(item.variant || item.addons.length > 0 || item.note) && (
                          <p className="text-xs text-[#6B6157] mt-0.5 leading-relaxed">
                            {[item.variant, ...item.addons, item.note].filter(Boolean).join(' · ')}
                          </p>
                        )}

                        <div className="flex items-center justify-between mt-3 gap-2">
                          <span className="font-mono text-sm font-semibold text-[#234232] tabular-nums">
                            {formatRupiah(item.unitPrice * item.qty)}
                          </span>

                          <div className="flex items-center border border-[#DDD4C4] rounded-lg bg-[#F6F1E7]">
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.key, item.qty - 1)}
                              className="w-9 h-9 flex items-center justify-center text-[#1F1B18] hover:bg-[#EAE0CF] rounded-l-lg"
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
                              className="w-9 h-9 flex items-center justify-center text-[#1F1B18] hover:bg-[#EAE0CF] rounded-r-lg"
                              aria-label="Tambah"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="p-5 border-t border-[#DDD4C4] bg-[#F6F1E7] space-y-4">
                  <div className="flex items-baseline justify-between">
                    <span className="text-sm text-[#6B6157]">Total Sementara</span>
                    <span className="font-mono text-xl font-semibold text-[#1F1B18] tabular-nums">
                      {formatRupiah(cartSubtotal)}
                    </span>
                  </div>
                  <p className="text-xs text-[#6B6157]">
                    Tanpa perlu login. Pembayaran dilakukan di kasir atau sesuai arahan barista.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setCartOpen(false);
                      onCheckout();
                    }}
                    className="w-full min-h-[48px] px-5 rounded-xl bg-[#234232] text-[#F6F1E7] text-sm font-semibold hover:bg-[#183024] transition-colors flex items-center justify-center gap-2"
                  >
                    <span>Lanjut ke Checkout</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
