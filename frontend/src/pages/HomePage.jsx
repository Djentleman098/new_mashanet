import React from 'react';
import { Images, Shield, Compass, Target, Award, Sparkles, Heart } from 'lucide-react';

export const HomePage = ({ onNavigate }) => {
  return (
    <div className="home-page-container w-full space-y-8 py-4" dir="rtl">
      {/* 1. ייעוד וחזון חיל משאבי האנוש - עיצוב יוקרתי ומותאם לשפת המערכת */}
      <section id="mission" className="max-w-[1140px] mx-auto px-4 sm:px-6">
        <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-[#121c45] via-[#0d1638] to-[#070c22] border-2 border-[#c9a24a]/50 shadow-2xl p-6 sm:p-10">
          {/* Watermark seal background */}
          <div className="absolute left-[-20px] top-1/2 -translate-y-1/2 pointer-events-none opacity-[0.08] max-w-[320px]">
            <img
              src="/img/hr-corps-seal-v4.jpg"
              alt=""
              className="rounded-full w-full h-auto"
            />
          </div>

          <div className="relative z-10 space-y-6">
            {/* Header Badge & Title */}
            <div className="text-center sm:text-right space-y-2">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#c9a24a]/15 text-[#e2c27a] border border-[#c9a24a]/30 text-xs font-bold shadow-xs">
                <Compass className="w-3.5 h-3.5 text-[#c9a24a]" />
                <span>מצפן החיל והערכים</span>
              </div>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white font-serif tracking-tight">
                ייעוד החיל והחזון
              </h2>
              <div className="w-24 h-1 bg-gradient-to-r from-[#c9a24a] to-transparent rounded-full mx-auto sm:mx-0" />
            </div>

            {/* Two Primary Pillars: הייעוד המבצעי & החזון לעתיד */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6 pt-2">
              {/* Mission Pillar Card */}
              <div className="relative rounded-2xl bg-white/[0.07] hover:bg-white/[0.11] backdrop-blur-md border border-[#c9a24a]/35 hover:border-[#c9a24a]/70 p-6 sm:p-7 transition-all flex flex-col justify-between group shadow-lg">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-[#c9a24a]/25 text-[#fde68a] border border-[#c9a24a]/40 font-mono">
                      הייעוד המבצעי
                    </span>
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#1b2557] to-[#0f1c3c] border border-[#c9a24a]/60 text-[#e2c27a] flex items-center justify-center shadow-md group-hover:scale-110 transition-transform">
                      <Target className="w-5 h-5 text-[#c9a24a]" />
                    </div>
                  </div>

                  <h3 className="text-xl sm:text-2xl font-black text-white font-serif group-hover:text-[#fde68a] transition-colors">
                    מיצוי מיטבי של המשאב האנושי בצה״ל
                  </h3>

                  <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-serif">
                    הובלת הטיפול באנשים בצה״ל, חיזוק החוסן והכשירות המבצעית, ומתן מענה שלם, נגיש ומקצועי לכל משרת ומשרתת מהגיוס ועד השחרור — בשגרה, באימונים, במבצעים ובלחימה עצימה.
                  </p>
                </div>

                <div className="pt-4 mt-4 border-t border-white/10 flex items-center gap-2 flex-wrap text-[11px] font-bold text-[#e2c27a]">
                  <span className="px-2 py-0.5 rounded-md bg-white/10">כשירות וכוח אדם</span>
                  <span className="px-2 py-0.5 rounded-md bg-white/10">מעטפת הפרט</span>
                  <span className="px-2 py-0.5 rounded-md bg-white/10">חוסן הלוחמים</span>
                </div>
              </div>

              {/* Vision Pillar Card */}
              <div className="relative rounded-2xl bg-white/[0.07] hover:bg-white/[0.11] backdrop-blur-md border border-[#c9a24a]/35 hover:border-[#c9a24a]/70 p-6 sm:p-7 transition-all flex flex-col justify-between group shadow-lg">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-[#1b2557]/80 text-[#e2c27a] border border-[#c9a24a]/40 font-mono">
                      החזון לעתיד
                    </span>
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#1b2557] to-[#0f1c3c] border border-[#c9a24a]/60 text-[#e2c27a] flex items-center justify-center shadow-md group-hover:scale-110 transition-transform">
                      <Sparkles className="w-5 h-5 text-[#c9a24a]" />
                    </div>
                  </div>

                  <h3 className="text-xl sm:text-2xl font-black text-white font-serif group-hover:text-[#fde68a] transition-colors">
                    חיל מוביל, חדשני, יוזם וטכנולוגי
                  </h3>

                  <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-serif">
                    הובלת תהליכי כוח אדם מתקדמים ומבוססי נתונים בזמן אמת, שירות דיגיטלי מתקדם ומצוינות באנשים – מתוך תחושת שליחות עמוקה, ראיית האדם במרכז ואחריות לאומית לביטחון ישראל.
                  </p>
                </div>

                <div className="pt-4 mt-4 border-t border-white/10 flex items-center gap-2 flex-wrap text-[11px] font-bold text-[#e2c27a]">
                  <span className="px-2 py-0.5 rounded-md bg-white/10">טרנספורמציה דיגיטלית</span>
                  <span className="px-2 py-0.5 rounded-md bg-white/10">משא״ן 360</span>
                  <span className="px-2 py-0.5 rounded-md bg-white/10">מצוינות באנשים</span>
                </div>
              </div>
            </div>

            {/* Core Values Strip (מוכן לתוכן עתידי) */}
            <div className="pt-3 border-t border-white/15">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3 rounded-xl bg-black/30 border border-white/10 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#c9a24a]/20 text-[#e2c27a] flex items-center justify-center shrink-0">
                    <Heart className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">האדם יקר</h4>
                    <span className="text-[10.5px] text-slate-300 block">ראיית החייל והמשרת במרכז</span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-black/30 border border-white/10 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#c9a24a]/20 text-[#e2c27a] flex items-center justify-center shrink-0">
                    <Shield className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">מקצועיות ומצוינות</h4>
                    <span className="text-[10.5px] text-slate-300 block">דיוק מוחלט ואיכות נתונים</span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-black/30 border border-white/10 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#c9a24a]/20 text-[#e2c27a] flex items-center justify-center shrink-0">
                    <Award className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">שליחות ואחריות</h4>
                    <span className="text-[10.5px] text-slate-300 block">מחויבות עליונה לרציפות הכוח</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. קישור מעבר לגלריית התמונות וההווי החיילי */}
      <section id="gallery-link" className="max-w-[1140px] mx-auto px-4 sm:px-6 pb-4 flex justify-center">
        <button
          type="button"
          onClick={() => onNavigate('gallery')}
          className="inline-flex items-center gap-3 px-8 py-4 rounded-2xl bg-gradient-to-r from-[#1b2557] to-[#0f1c3c] hover:from-[#243577] hover:to-[#172a59] text-[#e2c27a] border-2 border-[#c9a24a] text-sm font-black shadow-xl hover:shadow-2xl transition-all cursor-pointer group"
          title='גלריית חיל המשא"ן'
        >
          <Images className="w-5 h-5 text-[#c9a24a] group-hover:scale-110 transition-transform" />
          <span>גלריית חיל המשא"ן</span>
          <span className="text-sm group-hover:-translate-x-1.5 transition-transform">←</span>
        </button>
      </section>
    </div>
  );
};
