export type MenuGroup = 'minuman' | 'makanan' | 'snack';

export interface Category {
  id: string;
  name: string;
  slug: string;
  group: MenuGroup;
  description?: string;
  sortOrder: number;
  isActive: boolean;
  updatedAt?: unknown;
}

export interface MenuItem {
  id: string;
  name: string;
  categoryId: string;
  categoryName: string;
  group: MenuGroup;
  subGroup?: string;
  price: number;
  priceMax?: number;
  description?: string;
  imageUrl?: string;
  available: boolean;
  isFeatured?: boolean;
  isSpicy?: boolean;
  isSignature?: boolean;
  tempOptions?: string[];
  noteTag?: string;
  sambalSelectable?: boolean;
  milkAddonSelectable?: boolean;
  sortOrder: number;
  updatedAt?: unknown;
}

export interface GalleryPhoto {
  id: string;
  title: string;
  caption?: string;
  category: 'ruang' | 'menu' | 'suasana' | 'poster';
  imageUrl: string;
  sortOrder: number;
  createdAt?: unknown;
}

export interface CafeSettings {
  cafeName: string;
  tagline: string;
  aboutTitle: string;
  aboutStory: string;
  address: string;
  phone: string;
  whatsapp: string;
  instagram: string;
  email: string;
  mapsUrl: string;
  openingHoursText: string;
  serviceNote: string;
  tableCount: number;
  updatedAt?: unknown;
}

export type OrderSource = 'pelanggan' | 'kasir';
export type OrderType = 'dine_in' | 'take_away';
export type OrderStatus = 'menunggu' | 'diproses' | 'siap' | 'selesai' | 'dibatalkan';
export type PaymentMethod = 'tunai' | 'qris' | 'transfer' | 'bayar_di_kasir';
export type PaymentStatus = 'belum_bayar' | 'lunas';

export interface OrderItem {
  itemId: string;
  name: string;
  price: number;
  qty: number;
  variant?: string;
  addons?: string[];
  note?: string;
  imageUrl?: string;
}

export interface CafeOrder {
  id: string;
  orderNumber: string;
  source: OrderSource;
  orderType: OrderType;
  tableNumber: string;
  customerName: string;
  items: OrderItem[];
  subtotal: number;
  discountAmount: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  cashReceived: number;
  changeAmount: number;
  status: OrderStatus;
  notes?: string;
  createdByUid?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CartItem {
  key: string;
  itemId: string;
  name: string;
  basePrice: number;
  addonPrice: number;
  unitPrice: number;
  qty: number;
  variant?: string;
  addons: string[];
  note?: string;
  imageUrl?: string;
  categoryName: string;
}

export interface AdminMember {
  uid: string;
  email: string;
  displayName: string;
  role: 'owner' | 'admin' | 'kasir';
  active: boolean;
  createdAt?: unknown;
}
