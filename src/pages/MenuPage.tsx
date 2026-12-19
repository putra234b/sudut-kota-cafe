import { motion } from 'framer-motion';
import { Flame, Plus, Search, ShoppingBag, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { MILK_ADDONS, SAMBAL_OPTIONS } from '../data/officialMenu';
import { useCafe } from '../context/CafeContext';
import { formatRupiah, formatShortPrice } from '../lib/format';
import type { MenuGroup, MenuItem } from '../types/cafe';

interface MenuPageProps {
  initialCategory?: string;
  onSelectProduct: (item: MenuItem) => void;
  onCheckout: () => void;
}

export function MenuPage({ initialCategory, onSelectProduct, onCheckout }: MenuPageProps) {
  const { categories, menuItems, cartCount, cartSubtotal, setCartOpen, dataLoading } = useCafe();
  const [search, setSearch] = useState('');
  const [activeGroup, setActiveGroup] = useState<'semua' | MenuGroup>('semua');
  const [activeCategory, setActiveCategory] = useState<string>(initialCategory || 'semua');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [onlySpicy, setOnlySpicy] = useState(false);

  useEffect(() => {
    if (initialCategory) {
      setActiveCategory(initialCategory);
      setActiveGroup('semua');
    }
  }, [initialCategory]);

  const activeCategories = useMemo(
    () =>
      categories
        .filter((c) => c.isActive)
        .filter((c) => activeGroup === 'semua' || c.group === activeGroup),
    [categories, activeGroup]
  );

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menuItems.filter((item) => {
      if (activeGroup !== 'semua' && item.group !== activeGroup) return false;
      if (activeCategory !== 'semua' && item.categoryId !== activeCategory) return false;
      if (onlyAvailable && !item.available) return false;
      if (onlySpicy && !item.isSpicy) return false;
      if (q) {
        const hay = `${item.name} ${item.categoryName} ${item.subGroup || ''} ${item.description || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [menuItems, activeGroup, activeCategory, onlyAvailable, onlySpicy, search]);

  const groupedSections = useMemo(() => {
    const map = new Map<string, { categoryName: string; categoryId: string; description?: string; items: MenuItem[] }>();
    for (const item of filteredItems) {
      const existing = map.get(item.categoryId);
      if (existing) {
        existing.items.push(item);
      } else {
        const cat = categories.find((c) => c.id === item.categoryId);
        map.set(item.categoryId, {
          categoryId: item.categoryId,
          categoryName: cat?.name || item.categoryName,
          description: cat?.description,
          items: [item],
        });
      }
    }
    return Array.from(map.values());
  }, [filteredItems, categories]);

  return (
    <div className="min-h-screen bg-[#F6F1E7] pt-24 pb-28 md:pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
        {/* Heading */}
        <div className="pb-8 border-b border-[#DDD4C4]">
          <p className="text-xs text-[#6E4730] mb-2">Menu Resmi · Sudut Kota Coffee &amp; Space</p>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <h1 className="font-display text-3xl sm:text-5xl font-medium text-[#1F1B18] tracking-[-0.02em]">
              Menu Digital
            </h1>
            <p className="text-sm text-[#6B6157] max-w-md leading-relaxed">
              Pilih menu favorit untuk Dine In atau Take Away. Semua harga tercantum dalam Rupiah (Rp).
            </p>
          </div>
        </div>

        {/* Search & Filters Toolbar */}
        <div className="py-5 border-b border-[#DDD4C4] space-y-4 sticky top-16 sm:top-[72px] z-30 bg-[#F6F1E7]/95 backdrop-blur-md">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#6B6157] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari kopi, mocktail, nasi goreng, pasta, snack..."
                className="w-full min-h-[46px] pl-10 pr-10 rounded-xl bg-[#FAF7F1] border border-[#DDD4C4] text-sm text-[#1F1B18] placeholder:text-[#8E8377] focus:outline-none focus:border-[#234232]"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-[#6B6157] hover:text-[#1F1B18]"
                  aria-label="Hapus pencarian"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1 p-1 bg-[#EAE0CF] rounded-xl shrink-0 overflow-x-auto no-scrollbar">
              {(['semua', 'minuman', 'makanan', 'snack'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => {
                    setActiveGroup(g);
                    setActiveCategory('semua');
                  }}
                  className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold capitalize whitespace-nowrap shrink-0 transition-colors ${
                    activeGroup === g
                      ? 'bg-[#234232] text-[#F6F1E7]'
                      : 'text-[#4B433B] hover:text-[#1F1B18]'
                  }`}
                >
                  {g === 'semua' ? 'Semua' : g}
                </button>
              ))}
            </div>
          </div>

          {/* Horizontal Category Filter + Quick Toggles */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            <button
              type="button"
              onClick={() => setActiveCategory('semua')}
              className={`min-h-[36px] px-3.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 border transition-colors ${
                activeCategory === 'semua'
                  ? 'bg-[#4B2E1E] text-[#F6F1E7] border-[#4B2E1E]'
                  : 'bg-[#FAF7F1] text-[#3A332D] border-[#DDD4C4] hover:border-[#4B2E1E]'
              }`}
            >
              Semua Kategori
            </button>
            {activeCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`min-h-[36px] px-3.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 border transition-colors ${
                  activeCategory === cat.id
                    ? 'bg-[#4B2E1E] text-[#F6F1E7] border-[#4B2E1E]'
                    : 'bg-[#FAF7F1] text-[#3A332D] border-[#DDD4C4] hover:border-[#4B2E1E]'
                }`}
              >
                {cat.name}
              </button>
            ))}
            <span className="h-5 w-px bg-[#DDD4C4] mx-1 shrink-0" aria-hidden="true" />
            <button
              type="button"
              onClick={() => setOnlyAvailable((v) => !v)}
              className={`min-h-[36px] px-3.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 border transition-colors ${
                onlyAvailable
                  ? 'bg-[#234232] text-[#F6F1E7] border-[#234232]'
                  : 'bg-[#FAF7F1] text-[#3A332D] border-[#DDD4C4]'
              }`}
            >
              Tersedia Saja
            </button>
            <button
              type="button"
              onClick={() => setOnlySpicy((v) => !v)}
              className={`min-h-[36px] px-3.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 border transition-colors inline-flex items-center gap-1 ${
                onlySpicy
                  ? 'bg-[#7D2B22] text-[#F6F1E7] border-[#7D2B22]'
                  : 'bg-[#FAF7F1] text-[#3A332D] border-[#DDD4C4]'
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              Pedas
            </button>
          </div>
        </div>

        {/* Loading State */}
        {dataLoading ? (
          <div className="py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-64 rounded-2xl bg-[#EAE0CF]/60 animate-pulse" />
            ))}
          </div>
        ) : groupedSections.length === 0 ? (
          <div className="py-20 text-center">
            <h2 className="font-display text-2xl font-medium text-[#1F1B18] mb-2">
              Menu tidak ditemukan
            </h2>
            <p className="text-sm text-[#6B6157] mb-6">
              Coba ubah kata kunci pencarian atau pilih kategori lain.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setActiveGroup('semua');
                setActiveCategory('semua');
                setOnlyAvailable(false);
                setOnlySpicy(false);
              }}
              className="min-h-[44px] px-5 rounded-xl bg-[#234232] text-[#F6F1E7] text-sm font-medium"
            >
              Reset Filter
            </button>
          </div>
        ) : (
          <div className="py-10 space-y-16">
            {groupedSections.map((section) => {
              const photoItems = section.items.filter((i) => Boolean(i.imageUrl));
              const textItems = section.items.filter((i) => !i.imageUrl);

              return (
                <motion.section
                  key={section.categoryId}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35 }}
                >
                  <div className="pb-4 border-b border-[#1F1B18]/15 mb-7 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                    <div>
                      <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#1F1B18]">
                        {section.categoryName}
                      </h2>
                      {section.description && (
                        <p className="text-sm text-[#6B6157] mt-1">{section.description}</p>
                      )}
                    </div>
                    <span className="text-xs text-[#6B6157] tabular-nums">
                      {section.items.length} menu
                    </span>
                  </div>

                  {/* Studio Grid for items with real photos */}
                  {photoItems.length > 0 && (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6 mb-8">
                      {photoItems.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onSelectProduct(item)}
                          className={`group text-left flex flex-col h-full rounded-2xl bg-[#FAF7F1] border border-[#DDD4C4] overflow-hidden transition-all duration-200 hover:border-[#234232] ${
                            !item.available ? 'opacity-60' : ''
                          }`}
                        >
                          <div className="aspect-square w-full bg-white flex items-center justify-center p-3 overflow-hidden relative">
                            <img
                              src={item.imageUrl}
                              alt={item.name}
                              referrerPolicy="no-referrer"
                              className={`w-full h-full transition-transform duration-300 group-hover:scale-105 ${
                                item.categoryId === 'pasta-series' || item.imageUrl?.includes('hero-food')
                                  ? 'object-cover rounded-xl'
                                  : 'object-contain'
                              }`}
                            />
                            {!item.available && (
                              <span className="absolute inset-0 bg-[#1F1B18]/50 flex items-center justify-center text-xs font-semibold text-[#F6F1E7]">
                                Habis
                              </span>
                            )}
                          </div>
                          <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between gap-3">
                            <div>
                              <h3 className="font-display text-sm sm:text-base font-medium text-[#1F1B18] leading-snug">
                                {item.name}
                              </h3>
                              {item.description && (
                                <p className="mt-1 text-xs text-[#6B6157] line-clamp-2 leading-relaxed">
                                  {item.description}
                                </p>
                              )}
                            </div>
                            <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#EAE0CF]">
                              <span className="font-mono text-xs sm:text-sm font-semibold text-[#234232] tabular-nums">
                                {formatShortPrice(item.price, item.priceMax)}
                              </span>
                              <span className="w-8 h-8 rounded-lg bg-[#234232] text-[#F6F1E7] flex items-center justify-center shrink-0 group-hover:bg-[#183024] transition-colors">
                                <Plus className="w-4 h-4" />
                              </span>
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Editorial Menu Broadsheet List for classic text menu items */}
                  {textItems.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-0">
                      {textItems.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onSelectProduct(item)}
                          className={`group w-full py-4 border-b border-[#DDD4C4] text-left flex items-start justify-between gap-4 hover:bg-[#FAF7F1]/70 px-2 -mx-2 rounded-lg transition-colors ${
                            !item.available ? 'opacity-55' : ''
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-baseline gap-2 flex-wrap">
                              <h3 className="font-medium text-sm sm:text-base text-[#1F1B18] group-hover:text-[#234232] transition-colors">
                                {item.name}
                              </h3>
                              {item.isSpicy && (
                                <span className="text-[11px] text-[#7D2B22] font-medium">Pedas</span>
                              )}
                              {!item.available && (
                                <span className="text-[11px] text-[#6B6157] font-medium">Habis</span>
                              )}
                            </div>
                            <p className="text-xs text-[#6B6157] mt-0.5 leading-relaxed">
                              {[
                                item.subGroup,
                                item.tempOptions?.join('/'),
                                item.description,
                                item.noteTag,
                              ]
                                .filter(Boolean)
                                .join(' · ')}
                            </p>
                          </div>

                          <div className="flex items-center gap-3 shrink-0 pt-0.5">
                            <span className="font-mono text-sm font-semibold text-[#234232] tabular-nums">
                              {formatShortPrice(item.price, item.priceMax)}
                            </span>
                            <span className="w-8 h-8 rounded-lg border border-[#DDD4C4] text-[#234232] flex items-center justify-center group-hover:bg-[#234232] group-hover:text-[#F6F1E7] group-hover:border-[#234232] transition-colors">
                              <Plus className="w-4 h-4" />
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Official Menu Footnotes */}
                  {section.categoryId === 'coffee-milk-drinks' && (
                    <div className="mt-6 pt-4 border-t border-dashed border-[#C9BBA5] text-xs text-[#6B6157] flex flex-wrap gap-x-6 gap-y-2">
                      <span className="font-semibold text-[#3A332D]">Milk Additional:</span>
                      {MILK_ADDONS.map((m) => (
                        <span key={m.id} className="tabular-nums">
                          {m.label} +{formatRupiah(m.price)}
                        </span>
                      ))}
                    </div>
                  )}

                  {(section.categoryId === 'fried-rice' || section.categoryId === 'signature-dish') && (
                    <div className="mt-6 pt-4 border-t border-dashed border-[#C9BBA5] text-xs text-[#6B6157] flex flex-wrap gap-x-4 gap-y-1">
                      <span className="font-semibold text-[#3A332D]">Pilihan Sambal:</span>
                      <span>{SAMBAL_OPTIONS.join(' · ')}</span>
                      <span className="text-[#4B2E1E]">| Nasi dapat diganti Kentang Goreng atau Mie Goreng.</span>
                    </div>
                  )}
                </motion.section>
              );
            })}
          </div>
        )}
      </div>

      {/* Floating Cart Summary on Desktop / Tablet when items > 0 */}
      {cartCount > 0 && (
        <div className="hidden md:flex fixed bottom-6 right-6 z-30">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="min-h-[52px] px-6 rounded-2xl bg-[#234232] text-[#F6F1E7] shadow-xl hover:bg-[#183024] transition-all flex items-center gap-4 text-sm font-semibold"
          >
            <ShoppingBag className="w-4 h-4" />
            <span className="tabular-nums">{cartCount} item</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{formatRupiah(cartSubtotal)}</span>
          </button>
        </div>
      )}

      {/* Compact Sticky Checkout Trigger on Mobile (sits cleanly above bottom nav only when cart has items) */}
      {cartCount > 0 && (
        <div className="md:hidden fixed bottom-[68px] inset-x-4 z-30">
          <button
            type="button"
            onClick={onCheckout}
            className="w-full min-h-[46px] px-4 rounded-xl bg-[#234232] text-[#F6F1E7] shadow-lg flex items-center justify-between text-sm font-semibold"
          >
            <span className="tabular-nums">{cartCount} item di keranjang</span>
            <span className="font-mono tabular-nums">{formatRupiah(cartSubtotal)} →</span>
          </button>
        </div>
      )}
    </div>
  );
}
