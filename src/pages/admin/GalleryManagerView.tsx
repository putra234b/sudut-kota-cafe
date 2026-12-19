import { Plus, Trash2, Upload, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useCafe } from '../../context/CafeContext';
import { compressImageFile, slugifyId } from '../../lib/format';
import { deleteGalleryPhoto, saveGalleryPhoto } from '../../services/cafeStore';
import type { GalleryPhoto } from '../../types/cafe';

export function GalleryManagerView() {
  const { gallery, showToast } = useCafe();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [category, setCategory] = useState<GalleryPhoto['category']>('suasana');
  const [imageUrl, setImageUrl] = useState('');
  const [saving, setSaving] = useState(false);

  const handleUpload = async (file: File | null) => {
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 900, 0.78);
      setImageUrl(dataUrl);
      showToast('Foto siap disimpan ke galeri.');
    } catch {
      showToast('Gagal memproses file foto.', 'error');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !imageUrl.trim()) {
      showToast('Judul dan foto wajib diisi.', 'error');
      return;
    }
    setSaving(true);
    try {
      await saveGalleryPhoto({
        id: `gal-${slugifyId(title)}-${Date.now().toString(36).slice(-4)}`,
        title: title.trim(),
        caption: caption.trim(),
        category,
        imageUrl: imageUrl.trim(),
        sortOrder: gallery.length + 1,
      });
      setTitle('');
      setCaption('');
      setImageUrl('');
      setOpen(false);
      showToast('Foto berhasil ditambahkan ke galeri.');
    } catch {
      showToast('Gagal menyimpan foto galeri.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-[#6B6157]">{gallery.length} foto tersimpan</p>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="min-h-[42px] px-4 rounded-xl bg-[#234232] text-[#F6F1E7] text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          Tambah Foto
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {gallery.map((photo) => (
          <div
            key={photo.id}
            className="bg-[#FAF7F1] border border-[#DDD4C4] rounded-2xl overflow-hidden flex flex-col"
          >
            <div className="aspect-[4/3] bg-[#EAE0CF] overflow-hidden">
              <img
                src={photo.imageUrl}
                alt={photo.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-4 flex-1 flex flex-col justify-between gap-3">
              <div>
                <p className="text-[11px] text-[#6B6157] capitalize">{photo.category}</p>
                <h3 className="font-display text-base font-medium text-[#1F1B18] mt-0.5">
                  {photo.title}
                </h3>
                {photo.caption && (
                  <p className="text-xs text-[#6B6157] mt-1 line-clamp-2">{photo.caption}</p>
                )}
              </div>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await deleteGalleryPhoto(photo.id);
                    showToast('Foto dihapus dari galeri.');
                  } catch {
                    showToast('Gagal menghapus foto.', 'error');
                  }
                }}
                className="self-end min-h-[34px] px-3 rounded-lg text-xs font-medium text-[#7D2B22] hover:bg-[#F4DFDC] inline-flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Hapus
              </button>
            </div>
          </div>
        ))}
      </div>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm p-4 flex items-center justify-center">
          <form
            onSubmit={handleSubmit}
            className="bg-[#FAF7F1] border border-[#DDD4C4] rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#EAE0CF]">
              <h3 className="font-display text-xl font-medium">Tambah Foto Galeri</h3>
              <button type="button" onClick={() => setOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3A332D] mb-1">Judul Foto</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F1E7] border border-[#DDD4C4] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3A332D] mb-1">Kategori</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as GalleryPhoto['category'])}
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F1E7] border border-[#DDD4C4] text-sm"
              >
                <option value="ruang">Ruang</option>
                <option value="suasana">Suasana</option>
                <option value="menu">Sajian</option>
                <option value="poster">Poster Menu</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3A332D] mb-1">Keterangan (Opsional)</label>
              <textarea
                rows={2}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                className="w-full p-3 rounded-xl bg-[#F6F1E7] border border-[#DDD4C4] text-sm"
              />
            </div>

            <div className="space-y-2">
              <label className="inline-flex items-center gap-2 min-h-[40px] px-4 rounded-xl border border-[#234232] text-[#234232] text-xs font-semibold cursor-pointer hover:bg-[#E2ECE6]">
                <Upload className="w-4 h-4" />
                <span>Upload Foto</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => void handleUpload(e.target.files?.[0] || null)}
                />
              </label>
              <input
                type="text"
                value={imageUrl.startsWith('data:') ? '' : imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="Atau tempel URL foto..."
                className="w-full min-h-[38px] px-3 rounded-xl bg-[#F6F1E7] border border-[#DDD4C4] text-xs"
              />
              {imageUrl && (
                <img src={imageUrl} alt="Pratinjau" className="w-full h-36 object-cover rounded-xl border border-[#DDD4C4]" />
              )}
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex-1 min-h-[42px] rounded-xl border border-[#DDD4C4] text-sm font-medium"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 min-h-[42px] rounded-xl bg-[#234232] text-[#F6F1E7] text-sm font-semibold"
              >
                {saving ? 'Menyimpan...' : 'Simpan Foto'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
