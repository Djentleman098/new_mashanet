import React, { useState, useEffect } from 'react';
import { api } from '../api/axiosClient';

export const HomePage = ({ onNavigate }) => {
  const [commanderMessage, setCommanderMessage] = useState(null);
  const [domains, setDomains] = useState([]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await api.loader.loadScreen('screen_home');
        if (!mounted) return;
        setCommanderMessage(res.data?.commander_message || null);
        setDomains(res.lookups?.domains || []);
      } catch (e) {
        console.error('Failed loading home screen data', e);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const commanderDateFormatted = commanderMessage?.letter_date
    ? new Date(commanderMessage.letter_date).toLocaleDateString('he-IL', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : '';

  const commanderExcerpt = commanderMessage?.description
    ? commanderMessage.description.split('\n\n').slice(0, 2).join(' ')
    : '';

  return (
    <div className="home-page-container w-full space-y-9 py-2.5" dir="rtl">
      {/* 1. המצפן שלנו (#mission) - ייעוד החיל והחזון */}
      <section id="mission" className="max-w-[1100px] mx-auto scroll-mt-24">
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

      {/* 1. דבר המפקד (#commander) - ציטוט ואיגרת קמש"ר */}
      <section id="commander" className="max-w-[1100px] mx-auto scroll-mt-24">
        <div className="flex items-center justify-between mb-4 px-1">
          <h2 className="text-xl sm:text-2xl font-black text-[#0f1c3c] font-serif">דבר המפקד</h2>
          <button
            onClick={() => onNavigate('koad')}
            className="px-4 py-1.5 rounded-full bg-gradient-to-r from-[#1b2557] to-[#0f1c3c] hover:from-[#22336b] hover:to-[#172a59] text-[#e2c27a] border border-[#c9a24a] text-xs font-bold transition-all shadow-xs cursor-pointer flex items-center gap-1.5"
          >
            <span>מעבר למסך אגרות המפקד המלא</span>
            <span>←</span>
          </button>
        </div>

        <div
          className="hrc-sign cursor-pointer hover:border-[#c9a24a] transition-colors"
          dir="rtl"
          onClick={() => onNavigate('koad')}
        >
          <div>
            <p className="text-sm sm:text-base font-bold text-[#1c2647] leading-relaxed">
              {commanderMessage?.quote ||
                '״משא״נט נולד מתוך צורך ברור: להנגיש לכל משרת ומפקדת בחיל את הידע, הפקודות והכלים המקצועיים – באופן ישיר, מדויק ומעודכן.״'}
            </p>
            {commanderMessage?.author && (
              <span className="text-xs text-[#b8902f] font-bold block mt-1">
                {commanderMessage.author}
              </span>
            )}
          </div>
        </div>

        {/* Entry letter card derived from commander_message */}
        <div className="mt-6">
          <div
            onClick={() => onNavigate('koad')}
            className="w-full bg-[#fbfaf6] hover:bg-white border border-[#c9a24a]/30 hover:border-[#c9a24a] rounded-2xl p-6 sm:p-8 shadow-sm hover:shadow-md transition-all flex flex-col justify-between cursor-pointer group"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#c9a24a]/15 text-[#8c6b1f] border border-[#c9a24a]/30">
                  {commanderMessage?.badge || 'דבר המפקד'}
                </span>
                {commanderDateFormatted && (
                  <span className="text-xs text-slate-400">{commanderDateFormatted}</span>
                )}
              </div>
              <h3 className="text-xl sm:text-2xl font-bold text-[#0f1c3c] group-hover:text-[#8c6b1f] mb-3 font-serif transition-colors">
                {commanderMessage?.title || 'טוען איגרת מפקד...'}
              </h3>
              <p className="text-sm text-[#5a6488] leading-relaxed max-w-4xl line-clamp-3">
                {commanderExcerpt}
              </p>
            </div>
            <div className="pt-5 flex items-center justify-between border-t border-slate-200 mt-6">
              <span className="px-5 py-2.5 bg-[#EEF3FA] group-hover:bg-[#E2EAF6] text-[#0f1c3c] group-hover:text-[#8c6b1f] border-1.5 border-[#CAD5E8] rounded-full text-xs font-bold transition-all flex items-center gap-2 shadow-2xs">
                <span>לקריאת האיגרת המלאה</span>
                <span>←</span>
              </span>
              <span className="px-6 py-2.5 bg-gradient-to-r from-[#1b2557] to-[#0f1c3c] text-[#e2c27a] border-2 border-[#c9a24a] rounded-full text-xs font-black transition-all shadow-md">
                לכל אגרות המפקד
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. מורשת (#moreshet) */}
      <section id="moreshet" className="max-w-[1100px] mx-auto scroll-mt-24">
        <div className="flex items-center justify-between mb-4 px-1">
          <h2 className="text-xl sm:text-2xl font-black text-[#0f1c3c] font-serif">מורשת חיל משאבי האנוש</h2>
          <button
            onClick={() => onNavigate('moreshet')}
            className="px-4 py-1.5 rounded-full bg-gradient-to-r from-[#1b2557] to-[#0f1c3c] hover:from-[#22336b] hover:to-[#172a59] text-[#e2c27a] border border-[#c9a24a] text-xs font-bold transition-all shadow-xs cursor-pointer flex items-center gap-1.5"
          >
            <span>מעבר למסך המורשת המלא</span>
            <span>←</span>
          </button>
        </div>

        <div
          className="hrk cursor-pointer group"
          dir="rtl"
          onClick={() => onNavigate('moreshet')}
        >
          <div className="hrk-tx">
            <span className="hrk-eb">
              <svg viewBox="0 0 24 24" aria-hidden="true" className="w-3.5 h-3.5">
                <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
              </svg>
              שורשים ורוח החיל
            </span>
            <span className="hrk-t">
              האדם שמאחורי העוצמה:
              <br />
              לוחמים ורוח החיל.
            </span>
            <span className="hrk-d">
              משורשי השלישות ב-1948, דרך מלחמת יום הכיפורים ועד לוחמי המשא״ן במלחמת חרבות ברזל. הסיפורים המרגשים, גיבורי החיל וקודקס ערכי היסוד.
            </span>
            <span className="hrk-tags">
              <i>הקמת החיל 1948</i>
              <i>יום הכיפורים 1973</i>
              <i>חרבות ברזל</i>
              <i>ערכי היסוד</i>
            </span>
            <span className="hrk-btn">
              כניסה למורשת החיל
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M15 6l-6 6 6 6" />
              </svg>
            </span>
          </div>

          <div className="hrk-vis flex items-center justify-center" aria-hidden="true">
            <div className="relative w-48 h-48 rounded-3xl bg-gradient-to-br from-[#1b2557] to-[#0f1c3c] border-2 border-[#c9a24a] shadow-xl flex flex-col items-center justify-center p-4 text-center group-hover:scale-105 transition-transform">
              <span className="text-4xl mb-2">🏛️</span>
              <span className="text-sm font-bold text-[#e2c27a] font-serif">מורשת החיל</span>
              <span className="text-[11px] text-slate-300 mt-1">האדם יקר · שליחות · חוסן</span>
            </div>
          </div>
        </div>
      </section>

      {/* 3. תורה (#torah / .hrg) */}
      <section id="torah" className="max-w-[1100px] mx-auto scroll-mt-24">
        <div className="flex items-center justify-between mb-4 px-1">
          <h2 className="text-xl sm:text-2xl font-black text-[#0f1c3c] font-serif">התורה החילית</h2>
          <button
            onClick={() => onNavigate('torah')}
            className="px-4 py-1.5 rounded-full bg-gradient-to-r from-[#1b2557] to-[#0f1c3c] hover:from-[#22336b] hover:to-[#172a59] text-[#e2c27a] border border-[#c9a24a] text-xs font-bold transition-all shadow-xs cursor-pointer flex items-center gap-1.5"
          >
            <span>מעבר למסך התורה החילית המלא</span>
            <span>←</span>
          </button>
        </div>
        <a
          className="hrg cursor-pointer"
          dir="rtl"
          onClick={() => onNavigate('torah')}
        >
          <span className="hrg-tx">
            <span className="hrg-eb">תיקיות התחומים</span>
            <span className="hrg-t">
              מחפשים פקודה?
              <br />
              מתחילים מהתחום.
            </span>
            <span className="hrg-d">
              לכל תחום תיקייה משלו, ובה הגרסה העדכנית של כל מסמך.
            </span>
            <span className="hrg-tags">
              {domains.map((dom) => (
                <i key={dom.uuid}>{dom.title}</i>
              ))}
            </span>
            <span className="hrg-sub">ספרות · פקודות קמש״ר · מדיניות · נספחים</span>
            <span className="hrg-btn">
              כניסה לתורה החילית
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M15 6l-6 6 6 6" />
              </svg>
            </span>
          </span>
          <span className="hrg-vis" aria-hidden="true">
            <span className="hrg-doc d3" />
            <span className="hrg-doc d2" />
            <span className="hrg-doc d1">
              <b />
              <s />
              <s />
              <s className="sh" />
              <s />
              <s className="sh" />
              <em />
            </span>
          </span>
        </a>
      </section>

      {/* 3. הדרכה (#hadracha / .hrk) */}
      <section id="hadracha" className="max-w-[1100px] mx-auto scroll-mt-24">
        <div className="flex items-center justify-between mb-4 px-1">
          <h2 className="text-xl sm:text-2xl font-black text-[#0f1c3c] font-serif">הדרכה והטמעה</h2>
          <button
            onClick={() => onNavigate('hatmaa')}
            className="px-4 py-1.5 rounded-full bg-gradient-to-r from-[#1b2557] to-[#0f1c3c] hover:from-[#22336b] hover:to-[#172a59] text-[#e2c27a] border border-[#c9a24a] text-xs font-bold transition-all shadow-xs cursor-pointer flex items-center gap-1.5"
          >
            <span>מעבר למסך מארזי ההדרכה המלא</span>
            <span>←</span>
          </button>
        </div>

        <a
          className="hrk cursor-pointer"
          dir="rtl"
          onClick={() => onNavigate('hatmaa')}
        >
          <span className="hrk-tx">
            <span className="hrk-t">
              צריכים להעביר הדרכה?
              <br />
              הכל כבר מוכן.
            </span>
            <span className="hrk-d">
              המארזים מסודרים לפי מערכים ותתי־תחומים. אפשר להוריד קובץ בודד או את המארז כולו.
            </span>
            <span className="hrk-tags">
              <i>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <rect x="3" y="4" width="18" height="12" rx="2" />
                  <path d="M12 16v4M8 20h8" />
                </svg>
                מצגות
              </i>
              <i>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
                  <path d="M14 3v6h6" />
                </svg>
                מערכי שיעור
              </i>
              <i>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 3l2.5 5 5.5.8-4 3.9.9 5.5L12 15.6 7.1 18.2l.9-5.5-4-3.9 5.5-.8z" />
                </svg>
                עזרי הדרכה
              </i>
              <i>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
                </svg>
                קבצים להורדה
              </i>
            </span>
            <span className="hrk-btn">
              כניסה למארזי ההדרכה
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M15 6l-6 6 6 6" />
              </svg>
            </span>
          </span>
          <span className="hrk-vis" aria-hidden="true">
            <span className="hrk-card k3" />
            <span className="hrk-card k2" />
            <span className="hrk-card k1" />
          </span>
        </a>
      </section>

      {/* 4. מערכות (#maarachot / .hrp2 & .happ) */}
      <section id="maarachot" className="max-w-[1100px] mx-auto scroll-mt-24 space-y-8">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xl sm:text-2xl font-black text-[#0f1c3c] font-serif">מערכות, גרסאות והשבתות</h2>
          <button
            onClick={() => onNavigate('maarachot', null, { tab: 'versions' })}
            className="px-4 py-1.5 rounded-full bg-gradient-to-r from-[#1b2557] to-[#0f1c3c] hover:from-[#22336b] hover:to-[#172a59] text-[#e2c27a] border border-[#c9a24a] text-xs font-bold transition-all shadow-xs cursor-pointer flex items-center gap-1.5"
          >
            <span>מעבר למסך המערכות המלא</span>
            <span>←</span>
          </button>
        </div>

        {/* שקיפות ותפעול - השבתות, תקלות ועליות גרסה */}
        <div className="hrp2" dir="rtl">
          <div className="hrp2-top">
            <span className="hrp2-t">
              מה קורה במערכות,
              <br />
              ומה חדש בהן.
            </span>
            <span className="hrp2-lead">
              כשמערכת נעצרת, כאן תמצאו איך ממשיכים לעבוד. כשעולה גרסה, כאן תמצאו מה השתנה.
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 my-6">
            <div
              onClick={() => onNavigate('maarachot', null, { tab: 'incidents', cat: 'planned' })}
              className="bg-white/80 hover:bg-white p-5 rounded-2xl border border-slate-200 hover:border-[#c9a24a] transition-all cursor-pointer shadow-xs group"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                  השבתות
                </span>
                <span className="text-xs text-slate-400 group-hover:translate-x-1 transition-transform">
                  ←
                </span>
              </div>
              <h4 className="font-bold text-sm text-[#0f1c3c] mb-1">
                הודעות על השבתות יזומות
              </h4>
              <p className="text-[11px] text-slate-500">
                מתי, כמה זמן ומה להכין מראש.
              </p>
            </div>

            <div
              onClick={() => onNavigate('maarachot', null, { tab: 'incidents', cat: 'doch1' })}
              className="bg-white/80 hover:bg-white p-5 rounded-2xl border border-slate-200 hover:border-[#c9a24a] transition-all cursor-pointer shadow-xs group"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-900 border border-amber-200">
                  דוח 1
                </span>
                <span className="text-xs text-slate-400 group-hover:translate-x-1 transition-transform">
                  ←
                </span>
              </div>
              <h4 className="font-bold text-sm text-[#0f1c3c] mb-1">
                תקלות בדוח 1
              </h4>
              <p className="text-[11px] text-slate-500">
                אסמכתאות והנחיות לעבודה בזמן תקלה.
              </p>
            </div>

            <div
              onClick={() => onNavigate('maarachot', null, { tab: 'incidents', cat: 'cross' })}
              className="bg-white/80 hover:bg-white p-5 rounded-2xl border border-slate-200 hover:border-[#c9a24a] transition-all cursor-pointer shadow-xs group"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-100 text-sky-800">
                  רוחבי
                </span>
                <span className="text-xs text-slate-400 group-hover:translate-x-1 transition-transform">
                  ←
                </span>
              </div>
              <h4 className="font-bold text-sm text-[#0f1c3c] mb-1">
                תקלות רוחביות
              </h4>
              <p className="text-[11px] text-slate-500">
                תקלות שמשפיעות על כלל היחידות.
              </p>
            </div>

            <div
              onClick={() => onNavigate('maarachot', null, { tab: 'versions' })}
              className="bg-white/80 hover:bg-white p-5 rounded-2xl border border-slate-200 hover:border-[#c9a24a] transition-all cursor-pointer shadow-xs group"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  גרסאות
                </span>
                <span className="text-xs text-slate-400 group-hover:translate-x-1 transition-transform">
                  ←
                </span>
              </div>
              <h4 className="font-bold text-sm text-[#0f1c3c] mb-1">
                מה חדש בגרסה
              </h4>
              <p className="text-[11px] text-slate-500">
                כל העדכונים שנכנסו בעליית הגרסה האחרונה.
              </p>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center gap-3 justify-start">
            <button
              onClick={() => onNavigate('maarachot', null, { tab: 'incidents' })}
              className="px-6 py-2.5 rounded-full bg-gradient-to-r from-[#1b2557] to-[#0f1c3c] hover:from-[#22336b] hover:to-[#172a59] text-[#e2c27a] border-2 border-[#c9a24a] text-xs font-black transition-all shadow-md cursor-pointer flex items-center gap-2"
            >
              <span>מעבר לטאב תקלות והשבתות</span>
              <span>←</span>
            </button>
            <button
              onClick={() => onNavigate('maarachot', null, { tab: 'versions' })}
              className="px-5 py-2.5 rounded-full bg-white hover:bg-slate-50 text-[#0f1c3c] border border-slate-300 hover:border-[#c9a24a] text-xs font-bold transition-all cursor-pointer flex items-center gap-2"
            >
              <span>לוח גרסאות מערכת</span>
              <span>←</span>
            </button>
          </div>
        </div>

      </section>

      {/* 5. תחקירים ולמידה (#tachkirim / .hrl) */}
      <section id="tachkirim" className="max-w-[1100px] mx-auto scroll-mt-24">
        <div className="flex items-center justify-between mb-4 px-1">
          <h2 className="text-xl sm:text-2xl font-black text-[#0f1c3c] font-serif">תחקירים ולמידה</h2>
          <button
            onClick={() => onNavigate('tachkirim')}
            className="px-4 py-1.5 rounded-full bg-gradient-to-r from-[#1b2557] to-[#0f1c3c] hover:from-[#22336b] hover:to-[#172a59] text-[#e2c27a] border border-[#c9a24a] text-xs font-bold transition-all shadow-xs cursor-pointer flex items-center gap-1.5"
          >
            <span>מעבר למאגר התחקירים המלא</span>
            <span>←</span>
          </button>
        </div>

        <a
          className="hrl cursor-pointer"
          dir="rtl"
          onClick={() => onNavigate('tachkirim')}
        >
          <span className="hrl-tx">
            <span className="hrl-eb">מאגר התחקירים של החיל</span>
            <span className="hrl-t">
              לומדים מהתחקיר,
              <br />
              מיישמים את המסקנות.
            </span>
            <span className="hrl-d">
              לכל תחקיר תקציר, לקחים מרכזיים וקבצים נלווים. אפשר לסנן לפי פיקוד, יחידה, תאריך ונושא.
            </span>
            <span className="hrl-tags">
              <i>מילואים</i>
              <i>שליטה בכוח אדם</i>
              <i>נפגעים</i>
              <i>פרט</i>
            </span>
            <span className="hrl-btn">
              כניסה לתחקירים ולמידה
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M15 6l-6 6 6 6" />
              </svg>
            </span>
          </span>
          <span className="hrl-vis" aria-hidden="true">
            <span className="hrl-q q2">
              <b />
              <s />
              <s className="sh" />
            </span>
            <span className="hrl-q q1">
              <span className="hrl-bulb">
                <svg viewBox="0 0 24 24">
                  <path d="M9 18h6M10 21h4" />
                  <path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V16h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z" />
                </svg>
              </span>
              <em>״</em>
              <s />
              <s />
              <s className="sh" />
            </span>
          </span>
        </a>
      </section>

      {/* 7. ליגת המשא"ן (#tacharut) */}
      <section id="tacharut" className="max-w-[1100px] mx-auto scroll-mt-24 pb-8">
        <div className="flex items-center justify-between mb-4 px-1">
          <h2 className="text-xl sm:text-2xl font-black text-[#0f1c3c] font-serif">ליגת המשא״ן — דירוג יחידות וביקורות</h2>
          <button
            onClick={() => onNavigate('tacharut')}
            className="px-4 py-1.5 rounded-full bg-gradient-to-r from-[#1b2557] to-[#0f1c3c] hover:from-[#22336b] hover:to-[#172a59] text-[#e2c27a] border border-[#c9a24a] text-xs font-bold transition-all shadow-xs cursor-pointer flex items-center gap-1.5"
          >
            <span>מעבר למסך ליגת המשא״ן המלא</span>
            <span>←</span>
          </button>
        </div>

        <div
          className="hrl cursor-pointer group"
          dir="rtl"
          onClick={() => onNavigate('tacharut')}
        >
          <div className="hrl-tx">
            <span className="hrl-eb">ליגת המשא״ן · מדד מצוינות וביקורת אכ״א</span>
            <span className="hrl-t">
              ליגת המשא״ן:
              <br />
              ציונים, דירוג היררכי וביקורות.
            </span>
            <span className="hrl-d">
              גרף עמודות היררכי של ציוני היחידות מפיקודים ועד גדודים וסיווג תוצאות ביקורת אכ״א (לחיוב, תקינה ולשלילה).
            </span>
            <span className="hrl-tags">
              <i>דירוג פיקודים ואוגדות</i>
              <i>ביקורת אכ״א</i>
              <i>מצוינות יחידתית</i>
            </span>
            <span className="hrl-btn">
              כניסה לליגת המשא״ן
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M15 6l-6 6 6 6" />
              </svg>
            </span>
          </div>

          <div className="hrl-vis flex items-center justify-center" aria-hidden="true">
            <div className="relative w-48 h-48 rounded-3xl bg-gradient-to-br from-[#1b2557] to-[#0f1c3c] border-2 border-[#c9a24a] shadow-xl flex flex-col items-center justify-center p-4 text-center group-hover:scale-105 transition-transform">
              <span className="text-4xl mb-2">🏆</span>
              <span className="text-sm font-bold text-[#e2c27a] font-serif">ליגת המשא״ן</span>
              <span className="text-[11px] text-slate-300 mt-1">דירוג היררכי · ביקורת אכ״א</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
