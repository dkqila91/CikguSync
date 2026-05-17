import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { addDoc, collection, serverTimestamp, updateDoc, doc } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { handleFirestoreError } from '../lib/utils';
import { OperationType, AchievementCategory, AchievementRecord, AchievementLevel } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { Save, Loader2, Calendar as CalendarIcon, Award, Trophy, Verified, Image as ImageIcon, FileText, X, MapPin } from 'lucide-react';

const achievementSchema = z.object({
  title: z.string().min(1, 'Sila isi nama program/anugerah'),
  date: z.string().min(1, 'Sila pilih tarikh'),
  type: z.string().optional(),
  level: z.enum(['Antarabangsa', 'Kebangsaan', 'Negeri', 'Bahagian', 'Daerah']).optional(),
  achievement: z.string().optional(),
  certificateUrl: z.string().optional(),
});

type AchievementFormData = z.infer<typeof achievementSchema>;

interface Props {
  onSuccess: () => void;
  initialData?: AchievementRecord | null;
  onCancel?: () => void;
}

export default function AchievementModule({ onSuccess, initialData, onCancel }: Props) {
  const [category, setCategory] = useState<AchievementCategory>(initialData?.category || 'Anugerah');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [imgPreview, setImgPreview] = useState<string | null>(initialData?.certificateUrl || null);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<AchievementFormData>({
    resolver: zodResolver(achievementSchema),
    defaultValues: initialData ? {
      title: initialData.title,
      date: initialData.date,
      type: initialData.type || '',
      level: initialData.level || 'Daerah',
      achievement: initialData.achievement || '',
    } : {
      level: 'Daerah'
    }
  });

  const hideMessage = () => {
    setTimeout(() => setMessage(null), 2000);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 1048576) { // 1MB limit for base64 in firestore
        alert('Fail terlalu besar. Sila guna gambar bawah 1MB.');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setImgPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const onSubmit = async (data: AchievementFormData) => {
    if (!auth.currentUser) return;
    setLoading(true);
    setMessage(null);
    try {
      if (initialData?.id) {
        await updateDoc(doc(db, 'achievements', initialData.id), {
          ...data,
          category,
          updatedAt: serverTimestamp(),
          certificateUrl: imgPreview,
        });
        setMessage({ type: 'success', text: 'Pencapaian berjaya dikemaskini!' });
      } else {
        await addDoc(collection(db, 'achievements'), {
          ...data,
          category,
          userId: auth.currentUser.uid,
          certificateUrl: imgPreview,
          createdAt: serverTimestamp(),
        });
        setMessage({ type: 'success', text: 'Pencapaian berjaya disimpan!' });
        reset();
        setImgPreview(null);
      }
      hideMessage();
      onSuccess();
    } catch (err) {
      handleFirestoreError(err, initialData ? OperationType.UPDATE : OperationType.CREATE, 'achievements');
      setMessage({ type: 'error', text: 'Gagal menyimpan rekod.' });
    } finally {
      setLoading(false);
    }
  };

  const renderFields = () => {
    if (category === 'Anugerah') {
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="md:col-span-2">
            <Label>Nama Program/Anugerah</Label>
            <Input {...register('title')} placeholder="Cth: Anugerah Perkhidmatan Cemerlang" icon={<Award size={18}/>} />
            {errors.title && <ErrorMsg>{errors.title.message}</ErrorMsg>}
          </div>
          <div>
            <Label>Peringkat</Label>
            <Select {...register('level')}>
              <option value="Antarabangsa">Antarabangsa</option>
              <option value="Kebangsaan">Kebangsaan</option>
              <option value="Negeri">Negeri</option>
              <option value="Bahagian">Bahagian</option>
              <option value="Daerah">Daerah</option>
            </Select>
          </div>
          <div>
            <Label>Tarikh</Label>
            <Input {...register('date')} type="date" icon={<CalendarIcon size={18}/>} />
            {errors.date && <ErrorMsg>{errors.date.message}</ErrorMsg>}
          </div>
          <div className="md:col-span-2">
            <Label>Jenis Anugerah/Keterangan</Label>
            <Input {...register('type')} placeholder="Cth: Anugerah Khas Ketua Pengarah" icon={<Verified size={18}/>} />
          </div>
        </div>
      );
    }

    if (category === 'Pertandingan') {
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="md:col-span-2">
            <Label>Nama Pertandingan</Label>
            <Input {...register('title')} placeholder="Cth: Pertandingan Inovasi Guru" icon={<Trophy size={18}/>} />
            {errors.title && <ErrorMsg>{errors.title.message}</ErrorMsg>}
          </div>
          <div>
            <Label>Peringkat</Label>
            <Select {...register('level')}>
              <option value="Antarabangsa">Antarabangsa</option>
              <option value="Kebangsaan">Kebangsaan</option>
              <option value="Negeri">Negeri</option>
              <option value="Bahagian">Bahagian</option>
              <option value="Daerah">Daerah</option>
            </Select>
          </div>
          <div>
            <Label>Pencapaian</Label>
            <Select {...register('achievement')}>
              <option value="">Pilih...</option>
              <option value="Johan">Johan</option>
              <option value="Naib Johan">Naib Johan</option>
              <option value="Ketiga">Ketiga</option>
              <option value="Keempat">Keempat</option>
              <option value="Kelima">Kelima</option>
              <option value="Anugerah Khas">Anugerah Khas</option>
              <option value="Penyertaan">Penyertaan</option>
            </Select>
          </div>
          <div>
            <Label>Tarikh</Label>
            <Input {...register('date')} type="date" icon={<CalendarIcon size={18}/>} />
            {errors.date && <ErrorMsg>{errors.date.message}</ErrorMsg>}
          </div>
        </div>
      );
    }

    if (category === 'Persijilan' || category === 'Pengiktirafan') {
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="md:col-span-2">
            <Label>Nama Program/Sijil</Label>
            <Input {...register('title')} placeholder="Cth: Certified Google Educator" icon={<Verified size={18}/>} />
            {errors.title && <ErrorMsg>{errors.title.message}</ErrorMsg>}
          </div>
          <div>
            <Label>Peringkat</Label>
            <Select {...register('level')}>
              <option value="Antarabangsa">Antarabangsa</option>
              <option value="Kebangsaan">Kebangsaan</option>
              <option value="Negeri">Negeri</option>
              <option value="Bahagian">Bahagian</option>
              <option value="Daerah">Daerah</option>
            </Select>
          </div>
          <div>
            <Label>Tarikh</Label>
            <Input {...register('date')} type="date" icon={<CalendarIcon size={18}/>} />
            {errors.date && <ErrorMsg>{errors.date.message}</ErrorMsg>}
          </div>
        </div>
      );
    }
  };

  return (
    <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="bg-slate-50 px-8 py-4 border-b flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="w-2.5 h-2.5 rounded-full bg-blue-500 shadow-sm shadow-blue-500/20"></div>
          <h2 className="text-xs font-black uppercase tracking-[0.2em] text-slate-500">
            {initialData ? 'Kemaskini Maklumat Pencapaian' : 'Borang Maklumat Pencapaian'}
          </h2>
        </div>
        {onCancel && (
          <button onClick={onCancel} className="p-2 hover:bg-slate-200 rounded-lg text-slate-400 transition-colors">
            <X size={16} />
          </button>
        )}
      </div>

      <div className="p-8">
        <div className="flex flex-wrap gap-2 mb-10 p-1.5 bg-slate-100 rounded-2xl border border-slate-200/50">
          {(['Anugerah', 'Pertandingan', 'Persijilan', 'Pengiktirafan'] as AchievementCategory[]).map(cat => (
            <button
              key={cat}
              type="button"
              onClick={() => { setCategory(cat); reset(); setImgPreview(null); }}
              className={`flex-1 min-w-[120px] flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${category === cat ? 'bg-white text-blue-600 shadow-sm border border-slate-200/50' : 'text-slate-400 hover:text-slate-600'}`}
            >
              {cat === 'Anugerah' && <Award size={14} />}
              {cat === 'Pertandingan' && <Trophy size={14} />}
              {cat === 'Persijilan' && <FileText size={14} />}
              {cat === 'Pengiktirafan' && <Verified size={14} />}
              {cat}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={category}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.2 }}
            >
              {renderFields()}
            </motion.div>
          </AnimatePresence>

          <div className="space-y-2">
            <Label>Lampiran Gambar Sijil</Label>
            <div className="mt-2 flex items-center justify-center w-full">
              <label className="flex flex-col items-center justify-center w-full h-48 border-2 border-dashed border-slate-200 rounded-3xl cursor-pointer bg-slate-50 hover:bg-slate-100 transition-all overflow-hidden relative">
                {imgPreview ? (
                  <div className="absolute inset-0 flex items-center justify-center p-2">
                    <img src={imgPreview} alt="Sijil" className="max-h-full max-w-full rounded-2xl object-contain shadow-lg" />
                    <div className="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 flex items-center justify-center transition-opacity rounded-2xl">
                      <p className="text-white text-[10px] font-black uppercase tracking-widest flex items-center gap-2"><ImageIcon size={14}/> Tukar Gambar</p>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center pt-5 pb-6">
                    <ImageIcon className="text-slate-300 mb-4" size={40} />
                    <p className="mb-2 text-xs text-slate-500 font-bold uppercase tracking-wider">Klik untuk muat naik</p>
                    <p className="text-[10px] text-slate-400 font-medium">PNG, JPG (MAX 1MB)</p>
                  </div>
                )}
                <input type="file" className="hidden" accept="image/*" onChange={handleFileChange} />
              </label>
            </div>
          </div>

          {message && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className={`p-5 rounded-2xl text-xs font-black uppercase tracking-widest border flex items-center gap-4 ${message.type === 'success' ? 'bg-green-50 text-green-700 border-green-100' : 'bg-red-50 text-red-700 border-red-100'}`}
            >
              <div className={`w-2 h-2 rounded-full ${message.type === 'success' ? 'bg-green-500' : 'bg-red-500'}`}></div>
              {message.text}
            </motion.div>
          )}

          <div className="flex items-center justify-between pt-6 border-t border-slate-100">
             <button
              type="button"
              onClick={() => { reset(); setImgPreview(null); }}
              className="text-slate-400 hover:text-slate-900 font-black text-[10px] uppercase tracking-widest transition-colors px-4"
            >
              Padam Borang
            </button>
            <button
              disabled={loading}
              type="submit"
              className="px-10 py-4 bg-blue-600 text-white rounded-2xl font-black text-xs uppercase tracking-[0.2em] flex items-center gap-3 hover:bg-blue-700 transition-all active:scale-95 disabled:opacity-50 shadow-xl shadow-blue-200"
            >
              {loading ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
              {initialData ? 'Kemaskini Pencapaian' : 'Simpan Pencapaian'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// UI Helpers
const Label = ({ children }: { children: React.ReactNode }) => (
  <label className="form-label">{children}</label>
);

const ErrorMsg = ({ children }: { children: React.ReactNode }) => (
  <span className="text-red-500 text-[10px] mt-1.5 block ml-1 font-black uppercase tracking-wider">{children}</span>
);

const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement> & { icon?: React.ReactNode }>(
  ({ icon, ...props }, ref) => (
    <div className="relative group">
      <input
        ref={ref}
        {...props}
        className="form-input py-3"
      />
      {icon && (
        <div className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-blue-500 transition-colors pointer-events-none">
          {icon}
        </div>
      )}
    </div>
  )
);

const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>((props, ref) => (
  <select
    ref={ref}
    {...props}
    className="form-input py-3 appearance-none cursor-pointer"
  />
));
