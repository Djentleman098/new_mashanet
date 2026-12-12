import React from 'react';
import { Hammer, ArrowRight, ShieldCheck } from 'lucide-react';

export const UnderConstructionPage = ({
  title = 'עמוד בבנייה',
  subtitle = 'העמוד נמצא כעת בשלבי אפיון, פיתוח והזנת תכנים.',
  badge = 'בפיתוח',
  icon: Icon = Hammer,
  onGoHome,
}) => {
  return (
    <div className="w-full min-h-[65vh] flex items-center justify-center p-4 sm:p-8" dir="rtl">
      <div className="w-full max-w-xl bg-white border border-[#c9a24a]/35 rounded-2xl shadow-lg p-8 sm:p-10 text-center relative overflow-hidden">
        {/* Central Icon */}
        <div className="w-16 h-16 rounded-xl bg-[#0f1c3c] border border-[#c9a24a] text-[#e2c27a] flex items-center justify-center mx-auto mb-5 shadow-sm">
          <Icon className="w-8 h-8 stroke-[1.75]" />
        </div>

        {/* Badge */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#fbf3e4] text-[#8c6b1f] border border-[#c9a24a]/40 text-xs font-semibold mb-3">
          <span>{badge}</span>
        </div>

        {/* Title & Subtitle */}
        <h1 className="text-2xl sm:text-3xl font-bold text-[#0f1c3c] font-serif mb-2.5 leading-snug">
          {title}
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto leading-relaxed mb-6">
          {subtitle}
        </p>

        {/* Back to Home Button */}
        {onGoHome && (
          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0f1c3c] hover:bg-[#172a59] text-[#e2c27a] border border-[#c9a24a] font-semibold text-xs sm:text-sm shadow-xs transition-colors duration-150 cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            <span>חזרה לעמוד הראשי</span>
          </button>
        )}
      </div>
    </div>
  );
};
