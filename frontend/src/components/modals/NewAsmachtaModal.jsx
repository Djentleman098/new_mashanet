import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Send, AlertTriangle, Monitor } from 'lucide-react';

export const NewAsmachtaModal = ({
  isOpen,
  onClose,
  onSubmit,
  lookups = { reference_types: [], domains: [], subjects: [] },
  currentUserRole,
}) => {
  const [referenceTypeUuid, setReferenceTypeUuid] = useState(
    lookups.reference_types?.[0]?.uuid || ''
  );
  const [domainUuid, setDomainUuid] = useState(
    lookups.domains?.[0]?.uuid || ''
  );
  const [subjectUuid, setSubjectUuid] = useState(
    lookups.subjects?.[0]?.uuid || ''
  );
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 16));
  const [endDate, setEndDate] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!referenceTypeUuid && lookups.reference_types?.length > 0) {
      setReferenceTypeUuid(lookups.reference_types[0].uuid);
    }
    if (!domainUuid && lookups.domains?.length > 0) {
      setDomainUuid(lookups.domains[0].uuid);
    }
    if (!subjectUuid && lookups.subjects?.length > 0) {
      setSubjectUuid(lookups.subjects[0].uuid);
    }
  }, [lookups]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('נא למלא כותרת ברורה לאסמכתא/תקלה');
      return;
    }
    if (!description.trim()) {
      setError('נא למלא תיאור מפורט');
      return;
    }
    if (!referenceTypeUuid) {
      setError('נא לבחור סוג אסמכתא מתוך הרשימה');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        title: title.trim(),
        description: description.trim(),
        reference_type_uuid: referenceTypeUuid,
        start_date: new Date(startDate).toISOString(),
        end_date: endDate ? new Date(endDate).toISOString() : undefined,
        domain_uuids: domainUuid ? [domainUuid] : [],
        subject_uuids: subjectUuid ? [subjectUuid] : [],
      });

      setTitle('');
      setDescription('');
      setError('');
      onClose();
    } catch (err) {
      setError(err?.message || 'שגיאה בשמירת האסמכתא');
    } finally {
      setIsSubmitting(false);
    }
  };

  const modalContent = (
    <div className="fixed inset-0 bg-[#08223A]/60 backdrop-blur-xs flex items-center justify-center p-4 z-[99995] animate-in fade-in duration-200" dir="rtl">
      <div className="bg-white w-full max-w-lg rounded-2xl p-6 shadow-2xl border border-slate-200 relative text-right">
        {/* כפתור סגירה */}
        <button
          onClick={onClose}
          className="absolute top-5 left-5 text-slate-400 hover:text-slate-700 p-1 rounded-full hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5 mb-1">
          <div className="w-8 h-8 rounded-lg bg-[#0f1c3c]/10 text-[#0f1c3c] border border-[#c9a24a]/30 flex items-center justify-center font-bold">
            <Monitor className="w-4 h-4 text-[#0f1c3c]" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-[#0f1c3c]">
              פרסום אסמכתא / תקלה במערכות המשא"ן
            </h3>
            <span className="text-[11px] text-slate-500 font-semibold">
              הרשאת מורשה: {currentUserRole || 'תוב"ם / אמל"ח מערכת'}
            </span>
          </div>
        </div>

        <p className="text-xs text-slate-500 mb-4 pr-1">
          ההודעה תישמר בטבלת references ותסונכרן דרך reference_domain ו-reference_subject לכלל היחידות.
        </p>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          {/* סוג אסמכתה מתוך reference_types (שמירת UUID) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-[#08223A] mb-1">
                סוג אסמכתא
              </label>
              <select
                value={referenceTypeUuid}
                onChange={(e) => setReferenceTypeUuid(e.target.value)}
                className="w-full bg-[#F8FAFC] border border-slate-300 rounded-xl px-2.5 py-2 text-slate-800 font-semibold outline-none focus:border-[#00A8E8]"
              >
                {lookups.reference_types?.map((rt) => (
                  <option key={rt.uuid} value={rt.uuid}>
                    {rt.title}
                  </option>
                ))}
              </select>
            </div>

            {/* עולם תוכן מתוך domains (שמירת UUID) */}
            <div>
              <label className="block font-bold text-[#08223A] mb-1">
                עולם תוכן
              </label>
              <select
                value={domainUuid}
                onChange={(e) => setDomainUuid(e.target.value)}
                className="w-full bg-[#F8FAFC] border border-slate-300 rounded-xl px-2.5 py-2 text-slate-800 font-semibold outline-none focus:border-[#00A8E8]"
              >
                {lookups.domains?.map((d) => (
                  <option key={d.uuid} value={d.uuid}>
                    {d.title}
                  </option>
                ))}
              </select>
            </div>

            {/* תחום/נושא מתוך subjects (שמירת UUID) */}
            <div>
              <label className="block font-bold text-[#08223A] mb-1">
                תחום / נושא
              </label>
              <select
                value={subjectUuid}
                onChange={(e) => setSubjectUuid(e.target.value)}
                className="w-full bg-[#F8FAFC] border border-slate-300 rounded-xl px-2.5 py-2 text-slate-800 font-semibold outline-none focus:border-[#00A8E8]"
              >
                {lookups.subjects?.map((s) => (
                  <option key={s.uuid} value={s.uuid}>
                    {s.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* כותרת - title */}
          <div>
            <label className="block font-bold text-[#08223A] mb-1">
              כותרת האסמכתא / התקלה *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="למשל: תקלת תקשורת בשרתי דו״ח 1"
              className="w-full bg-[#F8FAFC] border border-slate-300 rounded-xl px-3 py-2 text-slate-800 outline-none focus:border-[#00A8E8]"
            />
          </div>

          {/* פירוט - description */}
          <div>
            <label className="block font-bold text-[#08223A] mb-1">
              פירוט והנחיות לביצוע *
            </label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="פרט את מהות ההשבתה, שעות פעילות חלופיות או הנחיה ליחידות הקצה..."
              className="w-full bg-[#F8FAFC] border border-slate-300 rounded-xl p-3 text-slate-800 outline-none focus:border-[#00A8E8] resize-none"
            />
          </div>

          {/* טווח תאריכים: start_date ו-end_date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-[#08223A] mb-1">
                תחילת תוקף (start_date)
              </label>
              <input
                type="datetime-local"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full bg-[#F8FAFC] border border-slate-300 rounded-xl px-2.5 py-1.5 text-slate-800 outline-none focus:border-[#00A8E8]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#08223A] mb-1">
                סיום משוער (end_date - אופציונלי)
              </label>
              <input
                type="datetime-local"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full bg-[#F8FAFC] border border-slate-300 rounded-xl px-2.5 py-1.5 text-slate-800 outline-none focus:border-[#00A8E8]"
              />
            </div>
          </div>

          {/* כפתורי פעולה */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-slate-600 hover:text-[#0f1c3c] font-semibold rounded-xl bg-white border border-slate-300 hover:border-[#c9a24a] transition-all cursor-pointer shadow-2xs"
            >
              ביטול
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-1.5 px-5 py-2 bg-[#0f1c3c] hover:bg-[#1b2557] text-[#e2c27a] font-bold rounded-xl transition-all shadow-xs border border-[#c9a24a]/50 cursor-pointer disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isSubmitting ? 'שומר במערכת...' : 'פרסום ושמירה'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  return typeof document !== 'undefined'
    ? createPortal(modalContent, document.body)
    : modalContent;
};
