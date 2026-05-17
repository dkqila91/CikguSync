import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  signOut,
  GoogleAuthProvider,
  signInWithPopup,
  updateProfile
} from 'firebase/auth';
import { auth } from '../lib/firebase';
import { motion } from 'motion/react';
import { LogIn, UserPlus, LogOut, Loader2, ShieldCheck, Sparkles, Chrome, Zap } from 'lucide-react';

const authSchema = z.object({
  username: z.string().min(3, 'Username mestilah sekurang-kurangnya 3 aksara').regex(/^[a-zA-Z0-9_ ]+$/, 'Hanya huruf, nombor, underscore dan jarak sahaja dibenarkan'),
  password: z.string().min(6, 'Kata laluan mestilah sekurang-kurangnya 6 aksara'),
});

type AuthFormData = z.infer<typeof authSchema>;

export default function Auth({ user }: { user: any }) {
  const [isLogin, setIsLogin] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<AuthFormData>({
    resolver: zodResolver(authSchema),
  });

    const handleGoogleLogin = async () => {
    setLoading(true);
    setError(null);
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (err: any) {
      if (err.code === 'auth/popup-blocked') {
        setError('Popup disekat. Sila benarkan popup untuk log masuk Google.');
      } else {
        setError('Gagal log masuk dengan Google: ' + err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = async (data: AuthFormData) => {
    setLoading(true);
    setError(null);
    // Map username to a fake email format for Firebase (replace spaces with dots for email compliance)
    const safeUsername = data.username.toLowerCase().replace(/\s+/g, '.');
    const email = `${safeUsername}@cikgusync.local`;
    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, data.password);
      } else {
        const userCredential = await createUserWithEmailAndPassword(auth, email, data.password);
        // Set the original username as display name
        if (userCredential.user) {
          await updateProfile(userCredential.user, {
            displayName: data.username
          });
        }
      }
    } catch (err: any) {
      if (err.code === 'auth/operation-not-allowed') {
        setError(
          <div className="space-y-2">
            <p>Pendaftaran Username belum diaktifkan oleh Admin Projek.</p>
            <p className="font-bold text-blue-600">Sila gunakan "Log Masuk dengan Google" di bawah.</p>
          </div> as any
        );
      } else if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        setError('Username atau Kata Laluan salah.');
      } else if (err.code === 'auth/network-request-failed') {
        setError(
          <div className="space-y-2">
            <p className="font-bold">Sambungan Gagal (Network Error).</p>
            <p>Ini biasanya disebabkan oleh:</p>
            <ul className="list-disc ml-4 text-[10px] space-y-1">
              <li>AdBlocker/VPN menghalang sambungan Firebase.</li>
              <li>Mod "Incognito/Private" menyekat cookies pihak ketiga.</li>
              <li>Sila cuba refresh page atau gunakan browser lain (Chrome/Edge).</li>
            </ul>
          </div> as any
        );
      } else if (err.code === 'auth/email-already-in-use') {
        setError('Username ini telah diambil. Sila pilih yang lain.');
      } else {
        setError(err.message || 'Ralat berlaku. Sila cuba lagi.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => signOut(auth);

  if (user) {
    return (
      <div className="flex items-center gap-4 bg-slate-800 p-1.5 rounded-2xl border border-slate-700 shadow-xl">
        <div className="flex items-center gap-2 px-3 py-1.5 bg-blue-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest">
          <ShieldCheck size={12} />
          {user.displayName || user.email?.split('@')[0].replace(/\./g, ' ')}
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 pr-4 pl-2 py-1.5 text-slate-400 hover:text-white transition-colors text-[10px] font-black uppercase tracking-widest cursor-pointer"
        >
          <LogOut size={12} />
          Log Keluar
        </button>
      </div>
    );
  }

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="max-w-md w-full mx-auto p-10 bg-white rounded-[2rem] shadow-2xl border border-slate-200"
    >
      <div className="text-center mb-10">
        <div className="inline-flex items-center justify-center w-24 h-24 bg-linear-to-br from-blue-500 via-blue-600 to-indigo-700 rounded-[2.5rem] mb-8 shadow-2xl shadow-blue-200 text-white border-2 border-white/20 transform hover:rotate-6 transition-transform">
          <Zap size={48} fill="white" className="drop-shadow-[0_0_15px_rgba(255,255,255,0.8)]" />
        </div>
        <h2 className="text-5xl font-black text-slate-900 tracking-tight italic">Cikgu<span className="text-blue-600">Sync</span></h2>
        <p className="text-slate-500 mt-4 font-bold text-lg">Log Digital Kursus & Pencapaian</p>
      </div>

      <button
        onClick={handleGoogleLogin}
        type="button"
        disabled={loading}
        className="w-full py-4.5 bg-white border-2 border-slate-900 text-slate-900 rounded-2xl font-black text-sm uppercase tracking-[0.1em] flex items-center justify-center gap-3 hover:bg-slate-900 hover:text-white transition-all active:scale-[0.98] disabled:opacity-50 mb-8"
      >
        <Chrome size={20} className="text-blue-500 group-hover:text-white" />
        Log Masuk Google
      </button>

      <div className="relative mb-8">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-slate-100"></div>
        </div>
        <div className="relative flex justify-center text-[10px] font-black uppercase tracking-widest">
          <span className="bg-white px-4 text-slate-300 italic font-medium">Bagi Pengguna Berdaftar Sahaja</span>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="space-y-2">
          <label className="form-label">ID Pengguna (Username)</label>
          <input
            {...register('username')}
            type="text"
            placeholder="Username anda"
            className="form-input py-3.5 bg-slate-50/50"
          />
          {errors.username && <p className="text-red-500 text-[10px] mt-1.5 ml-1 font-black uppercase tracking-wider">{errors.username.message}</p>}
        </div>

        <div className="space-y-2">
          <label className="form-label">Kata Laluan</label>
          <input
            {...register('password')}
            type="password"
            placeholder="••••••••"
            className="form-input py-3.5 bg-slate-50/50"
          />
          {errors.password && <p className="text-red-500 text-[10px] mt-1.5 ml-1 font-black uppercase tracking-wider">{errors.password.message}</p>}
        </div>

        {error && (
          <div className="p-4 bg-red-50 border border-red-100 rounded-2xl text-red-600 text-xs font-bold leading-relaxed">
            {error}
          </div>
        )}

        <div className="flex p-1 bg-slate-100 rounded-2xl border border-slate-200/50">
          <button
            type="button"
            onClick={() => setIsLogin(true)}
            className={`flex-1 py-3 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all ${isLogin ? 'bg-white text-blue-600 shadow-sm border border-slate-200/50' : 'text-slate-400 hover:text-slate-600'}`}
          >
            Akaun Sedia Ada
          </button>
          <button
            type="button"
            onClick={() => setIsLogin(false)}
            className={`flex-1 py-3 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all ${!isLogin ? 'bg-white text-blue-600 shadow-sm border border-slate-200/50' : 'text-slate-400 hover:text-slate-600'}`}
          >
            Daftar Baru
          </button>
        </div>

        <button
          disabled={loading}
          type="submit"
          className="w-full py-4.5 bg-slate-900 text-white rounded-2xl font-black text-sm uppercase tracking-[0.2em] flex items-center justify-center gap-3 hover:bg-slate-800 transition-all active:scale-[0.98] disabled:opacity-50"
        >
          {loading ? (
            <Loader2 className="animate-spin" size={20} />
          ) : (
            <>
              {isLogin ? <LogIn size={18} /> : <UserPlus size={18} />}
              {isLogin ? 'Log Masuk' : 'Daftar Akaun'}
            </>
          )}
        </button>
      </form>
    </motion.div>
  );
}
