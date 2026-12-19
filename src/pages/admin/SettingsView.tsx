import { EmailAuthProvider, reauthenticateWithCredential, updatePassword } from 'firebase/auth';
import { KeyRound, Lock, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useCafe } from '../../context/CafeContext';
import { auth, OWNER_EMAIL } from '../../lib/firebase';
import {
  deleteAdminMember,
  hasPosLockPasscode,
  saveAdminMember,
  saveCafeSettings,
  setPosLockPasscode,
  subscribeAdminMembers,
} from '../../services/cafeStore';
import type { AdminMember, CafeSettings } from '../../types/cafe';

export function SettingsView({ onLockNow }: { onLockNow: () => void }) {
  const { settings, user, isOwner, isAdmin, showToast } = useCafe();
  const [form, setForm] = useState<CafeSettings>(settings);
  const [savingCafe, setSavingCafe] = useState(false);

  // Firebase Auth password update
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [savingPw, setSavingPw] = useState(false);

  // POS Quick Lock passcode
  const [lockExists, setLockExists] = useState(false);
  const [lockPass, setLockPass] = useState('');
  const [lockConfirm, setLockConfirm] = useState('');
  const [savingLock, setSavingLock] = useState(false);

  // Staff / Admin RBAC
  const [members, setMembers] = useState<AdminMember[]>([]);
  const [newUid, setNewUid] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState<'admin' | 'kasir'>('kasir');

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  useEffect(() => {
    if (!isAdmin) return;
    void hasPosLockPasscode().then(setLockExists);
    const unsub = subscribeAdminMembers(setMembers);
    return unsub;
  }, [isAdmin]);

  const handleSaveCafe = async (e: FormEvent) => {
    e.preventDefault();
    setSavingCafe(true);
    try {
      await saveCafeSettings(form);
      showToast('Informasi cafe berhasil disimpan.');
    } catch {
      showToast('Gagal menyimpan pengaturan cafe.', 'error');
    } finally {
      setSavingCafe(false);
    }
  };

  const handleChangeAuthPassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !user.email) return;
    if (newPw.length < 6) {
      showToast('Password baru minimal 6 karakter.', 'error');
      return;
    }
    if (newPw !== confirmPw) {
      showToast('Konfirmasi password baru tidak cocok.', 'error');
      return;
    }
    setSavingPw(true);
    try {
      const cred = EmailAuthProvider.credential(user.email, currentPw);
      await reauthenticateWithCredential(user, cred);
      await updatePassword(user, newPw);
      setCurrentPw('');
      setNewPw('');
      setConfirmPw('');
      showToast('Password akun admin berhasil diperbarui.');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('wrong-password') || msg.includes('invalid-credential')) {
        showToast('Password saat ini tidak sesuai.', 'error');
      } else {
        showToast('Fitur ganti password ini khusus akun login Email/Password. Untuk akun Google, gunakan Password Kunci Kasir/Dashboard di bawah.', 'error');
      }
    } finally {
      setSavingPw(false);
    }
  };

  const handleSaveLockPass = async (e: FormEvent) => {
    e.preventDefault();
    if (lockPass.length < 4) {
      showToast('Password kunci kasir/dashboard minimal 4 karakter.', 'error');
      return;
    }
    if (lockPass !== lockConfirm) {
      showToast('Konfirmasi password kunci tidak cocok.', 'error');
      return;
    }
    setSavingLock(true);
    try {
      await setPosLockPasscode(lockPass);
      setLockExists(true);
      setLockPass('');
      setLockConfirm('');
      showToast('Password kunci kasir/dashboard berhasil disimpan.');
    } catch {
      showToast('Gagal menyimpan password kunci.', 'error');
    } finally {
      setSavingLock(false);
    }
  };

  const handleAddMember = async (e: FormEvent) => {
    e.preventDefault();
    if (!newUid.trim() || !newEmail.trim() || !newName.trim()) {
      showToast('Lengkapi UID, email, dan nama staf.', 'error');
      return;
    }
    try {
      await saveAdminMember({
        uid: newUid.trim(),
        email: newEmail.trim(),
        displayName: newName.trim(),
        role: newRole,
        active: true,
      });
      setNewUid('');
      setNewEmail('');
      setNewName('');
      showToast('Akses staf berhasil ditambahkan.');
    } catch {
      showToast('Gagal menambahkan staf. Hanya pemilik yang dapat mengelola akses.', 'error');
    }
  };

  const isPasswordAccount = auth.currentUser?.providerData.some((p) => p.providerId === 'password');

  return (
    <div className="space-y-8 max-w-4xl">
      {/* 1. Cafe Information */}
      <form
        onSubmit={handleSaveCafe}
        className="bg-[#FAF7F1] border border-[#DDD4C4] rounded-2xl p-5 sm:p-6 space-y-5"
      >
        <div className="pb-3 border-b border-[#EAE0CF]">
          <h2 className="font-display text-xl font-medium text-[#1F1B18]">Informasi Cafe</h2>
          <p className="text-xs text-[#6B6157] mt-0.5">
            Data ini langsung tampil pada Beranda, Halaman Tentang, Footer, dan Struk Kasir.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#3A332D] mb-1">Nama Cafe</label>
            <input
              type="text"
              required
              value={form.cafeName}
              onChange={(e) => setForm({ ...form, cafeName: e.target.value })}
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F6F1E7] border border-[#DDD4C4] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#3A332D] mb-1">Jumlah Meja</label>
            <input
              type="number"
              min={1}
              max={500}
              value={form.tableCount}
              onChange={(e) => setForm({ ...form, tableCount: Number(e.target.value) })}
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F6F1E7] border border-[#DDD4C4] font-mono text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#3A332D] mb-1">Tagline Singkat</label>
            <input
              type="text"
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F6F1E7] border border-[#DDD4C4] text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#3A332D] mb-1">Judul Tentang Kami</label>
            <input
              type="text"
              value={form.aboutTitle}
              onChange={(e) => setForm({ ...form, aboutTitle: e.target.value })}
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F6F1E7] border border-[#DDD4C4] text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#3A332D] mb-1">Cerita Cafe</label>
            <textarea
              rows={3}
              value={form.aboutStory}
              onChange={(e) => setForm({ ...form, aboutStory: e.target.value })}
              className="w-full p-3.5 rounded-xl bg-[#F6F1E7] border border-[#DDD4C4] text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#3A332D] mb-1">Alamat Lengkap</label>
            <textarea
              rows={2}
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full p-3.5 rounded-xl bg-[#F6F1E7] border border-[#DDD4C4] text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#3A332D] mb-1">Jam Operasional</label>
            <textarea
              rows={2}
              value={form.openingHoursText}
              onChange={(e) => setForm({ ...form, openingHoursText: e.target.value })}
              className="w-full p-3.5 rounded-xl bg-[#F6F1E7] border border-[#DDD4C4] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#3A332D] mb-1">Nomor Telepon</label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F6F1E7] border border-[#DDD4C4] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#3A332D] mb-1">WhatsApp</label>
            <input
              type="text"
              value={form.whatsapp}
              onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
              placeholder="628xxxxxxxxxx"
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F6F1E7] border border-[#DDD4C4] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#3A332D] mb-1">Instagram</label>
            <input
              type="text"
              value={form.instagram}
              onChange={(e) => setForm({ ...form, instagram: e.target.value })}
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F6F1E7] border border-[#DDD4C4] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#3A332D] mb-1">Link Google Maps</label>
            <input
              type="url"
              value={form.mapsUrl}
              onChange={(e) => setForm({ ...form, mapsUrl: e.target.value })}
              placeholder="https://maps.google.com/..."
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F6F1E7] border border-[#DDD4C4] text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#3A332D] mb-1">Catatan Layanan</label>
            <input
              type="text"
              value={form.serviceNote}
              onChange={(e) => setForm({ ...form, serviceNote: e.target.value })}
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F6F1E7] border border-[#DDD4C4] text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={savingCafe}
          className="min-h-[46px] px-6 rounded-xl bg-[#234232] text-[#F6F1E7] text-sm font-semibold hover:bg-[#183024]"
        >
          {savingCafe ? 'Menyimpan...' : 'Simpan Informasi Cafe'}
        </button>
      </form>

      {/* 2. Password Kunci Kasir / Dashboard (Works for ALL admin accounts!) */}
      <form
        onSubmit={handleSaveLockPass}
        className="bg-[#FAF7F1] border border-[#DDD4C4] rounded-2xl p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#EAE0CF]">
          <div>
            <h2 className="font-display text-xl font-medium text-[#1F1B18] flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#234232]" />
              Password Kunci Layar Kasir &amp; Dashboard
            </h2>
            <p className="text-xs text-[#6B6157] mt-0.5">
              {lockExists
                ? 'Password kunci aktif (disimpan terenkripsi hash SHA-256 + salt di Firebase).'
                : 'Belum diatur. Atur password agar perangkat kasir bisa dikunci cepat tanpa keluar akun.'}
            </p>
          </div>
          {lockExists && (
            <button
              type="button"
              onClick={onLockNow}
              className="min-h-[38px] px-4 rounded-xl border border-[#4B2E1E] text-[#4B2E1E] text-xs font-semibold hover:bg-[#EAE0CF] shrink-0"
            >
              Kunci Layar Sekarang
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            type="password"
            value={lockPass}
            onChange={(e) => setLockPass(e.target.value)}
            placeholder="Password kunci baru (min. 4 karakter)"
            className="min-h-[42px] px-3.5 rounded-xl bg-[#F6F1E7] border border-[#DDD4C4] text-sm"
          />
          <input
            type="password"
            value={lockConfirm}
            onChange={(e) => setLockConfirm(e.target.value)}
            placeholder="Ulangi password kunci"
            className="min-h-[42px] px-3.5 rounded-xl bg-[#F6F1E7] border border-[#DDD4C4] text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={savingLock}
          className="min-h-[42px] px-5 rounded-xl bg-[#4B2E1E] text-[#F6F1E7] text-xs font-semibold hover:bg-[#3A2316]"
        >
          {savingLock ? 'Menyimpan...' : lockExists ? 'Ganti Password Kunci' : 'Aktifkan Password Kunci'}
        </button>
      </form>

      {/* 3. Firebase Auth Email Password Change */}
      {isPasswordAccount && (
        <form
          onSubmit={handleChangeAuthPassword}
          className="bg-[#FAF7F1] border border-[#DDD4C4] rounded-2xl p-5 sm:p-6 space-y-4"
        >
          <div className="pb-3 border-b border-[#EAE0CF]">
            <h2 className="font-display text-xl font-medium text-[#1F1B18] flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-[#234232]" />
              Ganti Password Akun Login
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="password"
              required
              value={currentPw}
              onChange={(e) => setCurrentPw(e.target.value)}
              placeholder="Password saat ini"
              className="min-h-[42px] px-3.5 rounded-xl bg-[#F6F1E7] border border-[#DDD4C4] text-sm"
            />
            <input
              type="password"
              required
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
              placeholder="Password baru (min. 6)"
              className="min-h-[42px] px-3.5 rounded-xl bg-[#F6F1E7] border border-[#DDD4C4] text-sm"
            />
            <input
              type="password"
              required
              value={confirmPw}
              onChange={(e) => setConfirmPw(e.target.value)}
              placeholder="Konfirmasi password baru"
              className="min-h-[42px] px-3.5 rounded-xl bg-[#F6F1E7] border border-[#DDD4C4] text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={savingPw}
            className="min-h-[42px] px-5 rounded-xl bg-[#234232] text-[#F6F1E7] text-xs font-semibold"
          >
            {savingPw ? 'Memperbarui...' : 'Perbarui Password Akun'}
          </button>
        </form>
      )}

      {/* 4. Manajemen Akun & Akses Staf */}
      {isOwner && (
        <div className="bg-[#FAF7F1] border border-[#DDD4C4] rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="pb-3 border-b border-[#EAE0CF]">
            <h2 className="font-display text-xl font-medium text-[#1F1B18]">Manajemen Akun &amp; Staf</h2>
            <p className="text-xs text-[#6B6157] mt-0.5">
              Pemilik utama: <strong>{OWNER_EMAIL}</strong>. Tambahkan UID akun Google kasir atau admin lain agar dapat mengakses dashboard.
            </p>
          </div>

          <form onSubmit={handleAddMember} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              type="text"
              required
              value={newUid}
              onChange={(e) => setNewUid(e.target.value)}
              placeholder="UID Firebase"
              className="min-h-[42px] px-3 rounded-xl bg-[#F6F1E7] border border-[#DDD4C4] font-mono text-xs"
            />
            <input
              type="email"
              required
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="Email Google staf"
              className="min-h-[42px] px-3 rounded-xl bg-[#F6F1E7] border border-[#DDD4C4] text-xs"
            />
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nama staf"
              className="min-h-[42px] px-3 rounded-xl bg-[#F6F1E7] border border-[#DDD4C4] text-xs"
            />
            <div className="flex gap-2">
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as 'admin' | 'kasir')}
                className="flex-1 min-h-[42px] px-2.5 rounded-xl bg-[#F6F1E7] border border-[#DDD4C4] text-xs"
              >
                <option value="kasir">Kasir</option>
                <option value="admin">Admin</option>
              </select>
              <button
                type="submit"
                className="min-h-[42px] px-3.5 rounded-xl bg-[#234232] text-[#F6F1E7] inline-flex items-center justify-center shrink-0"
                aria-label="Tambah staf"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </form>

          {members.length > 0 && (
            <div className="divide-y divide-[#EAE0CF] border border-[#DDD4C4] rounded-xl bg-[#F6F1E7] overflow-hidden">
              {members.map((m) => (
                <div key={m.uid} className="px-4 py-3 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-[#1F1B18]">{m.displayName} · <span className="capitalize text-[#234232]">{m.role}</span></p>
                    <p className="text-[#6B6157] truncate">{m.email}</p>
                    <p className="font-mono text-[10px] text-[#8E8377] truncate">{m.uid}</p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteAdminMember(m.uid);
                      showToast('Akses staf dicabut.');
                    }}
                    className="w-9 h-9 rounded-lg flex items-center justify-center text-[#7D2B22] hover:bg-[#F4DFDC] shrink-0"
                    aria-label="Hapus akses staf"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
