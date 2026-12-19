import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  DEFAULT_CAFE_SETTINGS,
  OFFICIAL_CATEGORIES,
  OFFICIAL_GALLERY_PHOTOS,
  OFFICIAL_MENU_ITEMS,
} from '../data/officialMenu';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { generateOrderId, hashPasscode } from '../lib/format';
import type {
  AdminMember,
  CafeOrder,
  CafeSettings,
  Category,
  GalleryPhoto,
  MenuItem,
  OrderItem,
  OrderStatus,
  OrderType,
  PaymentMethod,
  PaymentStatus,
} from '../types/cafe';

export function subscribePublicCategories(onData: (cats: Category[]) => void): Unsubscribe {
  const path = 'categories';
  const q = query(collection(db, path), orderBy('sortOrder', 'asc'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const data = snap.docs.map((d) => ({ ...(d.data() as Category), id: d.id }));
      onData(data);
    },
    (error) => {
      console.error('Gagal memuat kategori:', error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribePublicMenu(onData: (items: MenuItem[]) => void): Unsubscribe {
  const path = 'menuItems';
  const q = query(collection(db, path), orderBy('sortOrder', 'asc'), limit(300));
  return onSnapshot(
    q,
    (snap) => {
      const data = snap.docs.map((d) => ({ ...(d.data() as MenuItem), id: d.id }));
      onData(data);
    },
    (error) => {
      console.error('Gagal memuat menu:', error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribePublicGallery(onData: (photos: GalleryPhoto[]) => void): Unsubscribe {
  const path = 'gallery';
  const q = query(collection(db, path), orderBy('sortOrder', 'asc'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const data = snap.docs.map((d) => ({ ...(d.data() as GalleryPhoto), id: d.id }));
      onData(data);
    },
    (error) => {
      console.error('Gagal memuat galeri:', error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeCafeSettings(onData: (settings: CafeSettings | null) => void): Unsubscribe {
  const path = 'settings/cafe';
  return onSnapshot(
    doc(db, 'settings', 'cafe'),
    (snap) => {
      onData(snap.exists() ? (snap.data() as CafeSettings) : null);
    },
    (error) => {
      console.error('Gagal memuat pengaturan cafe:', error);
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export function subscribeSingleOrder(
  orderId: string,
  onData: (order: CafeOrder | null) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const path = `orders/${orderId}`;
  return onSnapshot(
    doc(db, 'orders', orderId),
    (snap) => {
      onData(snap.exists() ? ({ ...(snap.data() as CafeOrder), id: snap.id }) : null);
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export function subscribeStaffOrders(onData: (orders: CafeOrder[]) => void): Unsubscribe {
  const path = 'orders';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(400));
  return onSnapshot(
    q,
    (snap) => {
      const data = snap.docs.map((d) => ({ ...(d.data() as CafeOrder), id: d.id }));
      onData(data);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeAdminMembers(onData: (members: AdminMember[]) => void): Unsubscribe {
  const path = 'admins';
  const q = query(collection(db, path), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const data = snap.docs.map((d) => ({ ...(d.data() as AdminMember), uid: d.id }));
      onData(data);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

// ---- Order Creation ----
export interface CreateCustomerOrderInput {
  orderType: OrderType;
  tableNumber: string;
  customerName: string;
  customerPhone?: string;
  items: OrderItem[];
  notes?: string;
}

export async function createCustomerOrder(input: CreateCustomerOrderInput): Promise<{ id: string; orderNumber: string }> {
  const { id, orderNumber } = generateOrderId();
  const cleanItems = input.items.slice(0, 40).map((it) => ({
    itemId: String(it.itemId).slice(0, 80),
    name: String(it.name).slice(0, 120),
    price: Math.max(0, Math.round(Number(it.price) || 0)),
    qty: Math.max(1, Math.min(99, Math.round(Number(it.qty) || 1))),
    variant: it.variant ? String(it.variant).slice(0, 60) : '',
    addons: Array.isArray(it.addons) ? it.addons.slice(0, 5).map((a) => String(a).slice(0, 60)) : [],
    note: it.note ? String(it.note).slice(0, 160) : '',
  }));
  const subtotal = cleanItems.reduce((sum, item) => sum + item.price * item.qty, 0);
  const total = subtotal;

  const orderDoc: Record<string, unknown> = {
    id,
    orderNumber,
    source: 'pelanggan',
    orderType: input.orderType,
    tableNumber: input.orderType === 'dine_in' ? input.tableNumber.trim().slice(0, 20) : '',
    customerName: input.customerName.trim().slice(0, 100) || 'Tamu',
    items: cleanItems,
    subtotal,
    discountAmount: 0,
    total,
    paymentMethod: 'bayar_di_kasir',
    paymentStatus: 'belum_bayar',
    cashReceived: 0,
    changeAmount: 0,
    status: 'menunggu',
    notes: (input.notes || '').trim().slice(0, 400),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'orders', id), orderDoc);
    const phone = (input.customerPhone || '').trim().slice(0, 30);
    if (phone.length > 0) {
      batch.set(doc(db, 'orders', id, 'private', 'contact'), {
        customerPhone: phone,
        createdAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return { id, orderNumber };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `orders/${id}`);
  }
}

export interface CreateCashierOrderInput {
  orderType: OrderType;
  tableNumber: string;
  customerName: string;
  items: OrderItem[];
  discountAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  cashReceived: number;
  status: OrderStatus;
  notes?: string;
}

export async function createCashierOrder(input: CreateCashierOrderInput): Promise<{ id: string; orderNumber: string }> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Silakan masuk sebagai kasir atau admin terlebih dahulu.');

  const { id, orderNumber } = generateOrderId();
  const cleanItems = input.items.slice(0, 40).map((it) => ({
    itemId: String(it.itemId).slice(0, 80),
    name: String(it.name).slice(0, 120),
    price: Math.max(0, Math.round(Number(it.price) || 0)),
    qty: Math.max(1, Math.min(99, Math.round(Number(it.qty) || 1))),
    variant: it.variant ? String(it.variant).slice(0, 60) : '',
    addons: Array.isArray(it.addons) ? it.addons.slice(0, 5).map((a) => String(a).slice(0, 60)) : [],
    note: it.note ? String(it.note).slice(0, 160) : '',
  }));
  const subtotal = cleanItems.reduce((sum, item) => sum + item.price * item.qty, 0);
  const discountAmount = Math.max(0, Math.min(subtotal, Math.round(Number(input.discountAmount) || 0)));
  const total = Math.max(0, subtotal - discountAmount);
  const cashReceived =
    input.paymentMethod === 'tunai'
      ? Math.max(0, Math.round(Number(input.cashReceived) || 0))
      : total;
  const changeAmount = input.paymentMethod === 'tunai' ? Math.max(0, cashReceived - total) : 0;

  const orderDoc: Record<string, unknown> = {
    id,
    orderNumber,
    source: 'kasir',
    orderType: input.orderType,
    tableNumber: input.orderType === 'dine_in' ? input.tableNumber.trim().slice(0, 20) : '',
    customerName: input.customerName.trim().slice(0, 100) || 'Tamu Kasir',
    items: cleanItems,
    subtotal,
    discountAmount,
    total,
    paymentMethod: input.paymentMethod,
    paymentStatus: input.paymentStatus,
    cashReceived,
    changeAmount,
    status: input.status,
    notes: (input.notes || '').trim().slice(0, 400),
    createdByUid: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'orders', id), orderDoc);
    return { id, orderNumber };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `orders/${id}`);
  }
}

export async function updateOrderFields(
  orderId: string,
  fields: Partial<Pick<CafeOrder, 'status' | 'paymentStatus' | 'paymentMethod' | 'cashReceived' | 'changeAmount' | 'discountAmount' | 'total' | 'notes' | 'tableNumber' | 'orderType'>>
): Promise<void> {
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      ...fields,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
  }
}

export async function deleteOrder(orderId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'orders', orderId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `orders/${orderId}`);
  }
}

export async function getOrderPrivateContact(orderId: string): Promise<string> {
  try {
    const snap = await getDoc(doc(db, 'orders', orderId, 'private', 'contact'));
    if (!snap.exists()) return '';
    return String(snap.data().customerPhone || '');
  } catch {
    return '';
  }
}

// ---- Menu & Category CRUD ----
export async function saveCategory(cat: Omit<Category, 'updatedAt'>): Promise<void> {
  try {
    await setDoc(doc(db, 'categories', cat.id), {
      id: cat.id,
      name: cat.name.trim().slice(0, 80),
      slug: cat.slug.trim().slice(0, 80),
      group: cat.group,
      description: (cat.description || '').trim().slice(0, 300),
      sortOrder: Math.max(0, Math.round(Number(cat.sortOrder) || 0)),
      isActive: Boolean(cat.isActive),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `categories/${cat.id}`);
  }
}

export async function deleteCategory(catId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'categories', catId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `categories/${catId}`);
  }
}

export async function saveMenuItem(item: Omit<MenuItem, 'updatedAt'>): Promise<void> {
  try {
    const payload: Record<string, unknown> = {
      id: item.id,
      name: item.name.trim().slice(0, 120),
      categoryId: item.categoryId.trim().slice(0, 80),
      categoryName: item.categoryName.trim().slice(0, 80),
      group: item.group,
      subGroup: (item.subGroup || '').trim().slice(0, 80),
      price: Math.max(0, Math.round(Number(item.price) || 0)),
      description: (item.description || '').trim().slice(0, 500),
      imageUrl: (item.imageUrl || '').slice(0, 250000),
      available: Boolean(item.available),
      isFeatured: Boolean(item.isFeatured),
      isSpicy: Boolean(item.isSpicy),
      isSignature: Boolean(item.isSignature),
      tempOptions: Array.isArray(item.tempOptions) ? item.tempOptions.slice(0, 5) : [],
      noteTag: (item.noteTag || '').trim().slice(0, 160),
      sambalSelectable: Boolean(item.sambalSelectable),
      milkAddonSelectable: Boolean(item.milkAddonSelectable),
      sortOrder: Math.max(0, Math.round(Number(item.sortOrder) || 0)),
      updatedAt: serverTimestamp(),
    };
    if (item.priceMax && item.priceMax > item.price) {
      payload.priceMax = Math.round(item.priceMax);
    }
    await setDoc(doc(db, 'menuItems', item.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `menuItems/${item.id}`);
  }
}

export async function toggleMenuAvailability(item: MenuItem): Promise<void> {
  try {
    await setDoc(doc(db, 'menuItems', item.id), {
      ...stripUndefined({
        id: item.id,
        name: item.name,
        categoryId: item.categoryId,
        categoryName: item.categoryName,
        group: item.group,
        subGroup: item.subGroup || '',
        price: item.price,
        priceMax: item.priceMax,
        description: item.description || '',
        imageUrl: item.imageUrl || '',
        available: !item.available,
        isFeatured: Boolean(item.isFeatured),
        isSpicy: Boolean(item.isSpicy),
        isSignature: Boolean(item.isSignature),
        tempOptions: item.tempOptions || [],
        noteTag: item.noteTag || '',
        sambalSelectable: Boolean(item.sambalSelectable),
        milkAddonSelectable: Boolean(item.milkAddonSelectable),
        sortOrder: item.sortOrder,
      }),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `menuItems/${item.id}`);
  }
}

export async function deleteMenuItem(itemId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'menuItems', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `menuItems/${itemId}`);
  }
}

// ---- Gallery CRUD ----
export async function saveGalleryPhoto(photo: Omit<GalleryPhoto, 'createdAt'>): Promise<void> {
  try {
    await setDoc(doc(db, 'gallery', photo.id), {
      id: photo.id,
      title: photo.title.trim().slice(0, 120),
      caption: (photo.caption || '').trim().slice(0, 300),
      category: photo.category,
      imageUrl: photo.imageUrl.slice(0, 250000),
      sortOrder: Math.max(0, Math.round(Number(photo.sortOrder) || 0)),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `gallery/${photo.id}`);
  }
}

export async function deleteGalleryPhoto(photoId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'gallery', photoId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `gallery/${photoId}`);
  }
}

// ---- Settings ----
export async function saveCafeSettings(settings: Omit<CafeSettings, 'updatedAt'>): Promise<void> {
  try {
    await setDoc(doc(db, 'settings', 'cafe'), {
      cafeName: settings.cafeName.trim().slice(0, 120),
      tagline: settings.tagline.trim().slice(0, 200),
      aboutTitle: (settings.aboutTitle || '').trim().slice(0, 160),
      aboutStory: (settings.aboutStory || '').trim().slice(0, 1500),
      address: settings.address.trim().slice(0, 300),
      phone: (settings.phone || '').trim().slice(0, 40),
      whatsapp: (settings.whatsapp || '').trim().slice(0, 40),
      instagram: (settings.instagram || '').trim().slice(0, 100),
      email: (settings.email || '').trim().slice(0, 120),
      mapsUrl: (settings.mapsUrl || '').trim().slice(0, 400),
      openingHoursText: settings.openingHoursText.trim().slice(0, 400),
      serviceNote: (settings.serviceNote || '').trim().slice(0, 300),
      tableCount: Math.max(1, Math.min(500, Math.round(Number(settings.tableCount) || 20))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/cafe');
  }
}

// ---- Official Catalog One-Click Sync ----
export async function syncOfficialCatalogToFirestore(): Promise<{ items: number; categories: number }> {
  try {
    const batch1 = writeBatch(db);
    for (const cat of OFFICIAL_CATEGORIES) {
      batch1.set(doc(db, 'categories', cat.id), {
        ...cat,
        description: cat.description || '',
        updatedAt: serverTimestamp(),
      });
    }
    for (const photo of OFFICIAL_GALLERY_PHOTOS) {
      batch1.set(doc(db, 'gallery', photo.id), {
        ...photo,
        caption: photo.caption || '',
        createdAt: serverTimestamp(),
      });
    }
    batch1.set(doc(db, 'settings', 'cafe'), {
      ...DEFAULT_CAFE_SETTINGS,
      updatedAt: serverTimestamp(),
    });
    batch1.set(doc(db, 'menuMeta', 'state'), {
      catalogInitialized: true,
      itemCount: OFFICIAL_MENU_ITEMS.length,
      updatedAt: serverTimestamp(),
    });
    await batch1.commit();

    // Commit menu items in clean batches of 40
    for (let i = 0; i < OFFICIAL_MENU_ITEMS.length; i += 40) {
      const chunk = OFFICIAL_MENU_ITEMS.slice(i, i + 40);
      const batch = writeBatch(db);
      for (const item of chunk) {
        batch.set(
          doc(db, 'menuItems', item.id),
          stripUndefined({
            ...item,
            description: item.description || '',
            subGroup: item.subGroup || '',
            imageUrl: item.imageUrl || '',
            noteTag: item.noteTag || '',
            isFeatured: Boolean(item.isFeatured),
            isSpicy: Boolean(item.isSpicy),
            isSignature: Boolean(item.isSignature),
            sambalSelectable: Boolean(item.sambalSelectable),
            milkAddonSelectable: Boolean(item.milkAddonSelectable),
            tempOptions: item.tempOptions || [],
            updatedAt: serverTimestamp(),
          })
        );
      }
      await batch.commit();
    }

    return { items: OFFICIAL_MENU_ITEMS.length, categories: OFFICIAL_CATEGORIES.length };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'menuItems');
  }
}

// ---- Admin RBAC ----
export async function saveAdminMember(member: Omit<AdminMember, 'createdAt'>): Promise<void> {
  try {
    await setDoc(doc(db, 'admins', member.uid.trim()), {
      uid: member.uid.trim(),
      email: member.email.trim().slice(0, 160),
      displayName: member.displayName.trim().slice(0, 100),
      role: member.role,
      active: Boolean(member.active),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `admins/${member.uid}`);
  }
}

export async function deleteAdminMember(uid: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'admins', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `admins/${uid}`);
  }
}

// ---- Dashboard / POS Quick Lock Password ----
export async function hasPosLockPasscode(): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'adminSecrets', 'posLock'));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function setPosLockPasscode(newPasscode: string): Promise<void> {
  const email = auth.currentUser?.email || 'admin';
  const { salt, hash } = await hashPasscode(newPasscode);
  try {
    await setDoc(doc(db, 'adminSecrets', 'posLock'), {
      salt,
      hash,
      updatedBy: email.slice(0, 160),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'adminSecrets/posLock');
  }
}

export async function verifyPosLockPasscode(inputPasscode: string): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'adminSecrets', 'posLock'));
    if (!snap.exists()) return true;
    const { salt, hash } = snap.data() as { salt: string; hash: string };
    const candidate = await hashPasscode(inputPasscode, salt);
    return candidate.hash === hash;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'adminSecrets/posLock');
  }
}

export async function checkCatalogCount(): Promise<number> {
  try {
    const snap = await getDocs(query(collection(db, 'menuItems'), limit(5)));
    return snap.size;
  } catch {
    return 0;
  }
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(obj)) {
    if (val !== undefined) out[key] = val;
  }
  return out;
}
