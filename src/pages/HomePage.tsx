import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight, Clock, Instagram, MapPin, MessageCircle } from 'lucide-react';
import { useMemo, useRef } from 'react';
import { EASE_EDITORIAL, ParallaxMedia, Reveal } from '../components/MotionPrimitives';
import { useCafe } from '../context/CafeContext';
import { formatShortPrice } from '../lib/format';
import type { MenuItem } from '../types/cafe';

interface HomePageProps {
  onNavigate: (route: string) => void;
  onSelectProduct: (item: MenuItem) => void;
}

export function HomePage({ onNavigate, onSelectProduct }: HomePageProps) {
  const { menuItems, gallery, settings } = useCafe();
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroY = useTransform(scrollYProgress, [0, 1], ['0%', '18%']);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.85], [1, 0.35]);

  const signatureDrinks = useMemo(
    () =>
      menuItems
        .filter(
          (i) =>
            (i.categoryId === 'signature-coffee' || i.categoryId === 'signature-non-coffee') &&
            i.isFeatured &&
            i.imageUrl
        )
        .slice(0, 6),
    [menuItems]
  );

  const pastaItems = useMemo(
    () => menuItems.filter((i) => i.categoryId === 'pasta-series' && i.imageUrl).slice(0, 5),
    [menuItems]
  );

  const previewGallery = useMemo(() => gallery.slice(0, 4), [gallery]);

  return (
    <div className="bg-[#F6F1E7] text-[#1F1B18]">
      {/* 1. PREMIUM EDITORIAL HERO */}
      <section
        ref={heroRef}
        className="relative min-h-[100svh] flex items-end overflow-hidden bg-[#183024]"
      >
        <motion.div
          style={{ y: heroY, opacity: heroOpacity }}
          className="absolute inset-0 will-change-transform"
        >
          <img
            src="/assets/cropped/hero-space.jpg"
            alt="Area duduk outdoor berundak Sudut Kota Coffee & Space di bawah pepohonan"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-[center_42%]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#14261D]/92 via-[#183024]/45 to-[#183024]/25" />
        </motion.div>

        <div className="relative z-10 w-full max-w-7xl mx-auto px-5 sm:px-6 lg:px-10 pt-28 pb-20 sm:pb-24 lg:pb-28">
          <motion.div
            initial={{ opacity: 0, y: 26 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, ease: EASE_EDITORIAL }}
            className="max-w-2xl"
          >
            <p className="text-xs sm:text-sm tracking-wide text-[#EAE0CF] mb-4">
              {settings.cafeName} · Kopi, Ruang &amp; Hidangan Hangat
            </p>
            <h1 className="font-display text-[clamp(2.4rem,5.4vw,4.4rem)] leading-[1.06] font-medium text-[#F6F1E7] text-balance tracking-[-0.02em]">
              Ruang teduh untuk secangkir kopi dan obrolan panjang.
            </h1>
            <p className="mt-5 text-base sm:text-lg text-[#EAE0CF]/90 leading-relaxed max-w-xl">
              {settings.tagline}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('/menu')}
                className="min-h-[50px] px-7 rounded-xl bg-[#F6F1E7] text-[#183024] text-sm font-semibold hover:bg-[#EAE0CF] transition-colors inline-flex items-center gap-2"
              >
                <span>Pesan Sekarang</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/tentang')}
                className="min-h-[50px] px-3 text-sm font-medium text-[#F6F1E7] underline underline-offset-8 decoration-[#F6F1E7]/50 hover:decoration-[#F6F1E7] transition-colors"
              >
                Kenali Ruang Kami
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. EDITORIAL STORY & SPACE */}
      <section className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-10 py-20 sm:py-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-stretch">
          <Reveal className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs text-[#6E4730] mb-3">01. Tentang Kami</p>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] leading-[1.15] font-medium text-[#1F1B18] text-balance">
              {settings.aboutTitle}
            </h2>
            <p className="mt-6 text-base text-[#4B433B] leading-[1.75] max-w-prose">
              {settings.aboutStory}
            </p>

            <div className="mt-8 pt-7 border-t border-[#DDD4C4] grid grid-cols-2 sm:grid-cols-3 gap-6">
              <div>
                <p className="font-display text-2xl sm:text-3xl font-semibold text-[#234232] tabular-nums">
                  {menuItems.length}
                </p>
                <p className="text-xs text-[#6B6157] mt-1">Pilihan menu resmi</p>
              </div>
              <div>
                <p className="font-display text-2xl sm:text-3xl font-semibold text-[#234232] tabular-nums">
                  {settings.tableCount}
                </p>
                <p className="text-xs text-[#6B6157] mt-1">Kapasitas nomor meja</p>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <p className="font-display text-2xl sm:text-3xl font-semibold text-[#234232]">
                  Dine In
                </p>
                <p className="text-xs text-[#6B6157] mt-1">Dan Take Away tanpa login</p>
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.12} className="lg:col-span-6">
            <ParallaxMedia
              src="/assets/cropped/hero-food.jpg"
              alt="Mie Tek-Tek Suuta dan mocktail biru di meja kayu outdoor Sudut Kota"
              className="rounded-2xl aspect-[4/5] lg:aspect-auto lg:h-full min-h-[380px] border border-[#DDD4C4]"
              speed={32}
            />
          </Reveal>
        </div>
      </section>

      {/* 3. SIGNATURE DRINKS SHOWCASE */}
      <section className="border-t border-[#DDD4C4] bg-[#FAF7F1]">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-10 py-20 sm:py-24">
          <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-10 border-b border-[#DDD4C4]">
            <div>
              <p className="text-xs text-[#6E4730] mb-2">02. Pilihan Favorit</p>
              <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#1F1B18]">
                Racikan Signature Kami
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/menu')}
              className="text-sm font-medium text-[#234232] inline-flex items-center gap-1.5 hover:gap-2.5 transition-all shrink-0 self-start sm:self-auto"
            >
              <span>Lihat Semua Menu</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </Reveal>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
            {signatureDrinks.map((item, idx) => (
              <Reveal key={item.id} delay={idx * 0.05}>
                <button
                  type="button"
                  onClick={() => onSelectProduct(item)}
                  className="group w-full text-left flex flex-col h-full"
                >
                  <div className="aspect-[4/3] w-full rounded-2xl bg-white border border-[#EAE0CF] overflow-hidden flex items-center justify-center p-5 transition-transform duration-300 group-hover:-translate-y-1">
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <img
                        src="/assets/cropped/emblem-forest.png"
                        alt=""
                        className="h-16 object-contain opacity-60"
                      />
                    )}
                  </div>
                  <div className="pt-4 flex-1 flex flex-col">
                    <p className="text-xs text-[#6B6157]">{item.categoryName}</p>
                    <div className="mt-1 flex items-baseline justify-between gap-3">
                      <h3 className="font-display text-lg font-medium text-[#1F1B18] group-hover:text-[#234232] transition-colors">
                        {item.name}
                      </h3>
                      <span className="font-mono text-sm font-semibold text-[#234232] tabular-nums shrink-0">
                        {formatShortPrice(item.price, item.priceMax)}
                      </span>
                    </div>
                    {item.description && (
                      <p className="mt-1.5 text-sm text-[#6B6157] leading-relaxed line-clamp-2">
                        {item.description}
                      </p>
                    )}
                  </div>
                </button>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 4. PASTA SERIES ON FOREST GREEN */}
      {pastaItems.length > 0 && (
        <section className="bg-[#234232] text-[#F6F1E7]">
          <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-10 py-20 sm:py-24">
            <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-10 border-b border-[#F6F1E7]/20">
              <div className="max-w-xl">
                <p className="text-xs text-[#EAE0CF]/80 mb-2">03. Pasta Series</p>
                <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#F6F1E7] text-balance">
                  Lima sajian pasta hangat dari dapur Sudut Kota.
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/menu?kategori=pasta-series')}
                className="min-h-[46px] px-6 rounded-xl bg-[#F6F1E7] text-[#183024] text-sm font-semibold hover:bg-[#EAE0CF] transition-colors shrink-0 self-start md:self-auto"
              >
                Pesan Pasta Series
              </button>
            </Reveal>

            <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {pastaItems.map((item, idx) => (
                <Reveal key={item.id} delay={idx * 0.06}>
                  <button
                    type="button"
                    onClick={() => onSelectProduct(item)}
                    className="group w-full text-left flex flex-col h-full rounded-2xl bg-[#183024]/70 border border-[#F6F1E7]/15 overflow-hidden hover:border-[#F6F1E7]/40 transition-colors"
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden bg-[#183024]">
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                    <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                      <div>
                        <h3 className="font-display text-lg font-medium text-[#F6F1E7] leading-snug">
                          {item.name}
                        </h3>
                        {item.description && (
                          <p className="mt-1.5 text-sm text-[#EAE0CF]/75 leading-relaxed">
                            {item.description}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-[#F6F1E7]/10">
                        <span className="font-mono text-sm font-semibold text-[#F6F1E7] tabular-nums">
                          {formatShortPrice(item.price, item.priceMax)}
                        </span>
                        <span className="text-xs text-[#EAE0CF]/80 group-hover:translate-x-0.5 transition-transform">
                          Pilih menu →
                        </span>
                      </div>
                    </div>
                  </button>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 5. GALLERY & VISIT */}
      <section className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-10 py-20 sm:py-24">
        <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-10 border-b border-[#DDD4C4]">
          <div>
            <p className="text-xs text-[#6E4730] mb-2">04. Galeri &amp; Suasana</p>
            <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#1F1B18]">
              Momen di Sudut Kota
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/galeri')}
            className="text-sm font-medium text-[#234232] inline-flex items-center gap-1.5 hover:gap-2.5 transition-all shrink-0 self-start sm:self-auto"
          >
            <span>Lihat Semua Galeri</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </Reveal>

        <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {previewGallery.map((photo, idx) => (
            <Reveal key={photo.id} delay={idx * 0.05}>
              <button
                type="button"
                onClick={() => onNavigate('/galeri')}
                className="group block w-full text-left"
              >
                <div className="aspect-[3/4] rounded-2xl overflow-hidden bg-[#EAE0CF] border border-[#DDD4C4]">
                  <img
                    src={photo.imageUrl}
                    alt={photo.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <p className="mt-2.5 text-sm font-medium text-[#1F1B18] truncate">{photo.title}</p>
              </button>
            </Reveal>
          ))}
        </div>

        {/* Contact & Operational Info Strip */}
        <Reveal className="mt-20 pt-12 border-t border-[#DDD4C4] grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-[#234232] font-medium text-sm">
              <MapPin className="w-4 h-4" />
              <span>Lokasi</span>
            </div>
            <p className="text-sm text-[#4B433B] leading-relaxed">{settings.address}</p>
            {settings.mapsUrl && (
              <a
                href={settings.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block text-sm font-medium text-[#234232] underline underline-offset-4 pt-1"
              >
                Buka Google Maps
              </a>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 text-[#234232] font-medium text-sm">
              <Clock className="w-4 h-4" />
              <span>Jam Operasional</span>
            </div>
            <p className="text-sm text-[#4B433B] whitespace-pre-line leading-relaxed">
              {settings.openingHoursText}
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 text-[#234232] font-medium text-sm">
              <Instagram className="w-4 h-4" />
              <span>Hubungi Kami</span>
            </div>
            <p className="text-sm text-[#4B433B]">
              Instagram: <span className="font-medium text-[#1F1B18]">{settings.instagram}</span>
            </p>
            {settings.whatsapp && (
              <a
                href={`https://wa.me/${settings.whatsapp.replace(/[^0-9]/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#234232] underline underline-offset-4 pt-1"
              >
                <MessageCircle className="w-4 h-4" />
                Chat WhatsApp
              </a>
            )}
          </div>
        </Reveal>
      </section>
    </div>
  );
}
