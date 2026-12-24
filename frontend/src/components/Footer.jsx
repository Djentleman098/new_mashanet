import { DeferredImage } from './common/DeferredImage';
import React from 'react';

export const Footer = ({ onNavigate }) => {
  return (
    <footer className="w-full bg-[#0F1C3C] border-t border-[#c9a24a]/20 py-8 px-2 sm:px-6 mt-auto">
      <div className="max-w-[1540px] mx-auto">
        <div className="hft2" dir="rtl">
          <div className="hft2-top">
            <button
              onClick={() => onNavigate('home')}
              className="hft2-brand cursor-pointer text-start"
              aria-label="משאנ״ט 2.0, לעמוד הבית"
            >
              <span className="hft2-logo">
                <DeferredImage decoding="async" src="/img/hr-corps-logo.png" alt="לוגו חיל המשא״ן" />
              </span>
              <span className="hft2-name">
                <b>משא״נט 2.0</b>
                <small>מרכז הידע והפלטפורמה המרכזית של חיל המשא״ן</small>
              </span>
            </button>

            <span className="hft2-motto">מצוינים באנשים</span>

            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="hft2-360 cursor-pointer"
              title="פנייה למוקד משא״ן 1 ועמוד צור קשר"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" className="w-5 h-5 ms-1">
                <path
                  d="M3.5 20.5l1.3-4.2A8.5 8.5 0 1 1 8 19.3z"
                  fill="currentColor"
                  stroke="none"
                />
              </svg>
              פנייה למרכז משא״ן 1
            </button>
          </div>

          <div className="hft2-line" />

          <div className="hft2-bot">
            <span>חיל משאבי האנוש · אכ״א</span>
            <span>משא״נט 2.0 · <bdi dir="ltr">2027</bdi></span>
          </div>
        </div>
      </div>
    </footer>
  );
};
