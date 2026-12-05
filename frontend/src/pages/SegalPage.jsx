import React, { useState, useEffect, useMemo } from 'react';
import { LayoutDashboard, FileText, Download, Eye, Calendar, Award, ChevronLeft, Loader2, Sparkles } from 'lucide-react';
import { PageHeroHeader } from '../components/common/PageHeroHeader';
import { PdfPreviewModal } from '../components/modals/PdfPreviewModal';
import { api } from '../api/axiosClient';
import { triggerDocumentDownload } from '../utils/fileActions';

export const SegalPage = () => {
  const [activeTab, setActiveTab] = useState('dashboards'); // 'dashboards' | 'commands'
  const [dashboards, setDashboards] = useState([]);
  const [commands, setCommands] = useState([]);
  const [selectedDashboard, setSelectedDashboard] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await api.loader.loadScreen('screen_segal');
        if (mounted) {
          const fetchedDashboards = res.data?.dashboards || res.data?.segal_dashboards || [];
          const fetchedCommands = res.data?.military_commands || res.data?.items || [];
          setDashboards(fetchedDashboards);
          setCommands(fetchedCommands);
          if (fetchedDashboards.length > 0) {
            setSelectedDashboard(fetchedDashboards[0]);
          }
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const segalVisual = (
    <div className="as-mon" aria-hidden="true">
      <div className="as-scr">
        <span className="as-dot" />
        <span className="as-bar1" />
        <span className="as-bar2" />
      </div>
      <span className="as-stand" />
      <span className="as-base" />
    </div>
  );

  return (
    <div className="pk as segal-page-container w-full pb-12" dir="rtl">
      {/* כותרת ראשית ללא שורת חיפוש בהתאם לדרישה */}
      <PageHeroHeader
        title="סגל חיל משאבי האנוש"
        subtitle="פורטל סגל המשא״ן: דש״בים, תמונת מצב חילית, פקודות ונהלי סגל מחייבים."
        visual={segalVisual}
        extraClassName="mb-6"
      />

      <div className="max-w-[1240px] mx-auto px-4 sm:px-6">
        {/* 2 Primary Sub-Tabs: דש"בים | פקודות חייליות בדומה למסך מערכות */}
        <div
          className="flex items-center gap-2 p-1.5 bg-white border border-slate-200 rounded-2xl shadow-xs mb-6 w-full sm:w-fit"
          role="tablist"
          aria-label="תתי טאבים במסך סגל"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'dashboards'}
            onClick={() => setActiveTab('dashboards')}
            className={`flex-1 sm:flex-initial px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap ${
              activeTab === 'dashboards'
                ? 'bg-gradient-to-r from-[#1b2557] to-[#0f1c3c] text-[#e2c27a] border border-[#c9a24a] shadow-sm'
                : 'text-slate-600 hover:text-[#0f1c3c] hover:bg-slate-100'
            }`}
          >
            <LayoutDashboard className="w-4 h-4" />
            <span>דש״בים וגאנטים</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'commands'}
            onClick={() => setActiveTab('commands')}
            className={`flex-1 sm:flex-initial px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap ${
              activeTab === 'commands'
                ? 'bg-gradient-to-r from-[#1b2557] to-[#0f1c3c] text-[#e2c27a] border border-[#c9a24a] shadow-sm'
                : 'text-slate-600 hover:text-[#0f1c3c] hover:bg-slate-100'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>פקודות והנחיות סגל</span>
          </button>
        </div>

        {loading ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-16 flex flex-col items-center justify-center gap-2 text-slate-400 text-xs">
            <Loader2 className="w-6 h-6 animate-spin text-[#c9a24a]" />
            <span>טוען נתוני סגל...</span>
          </div>
        ) : activeTab === 'dashboards' ? (
          /* TAB 1: דש"בים - מבנה דומה לדבר המפקד עם תפריט ימני ותצוגת גאנט/תמונה */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Sidebar list of dashboards (Right in RTL) */}
            <div className="lg:col-span-4 bg-white border border-slate-200/90 rounded-2xl p-3 shadow-xs space-y-2">
              <div className="p-2 border-b border-slate-100 flex items-center justify-between">
                <span className="text-xs font-bold text-[#0f1c3c]">לוחות וגאנטים ({dashboards.length})</span>
                <Sparkles className="w-3.5 h-3.5 text-[#c9a24a]" />
              </div>
              <div className="space-y-1.5 max-h-[640px] overflow-y-auto pl-1">
                {dashboards.map((dash) => {
                  const isSelected = selectedDashboard?.uuid === dash.uuid;
                  return (
                    <button
                      key={dash.uuid}
                      type="button"
                      onClick={() => setSelectedDashboard(dash)}
                      className={`w-full text-right p-3 rounded-xl transition-all cursor-pointer flex flex-col gap-1 border ${
                        isSelected
                          ? 'bg-gradient-to-r from-[#1b2557] to-[#0f1c3c] text-white border-[#c9a24a] shadow-xs'
                          : 'bg-[#fbfaf6] hover:bg-slate-100 text-slate-700 border-slate-200/70'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span className={`text-xs font-bold ${isSelected ? 'text-[#e2c27a]' : 'text-[#0f1c3c]'}`}>
                          {dash.title}
                        </span>
                        <ChevronLeft className={`w-3.5 h-3.5 ${isSelected ? 'text-[#e2c27a]' : 'text-slate-400'}`} />
                      </div>
                      {dash.description && (
                        <p className={`text-[11px] line-clamp-1 ${isSelected ? 'text-slate-300' : 'text-slate-500'}`}>
                          {dash.description}
                        </p>
                      )}
                    </button>
                  );
                })}
                {dashboards.length === 0 && (
                  <div className="p-8 text-center text-xs text-slate-400">
                    טרם הוזנו דש״בים לסגל במערכת.
                  </div>
                )}
              </div>
            </div>

            {/* Dashboard Display Stage */}
            <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col gap-4">
              {selectedDashboard ? (
                <>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#8c6b1f] mb-1">
                        <Award className="w-4 h-4" />
                        <span>לוח גאנט משא״ן פעיל</span>
                      </div>
                      <h2 className="text-xl font-black text-[#0f1c3c] font-serif">
                        {selectedDashboard.title}
                      </h2>
                    </div>

                    {selectedDashboard.file_path && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setPreviewDoc(selectedDashboard)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-[#0f1c3c] border border-slate-200 transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5 text-[#8c6b1f]" />
                          <span>צפייה מוגדלת</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => triggerDocumentDownload(selectedDashboard, 'סגל')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-[#0f1c3c] hover:bg-[#1b2557] text-[#e2c27a] border border-[#c9a24a]/50 transition-colors cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>הורדת קובץ</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {selectedDashboard.description && (
                    <p className="text-xs text-slate-600 leading-relaxed bg-[#fbfaf6] p-3 rounded-xl border border-slate-200/80">
                      {selectedDashboard.description}
                    </p>
                  )}

                  {/* Visual Image / Gantt Stage */}
                  <div className="w-full rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 relative min-h-[380px] flex items-center justify-center">
                    {selectedDashboard.file_path ? (
                      <img
                        src={api.file.getPreviewUrl(selectedDashboard.file_path)}
                        alt={selectedDashboard.title}
                        className="w-full h-auto max-h-[680px] object-contain rounded-xl select-none"
                      />
                    ) : (
                      <div className="text-center p-12 text-slate-400 text-xs">
                        <LayoutDashboard className="w-10 h-10 mx-auto mb-2 opacity-30 text-[#0f1c3c]" />
                        <span>לדש״ב זה לא צורפה תמונת גאנט.</span>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="p-16 text-center text-xs text-slate-400">
                  בחר דש״ב מהתפריט לצפייה.
                </div>
              )}
            </div>
          </div>
        ) : (
          /* TAB 2: רשימת פקודות - בדומה לתורה עם Preview והורדה */
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="p-4 sm:px-6 border-b border-slate-200 bg-gradient-to-l from-[#fbfaf6] to-white flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold text-[#8c6b1f] mb-0.5">
                  <FileText className="w-4 h-4" />
                  <span>ספריית פקודות סגל מחייבות</span>
                </div>
                <h3 className="text-lg font-black text-[#0f1c3c] font-serif">
                  פקודות והנחיות סגל רשמיות
                </h3>
              </div>
              <span className="text-xs font-bold text-[#0f1c3c] bg-[#e2c27a]/20 border border-[#c9a24a]/40 px-3 py-1 rounded-full">
                {commands.length} פקודות
              </span>
            </div>

            {commands.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {commands.map((cmd) => (
                  <div
                    key={cmd.uuid}
                    className="p-4 sm:px-6 hover:bg-[#fbfaf6] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-xl bg-[#0f1c3c]/10 text-[#0f1c3c] flex items-center justify-center shrink-0 mt-0.5">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-[#0f1c3c] font-serif">{cmd.title}</h4>
                        {cmd.description && (
                          <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{cmd.description}</p>
                        )}
                        {cmd.document_date && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 font-mono mt-1">
                            <Calendar className="w-3 h-3" />
                            {new Date(cmd.document_date).toLocaleDateString('he-IL')}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={() => setPreviewDoc(cmd)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-100 hover:bg-slate-200 text-[#0f1c3c] border border-slate-200 transition-colors cursor-pointer"
                        title="צפייה מקדימה בפקודה"
                      >
                        <Eye className="w-3.5 h-3.5 text-[#8c6b1f]" />
                        <span>צפייה</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => triggerDocumentDownload(cmd, 'סגל')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#0f1c3c] hover:bg-[#1b2557] text-[#e2c27a] border border-[#c9a24a]/50 transition-colors cursor-pointer shadow-2xs"
                        title="הורדת קובץ הפקודה"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>הורדה</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-16 text-center text-xs text-slate-400">
                לא נמצאו פקודות סגל במערכת.
              </div>
            )}
          </div>
        )}
      </div>

      {/* PDF / Image Preview Modal */}
      {previewDoc && (
        <PdfPreviewModal
          isOpen={Boolean(previewDoc)}
          onClose={() => setPreviewDoc(null)}
          title={previewDoc.title || 'צפייה בפקודת סגל'}
          filePath={previewDoc.file_path}
          documentData={previewDoc}
          domainName="פקודות סגל"
        />
      )}
    </div>
  );
};
