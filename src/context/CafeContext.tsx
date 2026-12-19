import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import {
  DEFAULT_CAFE_SETTINGS,
  OFFICIAL_CATEGORIES,
  OFFICIAL_GALLERY_PHOTOS,
  OFFICIAL_MENU_ITEMS,
} from '../data/officialMenu';
import { auth, db, OWNER_EMAIL, testConnection } from '../lib/firebase';
import {
  subscribeCafeSettings,
  subscribePublicCategories,
  subscribePublicGallery,
  subscribePublicMenu,
} from '../services/cafeStore';
import type { AdminMember, CafeSettings, CartItem, Category, GalleryPhoto, MenuItem } from '../types/cafe';

const CART_KEY = 'sudutkota_cart_v1';
const ORDERS_KEY = 'sudutkota_recent_orders_v1';

export interface RecentOrderRef {
  id: string;
  orderNumber: string;
  customerName: string;
  createdAtIso: string;
}

interface CafeContextValue {
  // Catalog & Cafe data (live from Firestore, seamlessly showing official attached catalog if DB not yet synced)
  categories: Category[];
  menuItems: MenuItem[];
  gallery: GalleryPhoto[];
  settings: CafeSettings;
  isCatalogSynced: boolean;
  dataLoading: boolean;

  // Cart state
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (item: Omit<CartItem, 'key' | 'unitPrice'>) => void;
  updateCartQty: (key: string, qty: number) => void;
  removeFromCart: (key: string) => void;
  clearCart: () => void;

  // Customer order history (no login needed)
  recentOrders: RecentOrderRef[];
  rememberOrder: (order: RecentOrderRef) => void;

  // Auth & Role state
  user: User | null;
  authReady: boolean;
  isOwner: boolean;
  isAdmin: boolean;
  isStaff: boolean;
  memberRole: 'owner' | 'admin' | 'kasir' | null;
  logout: () => Promise<void>;

  // Toast notifications
  toast: { message: string; type: 'success' | 'info' | 'error' } | null;
  showToast: (message: string, type?: 'success' | 'info' | 'error') => void;
}

const CafeContext = createContext<CafeContextValue | null>(null);

export function CafeProvider({ children }: { children: ReactNode }) {
  const [fsCategories, setFsCategories] = useState<Category[]>([]);
  const [fsMenuItems, setFsMenuItems] = useState<MenuItem[]>([]);
  const [fsGallery, setFsGallery] = useState<GalleryPhoto[]>([]);
  const [fsSettings, setFsSettings] = useState<CafeSettings | null>(null);
  const [dataLoading, setDataLoading] = useState(true);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_KEY);
      return raw ? (JSON.parse(raw) as CartItem[]) : [];
    } catch {
      return [];
    }
  });
  const [cartOpen, setCartOpen] = useState(false);

  const [recentOrders, setRecentOrders] = useState<RecentOrderRef[]>(() => {
    try {
      const raw = localStorage.getItem(ORDERS_KEY);
      return raw ? (JSON.parse(raw) as RecentOrderRef[]) : [];
    } catch {
      return [];
    }
  });

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [memberRole, setMemberRole] = useState<'owner' | 'admin' | 'kasir' | null>(null);

  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(null);

  const showToast = useCallback((message: string, type: 'success' | 'info' | 'error' = 'success') => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Persist cart & recent orders locally for frictionless guest ordering
  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // ignore quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(ORDERS_KEY, JSON.stringify(recentOrders));
    } catch {
      // ignore quota errors
    }
  }, [recentOrders]);

  // Boot connection test & public Firestore listeners
  useEffect(() => {
    void testConnection();
    let catsLoaded = false;
    let menuLoaded = false;
    const markDone = () => {
      if (catsLoaded && menuLoaded) setDataLoading(false);
    };

    const unsubCats = subscribePublicCategories((data) => {
      setFsCategories(data);
      catsLoaded = true;
      markDone();
    });
    const unsubMenu = subscribePublicMenu((data) => {
      setFsMenuItems(data);
      menuLoaded = true;
      markDone();
    });
    const unsubGallery = subscribePublicGallery((data) => {
      setFsGallery(data);
    });
    const unsubSettings = subscribeCafeSettings((data) => {
      setFsSettings(data);
    });

    const fallbackTimer = window.setTimeout(() => setDataLoading(false), 3500);

    return () => {
      window.clearTimeout(fallbackTimer);
      unsubCats();
      unsubMenu();
      unsubGallery();
      unsubSettings();
    };
  }, []);

  // Auth listener & role resolution
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (current) => {
      setUser(current);
      if (!current) {
        setMemberRole(null);
        setAuthReady(true);
        return;
      }
      if (current.emailVerified && current.email === OWNER_EMAIL) {
        setMemberRole('owner');
        setAuthReady(true);
        return;
      }
      try {
        const snap = await getDoc(doc(db, 'admins', current.uid));
        if (snap.exists()) {
          const data = snap.data() as AdminMember;
          setMemberRole(data.active ? data.role : null);
        } else {
          setMemberRole(null);
        }
      } catch {
        setMemberRole(null);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const isCatalogSynced = fsMenuItems.length > 0;
  const categories = fsCategories.length > 0 ? fsCategories : OFFICIAL_CATEGORIES;
  const menuItems = fsMenuItems.length > 0 ? fsMenuItems : OFFICIAL_MENU_ITEMS;
  const gallery = fsGallery.length > 0 ? fsGallery : OFFICIAL_GALLERY_PHOTOS;
  const settings = fsSettings ?? DEFAULT_CAFE_SETTINGS;

  const addToCart = useCallback(
    (item: Omit<CartItem, 'key' | 'unitPrice'>) => {
      const unitPrice = item.basePrice + item.addonPrice;
      const addonsKey = [...item.addons].sort().join('|');
      const key = `${item.itemId}__${item.variant || ''}__${addonsKey}__${(item.note || '').trim()}`;
      setCart((prev) => {
        const existing = prev.find((c) => c.key === key);
        if (existing) {
          return prev.map((c) => (c.key === key ? { ...c, qty: Math.min(99, c.qty + item.qty) } : c));
        }
        return [...prev, { ...item, key, unitPrice }];
      });
      showToast(`${item.name} ditambahkan ke keranjang`);
    },
    [showToast]
  );

  const updateCartQty = useCallback((key: string, qty: number) => {
    setCart((prev) => {
      if (qty <= 0) return prev.filter((c) => c.key !== key);
      return prev.map((c) => (c.key === key ? { ...c, qty: Math.min(99, qty) } : c));
    });
  }, []);

  const removeFromCart = useCallback((key: string) => {
    setCart((prev) => prev.filter((c) => c.key !== key));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const rememberOrder = useCallback((order: RecentOrderRef) => {
    setRecentOrders((prev) => [order, ...prev.filter((o) => o.id !== order.id)].slice(0, 12));
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
    setMemberRole(null);
    showToast('Anda telah keluar dari dashboard admin', 'info');
  }, [showToast]);

  const cartCount = useMemo(() => cart.reduce((sum, c) => sum + c.qty, 0), [cart]);
  const cartSubtotal = useMemo(() => cart.reduce((sum, c) => sum + c.unitPrice * c.qty, 0), [cart]);

  const isOwner = memberRole === 'owner';
  const isAdmin = memberRole === 'owner' || memberRole === 'admin';
  const isStaff = memberRole === 'owner' || memberRole === 'admin' || memberRole === 'kasir';

  const value = useMemo<CafeContextValue>(
    () => ({
      categories,
      menuItems,
      gallery,
      settings,
      isCatalogSynced,
      dataLoading,
      cart,
      cartCount,
      cartSubtotal,
      cartOpen,
      setCartOpen,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      recentOrders,
      rememberOrder,
      user,
      authReady,
      isOwner,
      isAdmin,
      isStaff,
      memberRole,
      logout,
      toast,
      showToast,
    }),
    [
      categories,
      menuItems,
      gallery,
      settings,
      isCatalogSynced,
      dataLoading,
      cart,
      cartCount,
      cartSubtotal,
      cartOpen,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      recentOrders,
      rememberOrder,
      user,
      authReady,
      isOwner,
      isAdmin,
      isStaff,
      memberRole,
      logout,
      toast,
      showToast,
    ]
  );

  return <CafeContext.Provider value={value}>{children}</CafeContext.Provider>;
}

export function useCafe(): CafeContextValue {
  const ctx = useContext(CafeContext);
  if (!ctx) throw new Error('useCafe harus digunakan di dalam CafeProvider');
  return ctx;
}
