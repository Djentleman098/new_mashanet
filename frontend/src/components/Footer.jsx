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

          <div className="hft2-line" />

          <div className="hft2-bot">
            <span>חיל משאבי האנוש · אכ"א</span>
            <span>משא״נט · 2027</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
