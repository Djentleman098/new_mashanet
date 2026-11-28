import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { X, FileText, Download, Bookmark, Check, ShieldCheck, ExternalLink } from 'lucide-react';
import { api } from '../../api/axiosClient';

export const DocumentModal = ({
  isOpen,
  onClose,
  item,
  domainName,
}) => {
  const [downloaded, setDownloaded] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');

  if (!isOpen || !item) return null;

  const filePath = item.file_path || null;
  const downloadUrl = api.file.getDownloadUrl(filePath);
  const previewUrl = api.file.getPreviewUrl(filePath);

  const handleDownload = () => {
    if (downloadUrl) {
      window.open(downloadUrl, '_blank');
    }
    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 2500);
  };

  const handlePreview = () => {
    if (previewUrl) {
      window.open(previewUrl, '_blank');
    }
  };

  const modalContent = (
    <div className="fixed inset-0 bg-[#08223A]/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 z-[99995] animate-in fade-in duration-200" dir="rtl">
      <div className="bg-white w-full max-w-2xl max-h-[85vh] rounded-2xl shadow-2xl border border-slate-200 flex flex-col text-right overflow-hidden">
        {/* Modal Top Bar */}
        <div className="bg-[#08223A] text-white px-5 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <FileText className="w-5 h-5 text-[#00A8E8]" />
            <div>
              <span className="text-[11px] text-sky-300 font-semibold">{domainName || 'ספריית תוכן'}</span>
              <h3 className="text-sm sm:text-base font-bold truncate max-w-md">{item.title}</h3>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setBookmarked(!bookmarked)}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                bookmarked ? 'bg-amber-500 text-white' : 'text-slate-300 hover:bg-white/10'
              }`}
              title="שמור במועדפים"
            >
              <Bookmark className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="text-slate-300 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-4 px-6 pt-3 border-b border-slate-200 text-xs font-semibold text-slate-600 shrink-0">
          <button
            onClick={() => setActiveTab('overview')}
            className={`pb-2.5 border-b-2 cursor-pointer transition-colors ${
              activeTab === 'overview'
                ? 'border-[#00A8E8] text-[#08223A] font-bold'
                : 'border-transparent hover:text-slate-900'
            }`}
          >
            תקציר ופרטי מסמך
          </button>
          <button
            onClick={() => setActiveTab('chapters')}
            className={`pb-2.5 border-b-2 cursor-pointer transition-colors ${
              activeTab === 'chapters'
                ? 'border-[#00A8E8] text-[#08223A] font-bold'
                : 'border-transparent hover:text-slate-900'
            }`}
          >
            ראשי פרקים
          </button>
          <button
            onClick={() => setActiveTab('fullText')}
            className={`pb-2.5 border-b-2 cursor-pointer transition-colors ${
              activeTab === 'fullText'
                ? 'border-[#00A8E8] text-[#08223A] font-bold'
                : 'border-transparent hover:text-slate-900'
            }`}
          >
            נוסח מקצועי מקוצר
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-6 overflow-y-auto flex-1 flex flex-col gap-4 text-xs sm:text-sm text-slate-700 leading-relaxed">
          {activeTab === 'overview' && (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#F8FAFC] border border-slate-200 p-3.5 rounded-xl">
                <div>
                  <span className="block text-[11px] text-slate-400 font-medium">סוג מסמך</span>
                  <span className="font-bold text-[#08223A]">{item.document_type_title || item.type || 'ספר תורה'}</span>
                </div>
                <div>
                  <span className="block text-[11px] text-slate-400 font-medium">מזהה טכני</span>
                  <span className="font-mono text-xs text-slate-700">{item.technical_title || item.uuid?.slice(0, 8) || 'מסמך'}</span>
                </div>
                <div>
                  <span className="block text-[11px] text-slate-400 font-medium">תאריך עדכון</span>
                  <span className="font-semibold text-slate-700">
                    {item.document_date ? new Date(item.document_date).toLocaleDateString('he-IL') : item.updated || '2026'}
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] text-slate-400 font-medium">סיווג ביטחוני</span>
                  <span className="font-bold text-amber-700">{item.classification || 'בלמ"ס'}</span>
                </div>
              </div>

              <div>
                <h4 className="font-bold text-[#08223A] mb-1.5 text-sm">מהות המסמך והנחיות עבודה</h4>
                <p className="text-slate-600 bg-slate-50 p-3.5 rounded-xl border border-slate-200/80">
                  {item.description || 'מסמך תורתי והנחיות עבודה לסגל המשא"ן.'}
                </p>
              </div>

              {filePath && (
                <div className="flex items-center justify-between p-3 bg-sky-50 border border-sky-200 rounded-xl">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-[#00A8E8]" />
                    <span className="text-xs font-semibold text-[#08223A]">קובץ מקור זמין לצפייה והורדה מאובטחת</span>
                  </div>
                  <button
                    onClick={handlePreview}
                    className="text-xs font-bold text-[#00A8E8] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <span>תצוגה מקדימה (Preview)</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
          )}

          {activeTab === 'chapters' && (
            <div className="space-y-2">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <span className="font-bold text-[#08223A]">פרק א': מבוא והגדרות סמכות</span>
                <p className="text-xs text-slate-500 mt-1">מטרות ההוראה, חלות על גדודי השדה ולוחות זמנים מחייבים.</p>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <span className="font-bold text-[#08223A]">פרק ב': תהליך הדיווח והרציפות המבצעית</span>
                <p className="text-xs text-slate-500 mt-1">אימות נתונים מול מפקדי פלוגות והזנות דיגיטליות.</p>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <span className="font-bold text-[#08223A]">פרק ג': מענה לחריגים ואירועי קצה</span>
                <p className="text-xs text-slate-500 mt-1">נהלי טיפול במקרי ניתוק קשר, תקלות מחשוב ואסמכתאות גיבוי.</p>
              </div>
            </div>
          )}

          {activeTab === 'fullText' && (
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2 text-xs leading-relaxed text-slate-700">
              <p className="font-semibold text-[#08223A]">הוראות ביצוע עיקריות:</p>
              <p>1. קצין המשא"ן היחידתי אמון על דיוק הדיווחים במערכת והעברתם לחתימת המפקד עד השעה היעודה.</p>
              <p>2. כל חריג נוכחות או פער מצבת יתועד באסמכתא רשמית בלבד ולא ייחשב כתקין ללא אישור מפקד בדרגת סא"ל ומעלה.</p>
              <p>3. במקרה של תקלת מחשוב ממושכת, תופעל תרגולת גיבוי ידנית באמצעות פנקסי שליש עד לחזרת המערכות.</p>
            </div>
          )}
        </div>

        {/* Modal Bottom Actions */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>מסמך מקור מבוקר ומאושר ע"י ענף תוה"ד</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleDownload}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer ${
                downloaded
                  ? 'bg-emerald-600 text-white'
                  : 'bg-[#0f1c3c] hover:bg-[#1b2557] text-[#e2c27a] border border-[#c9a24a]/50'
              }`}
            >
              {downloaded ? <Check className="w-4 h-4" /> : <Download className="w-4 h-4" />}
              <span>{downloaded ? 'הורדה הופעלה' : 'הורדת מסמך מלא'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined'
    ? createPortal(modalContent, document.body)
    : modalContent;
};
