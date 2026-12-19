import {
  BarChart3,
  ClipboardList,
  Coffee,
  ExternalLink,
  Image,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  RefreshCw,
  Settings,
  ShoppingCart,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useCafe } from '../../context/CafeContext';
import {
  formatRupiah,
  formatTimeId,
  getOrderTypeLabel,
  getStatusLabel,
  getStatusTone,
  toDate,
} from '../../lib/format';
import {
  subscribeStaffOrders,
  syncOfficialCatalogToFirestore,
  verifyPosLockPasscode,
} from '../../services/cafeStore';
import type { CafeOrder } from '../../types/cafe';
import { GalleryManagerView } from './GalleryManagerView';
import { MenuManagerView } from './MenuManagerView';
import { OrdersView } from './OrdersView';
import { PosView } from './PosView';
import { ReportsView } from './ReportsView';
import { SettingsView } from './SettingsView';

export type AdminTab =
  | 'ringkasan'
  | 'kasir'
  | 'pesanan'
  | 'menu'
  | 'galeri'
  | 'laporan'
  | 'pengaturan';

interface AdminDashboardProps {
  initialTab?: AdminTab;
  onNavigate: (route: string) => void;
}

export function AdminDashboard({ initialTab = 'ringkasan', onNavigate }: AdminDashboardProps) {
  const { user, memberRole, isAdmin, menuItems, isCatalogSynced, logout, showToast } = useCafe();
  const [tab, setTab] = useState<AdminTab>(initialTab);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [orders, setOrders] = useState<CafeOrder[]>([]);
  const [syncing, setSyncing] = useState(false);

  // Quick lock state
  const [locked, setLocked] = useState(false);
  const [unlockInput, setUnlockInput] = useState('');
  const [unlockError, setUnlockError] = useState('');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    const unsub = subscribeStaffOrders(setOrders);
    return unsub;
  }, []);

  const todayStats = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const todayOrders = orders.filter((o) => {
      const d = toDate(o.createdAt);
      return d && d.getTime() >= startOfToday && o.status !== 'dibatalkan';
    });
    const paidToday = todayOrders
      .filter((o) => o.paymentStatus === 'lunas')
      .reduce((s, o) => s + o.total, 0);
    const activeOrders = orders.filter((o) => ['menunggu', 'diproses', 'siap'].includes(o.status));
    const availableCount = menuItems.filter((m) => m.available).length;
    return {
      paidToday,
      todayCount: todayOrders.length,
      activeCount: activeOrders.length,
      activeOrders: activeOrders.slice(0, 6),
      availableCount,
    };
  }, [orders, menuItems]);

  const navItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard; adminOnly?: boolean }[] = [
    { id: 'ringkasan', label: 'Ringkasan', icon: LayoutDashboard },
    { id: 'kasir', label: 'Kasir (POS)', icon: ShoppingCart },
    { id: 'pesanan', label: 'Pesanan', icon: ClipboardList },
    { id: 'menu', label: 'Manajemen Menu', icon: Coffee, adminOnly: true },
    { id: 'galeri', label: 'Galeri Cafe', icon: Image, adminOnly: true },
    { id: 'laporan', label: 'Laporan', icon: BarChart3, adminOnly: true },
    { id: 'pengaturan', label: 'Pengaturan', icon: Settings, adminOnly: true },
  ];

  const visibleNav = navItems.filter((item) => !item.adminOnly || isAdmin);

  const handleSelectTab = (next: AdminTab) => {
    setTab(next);
    setSidebarOpen(false);
    const pathMap: Record<AdminTab, string> = {
      ringkasan: '/admin',
      kasir: '/admin/kasir',
      pesanan: '/admin/pesanan',
      menu: '/admin/menu',
      galeri: '/admin/galeri',
      laporan: '/admin/laporan',
      pengaturan: '/admin/pengaturan',
    };
    onNavigate(pathMap[next]);
  };

  const handleSync = async () => {
    setSyncing(true);
    try {
      const res = await syncOfficialCatalogToFirestore();
      showToast(`Berhasil menyinkronkan ${res.items} menu & ${res.categories} kategori resmi.`);
    } catch {
      showToast('Gagal menyinkronkan katalog ke database.', 'error');
    } finally {
      setSyncing(false);
    }
  };

  const handleUnlock = async (e: FormEvent) => {
    e.preventDefault();
    setUnlockError('');
    try {
      const ok = await verifyPosLockPasscode(unlockInput);
      if (ok) {
        setLocked(false);
        setUnlockInput('');
      } else {
        setUnlockError('Password kunci salah.');
      }
    } catch {
      setUnlockError('Gagal memverifikasi password.');
    }
  };

  const titles: Record<AdminTab, string> = {
    ringkasan: 'Ringkasan Penjualan',
    kasir: 'Sistem Kasir (POS)',
    pesanan: 'Pemantauan Pesanan Real-Time',
    menu: 'Manajemen Menu & Kategori',
    galeri: 'Manajemen Galeri',
    laporan: 'Riwayat & Laporan Penjualan',
    pengaturan: 'Pengaturan Cafe & Keamanan',
  };

  return (
    <div className="min-h-screen bg-[#F6F1E7] text-[#1F1B18] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 bg-[#183024] text-[#F6F1E7] shrink-0 sticky top-0 h-screen border-r border-[#1F3A2C]">
        <div className="px-5 py-6 border-b border-[#F6F1E7]/15">
          <img
            src="/assets/cropped/logo-light.png"
            alt="Sudut Kota Coffee & Space"
            className="h-12 w-auto object-contain"
          />
          <p className="text-xs text-[#EAE0CF]/75 mt-2 capitalize">
            {memberRole || 'Admin'} · {user?.displayName || user?.email?.split('@')[0]}
          </p>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className={`w-full min-h-[44px] px-3.5 rounded-xl flex items-center justify-between text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#F6F1E7] text-[#183024]'
                    : 'text-[#EAE0CF]/85 hover:bg-[#F6F1E7]/10 hover:text-[#F6F1E7]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.id === 'pesanan' && todayStats.activeCount > 0 && (
                  <span
                    className={`min-w-[20px] h-5 px-1.5 rounded font-mono text-[11px] flex items-center justify-center tabular-nums ${
                      active ? 'bg-[#234232] text-[#F6F1E7]' : 'bg-[#F6F1E7]/20 text-[#F6F1E7]'
                    }`}
                  >
                    {todayStats.activeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#F6F1E7]/15 space-y-1">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="w-full min-h-[40px] px-3.5 rounded-xl flex items-center gap-2.5 text-xs text-[#EAE0CF]/80 hover:bg-[#F6F1E7]/10"
          >
            <ExternalLink className="w-4 h-4" />
            <span>Lihat Website</span>
          </button>
          <button
            type="button"
            onClick={() => setLocked(true)}
            className="w-full min-h-[40px] px-3.5 rounded-xl flex items-center gap-2.5 text-xs text-[#EAE0CF]/80 hover:bg-[#F6F1E7]/10"
          >
            <Lock className="w-4 h-4" />
            <span>Kunci Layar</span>
          </button>
          <button
            type="button"
            onClick={() => void logout().then(() => onNavigate('/admin/login'))}
            className="w-full min-h-[40px] px-3.5 rounded-xl flex items-center gap-2.5 text-xs text-[#F4CFCB] hover:bg-[#F6F1E7]/10"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 lg:hidden flex"
          onClick={() => setSidebarOpen(false)}
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="w-72 max-w-[82vw] bg-[#183024] text-[#F6F1E7] h-full flex flex-col p-4"
          >
            <div className="flex items-center justify-between pb-4 border-b border-[#F6F1E7]/15">
              <img src="/assets/cropped/logo-light.png" alt="Sudut Kota" className="h-10 object-contain" />
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="w-10 h-10 flex items-center justify-center rounded-lg hover:bg-[#F6F1E7]/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto py-3 space-y-1">
              {visibleNav.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectTab(item.id)}
                    className={`w-full min-h-[44px] px-3.5 rounded-xl flex items-center justify-between text-sm font-medium ${
                      active ? 'bg-[#F6F1E7] text-[#183024]' : 'text-[#EAE0CF]/85'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4" />
                      {item.label}
                    </span>
                    {item.id === 'pesanan' && todayStats.activeCount > 0 && (
                      <span className="min-w-[20px] h-5 px-1.5 rounded bg-[#234232] text-[#F6F1E7] font-mono text-[11px] flex items-center justify-center">
                        {todayStats.activeCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
            <div className="pt-3 border-t border-[#F6F1E7]/15 space-y-1">
              <button
                type="button"
                onClick={() => onNavigate('/')}
                className="w-full min-h-[42px] px-3.5 rounded-xl flex items-center gap-2.5 text-xs text-[#EAE0CF]/85"
              >
                <ExternalLink className="w-4 h-4" />
                Lihat Website
              </button>
              <button
                type="button"
                onClick={() => void logout().then(() => onNavigate('/admin/login'))}
                className="w-full min-h-[42px] px-3.5 rounded-xl flex items-center gap-2.5 text-xs text-[#F4CFCB]"
              >
                <LogOut className="w-4 h-4" />
                Keluar
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-[#FAF7F1]/95 backdrop-blur-md border-b border-[#DDD4C4] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden w-10 h-10 rounded-xl flex items-center justify-center hover:bg-[#EAE0CF] shrink-0"
              aria-label="Buka menu navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-display text-lg sm:text-xl font-semibold text-[#1F1B18] truncate">
              {titles[tab]}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleSelectTab('kasir')}
              className="min-h-[38px] px-3.5 rounded-xl bg-[#234232] text-[#F6F1E7] text-xs font-semibold hover:bg-[#183024] whitespace-nowrap"
            >
              Buka Kasir
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {tab === 'ringkasan' && (
            <div className="space-y-6">
              {isAdmin && !isCatalogSynced && (
                <div className="bg-[#234232] text-[#F6F1E7] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-lg font-medium">
                      Langkah Awal: Simpan Katalog Resmi ke Firebase
                    </h2>
                    <p className="text-xs text-[#EAE0CF]/85 mt-1 max-w-xl leading-relaxed">
                      Sinkronkan seluruh kategori, menu, harga resmi dari lampiran Anda, dan galeri ke database permanen Firestore dengan satu klik.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={syncing}
                    onClick={handleSync}
                    className="min-h-[44px] px-5 rounded-xl bg-[#F6F1E7] text-[#183024] text-xs font-semibold hover:bg-[#EAE0CF] shrink-0 inline-flex items-center gap-2 justify-center"
                  >
                    <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
                    {syncing ? 'Menyinkronkan...' : 'Sinkronkan Sekarang'}
                  </button>
                </div>
              )}

              {/* KPI Grid */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-[#FAF7F1] border border-[#DDD4C4] rounded-2xl p-4 sm:p-5">
                  <p className="text-xs text-[#6B6157]">Pemasukan Hari Ini</p>
                  <p className="font-mono text-xl sm:text-2xl font-bold text-[#234232] mt-1 tabular-nums">
                    {formatRupiah(todayStats.paidToday)}
                  </p>
                </div>
                <div className="bg-[#FAF7F1] border border-[#DDD4C4] rounded-2xl p-4 sm:p-5">
                  <p className="text-xs text-[#6B6157]">Total Pesanan Hari Ini</p>
                  <p className="font-mono text-xl sm:text-2xl font-bold text-[#1F1B18] mt-1 tabular-nums">
                    {todayStats.todayCount}
                  </p>
                </div>
                <div className="bg-[#FAF7F1] border border-[#DDD4C4] rounded-2xl p-4 sm:p-5">
                  <p className="text-xs text-[#6B6157]">Pesanan Aktif</p>
                  <p className="font-mono text-xl sm:text-2xl font-bold text-[#4B2E1E] mt-1 tabular-nums">
                    {todayStats.activeCount}
                  </p>
                </div>
                <div className="bg-[#FAF7F1] border border-[#DDD4C4] rounded-2xl p-4 sm:p-5">
                  <p className="text-xs text-[#6B6157]">Menu Tersedia</p>
                  <p className="font-mono text-xl sm:text-2xl font-bold text-[#1F1B18] mt-1 tabular-nums">
                    {todayStats.availableCount} / {menuItems.length}
                  </p>
                </div>
              </div>

              {/* Active Orders Preview */}
              <div className="bg-[#FAF7F1] border border-[#DDD4C4] rounded-2xl overflow-hidden">
                <div className="px-5 py-4 border-b border-[#EAE0CF] flex items-center justify-between gap-2">
                  <h2 className="font-display text-lg font-medium text-[#1F1B18]">Antrean Pesanan Aktif</h2>
                  <button
                    type="button"
                    onClick={() => handleSelectTab('pesanan')}
                    className="text-xs font-semibold text-[#234232] hover:underline"
                  >
                    Kelola Semua →
                  </button>
                </div>

                {todayStats.activeOrders.length === 0 ? (
                  <div className="p-10 text-center text-sm text-[#6B6157]">
                    Belum ada pesanan aktif saat ini.
                  </div>
                ) : (
                  <div className="divide-y divide-[#EAE0CF]">
                    {todayStats.activeOrders.map((o) => (
                      <div key={o.id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-baseline gap-2">
                            <span className="font-mono text-sm font-semibold text-[#234232]">
                              {o.orderNumber}
                            </span>
                            <span className="text-sm font-medium text-[#1F1B18] truncate">
                              {o.customerName}
                            </span>
                          </div>
                          <p className="text-xs text-[#6B6157]">
                            {getOrderTypeLabel(o.orderType)}
                            {o.tableNumber ? ` · Meja ${o.tableNumber}` : ''} · {formatTimeId(o.createdAt)} ·{' '}
                            {o.items.reduce((s, i) => s + i.qty, 0)} item
                          </p>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="font-mono text-sm font-semibold tabular-nums">
                            {formatRupiah(o.total)}
                          </span>
                          <span className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold ${getStatusTone(o.status)}`}>
                            {getStatusLabel(o.status)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'kasir' && <PosView />}
          {tab === 'pesanan' && <OrdersView orders={orders} />}
          {tab === 'menu' && isAdmin && <MenuManagerView />}
          {tab === 'galeri' && isAdmin && <GalleryManagerView />}
          {tab === 'laporan' && isAdmin && <ReportsView orders={orders} />}
          {tab === 'pengaturan' && isAdmin && <SettingsView onLockNow={() => setLocked(true)} />}
        </main>
      </div>

      {/* Quick Lock Screen Overlay */}
      {locked && (
        <div className="fixed inset-0 z-50 bg-[#183024] text-[#F6F1E7] flex items-center justify-center p-5">
          <form
            onSubmit={handleUnlock}
            className="w-full max-w-sm bg-[#FAF7F1] text-[#1F1B18] rounded-2xl p-7 space-y-5 text-center shadow-2xl"
          >
            <img
              src="/assets/cropped/logo-forest.png"
              alt="Sudut Kota Coffee & Space"
              className="h-14 mx-auto object-contain"
            />
            <div>
              <h2 className="font-display text-2xl font-medium">Layar Dikunci</h2>
              <p className="text-xs text-[#6B6157] mt-1">
                Masukkan password kunci untuk membuka kembali dashboard kasir.
              </p>
            </div>
            <input
              type="password"
              autoFocus
              value={unlockInput}
              onChange={(e) => setUnlockInput(e.target.value)}
              placeholder="Password kunci"
              className="w-full min-h-[46px] px-4 rounded-xl bg-[#F6F1E7] border border-[#DDD4C4] text-center text-sm focus:outline-none focus:border-[#234232]"
            />
            {unlockError && <p className="text-xs text-[#7D2B22]">{unlockError}</p>}
            <button
              type="submit"
              className="w-full min-h-[46px] rounded-xl bg-[#234232] text-[#F6F1E7] text-sm font-semibold hover:bg-[#183024]"
            >
              Buka Dashboard
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
