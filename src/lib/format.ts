export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })
    .format(safe)
    .replace('IDR', 'Rp')
    .replace(/\u00A0/g, ' ');
}

export function formatShortPrice(price: number, priceMax?: number): string {
  if (priceMax && priceMax > price) {
    return `${formatRupiah(price)} – ${formatRupiah(priceMax)}`;
  }
  return formatRupiah(price);
}

export function formatDateTimeId(value: unknown): string {
  const date = toDate(value);
  if (!date) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatTimeId(value: unknown): string {
  const date = toDate(value);
  if (!date) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function toDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Date) return value;
  if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate();
  }
  if (typeof value === 'string' || typeof value === 'number') {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  return null;
}

export function generateOrderId(): { id: string; orderNumber: string } {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let code = '';
  for (let i = 0; i < bytes.length; i++) {
    code += chars[bytes[i] % chars.length];
  }
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return {
    id: `SK-${yy}${mm}${dd}-${code}`,
    orderNumber: `#${code}`,
  };
}

export function slugifyId(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64) || 'item';
}

export function getStatusLabel(status: string): string {
  switch (status) {
    case 'menunggu':
      return 'Menunggu Konfirmasi';
    case 'diproses':
      return 'Sedang Diramu';
    case 'siap':
      return 'Siap Diambil / Disajikan';
    case 'selesai':
      return 'Selesai';
    case 'dibatalkan':
      return 'Dibatalkan';
    default:
      return status;
  }
}

export function getStatusTone(status: string): string {
  switch (status) {
    case 'menunggu':
      return 'bg-[#F5E8CE] text-[#7A5114] border-[#E5CFA2]';
    case 'diproses':
      return 'bg-[#E2ECE6] text-[#234232] border-[#BED3C6]';
    case 'siap':
      return 'bg-[#234232] text-[#F6F1E7] border-[#234232]';
    case 'selesai':
      return 'bg-[#EAE0CF] text-[#4B2E1E] border-[#D7C8B0]';
    case 'dibatalkan':
      return 'bg-[#F4DFDC] text-[#7D2B22] border-[#E4BDB7]';
    default:
      return 'bg-[#EAE0CF] text-[#3A332D] border-[#DDD4C4]';
  }
}

export function getOrderTypeLabel(orderType: string): string {
  return orderType === 'dine_in' ? 'Dine In' : 'Take Away';
}

export function getPaymentMethodLabel(method: string): string {
  switch (method) {
    case 'tunai':
      return 'Tunai';
    case 'qris':
      return 'QRIS';
    case 'transfer':
      return 'Transfer Bank';
    case 'bayar_di_kasir':
      return 'Bayar di Kasir';
    default:
      return method;
  }
}

export function compressImageFile(file: File, maxSize = 720, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Gagal memproses gambar.'));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        const result = canvas.toDataURL('image/jpeg', quality);
        if (result.length > 240000) {
          resolve(canvas.toDataURL('image/jpeg', 0.58));
        } else {
          resolve(result);
        }
      };
      img.onerror = () => reject(new Error('Format gambar tidak valid.'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });
}

export async function hashPasscode(passcode: string, saltHex?: string): Promise<{ salt: string; hash: string }> {
  const saltBytes = saltHex
    ? new Uint8Array(saltHex.match(/.{1,2}/g)!.map((b) => parseInt(b, 16)))
    : crypto.getRandomValues(new Uint8Array(16));
  const salt = Array.from(saltBytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  const enc = new TextEncoder();
  const data = enc.encode(`${salt}:${passcode}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  const hash = Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return { salt, hash };
}
