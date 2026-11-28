import React, { useState, useEffect } from 'react';
import { X, Save, Edit3 } from 'lucide-react';

export const EditContentModal = ({
  isOpen,
  onClose,
  title,
  initialValue = '',
  fieldLabel,
  onSave,
}) => {
  const [value, setValue] = useState(initialValue);

  useEffect(() => {
    setValue(initialValue);
  }, [initialValue, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!value.trim()) return;
    onSave(value.trim());
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-[#08223A]/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-lg rounded-2xl p-6 shadow-2xl border border-slate-200 relative text-right">
        <button
          onClick={onClose}
          className="absolute top-5 left-5 text-slate-400 hover:text-slate-700 p-1 rounded-full hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 mb-4 pb-2 border-b border-slate-100">
          <Edit3 className="w-5 h-5 text-[#00A8E8]" />
          <h3 className="text-base font-bold text-[#08223A]">{title}</h3>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="block text-xs font-bold text-[#08223A] mb-1.5">
              {fieldLabel}
            </label>
            <textarea
              rows={4}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              className="w-full bg-[#F8FAFC] border border-slate-300 rounded-xl p-3 text-xs sm:text-sm text-[#0A1E32] outline-none focus:border-[#00A8E8] resize-none"
              placeholder="הזן תוכן מעודכן..."
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full border border-slate-300 hover:border-[#c9a24a] text-xs font-semibold text-slate-700 hover:bg-[#fbfaf6] transition-all cursor-pointer shadow-2xs"
            >
              ביטול
            </button>
            <button
              type="submit"
              className="flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#0f1c3c] hover:bg-[#1b2557] text-[#e2c27a] border border-[#c9a24a]/50 text-xs font-bold transition-all shadow-xs cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>שמירת עדכון</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
