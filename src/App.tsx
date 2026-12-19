import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { useCallback, useEffect, useState } from 'react';
import { CartDrawer } from './components/CartDrawer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer, HeaderNav, type CustomerRoute } from './components/HeaderNav';
import { ProductDetailModal } from './components/ProductDetailModal';
import { CafeProvider, useCafe } from './context/CafeContext';
import { AboutPage } from './pages/AboutPage';
import { AdminDashboard, type AdminTab } from './pages/admin/AdminDashboard';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { GalleryPage } from './pages/GalleryPage';
import { HomePage } from './pages/HomePage';
import { MenuPage } from './pages/MenuPage';
import { TrackOrderPage } from './pages/TrackOrderPage';
import type { MenuItem } from './types/cafe';

function parseHash(): { path: string; query: URLSearchParams } {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  const [pathPart, queryPart] = raw.split('?');
  return {
    path: pathPart.startsWith('/') ? pathPart : `/${pathPart}`,
    query: new URLSearchParams(queryPart || ''),
  };
}

function AppShell() {
  const { addToCart, authReady, isStaff, toast } = useCafe();
  const [route, setRoute] = useState(parseHash);
  const [selectedProduct, setSelectedProduct] = useState<MenuItem | null>(null);

  useEffect(() => {
    const onHash = () => setRoute(parseHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const navigate = useCallback((target: string) => {
    const normalized = target.startsWith('/') ? target : `/${target}`;
    window.location.hash = `#${normalized}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const path = route.path;

  // Admin route matching
  const isAdminRoute = path === '/admin' || path.startsWith('/admin/');
  if (isAdminRoute) {
    if (!authReady) {
      return (
        <div className="min-h-screen bg-[#F6F1E7] flex flex-col items-center justify-center gap-3 p-6">
          <img src="/assets/cropped/emblem-forest.png" alt="Sudut Kota" className="h-12 opacity-80 animate-pulse" />
          <p className="text-sm text-[#6B6157]">Memeriksa akses admin...</p>
        </div>
      );
    }

    if (path === '/admin/login' || !isStaff) {
      return (
        <>
          <AdminLoginPage onNavigate={navigate} />
          <ToastBanner toast={toast} />
        </>
      );
    }

    const segment = path.replace(/^\/admin\/?/, '');
    const tabMap: Record<string, AdminTab> = {
      '': 'ringkasan',
      kasir: 'kasir',
      pesanan: 'pesanan',
      menu: 'menu',
      galeri: 'galeri',
      laporan: 'laporan',
      pengaturan: 'pengaturan',
    };
    const activeTab: AdminTab = tabMap[segment] || 'ringkasan';

    return (
      <>
        <AdminDashboard initialTab={activeTab} onNavigate={navigate} />
        <ToastBanner toast={toast} />
      </>
    );
  }

  // Customer route matching
  let currentRoute: CustomerRoute = 'home';
  let trackOrderId: string | undefined;
  if (path === '/menu') currentRoute = 'menu';
  else if (path === '/galeri') currentRoute = 'gallery';
  else if (path === '/tentang') currentRoute = 'about';
  else if (path === '/checkout') currentRoute = 'checkout';
  else if (path === '/lacak' || path.startsWith('/lacak/')) {
    currentRoute = 'track';
    trackOrderId = path.startsWith('/lacak/') ? decodeURIComponent(path.slice('/lacak/'.length)) : undefined;
  }

  const initialCategory = route.query.get('kategori') || undefined;

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F1E7] text-[#1F1B18]">
      <HeaderNav currentRoute={currentRoute} onNavigate={navigate} />

      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentRoute + (trackOrderId || '')}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
          >
            {currentRoute === 'home' && (
              <HomePage onNavigate={navigate} onSelectProduct={setSelectedProduct} />
            )}
            {currentRoute === 'menu' && (
              <MenuPage
                initialCategory={initialCategory}
                onSelectProduct={setSelectedProduct}
                onCheckout={() => navigate('/checkout')}
              />
            )}
            {currentRoute === 'gallery' && <GalleryPage />}
            {currentRoute === 'about' && <AboutPage onNavigate={navigate} />}
            {currentRoute === 'checkout' && (
              <CheckoutPage
                onNavigate={navigate}
                onOrderCreated={(id) => navigate(`/lacak/${id}`)}
              />
            )}
            {currentRoute === 'track' && (
              <TrackOrderPage orderIdParam={trackOrderId} onNavigate={navigate} />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <Footer onNavigate={navigate} />

      <CartDrawer
        onCheckout={() => navigate('/checkout')}
        onBrowseMenu={() => navigate('/menu')}
      />

      <ProductDetailModal
        item={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAdd={(payload) => addToCart(payload)}
      />

      <ToastBanner toast={toast} />
    </div>
  );
}

function ToastBanner({
  toast,
}: {
  toast: { message: string; type: 'success' | 'info' | 'error' } | null;
}) {
  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.2 }}
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-[60] max-w-[92vw]"
          role="status"
          aria-live="polite"
        >
          <div
            className={`px-4 py-3 rounded-xl shadow-lg text-xs sm:text-sm font-medium border ${
              toast.type === 'error'
                ? 'bg-[#7D2B22] text-[#F6F1E7] border-[#7D2B22]'
                : toast.type === 'info'
                  ? 'bg-[#4B2E1E] text-[#F6F1E7] border-[#4B2E1E]'
                  : 'bg-[#183024] text-[#F6F1E7] border-[#234232]'
            }`}
          >
            {toast.message}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <CafeProvider>
          <AppShell />
        </CafeProvider>
      </ErrorBoundary>
    </MotionConfig>
  );
}
