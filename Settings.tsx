import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { updateProfile, updatePassword, User } from 'firebase/auth';
import { motion } from 'motion/react';
import { User as UserIcon, Lock, Loader2, Save, AlertCircle, CheckCircle2 } from 'lucide-react';

const profileSchema = z.object({
  displayName: z.string().min(3, 'Nama mestilah sekurang-kurangnya 3 aksara').regex(/^[a-zA-Z0-9_ ]+$/, 'Hanya huruf, nombor, underscore dan jarak sahaja dibenarkan'),
});

const passwordSchema = z.object({
  newPassword: z.string().min(6, 'Kata laluan mestilah sekurang-kurangnya 6 aksara'),
  confirmPassword: z.string().min(6, 'Sila sahkan kata laluan'),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Kata laluan tidak sepadan",
  path: ["confirmPassword"],
});

type ProfileFormData = z.infer<typeof profileSchema>;
type PasswordFormData = z.infer<typeof passwordSchema>;

export default function Settings({ user }: { user: User }) {
  const [profileLoading, setProfileLoading] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [profileMessage, setProfileMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [passwordMessage, setPasswordMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  const { register: registerProfile, handleSubmit: handleProfileSubmit, formState: { errors: profileErrors } } = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      displayName: user.displayName || user.email?.split('@')[0].replace(/\./g, ' ') || '',
    },
  });

  const { register: registerPassword, handleSubmit: handlePasswordSubmit, formState: { errors: passwordErrors }, reset: resetPassword } = useForm<PasswordFormData>({
    resolver: zodResolver(passwordSchema),
  });

  const onUpdateProfile = async (data: ProfileFormData) => {
    setProfileLoading(true);
    setProfileMessage(null);
    try {
      await updateProfile(user, {
        displayName: data.displayName
      });
      setProfileMessage({ type: 'success', text: 'Nama berjaya dikemaskini!' });
    } catch (err: any) {
      setProfileMessage({ type: 'error', text: 'Gagal mengemaskini nama: ' + err.message });
    } finally {
      setProfileLoading(false);
    }
  };

  const onUpdatePassword = async (data: PasswordFormData) => {
    setPasswordLoading(true);
    setPasswordMessage(null);
    try {
      await updatePassword(user, data.newPassword);
      setPasswordMessage({ type: 'success', text: 'Kata laluan berjaya dikemaskini!' });
      resetPassword();
    } catch (err: any) {
      if (err.code === 'auth/requires-recent-login') {
        setPasswordMessage({ type: 'error', text: 'Sila log keluar dan log masuk semula untuk menukar kata laluan atas faktor keselamatan.' });
      } else {
        setPasswordMessage({ type: 'error', text: 'Gagal mengemaskini kata laluan: ' + err.message });
      }
    } finally {
      setPasswordLoading(false);
    }
  };

  const isGoogleUser = user.providerData.some(p => p.providerId === 'google.com');

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Profile Section */}
      <section className="bg-white rounded-[2.5rem] p-8 md:p-10 border border-slate-200 shadow-sm">
        <div className="flex items-center gap-4 mb-8">
          <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-2xl flex items-center justify-center">
            <UserIcon size={24} />
          </div>
          <div>
            <h3 className="text-xl font-black text-slate-900 tracking-tight uppercase">Profil Pengguna</h3>
            <p className="text-slate-500 text-sm font-medium">Kemaskini nama paparan anda.</p>
          </div>
        </div>

        <form onSubmit={handleProfileSubmit(onUpdateProfile)} className="max-w-md space-y-6">
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Username / Nama Penuh</label>
            <input
              {...registerProfile('displayName')}
              type="text"
              className="w-full px-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl text-slate-900 font-bold focus:outline-hidden focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all"
            />
            {profileErrors.displayName && <p className="text-red-500 text-[10px] font-bold uppercase tracking-wider mt-1">{profileErrors.displayName.message}</p>}
          </div>

          {profileMessage && (
            <div className={`p-4 rounded-2xl flex items-center gap-3 text-xs font-bold ${profileMessage.type === 'success' ? 'bg-green-50 text-green-600 border border-green-100' : 'bg-red-50 text-red-600 border border-red-100'}`}>
              {profileMessage.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
              {profileMessage.text}
            </div>
          )}

          <button
            disabled={profileLoading}
            type="submit"
            className="px-8 py-4 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest flex items-center gap-3 hover:bg-slate-800 transition-all active:scale-95 disabled:opacity-50"
          >
            {profileLoading ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
            Simpan Nama
          </button>
        </form>
      </section>

      {/* Password Section */}
      {!isGoogleUser && (
        <section className="bg-white rounded-[2.5rem] p-8 md:p-10 border border-slate-200 shadow-sm">
          <div className="flex items-center gap-4 mb-8">
            <div className="w-12 h-12 bg-orange-100 text-orange-600 rounded-2xl flex items-center justify-center">
              <Lock size={24} />
            </div>
            <div>
              <h3 className="text-xl font-black text-slate-900 tracking-tight uppercase">Keselamatan</h3>
              <p className="text-slate-500 text-sm font-medium">Tukar kata laluan akaun anda.</p>
            </div>
          </div>

          <form onSubmit={handlePasswordSubmit(onUpdatePassword)} className="max-w-md space-y-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Kata Laluan Baru</label>
              <input
                {...registerPassword('newPassword')}
                type="password"
                placeholder="••••••••"
                className="w-full px-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl text-slate-900 font-bold focus:outline-hidden focus:ring-4 focus:ring-orange-500/10 focus:border-orange-500 transition-all"
              />
              {passwordErrors.newPassword && <p className="text-red-500 text-[10px] font-bold uppercase tracking-wider mt-1">{passwordErrors.newPassword.message}</p>}
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Sahkan Kata Laluan</label>
              <input
                {...registerPassword('confirmPassword')}
                type="password"
                placeholder="••••••••"
                className="w-full px-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl text-slate-900 font-bold focus:outline-hidden focus:ring-4 focus:ring-orange-500/10 focus:border-orange-500 transition-all"
              />
              {passwordErrors.confirmPassword && <p className="text-red-500 text-[10px] font-bold uppercase tracking-wider mt-1">{passwordErrors.confirmPassword.message}</p>}
            </div>

            {passwordMessage && (
              <div className={`p-4 rounded-2xl flex items-center gap-3 text-xs font-bold ${passwordMessage.type === 'success' ? 'bg-green-50 text-green-600 border border-green-100' : 'bg-red-50 text-red-600 border border-red-100'}`}>
                {passwordMessage.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                {passwordMessage.text}
              </div>
            )}

            <button
              disabled={passwordLoading}
              type="submit"
              className="px-8 py-4 bg-orange-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest flex items-center gap-3 hover:bg-orange-700 transition-all active:scale-95 disabled:opacity-50"
            >
              {passwordLoading ? <Loader2 size={18} className="animate-spin" /> : <Lock size={18} />}
              Tukar Kata Laluan
            </button>
          </form>
        </section>
      )}

      {isGoogleUser && (
        <div className="bg-blue-50 rounded-3xl p-8 border border-blue-100">
          <div className="flex gap-4">
            <CheckCircle2 size={24} className="text-blue-500 shrink-0" />
            <div>
              <p className="text-blue-900 font-bold">Akaun Google Dihubungkan</p>
              <p className="text-blue-700 text-sm mt-1">Anda log masuk menggunakan Google. Pengurusan kata laluan dilakukan melalui tetapan akaun Google anda.</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
