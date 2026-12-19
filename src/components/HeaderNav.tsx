import { Coffee, Compass, Home, Search, ShoppingBag } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useCafe } from '../context/CafeContext';

export type CustomerRoute = 'home' | 'menu' | 'gallery' | 'track' | 'about' | 'checkout';

interface HeaderNavProps {
  currentRoute: CustomerRoute;
  onNavigate: (route: string) => void;
}

export function HeaderNav({ currentRoute, onNavigate }: HeaderNavProps) {
  const { cartCount, setCartOpen } = useCafe();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const overHero = currentRoute === 'home' && !scrolled;

  const links: { id: CustomerRoute; label: string; href: string }[] = [
    { id: 'home', label: 'Beranda', href: '#/' },
    { id: 'menu', label: 'Menu', href: '#/menu' },
    { id: 'gallery', label: 'Galeri', href: '#/galeri' },
    { id: 'about', label: 'Tentang', href: '#/tentang' },
    { id: 'track', label: 'Lacak', href: '#/lacak' },
  ];

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 z-40 transition-colors duration-300 ${
          overHero
            ? 'bg-gradient-to-b from-[#183024]/70 via-[#183024]/30 to-transparent text-[#F6F1E7]'
            : 'bg-[#F6F1E7]/95 backdrop-blur-md text-[#1F1B18] border-b border-[#DDD4C4]'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 h-16 sm:h-[72px] flex items-center justify-between gap-8">
          {/* Zone 1: Official brand logo lockup */}
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="flex items-center shrink-0 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#234232] rounded"
            aria-label="Sudut Kota Coffee & Space Beranda"
          >
            <img
              src={overHero ? '/assets/cropped/logo-light.png' : '/assets/cropped/logo-dark.png'}
              alt="Sudut Kota Coffee & Space"
              className="h-11 sm:h-12 w-auto object-contain"
            />
          </button>

          {/* Zone 2: 5 concise single-line text links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium" aria-label="Navigasi utama">
            {links.map((link) => {
              const active = currentRoute === link.id;
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => onNavigate(link.href.slice(1))}
                  className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                    active
                      ? overHero
                        ? 'border-[#F6F1E7] text-[#F6F1E7]'
                        : 'border-[#234232] text-[#234232]'
                      : overHero
                        ? 'border-transparent text-[#F6F1E7]/85 hover:text-[#F6F1E7]'
                        : 'border-transparent text-[#4B433B] hover:text-[#1F1B18]'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action (Keranjang) */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className={`min-h-[42px] px-4 rounded-xl flex items-center gap-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                overHero
                  ? 'bg-[#F6F1E7] text-[#183024] hover:bg-[#EAE0CF]'
                  : 'bg-[#234232] text-[#F6F1E7] hover:bg-[#183024]'
              }`}
              aria-label={`Buka keranjang (${cartCount} item)`}
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Keranjang</span>
              {cartCount > 0 && (
                <span className="font-mono text-xs tabular-nums pl-0.5">({cartCount})</span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Android-first Bottom Navigation Bar */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#FAF7F1]/95 backdrop-blur-md border-t border-[#DDD4C4] h-[60px] pb-[env(safe-area-inset-bottom)]"
        aria-label="Navigasi seluler"
      >
        <div className="grid grid-cols-4 h-full max-w-lg mx-auto">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] text-[11px] font-medium transition-colors ${
              currentRoute === 'home' ? 'text-[#234232]' : 'text-[#6B6157]'
            }`}
          >
            <Home className="w-5 h-5" />
            <span>Beranda</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/menu')}
            className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] text-[11px] font-medium transition-colors ${
              currentRoute === 'menu' ? 'text-[#234232]' : 'text-[#6B6157]'
            }`}
          >
            <Coffee className="w-5 h-5" />
            <span>Menu</span>
          </button>
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="flex flex-col items-center justify-center gap-0.5 min-h-[44px] text-[11px] font-medium text-[#6B6157] relative"
          >
            <div className="relative">
              <ShoppingBag className="w-5 h-5" />
              {cartCount > 0 && (
                <span className="absolute -top-1.5 -right-2.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#234232] text-[#F6F1E7] text-[10px] font-mono flex items-center justify-center tabular-nums">
                  {cartCount}
                </span>
              )}
            </div>
            <span>Keranjang</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/lacak')}
            className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] text-[11px] font-medium transition-colors ${
              currentRoute === 'track' ? 'text-[#234232]' : 'text-[#6B6157]'
            }`}
          >
            {currentRoute === 'gallery' ? <Compass className="w-5 h-5" /> : <Search className="w-5 h-5" />}
            <span>Lacak</span>
          </button>
        </div>
      </nav>
    </>
  );
}

export function Footer({ onNavigate }: { onNavigate: (route: string) => void }) {
  const { settings } = useCafe();
  return (
    <footer className="bg-[#183024] text-[#F6F1E7] pb-20 md:pb-0">
      <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-10 py-14 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-[#F6F1E7]/15">
          <div className="md:col-span-5 space-y-4">
            <img
              src="/assets/cropped/logo-light.png"
              alt="Sudut Kota Coffee & Space"
              className="h-16 w-auto object-contain"
            />
            <p className="text-sm text-[#EAE0CF]/85 leading-relaxed max-w-sm">
              {settings.tagline}
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="font-display text-base font-medium text-[#F6F1E7]">Jelajahi</h3>
            <ul className="space-y-2.5 text-sm text-[#EAE0CF]/80">
              <li>
                <button type="button" onClick={() => onNavigate('/')} className="hover:text-[#F6F1E7] transition-colors">
                  Beranda
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/menu')} className="hover:text-[#F6F1E7] transition-colors">
                  Menu Digital
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/galeri')} className="hover:text-[#F6F1E7] transition-colors">
                  Galeri Cafe
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/tentang')} className="hover:text-[#F6F1E7] transition-colors">
                  Tentang &amp; Lokasi
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/lacak')} className="hover:text-[#F6F1E7] transition-colors">
                  Lacak Pesanan
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h3 className="font-display text-base font-medium text-[#F6F1E7]">Kunjungi Kami</h3>
            <p className="text-sm text-[#EAE0CF]/80 leading-relaxed">{settings.address}</p>
            <p className="text-sm text-[#EAE0CF]/80 whitespace-pre-line leading-relaxed">
              {settings.openingHoursText}
            </p>
            {settings.instagram && (
              <p className="text-sm text-[#EAE0CF]/80">Instagram: {settings.instagram}</p>
            )}
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#EAE0CF]/65">
          <p>© {new Date().getFullYear()} {settings.cafeName}. Seluruh hak cipta dilindungi.</p>
          <button
            type="button"
            onClick={() => onNavigate('/admin')}
            className="hover:text-[#F6F1E7] underline underline-offset-4 transition-colors"
          >
            Dashboard Admin &amp; Kasir
          </button>
        </div>
      </div>
    </footer>
  );
}
