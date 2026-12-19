import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useCafe } from '../context/CafeContext';
import type { GalleryPhoto } from '../types/cafe';
import { EASE_EDITORIAL, Reveal } from '../components/MotionPrimitives';

export function GalleryPage() {
  const { gallery } = useCafe();
  const [filter, setFilter] = useState<'semua' | GalleryPhoto['category']>('semua');
  const [selected, setSelected] = useState<GalleryPhoto | null>(null);

  const items = useMemo(
    () => (filter === 'semua' ? gallery : gallery.filter((g) => g.category === filter)),
    [gallery, filter]
  );

  const categoryLabels: Record<GalleryPhoto['category'], string> = {
    ruang: 'Ruang',
    menu: 'Sajian',
    suasana: 'Suasana',
    poster: 'Lembar Menu Resmi',
  };

  return (
    <div className="min-h-screen bg-[#F6F1E7] pt-24 pb-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
        <div className="pb-8 border-b border-[#DDD4C4]">
          <p className="text-xs text-[#6E4730] mb-2">Dokumentasi &amp; Menu Visual</p>
          <h1 className="font-display text-3xl sm:text-5xl font-medium text-[#1F1B18] tracking-[-0.02em]">
            Galeri Sudut Kota
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#6B6157] max-w-xl leading-relaxed">
            Suasana ruang terbuka berundak, hidangan hangat, dan daftar menu visual resmi yang dapat Anda perbesar.
          </p>
        </div>

        <div className="py-5 flex items-center gap-2 overflow-x-auto no-scrollbar">
          {(['semua', 'ruang', 'menu', 'suasana', 'poster'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`min-h-[40px] px-4 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 border transition-colors ${
                filter === cat
                  ? 'bg-[#234232] text-[#F6F1E7] border-[#234232]'
                  : 'bg-[#FAF7F1] text-[#3A332D] border-[#DDD4C4] hover:border-[#234232]'
              }`}
            >
              {cat === 'semua' ? 'Semua' : categoryLabels[cat]}
            </button>
          ))}
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((photo, idx) => (
            <Reveal key={photo.id} delay={idx * 0.04}>
              <button
                type="button"
                onClick={() => setSelected(photo)}
                className="group w-full text-left block"
              >
                <div className="aspect-[3/4] rounded-2xl overflow-hidden bg-[#EAE0CF] border border-[#DDD4C4]">
                  <img
                    src={photo.imageUrl}
                    alt={photo.title}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full transition-transform duration-500 group-hover:scale-105 ${
                      photo.category === 'poster' ? 'object-contain bg-white p-2' : 'object-cover'
                    }`}
                  />
                </div>
                <div className="pt-3">
                  <p className="text-xs text-[#6B6157]">{categoryLabels[photo.category]}</p>
                  <h2 className="font-display text-lg font-medium text-[#1F1B18] mt-0.5">
                    {photo.title}
                  </h2>
                  {photo.caption && (
                    <p className="text-sm text-[#6B6157] mt-1 leading-relaxed">{photo.caption}</p>
                  )}
                </div>
              </button>
            </Reveal>
          ))}
        </div>
      </div>

      {/* Lightbox */}
      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelected(null)}
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm p-4 sm:p-8 flex items-center justify-center"
            role="dialog"
            aria-modal="true"
          >
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="fixed top-4 right-4 w-11 h-11 rounded-full bg-white/15 text-white flex items-center justify-center hover:bg-white/25"
              aria-label="Tutup foto"
            >
              <X className="w-5 h-5" />
            </button>
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              transition={{ duration: 0.25, ease: EASE_EDITORIAL }}
              onClick={(e) => e.stopPropagation()}
              className="max-w-4xl w-full max-h-[90vh] flex flex-col items-center gap-4"
            >
              <img
                src={selected.imageUrl}
                alt={selected.title}
                referrerPolicy="no-referrer"
                className="max-h-[75vh] w-auto rounded-xl object-contain bg-white"
              />
              <div className="text-center text-[#F6F1E7] max-w-xl">
                <h3 className="font-display text-xl font-medium">{selected.title}</h3>
                {selected.caption && (
                  <p className="text-sm text-[#EAE0CF]/80 mt-1">{selected.caption}</p>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
