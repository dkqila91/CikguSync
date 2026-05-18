import React from 'react';
import { motion } from 'motion/react';
import { BookOpen, Award, Clock, Sparkles, ArrowRight, NotebookTabs } from 'lucide-react';
import { TrainingRecord, AchievementRecord } from '../types';

interface DashboardProps {
  user: any;
  trainings: TrainingRecord[];
  achievements: AchievementRecord[];
  onNavigate: (tab: 'latihan' | 'pencapaian' | 'rekod') => void;
}

export default function Dashboard({ user, trainings, achievements, onNavigate }: DashboardProps) {
  const totalHours = trainings.reduce((acc, current) => acc + (current.durationHours || 0) + (current.durationMinutes || 0) / 60, 0);
  const userName = user?.displayName || user?.email?.split('@')[0].replace(/\./g, ' ') || 'Cikgu';

  return (
    <div className="space-y-12">
      {/* Hero Welcome */}
      <section className="relative overflow-hidden bg-slate-900 rounded-[2.5rem] p-10 md:p-14 text-white shadow-2xl shadow-slate-200">
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/20 blur-[120px] rounded-full -translate-y-1/2 translate-x-1/2"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-purple-500/10 blur-[100px] rounded-full translate-y-1/2 -translate-x-1/2"></div>
        
        <div className="relative z-10 max-w-2xl">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-500/10 border border-blue-500/20 rounded-full text-blue-400 text-[10px] font-black uppercase tracking-[0.2em] mb-6"
          >
            <Sparkles size={12} />
            Selamat Datang, {userName}!
          </motion.div>
          
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-3xl md:text-4xl font-black tracking-tight leading-[1.2] mb-6"
          >
            Memudahkan Rekod <br /> <span className="text-blue-500">Latihan & Pencapaian</span> Guru
          </motion.h1>
          
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-slate-400 text-lg font-medium leading-relaxed mb-10"
          >
            Cikgu selalu lupa kursus apa yang pernah dihadiri? Gunakan CikguSync sebagai notebook digital untuk merekod kursus, latihan dan pembelajaran kendiri secara terus on the spot.
          </motion.p>

          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3 }}
            className="flex flex-wrap gap-4"
          >
             <button 
              onClick={() => onNavigate('latihan')}
              className="px-8 py-4 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl font-black text-sm uppercase tracking-widest flex items-center gap-3 transition-all active:scale-95 shadow-lg shadow-blue-500/20"
            >
              Mula Rekod <ArrowRight size={18} />
            </button>
            <div className="p-4 rounded-2xl bg-slate-800/50 border border-slate-700/50 text-slate-300 text-sm font-medium italic">
              "Semak semula rekod dengan mudah sebelum kemaskini ke HRMIS."
            </div>
          </motion.div>
        </div>
      </section>

      {/* Stats Grid */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard 
          icon={<BookOpen className="text-blue-500" size={24} />}
          label="Jumlah Kursus"
          value={trainings.length}
          color="blue"
          onClick={() => onNavigate('latihan')}
        />
        <StatCard 
          icon={<Award className="text-purple-500" size={24} />}
          label="Jumlah Pencapaian"
          value={achievements.length}
          color="purple"
          onClick={() => onNavigate('pencapaian')}
        />
        <StatCard 
          icon={<Clock className="text-amber-500" size={24} />}
          label="Jam Kredit"
          value={totalHours.toFixed(1)}
          unit="Jam"
          color="amber"
          onClick={() => onNavigate('rekod')}
        />
      </section>

      {/* Features Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4">
        <div className="p-8 bg-white border border-slate-200 rounded-[2rem] shadow-sm">
           <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-900 mb-6 font-black text-xl">01</div>
           <h3 className="text-2xl font-black text-slate-900 tracking-tight mb-4 uppercase">Rekod On-The-Spot</h3>
           <p className="text-slate-500 font-medium leading-relaxed">Jangan tunggu sampai hujung tahun. Rekod setiap kursus, sesi diskusi, atau pembelajaran EPSA sebaik sahaja selesai. Elakkan tercicir jam latihan wajib.</p>
        </div>
        <div className="p-8 bg-white border border-slate-200 rounded-[2rem] shadow-sm">
           <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-900 mb-6 font-black text-xl">02</div>
           <h3 className="text-2xl font-black text-slate-900 tracking-tight mb-4 uppercase">Arkib Pencapaian</h3>
           <p className="text-slate-500 font-medium leading-relaxed">Simpan semua sijil penghargaan, kemenangan pertandingan, dan pengiktirafan dalam satu tempat. Muat naik gambar sijil sebagai bukti kukuh pencapaian anda.</p>
        </div>
      </section>
    </div>
  );
}

function StatCard({ icon, label, value, unit, color, onClick }: { icon: React.ReactNode, label: string, value: string | number, unit?: string, color: string, onClick: () => void }) {
  return (
    <motion.button
      whileHover={{ y: -5 }}
      onClick={onClick}
      className="p-8 bg-white border border-slate-200 rounded-[2rem] text-left group transition-all hover:border-slate-300 shadow-sm"
    >
      <div className="flex items-center justify-between mb-8">
        <div className="w-14 h-14 bg-slate-50 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform shadow-inner border border-slate-100">
          {icon}
        </div>
        <ArrowRight className="text-slate-200 group-hover:text-slate-400 transition-colors" size={20} />
      </div>
      <div>
        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-2">{label}</p>
        <div className="flex items-baseline gap-2">
          <span className="text-4xl font-black text-slate-900 tracking-tighter">{value}</span>
          {unit && <span className="text-sm font-black text-slate-300 uppercase tracking-widest">{unit}</span>}
        </div>
      </div>
    </motion.button>
  );
}
