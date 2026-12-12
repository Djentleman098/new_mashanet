import React from 'react';
import { Images, Shield, Compass, Target, Award, TrendingUp, Heart } from 'lucide-react';

export const HomePage = ({ onNavigate }) => {
  return (
    <div className="home-page-container w-full space-y-8 py-4" dir="rtl">
      {/* 1. ייעוד וחזון חיל משאבי האנוש - עיצוב יוקרתי ומותאם לשפת המערכת */}
      <section id="mission" className="max-w-[1540px] mx-auto px-2 sm:px-4">
        <div className="relative rounded-2xl overflow-hidden bg-[#0d1638] border border-[#c9a24a]/40 shadow-xl p-6 sm:p-8">
          {/* Watermark seal background */}
          <div className="absolute start-[-20px] top-1/2 -translate-y-1/2 pointer-events-none opacity-[0.07] max-w-[320px]">
            <img
              src="/img/hr-corps-seal-v4.jpg"
              alt=""
              className="rounded-full w-full h-auto"
            />
          </div>

          <div className="relative z-10 space-y-6">
            {/* Header Badge & Title */}
            <div className="text-center sm:text-start space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-[#c9a24a]/15 text-[#e2c27a] border border-[#c9a24a]/30 text-xs font-semibold">
                <Compass className="w-3.5 h-3.5 text-[#c9a24a]" />
                <span>מצפן החיל והערכים</span>
              </div>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white font-serif">
                ייעוד החיל והחזון
              </h2>
              <div className="w-20 h-0.5 bg-[#c9a24a] rounded-full mx-auto sm:ms-0" />
            </div>

            {/* Two Primary Pillars: הייעוד המבצעי & החזון לעתיד */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6 pt-1">
              {/* Mission Pillar Card */}
              <div className="relative rounded-xl bg-[#132048] hover:bg-[#18295c] border border-[#c9a24a]/30 p-6 transition-colors duration-150 flex flex-col justify-between group shadow-md">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-md bg-[#c9a24a]/20 text-[#fde68a] border border-[#c9a24a]/30 font-mono">
                      הייעוד המבצעי
                    </span>
                    <div className="w-9 h-9 rounded-lg bg-[#0f1c3c] border border-[#c9a24a]/50 text-[#e2c27a] flex items-center justify-center shadow-xs">
                      <Target className="w-4 h-4 text-[#c9a24a]" />
                    </div>
                  </div>

                  <h3 className="text-lg sm:text-xl font-bold text-white font-serif group-hover:text-[#fde68a] transition-colors">
                    מיצוי מיטבי של המשאב האנושי בצה״ל
                  </h3>

                  <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-serif">
                    הובלת הטיפול באנשים בצה״ל, חיזוק החוסן והכשירות המבצעית, ומתן מענה שלם, נגיש ומקצועי לכל משרת ומשרתת מהגיוס ועד השחרור — בשגרה, באימונים, במבצעים ובלחימה עצימה.
                  </p>
                </div>

                <div className="pt-4 mt-4 border-t border-white/10 flex items-center gap-2 flex-wrap text-[11px] font-semibold text-[#e2c27a]">
                  <span className="px-2 py-0.5 rounded-md bg-white/10">כשירות וכוח אדם</span>
                  <span className="px-2 py-0.5 rounded-md bg-white/10">מעטפת הפרט</span>
                  <span className="px-2 py-0.5 rounded-md bg-white/10">חוסן הלוחמים</span>
                </div>
              </div>

              {/* Vision Pillar Card */}
              <div className="relative rounded-xl bg-[#132048] hover:bg-[#18295c] border border-[#c9a24a]/30 p-6 transition-colors duration-150 flex flex-col justify-between group shadow-md">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-md bg-[#1b2557] text-[#e2c27a] border border-[#c9a24a]/30 font-mono">
                      החזון לעתיד
                    </span>
                    <div className="w-9 h-9 rounded-lg bg-[#0f1c3c] border border-[#c9a24a]/50 text-[#e2c27a] flex items-center justify-center shadow-xs">
                      <TrendingUp className="w-4 h-4 text-[#c9a24a]" />
                    </div>
                  </div>

                  <h3 className="text-lg sm:text-xl font-bold text-white font-serif group-hover:text-[#fde68a] transition-colors">
                    חיל מוביל, חדשני, יוזם וטכנולוגי
                  </h3>

                  <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-serif">
                    הובלת תהליכי כוח אדם מתקדמים ומבוססי נתונים בזמן אמת, שירות דיגיטלי מתקדם ומצוינות באנשים – מתוך תחושת שליחות עמוקה, ראיית האדם במרכז ואחריות לאומית לביטחון ישראל.
                  </p>
                </div>

                <div className="pt-4 mt-4 border-t border-white/10 flex items-center gap-2 flex-wrap text-[11px] font-semibold text-[#e2c27a]">
                  <span className="px-2 py-0.5 rounded-md bg-white/10">טרנספורמציה דיגיטלית</span>
                  <span className="px-2 py-0.5 rounded-md bg-white/10">משא״ן 360</span>
                  <span className="px-2 py-0.5 rounded-md bg-white/10">מצוינות באנשים</span>
                </div>
              </div>
            </div>

            {/* Core Values Strip */}
            <div className="pt-2 border-t border-white/10">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3 rounded-lg bg-black/25 border border-white/10 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-md bg-[#c9a24a]/20 text-[#e2c27a] flex items-center justify-center shrink-0">
                    <Heart className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">האדם יקר</h4>
                    <span className="text-[10.5px] text-slate-300 block">ראיית החייל והמשרת במרכז</span>
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-black/25 border border-white/10 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-md bg-[#c9a24a]/20 text-[#e2c27a] flex items-center justify-center shrink-0">
                    <Shield className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">מקצועיות ומצוינות</h4>
                    <span className="text-[10.5px] text-slate-300 block">דיוק מוחלט ואיכות נתונים</span>
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-black/25 border border-white/10 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-md bg-[#c9a24a]/20 text-[#e2c27a] flex items-center justify-center shrink-0">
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
    </div>
  );
};
