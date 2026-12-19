import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { MILK_ADDONS, SAMBAL_OPTIONS, SIDE_SUBSTITUTE_OPTIONS } from '../data/officialMenu';
import { formatRupiah, formatShortPrice } from '../lib/format';
import type { MenuItem } from '../types/cafe';
import { EASE_EDITORIAL } from './MotionPrimitives';

interface ProductDetailModalProps {
  item: MenuItem | null;
  onClose: () => void;
  onAdd: (payload: {
    itemId: string;
    name: string;
    basePrice: number;
    addonPrice: number;
    qty: number;
    variant?: string;
    addons: string[];
    note?: string;
    imageUrl?: string;
    categoryName: string;
  }) => void;
}

export function ProductDetailModal({ item, onClose, onAdd }: ProductDetailModalProps) {
  const [qty, setQty] = useState(1);
  const [variant, setVariant] = useState('');
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const [sambal, setSambal] = useState('');
  const [sideSub, setSideSub] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!item) return;
    setQty(1);
    setVariant(item.tempOptions && item.tempOptions.length > 0 ? item.tempOptions[0] : '');
    setSelectedAddons([]);
    setSambal(item.sambalSelectable ? SAMBAL_OPTIONS[0] : '');
    setSideSub('');
    setNote('');
  }, [item]);

  const toggleAddon = (id: string) => {
    setSelectedAddons((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const addonPrice = item?.milkAddonSelectable
    ? MILK_ADDONS.filter((a) => selectedAddons.includes(a.id)).reduce((s, a) => s + a.price, 0)
    : 0;

  const addonLabels = item?.milkAddonSelectable
    ? MILK_ADDONS.filter((a) => selectedAddons.includes(a.id)).map((a) => a.label)
    : [];

  const handleConfirm = () => {
    if (!item || !item.available) return;
    const composedNotes: string[] = [];
    if (sambal) composedNotes.push(`Sambal: ${sambal}`);
    if (sideSub && sideSub !== 'Tetap Nasi') composedNotes.push(sideSub);
    if (note.trim()) composedNotes.push(note.trim());

    onAdd({
      itemId: item.id,
      name: item.name,
      basePrice: item.price,
      addonPrice,
      qty,
      variant: variant || undefined,
      addons: addonLabels,
      note: composedNotes.length > 0 ? composedNotes.join(' · ') : undefined,
      imageUrl: item.imageUrl,
      categoryName: item.categoryName,
    });
    onClose();
  };

  return (
    <AnimatePresence>
      {item && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm sm:p-4"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label={item.name}
        >
          <motion.div
            initial={{ y: 48, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 48, opacity: 0 }}
            transition={{ duration: 0.32, ease: EASE_EDITORIAL }}
            onClick={(e) => e.stopPropagation()}
            className="bg-[#FAF7F1] border border-[#DDD4C4] w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl overflow-hidden max-h-[92vh] flex flex-col shadow-2xl"
          >
            {/* Mobile grab bar */}
            <div className="sm:hidden flex justify-center pt-2.5 pb-1">
              <div className="w-10 h-1 rounded-full bg-[#C9BBA5]" />
            </div>

            {/* Image or Clean Editorial Header */}
            <div className="relative bg-[#FFFFFF] flex items-center justify-center border-b border-[#EAE0CF] shrink-0">
              {item.imageUrl ? (
                <div className="w-full aspect-[16/10] sm:aspect-[16/9] bg-white flex items-center justify-center overflow-hidden p-4">
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full ${
                      item.categoryId === 'pasta-series' || item.imageUrl.includes('hero-food')
                        ? 'object-cover rounded-xl'
                        : 'object-contain'
                    }`}
                  />
                </div>
              ) : (
                <div className="w-full py-7 px-6 bg-[#EAE0CF]/60 flex items-center gap-4">
                  <img
                    src="/assets/cropped/emblem-forest.png"
                    alt="Sudut Kota"
                    className="h-12 w-12 object-contain opacity-80 shrink-0"
                  />
                  <div>
                    <p className="text-xs text-[#6B6157]">{item.categoryName}</p>
                    <h3 className="font-display text-xl font-semibold text-[#1F1B18] leading-snug">
                      {item.name}
                    </h3>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={onClose}
                className="absolute top-3 right-3 w-10 h-10 rounded-full bg-[#FAF7F1]/95 border border-[#DDD4C4] flex items-center justify-center text-[#1F1B18] hover:bg-[#EAE0CF] transition-colors"
                aria-label="Tutup detail produk"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="overflow-y-auto p-5 sm:p-6 space-y-5">
              <div>
                <p className="text-xs text-[#6B6157] mb-1">
                  {item.categoryName}
                  {item.subGroup ? ` · ${item.subGroup}` : ''}
                  {item.isSpicy ? ' · Pedas' : ''}
                </p>
                <h2 className="font-display text-2xl font-semibold text-[#1F1B18] leading-tight">
                  {item.name}
                </h2>
                <p className="mt-2 font-mono text-lg font-semibold text-[#234232] tabular-nums">
                  {formatShortPrice(item.price, item.priceMax)}
                </p>
                {item.description && (
                  <p className="mt-2 text-sm text-[#4B433B] leading-relaxed">{item.description}</p>
                )}
                {item.noteTag && (
                  <p className="mt-2 text-xs text-[#6E4730] bg-[#EAE0CF]/70 px-3 py-2 rounded-lg">
                    {item.noteTag}
                  </p>
                )}
              </div>

              {/* Variants (Hot/Ice or Flavor) */}
              {item.tempOptions && item.tempOptions.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold text-[#3A332D] mb-2">
                    Pilihan Penyajian / Varian
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {item.tempOptions.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setVariant(opt)}
                        className={`min-h-[42px] px-4 rounded-xl text-sm font-medium border transition-colors ${
                          variant === opt
                            ? 'bg-[#234232] text-[#F6F1E7] border-[#234232]'
                            : 'bg-[#F6F1E7] text-[#1F1B18] border-[#DDD4C4] hover:border-[#234232]'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Milk Additional Add-ons */}
              {item.milkAddonSelectable && (
                <div>
                  <label className="block text-xs font-semibold text-[#3A332D] mb-2">
                    Tambahan (Opsional)
                  </label>
                  <div className="space-y-2">
                    {MILK_ADDONS.map((addon) => {
                      const active = selectedAddons.includes(addon.id);
                      return (
                        <button
                          key={addon.id}
                          type="button"
                          onClick={() => toggleAddon(addon.id)}
                          className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl border flex items-center justify-between text-sm transition-colors ${
                            active
                              ? 'bg-[#E2ECE6] border-[#234232] text-[#183024]'
                              : 'bg-[#F6F1E7] border-[#DDD4C4] text-[#1F1B18] hover:border-[#9E9281]'
                          }`}
                        >
                          <span className="font-medium">{addon.label}</span>
                          <span className="font-mono text-xs tabular-nums">+{formatRupiah(addon.price)}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Sambal Selection */}
              {item.sambalSelectable && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#3A332D] mb-2">
                      Pilihan Sambal / Saus
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {SAMBAL_OPTIONS.map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setSambal(opt)}
                          className={`min-h-[40px] px-3.5 rounded-xl text-xs font-medium border transition-colors ${
                            sambal === opt
                              ? 'bg-[#4B2E1E] text-[#F6F1E7] border-[#4B2E1E]'
                              : 'bg-[#F6F1E7] text-[#3A332D] border-[#DDD4C4] hover:border-[#4B2E1E]'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                  {(item.categoryId === 'signature-dish' || item.categoryId === 'western-food') && (
                    <div>
                      <label className="block text-xs font-semibold text-[#3A332D] mb-2">
                        Tambahan Pendamping
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {SIDE_SUBSTITUTE_OPTIONS.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setSideSub(opt)}
                            className={`min-h-[40px] px-3.5 rounded-xl text-xs font-medium border transition-colors ${
                              (sideSub || 'Tetap Nasi') === opt
                                ? 'bg-[#234232] text-[#F6F1E7] border-[#234232]'
                                : 'bg-[#F6F1E7] text-[#3A332D] border-[#DDD4C4]'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Order Note */}
              <div>
                <label htmlFor="product-note" className="block text-xs font-semibold text-[#3A332D] mb-2">
                  Catatan Khusus (Opsional)
                </label>
                <input
                  id="product-note"
                  type="text"
                  maxLength={140}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Contoh: sedikit es, less sugar, tanpa daun bawang..."
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F6F1E7] border border-[#DDD4C4] text-sm text-[#1F1B18] placeholder:text-[#8E8377] focus:outline-none focus:border-[#234232]"
                />
              </div>
            </div>

            {/* Sticky Bottom Action */}
            <div className="p-4 sm:p-5 border-t border-[#DDD4C4] bg-[#FAF7F1] flex items-center gap-3 shrink-0">
              <div className="flex items-center border border-[#DDD4C4] rounded-xl bg-[#F6F1E7] shrink-0">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="w-11 h-11 flex items-center justify-center text-[#1F1B18] hover:bg-[#EAE0CF] rounded-l-xl transition-colors"
                  aria-label="Kurangi jumlah"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-8 text-center font-mono text-sm font-semibold tabular-nums">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(99, q + 1))}
                  className="w-11 h-11 flex items-center justify-center text-[#1F1B18] hover:bg-[#EAE0CF] rounded-r-xl transition-colors"
                  aria-label="Tambah jumlah"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={!item.available}
                onClick={handleConfirm}
                className="flex-1 min-h-[46px] px-4 rounded-xl bg-[#234232] text-[#F6F1E7] text-sm font-semibold hover:bg-[#183024] disabled:bg-[#B8AFA1] disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 tabular-nums"
              >
                {item.available ? (
                  <>
                    <span>Tambah</span>
                    <span>·</span>
                    <span>{formatRupiah((item.price + addonPrice) * qty)}</span>
                  </>
                ) : (
                  <span>Stok Habis Sementara</span>
                )}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
