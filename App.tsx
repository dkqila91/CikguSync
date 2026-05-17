import React, { useState, useEffect } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from './lib/firebase';
import Auth from './components/Auth';
import TrainingModule from './components/TrainingModule';
import AchievementModule from './components/AchievementModule';
import RecordsTab from './components/RecordsTab';
import Settings from './components/Settings';
import { motion, AnimatePresence } from 'motion/react';
import Dashboard from './components/Dashboard';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from './lib/firebase';
import { TrainingRecord, AchievementRecord } from './types';
import { LayoutDashboard, GraduationCap, Award, Database, Sparkles, BookOpen, Menu, X, Zap, Settings as SettingsIcon } from 'lucide-react';

type TabType = 'dashboard' | 'latihan' | 'pencapaian' | 'rekod' | 'settings';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [initializing, setInitializing] = useState(true);
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [trainings, setTrainings] = useState<TrainingRecord[]>([]);
  const [achievements, setAchievements] = useState<AchievementRecord[]>([]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (u) {
        setActiveTab('dashboard');
      }
      setInitializing(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;

    const tQuery = query(collection(db, 'trainings'), where('userId', '==', user.uid));
    const aQuery = query(collection(db, 'achievements'), where('userId', '==', user.uid));

    const unsubT = onSnapshot(tQuery, (snap) => {
      setTrainings(snap.docs.map(d => ({ ...d.data(), id: d.id } as TrainingRecord)));
    });

    const unsubA = onSnapshot(aQuery, (snap) => {
      setAchievements(snap.docs.map(d => ({ ...d.data(), id: d.id } as AchievementRecord)));
    });

    return () => {
      unsubT();
      unsubA();
    };
  }, [user]);

  if (initializing) {
    return (
      <div className="min-h-screen bg-[#F9FAFB] flex flex-col items-center justify-center p-4">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
          className="mb-4"
        >
          <Database size={48} className="text-gray-300" />
        </motion.div>
        <p className="text-gray-400 font-medium tracking-widest uppercase text-xs">Memuatkan CikguSync...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#F9FAFB] flex items-center justify-center p-4">
        <Auth user={user} />
      </div>
    );
  }

  return (
    <div className="flex h-screen w-full bg-slate-50 overflow-hidden relative">
      {/* Mobile Backdrop */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileMenuOpen(false)}
            className="md:hidden absolute inset-0 bg-slate-900/40 backdrop-blur-sm z-[60]"
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside className={`
        fixed md:relative w-72 md:w-64 bg-slate-900 text-white flex flex-col shadow-2xl z-[70] h-full transition-transform duration-300 ease-in-out
        ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
      `}>
        <div className="p-8 mb-4 relative">
          <div className="flex items-center gap-3 text-blue-400 font-bold text-2xl tracking-tighter">
            <div className="w-10 h-10 bg-linear-to-br from-blue-500 via-blue-600 to-indigo-700 rounded-xl flex items-center justify-center text-white shadow-lg shadow-blue-500/40 border border-white/20">
              <Zap size={20} fill="white" className="drop-shadow-[0_0_8px_rgba(255,255,255,0.5)]" />
            </div>
            <span className="text-white italic">Cikgu<span className="text-blue-500 text-shadow-[0_0_10px_rgba(59,130,246,0.3)]">Sync</span></span>
          </div>
          <p className="text-[10px] text-slate-500 mt-2 uppercase font-black tracking-widest leading-none">Digital Logbook v1.0</p>
          
          <button 
            onClick={() => setMobileMenuOpen(false)}
            className="md:hidden absolute top-8 right-6 text-slate-500 hover:text-white"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 px-4 space-y-1.5 overflow-y-auto">
          <div className="text-[10px] font-black text-slate-600 uppercase px-4 py-3 tracking-widest">Menu</div>
          <SidebarBtn active={activeTab === 'dashboard'} onClick={() => { setActiveTab('dashboard'); setMobileMenuOpen(false); }} icon={<LayoutDashboard size={20}/>} label="Dashboard" />
          
          <div className="text-[10px] font-black text-slate-600 uppercase px-4 py-3 tracking-widest mt-4">Modul Utama</div>
          <SidebarBtn active={activeTab === 'latihan'} onClick={() => { setActiveTab('latihan'); setMobileMenuOpen(false); }} icon={<GraduationCap size={20}/>} label="Daftar Latihan" />
          <SidebarBtn active={activeTab === 'pencapaian'} onClick={() => { setActiveTab('pencapaian'); setMobileMenuOpen(false); }} icon={<Award size={20}/>} label="Pencapaian Guru" />
          <SidebarBtn active={activeTab === 'rekod'} onClick={() => { setActiveTab('rekod'); setMobileMenuOpen(false); }} icon={<Database size={20}/>} label="Semak Rekod" />
          <SidebarBtn active={activeTab === 'settings'} onClick={() => { setActiveTab('settings'); setMobileMenuOpen(false); }} icon={<SettingsIcon size={20}/>} label="Tetapan Akaun" />
          
          <div className="pt-8 mb-2">
            <div className="text-[10px] font-black text-slate-600 uppercase px-4 py-3 tracking-widest">Sesi Terkini</div>
            <div className="mx-4 p-4 bg-slate-800/50 rounded-2xl border border-slate-700/50">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.5)]"></div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Sedia untuk HRMIS</span>
              </div>
              <p className="text-[11px] text-slate-400 mb-1">Total Jam Kredit:</p>
              <p className="text-lg font-black text-white">{(trainings.reduce((acc, curr) => acc + (curr.durationHours || 0) + (curr.durationMinutes || 0)/60, 0)).toFixed(1)} Jam</p>
            </div>
          </div>
        </nav>

        <div className="p-4 mt-auto border-t border-slate-800 bg-slate-900/50">
          <Auth user={user} />
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 md:px-8 shrink-0">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-2 text-slate-500 hover:bg-slate-100 rounded-lg"
            >
              <Menu size={20} />
            </button>
            <div className="flex items-center gap-3 text-sm text-slate-400 font-medium tracking-tight">
              <span className="hidden sm:inline hover:text-blue-600 cursor-pointer transition-colors" onClick={() => setActiveTab('dashboard')}>CikguSync</span>
              <span className="hidden sm:inline text-slate-300">/</span>
              <span className="text-slate-900 font-bold">
                {activeTab === 'dashboard' && 'Utama'}
                {activeTab === 'latihan' && 'Modul Latihan Guru'}
                {activeTab === 'pencapaian' && 'Modul Pencapaian Guru'}
                {activeTab === 'rekod' && 'Log Aktiviti'}
                {activeTab === 'settings' && 'Tetapan Akaun'}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-4 md:gap-6">
            <div className="hidden md:block text-[11px] font-bold text-slate-400 uppercase tracking-widest">
              Kemaskini: <span className="text-slate-900">{new Date().toLocaleDateString('ms-MY')}</span>
            </div>
            <div className="hidden md:block w-px h-4 bg-slate-200"></div>
            <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center text-slate-400 border border-slate-200">
              <LayoutDashboard size={16} />
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto bg-slate-50/50 p-4 md:p-8">
          <div className="max-w-5xl mx-auto pb-20">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
              >
                {activeTab !== 'dashboard' && (
                  <header className="flex justify-between items-end mb-10">
                    <div>
                      <h2 className="text-3xl font-black tracking-tight text-slate-900 leading-none">
                        {activeTab === 'latihan' && 'Daftar Latihan/Kursus Baru'}
                        {activeTab === 'pencapaian' && 'Daftar Pencapaian Baru'}
                        {activeTab === 'rekod' && 'Semak Rekod Saya'}
                        {activeTab === 'settings' && 'Profil & Keselamatan'}
                      </h2>
                      <p className="text-slate-500 mt-2 font-medium">
                        {activeTab === 'settings' ? 'Urus profil dan kata laluan akaun anda.' : 'Sila isi maklumat dengan tepat sebelum direkod dalam HRMIS.'}
                      </p>
                    </div>
                  </header>
                )}

                {activeTab === 'dashboard' && <Dashboard user={user} trainings={trainings} achievements={achievements} onNavigate={(t) => setActiveTab(t)} />}
                {activeTab === 'latihan' && <TrainingModule onSuccess={() => {}} />}
                {activeTab === 'pencapaian' && <AchievementModule onSuccess={() => {}} />}
                {activeTab === 'rekod' && <RecordsTab />}
                {activeTab === 'settings' && <Settings user={user} />}
              </motion.div>
            </AnimatePresence>
          </div>

          <footer className="max-w-5xl mx-auto py-12 border-t border-slate-200 flex flex-col md:flex-row items-center justify-between gap-6 opacity-60">
            <div className="text-center md:text-left">
              <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-400">CikguSync — Rekod Pintar Guru Masa Kini</p>
              <p className="text-[10px] font-bold text-slate-400 mt-1">Satu inisiatif pendigitalan logbook guru Malaysia.</p>
            </div>
            <div className="px-5 py-2 bg-slate-200/50 rounded-full text-[10px] font-black uppercase tracking-widest text-slate-500">
              Created by QiLaTahiR 2026
            </div>
          </footer>
        </div>
      </main>
    </div>
  );
}

function SidebarBtn({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${active ? 'sidebar-item-active shadow-lg shadow-blue-500/10' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}
    >
      <span className={active ? 'text-blue-400' : 'text-slate-500'}>{icon}</span>
      {label}
    </button>
  );
}
