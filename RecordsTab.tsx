import React, { useEffect, useState, useRef } from 'react';
import { collection, query, where, orderBy, onSnapshot, deleteDoc, doc } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { handleFirestoreError } from '../lib/utils';
import { OperationType, TrainingRecord, AchievementRecord } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { Trash2, FileDown, Calendar, MapPin, Building2, Clock, Trash, ChevronDown, ChevronUp, Award, Trophy, Verified, Edit3, Files, Download, Loader2, Zap } from 'lucide-react';
import TrainingModule from './TrainingModule';
import AchievementModule from './AchievementModule';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

export default function RecordsTab() {
  const [trainings, setTrainings] = useState<TrainingRecord[]>([]);
  const [achievements, setAchievements] = useState<AchievementRecord[]>([]);
  const [activeTab, setActiveTab] = useState<'trainings' | 'achievements'>('trainings');
  const [loading, setLoading] = useState(true);
  const [editingTraining, setEditingTraining] = useState<TrainingRecord | null>(null);
  const [editingAchievement, setEditingAchievement] = useState<AchievementRecord | null>(null);
  const [selectedAchievement, setSelectedAchievement] = useState<AchievementRecord | null>(null);
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [selectedYear, setSelectedYear] = useState<string>(new Date().getFullYear().toString());

  const availableYears = Array.from(new Set([
    ...trainings.map(t => t.startDate.substring(0, 4)),
    ...achievements.map(a => a.date.substring(0, 4)),
    new Date().getFullYear().toString()
  ])).sort((a, b) => b.localeCompare(a));

  const filteredTrainings = trainings.filter(t => 
    selectedYear === 'all' || t.startDate.startsWith(selectedYear)
  );

  const filteredAchievements = achievements.filter(a => 
    selectedYear === 'all' || a.date.startsWith(selectedYear)
  );

  useEffect(() => {
    if (!auth.currentUser) return;

    const tQuery = query(
      collection(db, 'trainings'),
      where('userId', '==', auth.currentUser.uid),
      orderBy('createdAt', 'desc')
    );

    const aQuery = query(
      collection(db, 'achievements'),
      where('userId', '==', auth.currentUser.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribeT = onSnapshot(tQuery, (snapshot) => {
      setTrainings(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as TrainingRecord)));
      setLoading(false);
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'trainings'));

    const unsubscribeA = onSnapshot(aQuery, (snapshot) => {
      setAchievements(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as AchievementRecord)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'achievements'));

    return () => {
      unsubscribeT();
      unsubscribeA();
    };
  }, []);

  const handleDelete = async (id: string, col: 'trainings' | 'achievements') => {
    if (!confirm('Adakah anda pasti mahu memadam rekod ini?')) return;
    try {
      await deleteDoc(doc(db, col, id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, col);
    }
  };

  const downloadBulkPDF = async () => {
    if (filteredAchievements.length === 0) return;
    setGeneratingPdf(true);

    const pdf = new jsPDF('p', 'mm', 'a4');
    const pageWidth = 210;
    const pageHeight = 297;
    const margin = 15;
    const contentWidth = pageWidth - (margin * 2);
    let currentY = margin;

    // Helper to render a specific HTML string to canvas and add to PDF
    const addElementToPdf = async (html: string, isHeader = false) => {
      const container = document.createElement('div');
      container.style.position = 'fixed';
      container.style.left = '-9999px';
      container.style.width = '800px';
      container.style.padding = '20px';
      container.style.background = '#ffffff';
      container.style.fontFamily = 'Arial, sans-serif';
      container.innerHTML = html;
      document.body.appendChild(container);

      try {
        // Wait for images to load explicitly if there are any
        const images = container.getElementsByTagName('img');
        const imgPromises = Array.from(images).map(img => {
          if (img.complete) return Promise.resolve();
          return new Promise((resolve) => {
            img.onload = resolve;
            img.onerror = resolve;
            // Set timeout for each image
            setTimeout(resolve, 3000);
          });
        });
        await Promise.all(imgPromises);
        
        const canvas = await html2canvas(container, {
          scale: 1.5, // Reduced scale for faster processing in production
          useCORS: true,
          logging: false, 
          backgroundColor: '#ffffff',
          onclone: (clonedDoc) => {
            // 1. Remove oklch from all <style> tags
            const styleTags = clonedDoc.getElementsByTagName('style');
            for (let i = 0; i < styleTags.length; i++) {
              try {
                if (styleTags[i].innerHTML.includes('oklch')) {
                  styleTags[i].innerHTML = styleTags[i].innerHTML.replace(/oklch\([^)]+\)/g, '#3b82f6');
                }
              } catch (e) {
                console.warn('Failed to sanitize style tag', e);
              }
            }

            // 2. Remove oklch from all inline styles
            const allElements = clonedDoc.getElementsByTagName('*');
            for (let i = 0; i < allElements.length; i++) {
              const el = allElements[i] as HTMLElement;
              if (el.style && el.style.cssText.includes('oklch')) {
                try {
                  el.style.cssText = el.style.cssText.replace(/oklch\([^)]+\)/g, '#3b82f6');
                } catch (e) {
                  // Fallback for elements where cssText might be read-only or fail
                  ['color', 'backgroundColor', 'borderColor', 'outlineColor', 'fill', 'stroke'].forEach(prop => {
                    const val = (el.style as any)[prop];
                    if (val && typeof val === 'string' && val.includes('oklch')) {
                      (el.style as any)[prop] = '#3b82f6';
                    }
                  });
                }
              }
            }
          }
        });

        const imgData = canvas.toDataURL('image/jpeg', 0.95);
        const imgHeightMm = (canvas.height * contentWidth) / canvas.width;

        // Check for page break (except for header)
        if (!isHeader && currentY + imgHeightMm > pageHeight - margin) {
          pdf.addPage();
          currentY = margin;
        }

        pdf.addImage(imgData, 'JPEG', margin, currentY, contentWidth, imgHeightMm);
        currentY += imgHeightMm + 5; // Add small gap between items
      } finally {
        document.body.removeChild(container);
      }
    };

    try {
      // 1. Render Header (Compact & Informative)
      const rawName = auth.currentUser?.displayName || auth.currentUser?.email?.split('@')[0].replace(/\./g, ' ') || 'Guru';
      const userName = rawName.split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join(' ');
      const yearText = selectedYear === 'all' ? 'SEMUA TAHUN' : selectedYear;
      const headerHtml = `
        <div style="text-align: center; padding: 20px; border: 2px solid #2563eb; border-radius: 15px; background-color: #f8fafc; margin-bottom: 20px;">
          <h1 style="font-size: 24px; font-weight: bold; color: #2563eb; margin: 0 0 10px 0;">CikguSync</h1>
          <div style="font-size: 16px; font-weight: bold; color: #1e293b; text-transform: uppercase; margin-bottom: 5px;">LAPORAN PENCAPAIAN: ${userName.toUpperCase()}</div>
          <div style="font-size: 12px; color: #64748b;">Hai, ${userName}! Ini laporan pencapaian anda bagi tahun ${yearText}.</div>
        </div>
      `;
      
      // Center the header
      await addElementToPdf(headerHtml, true);
      currentY += 10;

      // 2. Render each achievement
      for (const record of filteredAchievements) {
        const itemHtml = `
          <div style="border: 1px solid #e2e8f0; border-radius: 12px; padding: 15px; background: #ffffff;">
            <div style="margin-bottom: 8px;">
              <span style="font-size: 8px; font-weight: bold; background-color: #dcfce7; color: #166534; padding: 3px 8px; border-radius: 4px; text-transform: uppercase;">${record.category}</span>
              ${record.level ? `<span style="font-size: 8px; font-weight: bold; background-color: #eff6ff; color: #1e40af; padding: 3px 8px; border-radius: 4px; text-transform: uppercase; margin-left: 5px;">${record.level}</span>` : ''}
            </div>
            <h2 style="font-size: 14px; font-weight: bold; color: #0f172a; margin: 0; text-transform: uppercase;">${record.title}</h2>
            <p style="font-size: 10px; color: #64748b; margin: 4px 0;">Tarikh: ${record.date}</p>
            ${record.achievement ? `<p style="font-size: 11px; font-weight: bold; color: #2563eb; margin: 8px 0 0 0; padding-top: 8px; border-top: 0.5px solid #f1f5f9;">Pencapaian: ${record.achievement}</p>` : ''}
            
            ${record.certificateUrl ? `
              <div style="margin-top: 10px; text-align: center; background: #f8fafc; border-radius: 8px; padding: 10px;">
                <img src="${record.certificateUrl}" crossorigin="anonymous" style="max-width: 100%; max-height: 250px; border-radius: 4px;" />
              </div>
            ` : ''}
          </div>
        `;
        await addElementToPdf(itemHtml);
      }

      const yearFileName = selectedYear === 'all' ? 'Semua_Tahun' : selectedYear;
      console.log('Generating PDF save...');
      pdf.save(`Laporan_Pencapaian_CikguSync_${yearFileName}.pdf`);
      console.log('PDF save triggered.');
    } catch (err: any) {
      console.error('PDF error full details:', err);
      let errorMsg = 'Maaf, ralat semasa menjana PDF.';
      if (err.message && err.message.includes('tainted')) {
        errorMsg += ' Isu CORS dikesan pada gambar sijil.';
      }
      alert(errorMsg + ' Sila cuba lagi atau gunakan browser Chrome.');
    } finally {
      setGeneratingPdf(false);
    }
  };

  if (editingTraining) {
    return (
      <TrainingModule 
        initialData={editingTraining} 
        onSuccess={() => setEditingTraining(null)} 
        onCancel={() => setEditingTraining(null)} 
      />
    );
  }

  if (editingAchievement) {
    return (
      <AchievementModule 
        initialData={editingAchievement} 
        onSuccess={() => setEditingAchievement(null)} 
        onCancel={() => setEditingAchievement(null)} 
      />
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-6 bg-white p-6 rounded-[2.5rem] border border-slate-200 shadow-sm">
        <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
          <div className="flex bg-slate-100 p-1 rounded-2xl border border-slate-200 w-full sm:w-fit shadow-inner">
            <button
              onClick={() => setActiveTab('trainings')}
              className={`flex-1 sm:flex-none flex items-center justify-center gap-2 py-2.5 px-6 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'trainings' ? 'bg-white text-blue-600 shadow-sm border border-slate-200/50' : 'text-slate-500 hover:text-slate-700'}`}
            >
              Modul Latihan
              <span className={`ml-2 px-1.5 py-0.5 rounded-md text-[9px] ${activeTab === 'trainings' ? 'bg-blue-50 text-blue-500' : 'bg-slate-200 text-slate-500'}`}>{filteredTrainings.length}</span>
            </button>
            <button
              onClick={() => setActiveTab('achievements')}
              className={`flex-1 sm:flex-none flex items-center justify-center gap-2 py-2.5 px-6 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'achievements' ? 'bg-white text-blue-600 shadow-sm border border-slate-200/50' : 'text-slate-500 hover:text-slate-700'}`}
            >
              Modul Pencapaian
              <span className={`ml-2 px-1.5 py-0.5 rounded-md text-[9px] ${activeTab === 'achievements' ? 'bg-blue-50 text-blue-500' : 'bg-slate-200 text-slate-500'}`}>{filteredAchievements.length}</span>
            </button>
          </div>

          <div className="relative">
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="w-full sm:w-auto pl-10 pr-10 py-2.5 bg-slate-100 border border-slate-200 rounded-2xl text-[10px] font-black uppercase tracking-widest appearance-none focus:outline-hidden focus:ring-2 focus:ring-blue-500 shadow-inner"
            >
              <option value="all">Semua Tahun</option>
              {availableYears.map(year => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
            <Calendar size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <ChevronDown size={14} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          </div>
        </div>

        {activeTab === 'achievements' && filteredAchievements.length > 0 && (
          <button
            onClick={downloadBulkPDF}
            disabled={generatingPdf}
            className="w-full sm:w-auto px-6 py-2.5 bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-slate-800 transition-all active:scale-95 disabled:opacity-50 shadow-lg shadow-slate-900/10"
          >
            {generatingPdf ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
            PDF Laporan {selectedYear === 'all' ? 'Semua' : selectedYear}
          </button>
        )}
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'trainings' ? (
          <motion.div
            key="trainings"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="grid grid-cols-1 gap-4"
          >
            {filteredTrainings.length === 0 && !loading && (
              <div className="text-center py-24 bg-white border border-slate-200 rounded-3xl">
                <p className="text-slate-300 font-black uppercase tracking-widest text-[10px]">Tiada rekod latihan dijumpai.</p>
              </div>
            )}
            {filteredTrainings.map((t) => (
              <RecordCard 
                key={t.id} 
                record={t} 
                onDelete={() => { handleDelete(t.id!, 'trainings'); }} 
                onEdit={() => setEditingTraining(t)}
              />
            ))}
          </motion.div>
        ) : (
          <motion.div
            key="achievements"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="grid grid-cols-1 gap-4"
          >
            {filteredAchievements.length === 0 && !loading && (
              <div className="text-center py-24 bg-white border border-slate-200 rounded-3xl">
                <p className="text-slate-300 font-black uppercase tracking-widest text-[10px]">Tiada rekod pencapaian dijumpai mengikut tahun.</p>
              </div>
            )}
            {filteredAchievements.map((a) => (
              <AchievementCard 
                key={a.id} 
                record={a} 
                onDelete={() => { handleDelete(a.id!, 'achievements'); }} 
                onEdit={() => setEditingAchievement(a)}
                onView={() => setSelectedAchievement(a)}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selectedAchievement && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedAchievement(null)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-2xl bg-white rounded-[2.5rem] shadow-2xl p-6 sm:p-10 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex justify-between items-start mb-8">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="px-3 py-1 bg-green-50 text-green-600 rounded-xl text-[10px] font-black uppercase tracking-widest border border-green-100">
                    {selectedAchievement.category}
                  </span>
                  {selectedAchievement.level && (
                    <span className="px-3 py-1 bg-blue-50 text-blue-600 rounded-xl text-[10px] font-black uppercase tracking-widest border border-blue-100">
                      {selectedAchievement.level}
                    </span>
                  )}
                </div>
                <button
                  onClick={() => setSelectedAchievement(null)}
                  className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400"
                >
                  <ChevronDown size={24} />
                </button>
              </div>

              <h2 className="text-3xl font-black text-slate-900 tracking-tighter leading-tight mb-4 uppercase">
                {selectedAchievement.title}
              </h2>

              <div className="flex flex-wrap gap-6 mb-8 text-sm font-bold text-slate-500 uppercase tracking-widest">
                <div className="flex items-center gap-2">
                  <Calendar size={16} className="text-blue-500" />
                  {selectedAchievement.date}
                </div>
                {selectedAchievement.type && (
                  <div className="flex items-center gap-2">
                    <Verified size={16} className="text-blue-500" />
                    {selectedAchievement.type}
                  </div>
                )}
              </div>

              {selectedAchievement.achievement && (
                <div className="bg-blue-50 rounded-2xl p-6 border border-blue-100 mb-8">
                  <p className="text-xs font-black text-blue-600 uppercase tracking-widest mb-1">Status Pencapaian</p>
                  <p className="text-xl font-black text-blue-900 italic">{selectedAchievement.achievement}</p>
                </div>
              )}

              {selectedAchievement.certificateUrl && (
                <div className="space-y-4">
                  <p className="text-sm font-black text-slate-400 uppercase tracking-widest">Laporan Gambar / Sijil</p>
                  <div className="rounded-3xl overflow-hidden shadow-xl border border-slate-100 bg-slate-50 p-2">
                    <img 
                      src={selectedAchievement.certificateUrl} 
                      alt="Sijil" 
                      className="w-full h-auto rounded-2xl"
                    />
                  </div>
                </div>
              )}

              <div className="mt-10 flex gap-3">
                <button
                  onClick={() => {
                    setEditingAchievement(selectedAchievement);
                    setSelectedAchievement(null);
                  }}
                  className="flex-1 py-4 bg-slate-900 text-white rounded-2xl font-black uppercase tracking-widest text-[11px] hover:bg-slate-800 transition-all flex items-center justify-center gap-2"
                >
                  <Edit3 size={16} /> Kemaskini Rekod
                </button>
                <button
                  onClick={() => setSelectedAchievement(null)}
                  className="px-8 py-4 bg-slate-100 text-slate-600 rounded-2xl font-black uppercase tracking-widest text-[11px] hover:bg-slate-200 transition-all"
                >
                  Tutup
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface RecordCardProps {
  record: TrainingRecord;
  onDelete: () => void;
  onEdit: () => void;
}

const RecordCard: React.FC<RecordCardProps> = ({ record, onDelete, onEdit }) => {
  return (
    <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm hover:shadow-md transition-all group overflow-hidden">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-[9px] font-black uppercase tracking-widest px-2.5 py-1 bg-slate-100 text-slate-500 rounded-lg border border-slate-200">
              {record.mainCategory}
            </span>
            {record.subCategory && (
              <span className="text-[9px] font-black uppercase tracking-widest px-2.5 py-1 bg-blue-50 text-blue-600 rounded-lg border border-blue-100">
                {record.subCategory}
              </span>
            )}
          </div>
          <h3 className="text-xl font-bold text-slate-900 leading-none tracking-tight group-hover:text-blue-600 transition-colors">{record.title}</h3>
          
          <div className="flex flex-wrap gap-x-6 gap-y-3 mt-5 text-[11px] text-slate-500 font-bold uppercase tracking-wider">
            <div className="flex items-center gap-2"><Calendar size={12} className="text-slate-300"/> {record.startDate} {record.endDate ? ` — ${record.endDate}` : ''}</div>
            {record.venue && <div className="flex items-center gap-2"><MapPin size={12} className="text-slate-300"/> {record.venue}</div>}
            {(record.durationHours || record.durationMinutes) ? (
              <div className="flex items-center gap-2"><Clock size={12} className="text-slate-300"/> {record.durationHours || 0}J {record.durationMinutes || 0}M</div>
            ) : null}
            {record.organizer && <div className="flex items-center gap-2"><Building2 size={12} className="text-slate-300"/> {record.organizer}</div>}
          </div>
        </div>

        <div className="flex gap-2 ml-4">
          <button 
            onClick={onEdit}
            className="p-3 text-slate-300 hover:text-blue-500 hover:bg-blue-50 rounded-2xl transition-all active:scale-90"
            title="Kemaskini"
          >
            <Edit3 size={20} />
          </button>
          <button 
            onClick={onDelete}
            className="p-3 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-2xl transition-all active:scale-90"
            title="Padam"
          >
            <Trash2 size={20} />
          </button>
        </div>
      </div>
    </div>
  );
};

interface AchievementCardProps {
  record: AchievementRecord;
  onDelete: () => void;
  onEdit: () => void;
  onView: () => void;
}

const AchievementCard: React.FC<AchievementCardProps> = ({ record, onDelete, onEdit, onView }) => {
  return (
    <div 
      onClick={onView}
      className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm hover:shadow-md transition-all group overflow-hidden cursor-pointer"
    >
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
        <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-400 shadow-inner border border-slate-200 shrink-0 group-hover:text-blue-500 group-hover:bg-blue-50 group-hover:border-blue-100 transition-all">
          {record.category === 'Anugerah' && <Award size={32} />}
          {record.category === 'Pertandingan' && <Trophy size={32} />}
          {(record.category === 'Persijilan' || record.category === 'Pengiktirafan') && <Verified size={32} />}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="text-[9px] font-black uppercase tracking-widest px-2.5 py-1 bg-green-50 text-green-600 rounded-lg border border-green-100">
              {record.category}
            </span>
            {record.level && (
              <span className="text-[9px] font-black uppercase tracking-widest px-2.5 py-1 bg-blue-50 text-blue-600 rounded-lg border border-blue-100">
                {record.level}
              </span>
            )}
            {record.type && <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{record.type}</span>}
          </div>
          <h3 className="text-2xl font-black text-slate-900 truncate tracking-tighter leading-none group-hover:text-blue-600 transition-colors uppercase">{record.title}</h3>
          <div className="flex items-center gap-5 mt-3 text-[11px] text-slate-500 font-bold uppercase tracking-wider">
             <div className="flex items-center gap-2"><Calendar size={12} className="text-slate-300"/> {record.date}</div>
             {record.achievement && <div className="flex items-center gap-2 text-amber-600 font-black bg-amber-50 px-2 py-0.5 rounded-lg border border-amber-100">{record.achievement}</div>}
          </div>
        </div>

        <div className="flex gap-1.5 shrink-0 ml-auto sm:ml-0" onClick={e => e.stopPropagation()}>
          <button 
            onClick={(e) => { e.stopPropagation(); onEdit(); }}
            className="p-4 bg-slate-50 text-slate-400 hover:bg-blue-600 hover:text-white rounded-2xl transition-all active:scale-90 shadow-sm"
            title="Kemaskini"
          >
            <Edit3 size={22} />
          </button>
          <button 
            onClick={(e) => { e.stopPropagation(); onDelete(); }}
            className="p-4 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-2xl transition-all active:scale-90"
            title="Padam"
          >
            <Trash2 size={22} />
          </button>
        </div>
      </div>
    </div>
  );
};
