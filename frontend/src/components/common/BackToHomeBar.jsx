import React from 'react';
import { ArrowRight } from 'lucide-react';

export const BackToHomeBar = ({ onGoHome }) => {
  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-5 lg:px-6 pt-3 pb-1 flex justify-start" dir="rtl">
      <button
        type="button"
        onClick={onGoHome}
        className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-white hover:bg-[#faeed0]/60 text-[#0f1c3c] border border-slate-300 hover:border-[#c9a24a] rounded-lg text-xs font-semibold cursor-pointer transition-colors duration-150 shadow-2xs"
      >
        <ArrowRight className="w-3.5 h-3.5 text-[#8c6b1f]" />
        <span>חזרה לעמוד הראשי</span>
      </button>
    </div>
  );
};
