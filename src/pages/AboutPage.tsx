import { ArrowRight, Clock, Instagram, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { ParallaxMedia, Reveal } from '../components/MotionPrimitives';
import { useCafe } from '../context/CafeContext';

export function AboutPage({ onNavigate }: { onNavigate: (route: string) => void }) {
  const { settings } = useCafe();

  return (
    <div className="min-h-screen bg-[#F6F1E7] pt-24 pb-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 space-y-20">
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-stretch pt-4">
          <Reveal className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs text-[#6E4730] mb-3">Tentang Sudut Kota</p>
            <h1 className="font-display text-3xl sm:text-5xl font-medium text-[#1F1B18] leading-[1.12] text-balance">
              {settings.aboutTitle}
            </h1>
            <p className="mt-6 text-base text-[#4B433B] leading-[1.8] max-w-prose">
              {settings.aboutStory}
            </p>
            {settings.serviceNote && (
              <p className="mt-5 text-sm text-[#6B6157] bg-[#EAE0CF]/70 p-4 rounded-xl leading-relaxed">
                {settings.serviceNote}
              </p>
            )}
            <div className="mt-8">
              <button
                type="button"
                onClick={() => onNavigate('/menu')}
                className="min-h-[48px] px-7 rounded-xl bg-[#234232] text-[#F6F1E7] text-sm font-semibold hover:bg-[#183024] transition-colors inline-flex items-center gap-2"
              >
                <span>Jelajahi Menu</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </Reveal>

          <Reveal delay={0.1} className="lg:col-span-6">
            <ParallaxMedia
              src="/assets/cropped/hero-space.jpg"
              alt="Sudut Kota Coffee & Space area outdoor berundak"
              className="rounded-2xl aspect-[4/5] lg:h-full min-h-[360px] border border-[#DDD4C4]"
              speed={28}
            />
          </Reveal>
        </section>

        {/* Contact & Operational Details */}
        <section className="pt-14 border-t border-[#DDD4C4]">
          <Reveal className="mb-10">
            <p className="text-xs text-[#6E4730] mb-2">Kontak &amp; Kunjungan</p>
            <h2 className="font-display text-3xl font-medium text-[#1F1B18]">
              Lokasi &amp; Jam Operasional
            </h2>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
            <Reveal className="space-y-3">
              <div className="flex items-center gap-2 text-[#234232] font-semibold text-sm">
                <MapPin className="w-4 h-4" />
                <span>Alamat</span>
              </div>
              <p className="text-sm text-[#4B433B] leading-relaxed">{settings.address}</p>
              {settings.mapsUrl && (
                <a
                  href={settings.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block text-sm font-medium text-[#234232] underline underline-offset-4"
                >
                  Lihat Petunjuk Arah
                </a>
              )}
            </Reveal>

            <Reveal delay={0.05} className="space-y-3">
              <div className="flex items-center gap-2 text-[#234232] font-semibold text-sm">
                <Clock className="w-4 h-4" />
                <span>Jam Operasional</span>
              </div>
              <p className="text-sm text-[#4B433B] whitespace-pre-line leading-relaxed">
                {settings.openingHoursText}
              </p>
            </Reveal>

            <Reveal delay={0.1} className="space-y-3">
              <div className="flex items-center gap-2 text-[#234232] font-semibold text-sm">
                <MessageCircle className="w-4 h-4" />
                <span>Kanal Resmi</span>
              </div>
              <div className="space-y-2 text-sm text-[#4B433B]">
                {settings.instagram && (
                  <p className="flex items-center gap-2">
                    <Instagram className="w-4 h-4 text-[#6B6157]" />
                    <span>{settings.instagram}</span>
                  </p>
                )}
                {settings.phone && (
                  <p className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-[#6B6157]" />
                    <span>{settings.phone}</span>
                  </p>
                )}
                {settings.email && (
                  <p className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-[#6B6157]" />
                    <span className="break-all">{settings.email}</span>
                  </p>
                )}
                {settings.whatsapp && (
                  <a
                    href={`https://wa.me/${settings.whatsapp.replace(/[^0-9]/g, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 min-h-[42px] px-4 mt-2 rounded-xl bg-[#234232] text-[#F6F1E7] text-xs font-semibold hover:bg-[#183024] transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Hubungi via WhatsApp
                  </a>
                )}
              </div>
            </Reveal>
          </div>
        </section>
      </div>
    </div>
  );
}
