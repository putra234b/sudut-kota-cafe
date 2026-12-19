import { signInWithEmailAndPassword, signInWithPopup } from 'firebase/auth';
import { ArrowLeft, Check, Copy, Lock, ShieldCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useCafe } from '../../context/CafeContext';
import { auth, googleProvider, OWNER_EMAIL } from '../../lib/firebase';

export function AdminLoginPage({ onNavigate }: { onNavigate: (route: string) => void }) {
  const { user, isStaff, logout, showToast } = useCafe();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const handleGoogleLogin = async () => {
    setError('');
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Berhasil masuk ke akun admin');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed-by-user')) {
        setError('Login Google dibatalkan.');
      } else {
        setError('Gagal masuk dengan Google. Pastikan pop-up diizinkan lalu coba lagi.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleEmailLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Masukkan email dan password admin.');
      return;
    }
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      showToast('Berhasil masuk');
    } catch (err: unknown) {
      const code = typeof err === 'object' && err !== null && 'code' in err ? String((err as { code: string }).code) : '';
      if (code === 'auth/operation-not-allowed') {
        setError(
          'Login Email/Password belum diaktifkan di Firebase Console. Gunakan tombol "Masuk dengan Google" atau aktifkan provider Email/Password di Firebase Console → Authentication → Sign-in method.'
        );
      } else if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
        setError('Email atau password tidak sesuai.');
      } else {
        setError('Gagal masuk. Silakan coba lagi atau gunakan login Google.');
      }
    } finally {
      setLoading(false);
    }
  };

  const copyUid = async () => {
    if (!user) return;
    try {
      await navigator.clipboard.writeText(user.uid);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  // Signed in, but not yet whitelisted as staff/owner
  if (user && !isStaff) {
    return (
      <div className="min-h-screen bg-[#F6F1E7] flex items-center justify-center p-5">
        <div className="max-w-md w-full bg-[#FAF7F1] border border-[#DDD4C4] rounded-2xl p-7 text-center space-y-5">
          <img
            src="/assets/cropped/logo-forest.png"
            alt="Sudut Kota Coffee & Space"
            className="h-16 mx-auto object-contain"
          />
          <div>
            <h1 className="font-display text-2xl font-medium text-[#1F1B18]">
              Menunggu Persetujuan Akses
            </h1>
            <p className="text-sm text-[#6B6157] mt-2 leading-relaxed">
              Akun <strong className="text-[#1F1B18]">{user.email}</strong> belum terdaftar sebagai admin atau kasir Sudut Kota.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#F6F1E7] border border-[#DDD4C4] text-left space-y-2">
            <p className="text-xs font-medium text-[#6B6157]">UID Akun Anda</p>
            <div className="flex items-center gap-2">
              <code className="flex-1 text-xs font-mono text-[#1F1B18] break-all">{user.uid}</code>
              <button
                type="button"
                onClick={copyUid}
                className="min-h-[38px] px-3 rounded-lg bg-[#234232] text-[#F6F1E7] text-xs font-medium inline-flex items-center gap-1 shrink-0"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Disalin' : 'Salin'}
              </button>
            </div>
            <p className="text-[11px] text-[#6B6157]">
              Minta pemilik ({OWNER_EMAIL}) menambahkan UID ini melalui menu Pengaturan → Akses Staf.
            </p>
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => logout()}
              className="flex-1 min-h-[44px] rounded-xl border border-[#DDD4C4] text-sm font-medium text-[#1F1B18] hover:bg-[#EAE0CF]"
            >
              Keluar Akun
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="flex-1 min-h-[44px] rounded-xl bg-[#234232] text-[#F6F1E7] text-sm font-medium hover:bg-[#183024]"
            >
              Ke Beranda
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F1E7] flex flex-col justify-center items-center p-5">
      <div className="w-full max-w-md space-y-6">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#4B433B] hover:text-[#1F1B18]"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Website
        </button>

        <div className="bg-[#FAF7F1] border border-[#DDD4C4] rounded-2xl p-6 sm:p-8 space-y-6 shadow-sm">
          <div className="text-center space-y-2">
            <img
              src="/assets/cropped/logo-forest.png"
              alt="Sudut Kota Coffee & Space"
              className="h-16 mx-auto object-contain mb-3"
            />
            <h1 className="font-display text-2xl sm:text-3xl font-medium text-[#1F1B18]">
              Login Admin &amp; Kasir
            </h1>
            <p className="text-sm text-[#6B6157]">
              Masuk untuk mengelola pesanan, kasir POS, menu, dan laporan Sudut Kota.
            </p>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={handleGoogleLogin}
            className="w-full min-h-[48px] px-4 rounded-xl bg-[#234232] text-[#F6F1E7] text-sm font-semibold hover:bg-[#183024] disabled:opacity-60 transition-colors flex items-center justify-center gap-2.5"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Masuk dengan Google</span>
          </button>

          <div className="relative flex items-center">
            <div className="flex-1 border-t border-[#DDD4C4]" />
            <span className="px-3 text-xs text-[#6B6157]">atau email &amp; password</span>
            <div className="flex-1 border-t border-[#DDD4C4]" />
          </div>

          <form onSubmit={handleEmailLogin} className="space-y-4">
            <div>
              <label htmlFor="admin-email" className="block text-xs font-semibold text-[#3A332D] mb-1.5">
                Email Admin
              </label>
              <input
                id="admin-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@sudutkota.id"
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#F6F1E7] border border-[#DDD4C4] text-sm text-[#1F1B18] focus:outline-none focus:border-[#234232]"
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-xs font-semibold text-[#3A332D] mb-1.5">
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan password"
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#F6F1E7] border border-[#DDD4C4] text-sm text-[#1F1B18] focus:outline-none focus:border-[#234232]"
              />
            </div>

            {error && (
              <p className="text-xs text-[#7D2B22] bg-[#F4DFDC] border border-[#E4BDB7] rounded-xl px-3.5 py-3 leading-relaxed">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[46px] px-4 rounded-xl border border-[#234232] text-[#234232] text-sm font-semibold hover:bg-[#E2ECE6] disabled:opacity-60 transition-colors flex items-center justify-center gap-2"
            >
              <Lock className="w-4 h-4" />
              <span>{loading ? 'Memverifikasi...' : 'Masuk dengan Password'}</span>
            </button>
          </form>

          <p className="text-[11px] text-center text-[#6B6157] leading-relaxed">
            Halaman pelanggan tidak memerlukan login. Akun pemilik terdaftar: {OWNER_EMAIL}.
          </p>
        </div>
      </div>
    </div>
  );
}
