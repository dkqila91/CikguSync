import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { addDoc, collection, serverTimestamp, updateDoc, doc } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { handleFirestoreError } from '../lib/utils';
import { OperationType, MainTrainingCategory, TrainingRecord } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { Save, Loader2, Calendar as CalendarIcon, Clock, MapPin, Building2, BookOpen, GraduationCap, Users, X } from 'lucide-react';

const trainingSchema = z.object({
  title: z.string().min(1, 'Sila isi nama/tajuk'),
  organizer: z.string().optional(),
  venue: z.string().optional(),
  startDate: z.string().min(1, 'Sila pilih tarikh mula'),
  endDate: z.string().optional(),
  durationHours: z.number().min(0).max(100).optional(),
  durationMinutes: z.number().min(0).max(59).optional(),
  epsaCategory: z.string().optional(),
  subCategory: z.string().optional(),
});

type TrainingFormData = z.infer<typeof trainingSchema>;

interface Props {
  onSuccess: () => void;
  initialData?: TrainingRecord | null;
  onCancel?: () => void;
}

const SESI_TYPES = [
  'Sesi Pemantapan Perkhidmatan Awam',
  'Perhimpunan Bulanan Jabatan',
  'Perhimpunan Bulanan Bahagian',
  'Sesi Pembelajaran',
  'Mentor Mentee',
  'Lain-lain (sila nyatakan)',
  'Konvensyen Kumpulan Inovasi dan Kreatif (KIK) [Menghadiri Konvensyen]',
  'Pembentangan Kertas Kerja',
  'Ceramah'
];

const KENDIRI_TYPES = [
  'EPSA',
  'Pembentangan Buku',
  'Program Bina, Bincang, Semarakkan Perkhidmatan Awam',
  'Konvensyen Kumpulan Inovasi dan Kreatif (KIK) [Menghadiri Konvensyen]',
  'Kursus anjuran luar agensi',
  'Online learning',
  'AI untuk rakyat'
];

export default function TrainingModule({ onSuccess, initialData, onCancel }: Props) {
  const [mainTab, setMainTab] = useState<MainTrainingCategory>(initialData?.mainCategory || 'Kursus/Latihan');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  const { register, handleSubmit, watch, reset, formState: { errors } } = useForm<TrainingFormData>({
    resolver: zodResolver(trainingSchema),
    defaultValues: initialData ? {
      title: initialData.title,
      organizer: initialData.organizer || '',
      venue: initialData.venue || '',
      startDate: initialData.startDate,
      endDate: initialData.endDate || '',
      durationHours: initialData.durationHours || 0,
      durationMinutes: initialData.durationMinutes || 0,
      epsaCategory: initialData.epsaCategory || '',
      subCategory: initialData.subCategory || '',
    } : {
      durationHours: 0,
      durationMinutes: 0
    }
  });

  const hideMessage = () => {
    setTimeout(() => setMessage(null), 2000);
  };

  const selectedSub = watch('subCategory');

  const onSubmit = async (data: TrainingFormData) => {
    if (!auth.currentUser) return;
    setLoading(true);
    setMessage(null);
    try {
      if (initialData?.id) {
        await updateDoc(doc(db, 'trainings', initialData.id), {
          ...data,
          mainCategory: mainTab,
          updatedAt: serverTimestamp(),
        });
        setMessage({ type: 'success', text: 'Rekod berjaya dikemaskini!' });
      } else {
        await addDoc(collection(db, 'trainings'), {
          ...data,
          userId: auth.currentUser.uid,
          mainCategory: mainTab,
          createdAt: serverTimestamp(),
        });
        setMessage({ type: 'success', text: 'Rekod berjaya disimpan!' });
        reset();
      }
      hideMessage();
      onSuccess();
    } catch (err) {
      handleFirestoreError(err, initialData ? OperationType.UPDATE : OperationType.CREATE, 'trainings');
      setMessage({ type: 'error', text: 'Gagal menyimpan rekod.' });
    } finally {
      setLoading(false);
    }
  };

  const renderFields = () => {
    if (mainTab === 'Kursus/Latihan') {
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="md:col-span-2">
            <Label>Nama Kursus</Label>
            <Input {...register('title')} placeholder="Cth: Kursus Pemantapan ChatGPT" icon={<BookOpen size={18}/>} />
            {errors.title && <ErrorMsg>{errors.title.message}</ErrorMsg>}
          </div>
          <div>
            <Label>Penganjur</Label>
            <Input {...register('organizer')} placeholder="Unit Latihan" icon={<Building2 size={18}/>} />
          </div>
          <div>
            <Label>Tempat</Label>
            <Input {...register('venue')} placeholder="Bilik Mesyuarat" icon={<MapPin size={18}/>} />
          </div>
          <div>
            <Label>Tarikh Mula</Label>
            <Input {...register('startDate')} type="date" icon={<CalendarIcon size={18}/>} />
            {errors.startDate && <ErrorMsg>{errors.startDate.message}</ErrorMsg>}
          </div>
          <div>
            <Label>Tarikh Tamat</Label>
            <Input {...register('endDate')} type="date" icon={<CalendarIcon size={18}/>} />
          </div>
        </div>
      );
    }

    if (mainTab === 'Sesi Pembelajaran') {
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="md:col-span-2">
            <Label>Jenis Sesi Pembelajaran</Label>
            <Select {...register('subCategory')}>
              <option value="">Sila pilih...</option>
              {SESI_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
            </Select>
          </div>
          <div className="md:col-span-2">
            <Label>Nama/Tajuk</Label>
            <Input {...register('title')} placeholder="Tajuk sesi..." icon={<BookOpen size={18}/>} />
             {errors.title && <ErrorMsg>{errors.title.message}</ErrorMsg>}
          </div>
          <div>
            <Label>Penganjur</Label>
            <Input {...register('organizer')} placeholder="Penganjur..." icon={<Building2 size={18}/>} />
          </div>
          <div>
            <Label>Tempat</Label>
            <Input {...register('venue')} placeholder="Tempat..." icon={<MapPin size={18}/>} />
          </div>
          <div>
            <Label>Tarikh</Label>
            <Input {...register('startDate')} type="date" icon={<CalendarIcon size={18}/>} />
             {errors.startDate && <ErrorMsg>{errors.startDate.message}</ErrorMsg>}
          </div>
          <div className="flex gap-4">
            <div className="flex-1">
              <Label>Jam</Label>
              <Input {...register('durationHours', { valueAsNumber: true })} type="number" icon={<Clock size={18}/>} />
            </div>
            <div className="flex-1">
              <Label>Minit</Label>
              <Input {...register('durationMinutes', { valueAsNumber: true })} type="number" />
            </div>
          </div>
        </div>
      );
    }

    if (mainTab === 'Pembelajaran Kendiri') {
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="md:col-span-2">
            <Label>Jenis Pembelajaran Kendiri</Label>
            <Select {...register('subCategory')}>
              <option value="">Sila pilih...</option>
              {KENDIRI_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
            </Select>
          </div>

          {selectedSub === 'EPSA' && (
            <div className="md:col-span-2 space-y-6">
              <div>
                <Label>Kategori EPSA</Label>
                <Input {...register('epsaCategory')} placeholder="Cth: Teknologi Maklumat" />
              </div>
              <div>
                <Label>Tajuk EPSA</Label>
                <Input {...register('title')} placeholder="Tajuk modul..." icon={<BookOpen size={18}/>} />
                 {errors.title && <ErrorMsg>{errors.title.message}</ErrorMsg>}
              </div>
            </div>
          )}

          {['Pembentangan Buku', 'Program Bina, Bincang, Semarakkan Perkhidmatan Awam', 'Konvensyen Kumpulan Inovasi dan Kreatif (KIK) [Menghadiri Konvensyen]'].includes(selectedSub || '') && (
            <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="md:col-span-2">
                <Label>Nama/Tajuk</Label>
                <Input {...register('title')} icon={<BookOpen size={18}/>} />
                 {errors.title && <ErrorMsg>{errors.title.message}</ErrorMsg>}
              </div>
              <div>
                <Label>Tempat</Label>
                <Input {...register('venue')} icon={<MapPin size={18}/>} />
              </div>
            </div>
          )}

          {selectedSub === 'Kursus anjuran luar agensi' && (
            <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="md:col-span-2">
                <Label>Nama/Tajuk</Label>
                <Input {...register('title')} icon={<BookOpen size={18}/>} />
                 {errors.title && <ErrorMsg>{errors.title.message}</ErrorMsg>}
              </div>
              <div>
                <Label>Tempat</Label>
                <Input {...register('venue')} icon={<MapPin size={18}/>} />
              </div>
              <div>
                <Label>Penganjur</Label>
                <Input {...register('organizer')} icon={<Building2 size={18}/>} />
              </div>
            </div>
          )}

          {selectedSub === 'Online learning' && (
             <div className="md:col-span-2">
                <Label>Nama/Tajuk</Label>
                <Input {...register('title')} icon={<BookOpen size={18}/>} />
                 {errors.title && <ErrorMsg>{errors.title.message}</ErrorMsg>}
              </div>
          )}

          {selectedSub === 'AI untuk rakyat' && (
             <div className="md:col-span-2">
                <span className="hidden"><Input {...register('title')} defaultValue="AI untuk Rakyat" /></span>
                <p className="text-sm text-gray-500 bg-blue-50 p-3 rounded-lg border border-blue-100 italic">Program Literasi Digital Kebangsaan AI untuk Rakyat</p>
             </div>
          )}

          {selectedSub && (
            <>
              <div>
                <Label>{selectedSub === 'AI untuk rakyat' ? 'Tarikh Selesai' : 'Tarikh'}</Label>
                <Input {...register('startDate')} type="date" icon={<CalendarIcon size={18}/>} />
                 {errors.startDate && <ErrorMsg>{errors.startDate.message}</ErrorMsg>}
              </div>
              <div className="flex gap-4">
                <div className="flex-1">
                  <Label>Jam</Label>
                  <Input {...register('durationHours', { valueAsNumber: true })} type="number" icon={<Clock size={18}/>} />
                </div>
                <div className="flex-1">
                  <Label>Minit</Label>
                  <Input {...register('durationMinutes', { valueAsNumber: true })} type="number" />
                </div>
              </div>
            </>
          )}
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
            {initialData ? 'Kemaskini Maklumat Latihan' : 'Borang Maklumat Latihan'}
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
          {(['Kursus/Latihan', 'Sesi Pembelajaran', 'Pembelajaran Kendiri'] as MainTrainingCategory[]).map(tab => (
            <button
              key={tab}
              type="button"
              onClick={() => { setMainTab(tab); reset(); }}
              className={`flex-1 min-w-[140px] flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${mainTab === tab ? 'bg-white text-blue-600 shadow-sm border border-slate-200/50' : 'text-slate-400 hover:text-slate-600'}`}
            >
              {tab === 'Kursus/Latihan' && <GraduationCap size={14} />}
              {tab === 'Sesi Pembelajaran' && <Users size={14} />}
              {tab === 'Pembelajaran Kendiri' && <BookOpen size={14} />}
              {tab}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={mainTab}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.2 }}
            >
              {renderFields()}
            </motion.div>
          </AnimatePresence>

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
              onClick={() => reset()}
              className="text-slate-400 hover:text-slate-900 font-black text-[10px] uppercase tracking-widest transition-colors px-4"
            >
              Kosongkan Borang
            </button>
            <button
              disabled={loading}
              type="submit"
              className="px-10 py-4 bg-blue-600 text-white rounded-2xl font-black text-xs uppercase tracking-[0.2em] flex items-center gap-3 hover:bg-blue-700 transition-all active:scale-95 disabled:opacity-50 shadow-xl shadow-blue-200"
            >
              {loading ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
              {initialData ? 'Kemaskini Rekod' : 'Simpan Rekod'}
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
