import React, { useState, useEffect, useCallback } from 'react';
import { Award, Edit3, X } from 'lucide-react';
import { api } from '../../api/axiosClient';
import { KamsharModal } from '../modals/KamsharModal';

export const CommanderMessageCard = ({ canEdit = false }) => {
  const [message, setMessage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isKamsharOpen, setIsKamsharOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editFilePath, setEditFilePath] = useState('');
  const [saving, setSaving] = useState(false);

  // טעינה מהשרת דרך api.crud
  const fetchMessage = useCallback(async () => {
    try {
      const list = await api.crud.list('commander_message');
      const active = list[0] || null;
      setMessage(active);
      if (active) {
        setEditTitle(active.title);
        setEditDesc(active.description || '');
        setEditFilePath(active.file_path || '');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMessage();
  }, [fetchMessage]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (message?.uuid) {
        await api.crud.update('commander_message', message.uuid, {
          title: editTitle,
          description: editDesc,
          file_path: editFilePath,
        });
      } else {
        await api.crud.create('commander_message', {
          title: editTitle,
          description: editDesc,
          file_path: editFilePath,
        });
      }
      setIsEditOpen(false);
      await fetchMessage();
    } finally {
      setSaving(false);
    }
  };

  const title = message?.title || 'דבר קמש"ר ורח"ט הנפגעים';
  const desc = message?.description || '"אנשי המשא"ן והנפגעים הם המצפן האנושי והמוסרי של צה"ל. מרכז הידע החילי משא"נט מעמיד לרשותכם את כלל התורה, הפקודות והאסמכתאות ברציפות ובשקיפות מלאה."';
  const imgSrc = message?.file_path || 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/bb/Tag-shalishut-new.png/120px-Tag-shalishut-new.png';

  return (
    <>
      <div 
        className="h-full flex flex-col justify-between bg-gradient-to-b from-white via-slate-50 to-[#F0F7FF] rounded-2xl border border-[#DCE7F3] hover:border-[#00A8E8] shadow-sm hover:shadow-md transition-all p-6 relative overflow-hidden group cursor-pointer"
        onClick={() => setIsKamsharOpen(true)}
      >
        {/* פס עליון זהוב-כחול ממלכתי */}
        <div className="absolute top-0 right-0 left-0 h-1 bg-gradient-to-l from-amber-500 via-[#00A8E8] to-[#08223A]" />

        {/* סימן מרכאות ברקע */}
        <span className="absolute -left-2 -bottom-6 text-8xl font-serif text-slate-200/50 pointer-events-none select-none">
          “
        </span>

        {/* חלק עליון: תגית רשמית, סמל וכותרת */}
        <div className="flex flex-col items-center text-center">
          <div className="w-full flex items-center justify-between mb-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold shadow-2xs">
              <Award className="w-3.5 h-3.5 text-amber-600" />
              איגרת פיקודית
            </span>

            {canEdit && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setIsEditOpen(true);
                }}
                className="p-1.5 text-slate-400 hover:text-[#00A8E8] hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                title="עריכת דבר קמש״ר"
              >
                <Edit3 className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* תמונת / סמל מפקד רשמי */}
          <div className="relative w-24 h-24 rounded-2xl bg-gradient-to-br from-[#123E66] to-[#08223A] border-2 border-amber-400/60 shadow-lg flex flex-col items-center justify-center mb-4 overflow-hidden group-hover:scale-102 transition-transform">
            <img 
              src={imgSrc}
              alt="סמל קמש״ר"
              className="w-14 h-14 object-contain mb-1"
              onError={(e) => {
                e.target.style.display = 'none';
              }}
            />
            <span className="absolute bottom-1 right-2 left-2 bg-[#08223A]/90 text-amber-300 text-[10px] font-bold text-center py-0.5 rounded-md">
              קמש"ר
            </span>
          </div>

          <h3 className="text-base font-bold text-[#08223A] group-hover:text-[#0C3B60] transition-colors mb-1">
            {title}
          </h3>
          <span className="text-xs font-semibold text-[#125488]">
            תת-אלוף • מפקד חיל המשא"ן
          </span>
        </div>

        {/* תוכן המסר - מתוח לגובה הכרטיס */}
        <div className="my-6 px-1 flex-1 flex items-center">
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed text-center font-normal italic relative z-10">
            {desc}
          </p>
        </div>

        {/* כפתור תחתון לקריאת האיגרת */}
        <div className="pt-4 border-t border-slate-200/80 w-full flex justify-center">
          <span className="w-full py-2.5 px-4 bg-[#0C3B60] group-hover:bg-[#00A8E8] text-white text-xs font-bold rounded-xl transition-all shadow-xs text-center flex items-center justify-center gap-1.5">
            <span>לקריאת האיגרת המלאה</span>
            <span className="text-amber-300">←</span>
          </span>
        </div>
      </div>

      {/* Embedded Kamshar Full Letter Modal */}
      <KamsharModal
        isOpen={isKamsharOpen}
        onClose={() => setIsKamsharOpen(false)}
      />

      {/* Embedded Edit Modal */}
      {isEditOpen && (
        <div className="fixed inset-0 bg-[#08223A]/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-lg rounded-2xl p-6 shadow-2xl border border-slate-200 relative text-right">
            <button
              onClick={() => setIsEditOpen(false)}
              className="absolute top-5 left-5 text-slate-400 hover:text-slate-700 p-1 rounded-full hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-bold text-base text-[#08223A] mb-4">
              עריכת דבר קמש"ר (טבלת commander_message)
            </h3>

            <form onSubmit={handleSave} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-[#08223A] mb-1">כותרת (title)</label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full bg-[#F8FAFC] border border-slate-300 rounded-xl p-2.5 outline-none focus:border-[#00A8E8]"
                />
              </div>

              <div>
                <label className="block font-bold text-[#08223A] mb-1">תמונה / קישור (file_path)</label>
                <input
                  type="text"
                  value={editFilePath}
                  onChange={(e) => setEditFilePath(e.target.value)}
                  className="w-full bg-[#F8FAFC] border border-slate-300 rounded-xl p-2.5 outline-none focus:border-[#00A8E8]"
                />
              </div>

              <div>
                <label className="block font-bold text-[#08223A] mb-1">נוסח האיגרת (description)</label>
                <textarea
                  rows={4}
                  required
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="w-full bg-[#F8FAFC] border border-slate-300 rounded-xl p-2.5 outline-none focus:border-[#00A8E8]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsEditOpen(false)}
                  className="px-4 py-2 text-slate-600 hover:text-[#0f1c3c] font-semibold bg-white border border-slate-300 hover:border-[#c9a24a] rounded-xl cursor-pointer transition-all shadow-2xs"
                >
                  ביטול
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-[#0f1c3c] hover:bg-[#1b2557] text-[#e2c27a] font-bold rounded-xl border border-[#c9a24a]/50 transition-all shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'שומר בשרת...' : 'שמור שינויים'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
