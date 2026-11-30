import React, { useState, useEffect } from 'react';
import { Images } from 'lucide-react';
import { api } from '../api/axiosClient';

export const HomePage = ({ onNavigate }) => {
  return (
    <div className="home-page-container w-full space-y-6 py-2.5" dir="rtl">
      {/* 1. המצפן שלנו (#mission) - ייעוד החיל והחזון */}
      <section id="mission" className="max-w-[1100px] mx-auto">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-6 bg-gradient-to-br from-[#1b2557] to-[#0f1c3c] border border-[#c9a24a]/30 rounded-2xl p-5 lg:p-7 shadow-xl relative overflow-hidden">
          {/* Wax seal background watermark */}
          <div className="hrc-seal absolute left-4 lg:left-10 top-1/2 -translate-y-1/2 pointer-events-none opacity-20 lg:opacity-35 max-w-[220px]">
            <img
              src="/img/hr-corps-seal-v4.jpg"
              alt="חותם חיל משאבי האנוש"
              className="rounded-full shadow-2xl"
            />
          </div>

          <div className="flex-1 relative z-10 text-right space-y-3">
            <h2 className="text-2xl sm:text-3xl font-black text-white font-serif">
              ייעוד החיל
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="bg-white/10 backdrop-blur-md border border-white/15 p-5 rounded-2xl hover:border-[#c9a24a]/50 transition-all">
                <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-[#c9a24a]/20 text-[#e2c27a] mb-2 inline-block">
                  הייעוד
                </span>
                <h3 className="font-bold text-base text-white mb-1.5 font-serif">
                  מיצוי מיטבי של המשאב האנושי
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  הובלת הטיפול באנשים בצה״ל, חיזוק החוסן והכשירות, ומתן מענה שלם ומקצועי לכל משרת ומשרתת מהגיוס ועד השחרור.
                </p>
              </div>

              <div className="bg-white/10 backdrop-blur-md border border-white/15 p-5 rounded-2xl hover:border-[#c9a24a]/50 transition-all">
                <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-[#e2c27a]/20 text-[#e2c27a] mb-2 inline-block">
                  החזון
                </span>
                <h3 className="font-bold text-base text-white mb-1.5 font-serif">
                  חיל מוביל, חדשני ויוזם
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  מובילים תהליכי כוח אדם מתקדמים, מבוססי טכנולוגיה, נתונים ושירות אישי – מתוך תחושת שליחות עמוקה ומצוינות באנשים.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. גלריית החיל */}
      <section id="gallery-link" className="max-w-[1100px] mx-auto pt-2 pb-4 flex justify-center">
        <button
          type="button"
          onClick={() => onNavigate('gallery')}
          className="inline-flex items-center gap-3 px-8 py-3.5 rounded-2xl bg-gradient-to-r from-[#1b2557] to-[#0f1c3c] hover:from-[#243577] hover:to-[#172a59] text-[#e2c27a] border-2 border-[#c9a24a] text-sm font-black shadow-xl hover:shadow-2xl transition-all cursor-pointer group"
          title="מעבר לגלריית התמונות וההווי"
        >
          <Images className="w-5 h-5 text-[#c9a24a] group-hover:scale-110 transition-transform" />
          <span>מעבר לגלריית התמונות וההווי החיילי</span>
          <span className="text-sm group-hover:-translate-x-1.5 transition-transform">←</span>
        </button>
      </section>
    </div>
  );
};
