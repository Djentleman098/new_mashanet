import React from 'react';
import { X } from 'lucide-react';

export const KamsharModal = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-[#08223A]/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-lg rounded-2xl p-6 shadow-2xl border border-slate-200 relative text-right">
        <button
          onClick={onClose}
          className="absolute top-5 left-5 text-slate-400 hover:text-slate-700 p-1 rounded-full hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header with Emblem & Title */}
        <div className="flex items-center gap-3.5 mb-4 pb-3 border-b border-slate-200">
          <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-[#123E66] to-[#08223A] border-2 border-amber-500/50 text-white flex items-center justify-center font-bold text-sm shadow-md shrink-0 relative overflow-hidden">
            <svg className="w-4/5 h-4/5 fill-white/85" viewBox="0 0 24 24">
              <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
            </svg>
            <div className="absolute bottom-0 inset-x-0 bg-[#08223A] text-[#FDE68A] text-[8px] text-center font-bold">
              קמש"ר
            </div>
          </div>
          <div>
            <span className="inline-block text-[11px] font-bold text-amber-700 bg-amber-100 border border-amber-300 px-2 py-0.5 rounded-full mb-1">
              איגרת פיקודית רשמית
            </span>
            <h3 className="text-base sm:text-lg font-bold text-[#08223A]">
              דבר קמש"ר ורח"ט הנפגעים – תת-אלוף
            </h3>
            <span className="text-xs text-slate-500">אגף כוח האדם • מפקדת קצין המשא"ן הראשי</span>
          </div>
        </div>

        {/* Letter Body */}
        <div className="text-xs sm:text-sm text-slate-700 leading-relaxed flex flex-col gap-3 max-h-[60vh] overflow-y-auto pl-1">
          <p className="font-semibold text-[#08223A]">
            מפקדים, קצינים, נגדים ואנשי מערך המשא"ן והנפגעים בכלל היחידות,
          </p>
          <p>
            המשאב האנושי הוא ליבת העוצמה והחוסן של צה"ל. בכל נקודת זמן – בשגרה, באימונים ובלחימה עצימה – אתם אלו שעומדים לצד הלוחם והמשרת, מעניקים מעטפת פרט מיטבית, מלווים את המשפחות והנפגעים בחרדת קודש, ומבטיחים כי צה"ל פועל באחריות, ברגישות ובדיוק מרבי.
          </p>
          <p>
            מרכז הידע החילי <strong className="text-[#0C3B60]">משא"נט</strong> מעמיד לרשותכם מעטפת שלמה ומתקדמת: ספרות התורה החילית, נהלי הביקורת וההיערכות, פקודות כוח האדם המעודכנות ומערך אסמכתאות שקוף לטיפול בתקלות ולהענקת הקלות תורתיות בעת הצורך.
          </p>
          <p>
            אני קורא לכם להפוך את מרכז הידע הזה למצפן המקצועי של יחידתכם. המשיכו לעשות למען אנשינו במסירות, במקצועיות עילאית וברוח השליחות המאפיינת את חיל המשא"ן ומערך הנפגעים.
          </p>

          <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between">
            <div>
              <div className="font-bold text-[#08223A] text-sm">קצין המשא"ן הראשי ורח"ט הנפגעים</div>
              <div className="text-xs text-slate-500">אגף כוח האדם • צבא ההגנה לישראל</div>
            </div>
            <img decoding="async"
              src="https://upload.wikimedia.org/wikipedia/commons/thumb/b/bb/Tag-shalishut-new.png/120px-Tag-shalishut-new.png"
              alt="חותמת חיל המשא״ן"
              className="w-11 h-11 object-contain drop-shadow"
            />
          </div>
        </div>

        <div className="mt-5 text-left">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-[#0f1c3c] hover:bg-[#1b2557] text-[#e2c27a] border border-[#c9a24a]/50 rounded-full text-xs font-bold transition-all shadow-xs cursor-pointer"
          >
            סגירה
          </button>
        </div>
      </div>
    </div>
  );
};
