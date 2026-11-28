import React from 'react';

export const Footer = ({ onNavigate }) => {
  return (
    <footer className="w-full bg-[#0F1C3C] border-t border-[#c9a24a]/20 py-8 px-4 sm:px-8 mt-auto">
      <div className="max-w-[1140px] mx-auto">
        <div className="hft2" dir="rtl">
          <div className="hft2-top">
            <button
              onClick={() => onNavigate('home')}
              className="hft2-brand cursor-pointer text-right"
              aria-label="משא״נט, לעמוד הבית"
            >
              <span className="hft2-logo">
                <img decoding="async" src="/img/hr-corps-logo.png" alt="לוגו חיל המשא״ן" />
              </span>
              <span className="hft2-name">
                <b>משא״נט</b>
                <small>מרכז הידע והפלטפורמה המרכזית של חיל המשא״ן</small>
              </span>
            </button>

            <span className="hft2-motto">מצוינים באנשים</span>

            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="hft2-360 cursor-pointer"
              title="פנייה למוקד משא״ן 360 ועמוד צור קשר"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" className="w-5 h-5 ml-1">
                <path
                  d="M3.5 20.5l1.3-4.2A8.5 8.5 0 1 1 8 19.3z"
                  fill="currentColor"
                  stroke="none"
                />
              </svg>
              פנייה למרכז משא״ן 360
            </button>
          </div>

          {/* Quick Nav Links Strip */}
          <div className="flex items-center justify-center gap-4 flex-wrap my-6 text-xs text-slate-300 font-semibold">
            <button onClick={() => onNavigate('home', 'commander')} className="hover:text-[#e2c27a] cursor-pointer">
              דבר המפקד
            </button>
            <span className="text-slate-600">•</span>
            <button onClick={() => onNavigate('home', 'moreshet')} className="hover:text-[#e2c27a] cursor-pointer">
              מורשת
            </button>
            <span className="text-slate-600">•</span>
            <button onClick={() => onNavigate('home', 'torah')} className="hover:text-[#e2c27a] cursor-pointer">
              תורה
            </button>
            <span className="text-slate-600">•</span>
            <button onClick={() => onNavigate('home', 'hadracha')} className="hover:text-[#e2c27a] cursor-pointer">
              הדרכה
            </button>
            <span className="text-slate-600">•</span>
            <button onClick={() => onNavigate('home', 'maarachot')} className="hover:text-[#e2c27a] cursor-pointer">
              מערכות
            </button>
            <span className="text-slate-600">•</span>
            <button onClick={() => onNavigate('home', 'tachkirim')} className="hover:text-[#e2c27a] cursor-pointer">
              תחקירים ולמידה
            </button>
            <span className="text-slate-600">•</span>
            <button onClick={() => onNavigate('home', 'tacharut')} className="hover:text-[#e2c27a] cursor-pointer">
              ליגת המשא״ן
            </button>
            <span className="text-slate-600">•</span>
            <button onClick={() => onNavigate('contact')} className="hover:text-[#e2c27a] cursor-pointer">
              צור קשר
            </button>
            <span className="text-slate-600">•</span>
            <button onClick={() => onNavigate('admin')} className="text-[#e2c27a] hover:underline cursor-pointer">
              מנהלן מערכת
            </button>
          </div>

          <div className="hft2-line" />

          <div className="hft2-bot">
            <span>חיל משאבי האנוש · צה״ל</span>
            <span>משא״נט · 2026</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
