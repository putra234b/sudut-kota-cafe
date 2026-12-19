import { Edit3, Plus, RefreshCw, Search, Trash2, Upload, X } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { useCafe } from '../../context/CafeContext';
import { compressImageFile, formatShortPrice, slugifyId } from '../../lib/format';
import {
  deleteCategory,
  deleteMenuItem,
  saveCategory,
  saveMenuItem,
  syncOfficialCatalogToFirestore,
  toggleMenuAvailability,
} from '../../services/cafeStore';
import type { Category, MenuGroup, MenuItem } from '../../types/cafe';

export function MenuManagerView() {
  const { categories, menuItems, isCatalogSynced, showToast } = useCafe();
  const [subTab, setSubTab] = useState<'produk' | 'kategori'>('produk');
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('semua');
  const [syncing, setSyncing] = useState(false);

  // Item modal state
  const [editingItem, setEditingItem] = useState<Partial<MenuItem> | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [savingItem, setSavingItem] = useState(false);

  // Category modal state
  const [editingCat, setEditingCat] = useState<Partial<Category> | null>(null);
  const [savingCat, setSavingCat] = useState(false);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menuItems.filter((m) => {
      if (catFilter !== 'semua' && m.categoryId !== catFilter) return false;
      if (q && !`${m.name} ${m.categoryName} ${m.subGroup || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [menuItems, catFilter, search]);

  const handleSyncCatalog = async () => {
    setSyncing(true);
    try {
      const res = await syncOfficialCatalogToFirestore();
      showToast(`Berhasil menyinkronkan ${res.items} menu & ${res.categories} kategori resmi ke Firebase!`);
    } catch (err) {
      console.error(err);
      showToast('Gagal menyinkronkan katalog. Pastikan Anda masuk sebagai Admin.', 'error');
    } finally {
      setSyncing(false);
    }
  };

  const openNewItem = () => {
    const firstCat = categories[0];
    setEditingItem({
      id: '',
      name: '',
      categoryId: firstCat?.id || 'signature-coffee',
      categoryName: firstCat?.name || 'Signature Coffee',
      group: firstCat?.group || 'minuman',
      subGroup: '',
      price: 0,
      description: '',
      imageUrl: '',
      available: true,
      isFeatured: false,
      isSpicy: false,
      isSignature: false,
      tempOptions: [],
      noteTag: '',
      sambalSelectable: false,
      milkAddonSelectable: false,
      sortOrder: menuItems.length + 1,
    });
  };

  const handlePhotoUpload = async (file: File | null) => {
    if (!file || !editingItem) return;
    setUploadingPhoto(true);
    try {
      const dataUrl = await compressImageFile(file, 720, 0.78);
      setEditingItem((prev) => (prev ? { ...prev, imageUrl: dataUrl } : prev));
      showToast('Foto menu berhasil diproses & siap disimpan.');
    } catch (err) {
      console.error(err);
      showToast('Gagal memproses file foto.', 'error');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSaveItem = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingItem || !editingItem.name?.trim()) {
      showToast('Nama menu wajib diisi.', 'error');
      return;
    }
    const cat = categories.find((c) => c.id === editingItem.categoryId);
    const id = editingItem.id?.trim() || `${slugifyId(editingItem.name)}-${Date.now().toString(36).slice(-4)}`;
    setSavingItem(true);
    try {
      await saveMenuItem({
        id,
        name: editingItem.name.trim(),
        categoryId: cat?.id || editingItem.categoryId || 'signature-coffee',
        categoryName: cat?.name || editingItem.categoryName || 'Menu',
        group: (cat?.group || editingItem.group || 'minuman') as MenuGroup,
        subGroup: editingItem.subGroup || '',
        price: Math.max(0, Number(editingItem.price) || 0),
        priceMax: editingItem.priceMax ? Number(editingItem.priceMax) : undefined,
        description: editingItem.description || '',
        imageUrl: editingItem.imageUrl || '',
        available: editingItem.available !== false,
        isFeatured: Boolean(editingItem.isFeatured),
        isSpicy: Boolean(editingItem.isSpicy),
        isSignature: Boolean(editingItem.isSignature),
        tempOptions: editingItem.tempOptions || [],
        noteTag: editingItem.noteTag || '',
        sambalSelectable: Boolean(editingItem.sambalSelectable),
        milkAddonSelectable: Boolean(editingItem.milkAddonSelectable),
        sortOrder: Number(editingItem.sortOrder) || 0,
      });
      showToast(`Menu "${editingItem.name}" berhasil disimpan.`);
      setEditingItem(null);
    } catch (err) {
      console.error(err);
      showToast('Gagal menyimpan menu ke database.', 'error');
    } finally {
      setSavingItem(false);
    }
  };

  const handleDeleteItem = async (item: MenuItem) => {
    try {
      await deleteMenuItem(item.id);
      showToast(`Menu "${item.name}" dihapus.`);
    } catch {
      showToast('Gagal menghapus menu.', 'error');
    }
  };

  const handleToggleStock = async (item: MenuItem) => {
    try {
      await toggleMenuAvailability(item);
      showToast(`${item.name}: ${!item.available ? 'Tersedia' : 'Ditandai Habis'}`);
    } catch {
      showToast('Gagal mengubah ketersediaan. Sinkronkan katalog terlebih dahulu jika belum.', 'error');
    }
  };

  const handleSaveCategory = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingCat || !editingCat.name?.trim()) return;
    const slug = slugifyId(editingCat.slug || editingCat.name);
    const id = editingCat.id?.trim() || slug;
    setSavingCat(true);
    try {
      await saveCategory({
        id,
        name: editingCat.name.trim(),
        slug,
        group: (editingCat.group || 'minuman') as MenuGroup,
        description: editingCat.description || '',
        sortOrder: Number(editingCat.sortOrder) || 0,
        isActive: editingCat.isActive !== false,
      });
      showToast(`Kategori "${editingCat.name}" disimpan.`);
      setEditingCat(null);
    } catch {
      showToast('Gagal menyimpan kategori.', 'error');
    } finally {
      setSavingCat(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Sync Official Catalog Banner */}
      {!isCatalogSynced && (
        <div className="bg-[#234232] text-[#F6F1E7] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-lg font-medium">Database Menu Belum Disinkronkan</h3>
            <p className="text-xs text-[#EAE0CF]/85 mt-1 leading-relaxed max-w-xl">
              Klik tombol ini satu kali untuk menyimpan seluruh 10 kategori, daftar menu &amp; harga resmi dari lampiran Anda, galeri, serta pengaturan default ke Firestore secara permanen.
            </p>
          </div>
          <button
            type="button"
            disabled={syncing}
            onClick={handleSyncCatalog}
            className="min-h-[44px] px-5 rounded-xl bg-[#F6F1E7] text-[#183024] text-xs font-semibold hover:bg-[#EAE0CF] shrink-0 inline-flex items-center justify-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? 'Menyinkronkan...' : 'Sinkronkan Katalog Resmi'}
          </button>
        </div>
      )}

      {/* Sub-tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#EAE0CF] rounded-xl">
          <button
            type="button"
            onClick={() => setSubTab('produk')}
            className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold ${
              subTab === 'produk' ? 'bg-[#234232] text-[#F6F1E7]' : 'text-[#3A332D]'
            }`}
          >
            Daftar Menu ({menuItems.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('kategori')}
            className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold ${
              subTab === 'kategori' ? 'bg-[#234232] text-[#F6F1E7]' : 'text-[#3A332D]'
            }`}
          >
            Kategori ({categories.length})
          </button>
        </div>

        {subTab === 'produk' ? (
          <button
            type="button"
            onClick={openNewItem}
            className="min-h-[42px] px-4 rounded-xl bg-[#234232] text-[#F6F1E7] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#183024]"
          >
            <Plus className="w-4 h-4" />
            Tambah Menu
          </button>
        ) : (
          <button
            type="button"
            onClick={() =>
              setEditingCat({
                name: '',
                slug: '',
                group: 'minuman',
                description: '',
                sortOrder: categories.length + 1,
                isActive: true,
              })
            }
            className="min-h-[42px] px-4 rounded-xl bg-[#234232] text-[#F6F1E7] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#183024]"
          >
            <Plus className="w-4 h-4" />
            Tambah Kategori
          </button>
        )}
      </div>

      {subTab === 'produk' ? (
        <>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#6B6157] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari menu..."
                className="w-full min-h-[42px] pl-10 pr-4 rounded-xl bg-[#FAF7F1] border border-[#DDD4C4] text-sm focus:outline-none focus:border-[#234232]"
              />
            </div>
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="min-h-[42px] px-3.5 rounded-xl bg-[#FAF7F1] border border-[#DDD4C4] text-sm focus:outline-none focus:border-[#234232]"
            >
              <option value="semua">Semua Kategori</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="bg-[#FAF7F1] border border-[#DDD4C4] rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="border-b border-[#DDD4C4] bg-[#EAE0CF]/50 text-xs text-[#6B6157]">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Menu</th>
                    <th className="py-3 px-4 font-semibold">Kategori</th>
                    <th className="py-3 px-4 font-semibold text-right">Harga</th>
                    <th className="py-3 px-4 font-semibold text-center">Ketersediaan</th>
                    <th className="py-3 px-4 font-semibold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE0CF]">
                  {filteredItems.map((item) => (
                    <tr key={item.id} className="hover:bg-[#F6F1E7]/80">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3 min-w-[200px]">
                          {item.imageUrl ? (
                            <img
                              src={item.imageUrl}
                              alt={item.name}
                              className="w-10 h-10 rounded-lg object-cover border border-[#EAE0CF] bg-white shrink-0"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-lg bg-[#EAE0CF]/70 flex items-center justify-center shrink-0">
                              <img src="/assets/cropped/emblem-forest.png" alt="" className="w-5 h-5 opacity-60" />
                            </div>
                          )}
                          <div>
                            <p className="font-medium text-[#1F1B18] leading-snug">{item.name}</p>
                            {item.subGroup && <p className="text-[11px] text-[#6B6157]">{item.subGroup}</p>}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-[#4B433B] whitespace-nowrap">{item.categoryName}</td>
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-[#234232] text-right whitespace-nowrap tabular-nums">
                        {formatShortPrice(item.price, item.priceMax)}
                      </td>
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleToggleStock(item)}
                          className={`min-h-[32px] px-3 rounded-lg text-xs font-medium border ${
                            item.available
                              ? 'bg-[#E2ECE6] text-[#234232] border-[#BED3C6]'
                              : 'bg-[#F4DFDC] text-[#7D2B22] border-[#E4BDB7]'
                          }`}
                        >
                          {item.available ? 'Tersedia' : 'Habis'}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setEditingItem({ ...item })}
                            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#3A332D] hover:bg-[#EAE0CF]"
                            aria-label={`Edit ${item.name}`}
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteItem(item)}
                            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#7D2B22] hover:bg-[#F4DFDC]"
                            aria-label={`Hapus ${item.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="bg-[#FAF7F1] border border-[#DDD4C4] rounded-2xl p-4 flex flex-col justify-between gap-3"
            >
              <div>
                <p className="text-xs text-[#6B6157] capitalize">
                  {cat.group} · Urutan {cat.sortOrder}
                </p>
                <h3 className="font-display text-lg font-medium text-[#1F1B18] mt-0.5">{cat.name}</h3>
                {cat.description && <p className="text-xs text-[#6B6157] mt-1">{cat.description}</p>}
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-[#EAE0CF]">
                <span className="text-xs font-medium text-[#234232]">
                  {cat.isActive ? 'Aktif' : 'Nonaktif'}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setEditingCat({ ...cat })}
                    className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[#EAE0CF]"
                    aria-label="Edit kategori"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await deleteCategory(cat.id);
                        showToast(`Kategori "${cat.name}" dihapus.`);
                      } catch {
                        showToast('Gagal menghapus kategori.', 'error');
                      }
                    }}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-[#7D2B22] hover:bg-[#F4DFDC]"
                    aria-label="Hapus kategori"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Edit/Create Menu Item */}
      {editingItem && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm p-4 flex items-center justify-center">
          <form
            onSubmit={handleSaveItem}
            className="bg-[#FAF7F1] border border-[#DDD4C4] rounded-2xl w-full max-w-lg max-h-[92vh] overflow-y-auto p-5 sm:p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#EAE0CF]">
              <h3 className="font-display text-xl font-medium">
                {editingItem.id ? 'Edit Menu' : 'Tambah Menu Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-[#EAE0CF]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#3A332D] mb-1">Nama Menu</label>
                <input
                  type="text"
                  required
                  value={editingItem.name || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, name: e.target.value })}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F1E7] border border-[#DDD4C4] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3A332D] mb-1">Kategori</label>
                <select
                  value={editingItem.categoryId || ''}
                  onChange={(e) => {
                    const c = categories.find((x) => x.id === e.target.value);
                    setEditingItem({
                      ...editingItem,
                      categoryId: e.target.value,
                      categoryName: c?.name || '',
                      group: c?.group || 'minuman',
                    });
                  }}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F1E7] border border-[#DDD4C4] text-sm"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3A332D] mb-1">Sub-grup (Opsional)</label>
                <input
                  type="text"
                  value={editingItem.subGroup || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, subGroup: e.target.value })}
                  placeholder="Contoh: Espresso Base"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F1E7] border border-[#DDD4C4] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3A332D] mb-1">Harga (Rp)</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={editingItem.price ?? 0}
                  onChange={(e) => setEditingItem({ ...editingItem, price: Number(e.target.value) })}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F1E7] border border-[#DDD4C4] font-mono text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3A332D] mb-1">Harga Maks (Opsional)</label>
                <input
                  type="number"
                  min={0}
                  value={editingItem.priceMax ?? ''}
                  onChange={(e) =>
                    setEditingItem({
                      ...editingItem,
                      priceMax: e.target.value ? Number(e.target.value) : undefined,
                    })
                  }
                  placeholder="Untuk rentang harga"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F1E7] border border-[#DDD4C4] font-mono text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3A332D] mb-1">Deskripsi</label>
              <textarea
                rows={2}
                value={editingItem.description || ''}
                onChange={(e) => setEditingItem({ ...editingItem, description: e.target.value })}
                className="w-full p-3 rounded-xl bg-[#F6F1E7] border border-[#DDD4C4] text-sm"
              />
            </div>

            {/* Photo Upload */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[#3A332D]">Foto Menu</label>
              <div className="flex items-center gap-3">
                {editingItem.imageUrl ? (
                  <img
                    src={editingItem.imageUrl}
                    alt="Pratinjau"
                    className="w-16 h-16 rounded-xl object-cover border border-[#DDD4C4] bg-white shrink-0"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-xl bg-[#EAE0CF] flex items-center justify-center shrink-0 text-[10px] text-[#6B6157]">
                    No Foto
                  </div>
                )}
                <div className="flex-1 space-y-2">
                  <label className="inline-flex items-center gap-2 min-h-[38px] px-3.5 rounded-lg border border-[#234232] text-[#234232] text-xs font-semibold cursor-pointer hover:bg-[#E2ECE6]">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingPhoto ? 'Memproses...' : 'Upload Foto dari Perangkat'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => void handlePhotoUpload(e.target.files?.[0] || null)}
                    />
                  </label>
                  <input
                    type="text"
                    value={editingItem.imageUrl?.startsWith('data:') ? '' : editingItem.imageUrl || ''}
                    onChange={(e) => setEditingItem({ ...editingItem, imageUrl: e.target.value })}
                    placeholder="Atau tempel URL foto..."
                    className="w-full min-h-[36px] px-3 rounded-lg bg-[#F6F1E7] border border-[#DDD4C4] text-xs"
                  />
                </div>
              </div>
            </div>

            {/* Toggles */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <label className="flex items-center gap-2 p-2.5 rounded-lg bg-[#F6F1E7] border border-[#DDD4C4] cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingItem.available !== false}
                  onChange={(e) => setEditingItem({ ...editingItem, available: e.target.checked })}
                />
                <span>Tersedia</span>
              </label>
              <label className="flex items-center gap-2 p-2.5 rounded-lg bg-[#F6F1E7] border border-[#DDD4C4] cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editingItem.isFeatured)}
                  onChange={(e) => setEditingItem({ ...editingItem, isFeatured: e.target.checked })}
                />
                <span>Tampilkan di Beranda</span>
              </label>
              <label className="flex items-center gap-2 p-2.5 rounded-lg bg-[#F6F1E7] border border-[#DDD4C4] cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editingItem.isSpicy)}
                  onChange={(e) => setEditingItem({ ...editingItem, isSpicy: e.target.checked })}
                />
                <span>Menu Pedas</span>
              </label>
              <label className="flex items-center gap-2 p-2.5 rounded-lg bg-[#F6F1E7] border border-[#DDD4C4] cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editingItem.milkAddonSelectable)}
                  onChange={(e) => setEditingItem({ ...editingItem, milkAddonSelectable: e.target.checked })}
                />
                <span>Opsi Milk Additional</span>
              </label>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="flex-1 min-h-[44px] rounded-xl border border-[#DDD4C4] text-sm font-medium"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingItem}
                className="flex-1 min-h-[44px] rounded-xl bg-[#234232] text-[#F6F1E7] text-sm font-semibold hover:bg-[#183024]"
              >
                {savingItem ? 'Menyimpan...' : 'Simpan Menu'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Edit/Create Category */}
      {editingCat && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm p-4 flex items-center justify-center">
          <form
            onSubmit={handleSaveCategory}
            className="bg-[#FAF7F1] border border-[#DDD4C4] rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#EAE0CF]">
              <h3 className="font-display text-xl font-medium">
                {editingCat.id ? 'Edit Kategori' : 'Tambah Kategori'}
              </h3>
              <button type="button" onClick={() => setEditingCat(null)} className="p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3A332D] mb-1">Nama Kategori</label>
              <input
                type="text"
                required
                value={editingCat.name || ''}
                onChange={(e) => setEditingCat({ ...editingCat, name: e.target.value })}
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F1E7] border border-[#DDD4C4] text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#3A332D] mb-1">Grup</label>
                <select
                  value={editingCat.group || 'minuman'}
                  onChange={(e) => setEditingCat({ ...editingCat, group: e.target.value as MenuGroup })}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F1E7] border border-[#DDD4C4] text-sm"
                >
                  <option value="minuman">Minuman</option>
                  <option value="makanan">Makanan</option>
                  <option value="snack">Snack</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3A332D] mb-1">Urutan</label>
                <input
                  type="number"
                  min={0}
                  value={editingCat.sortOrder ?? 1}
                  onChange={(e) => setEditingCat({ ...editingCat, sortOrder: Number(e.target.value) })}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F1E7] border border-[#DDD4C4] font-mono text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3A332D] mb-1">Deskripsi</label>
              <textarea
                rows={2}
                value={editingCat.description || ''}
                onChange={(e) => setEditingCat({ ...editingCat, description: e.target.value })}
                className="w-full p-3 rounded-xl bg-[#F6F1E7] border border-[#DDD4C4] text-sm"
              />
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditingCat(null)}
                className="flex-1 min-h-[42px] rounded-xl border border-[#DDD4C4] text-sm font-medium"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingCat}
                className="flex-1 min-h-[42px] rounded-xl bg-[#234232] text-[#F6F1E7] text-sm font-semibold"
              >
                {savingCat ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
