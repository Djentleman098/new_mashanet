import React from 'react';
import { Hammer, Sparkles, ArrowRight, ShieldCheck } from 'lucide-react';

export const UnderConstructionPage = ({
  title = 'עמוד בבנייה',
  subtitle = 'העמוד נמצא כעת בשלבי אפיון, פיתוח והזנת תכנים.',
  badge = 'בפיתוח',
  icon: Icon = Hammer,
  onGoHome,
}) => {
  return (
    <div className="w-full min-h-[65vh] flex items-center justify-center p-4 sm:p-8" dir="rtl">
      <div className="w-full max-w-2xl bg-white border border-[#c9a24a]/35 rounded-3xl shadow-xl p-8 sm:p-12 text-center relative overflow-hidden">
        {/* Background Decorative Pattern */}
        <div className="absolute top-0 right-0 w-48 h-48 bg-[#c9a24a]/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-[#1b2557]/10 rounded-full blur-3xl pointer-events-none" />

        {/* Central Icon */}
        <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-[#1b2557] to-[#0f1c3c] border-2 border-[#c9a24a] text-[#e2c27a] flex items-center justify-center mx-auto mb-6 shadow-xl">
          <Icon className="w-10 h-10 stroke-[1.75]" />
        </div>

        {/* Badge */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#fbf3e4] text-[#8c6b1f] border border-[#c9a24a]/40 text-xs font-bold mb-3">
          <Sparkles className="w-3.5 h-3.5" />
          <span>{badge}</span>
        </div>

        {/* Title & Subtitle */}
        <h1 className="text-2xl sm:text-4xl font-black text-[#0f1c3c] font-serif mb-3 leading-snug">
          {title}
        </h1>
        <p className="text-sm sm:text-base text-slate-600 max-w-lg mx-auto leading-relaxed mb-8">
          {subtitle}
        </p>

        {/* Status Box */}
        <div className="bg-[#fbfaf6] border border-slate-200 rounded-2xl p-4 sm:p-5 text-right mb-8 flex items-start gap-3.5 text-xs text-slate-700 leading-relaxed">
          <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <div className="font-bold text-[#0f1c3c] mb-0.5">פיתוח מערכתי מבוקר</div>
            <div>
              המערך הטכנולוגי של חיל משאבי האנוש פועל להשלמת המודול בהתאם לסטנדרטים המבצעיים ולדרישות האבטחה.
            </div>
          </div>
        </div>

        {/* Back to Home Button */}
        {onGoHome && (
          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-[#1b2557] to-[#0f1c3c] hover:from-[#243577] hover:to-[#172a59] text-[#e2c27a] border-2 border-[#c9a24a] font-bold text-sm shadow-md transition-all cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            <span>חזרה לעמוד הראשי</span>
          </button>
        )}
      </div>
    </div>
  );
};
