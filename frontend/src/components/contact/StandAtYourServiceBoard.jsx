import React, { useState, useEffect } from 'react';
import { api } from '../../api/axiosClient';

// מדליון כחול כהה וזהב תואם לשקף הסיום (עיגול נייבי כהה עם טבעת זהב כפולה ואייקון זהב)
const NavyGoldBadge = ({ children }) => (
  <div
    className="relative w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center text-[#E5C474] shrink-0 overflow-hidden transition-transform group-hover:scale-105"
    style={{
      background: 'radial-gradient(circle at 35% 28%, #1C2E62 0%, #0D1838 68%, #070E23 100%)',
      border: '2px solid #D5B363',
      boxShadow: '0 0 0 1px rgba(15, 28, 60, 0.2), 0 6px 14px -4px rgba(12, 21, 48, 0.5)',
    }}
  >
    {/* טבעת זהב פנימית דקה */}
    <span
      aria-hidden="true"
      className="absolute inset-[2.5px] rounded-full border border-[#E5C474]/45 pointer-events-none"
    />
    {/* הברקה אלכסונית עדינה בתחתית המדליון */}
    <span
      aria-hidden="true"
      className="absolute -bottom-2 -right-3 w-12 h-2.5 rotate-[-28deg] bg-gradient-to-r from-transparent via-[#E5C474]/40 to-transparent pointer-events-none"
    />
    <span className="relative z-10 flex items-center justify-center">{children}</span>
  </div>
);

// רשימת ברירת מחדל של 7 פריטי הקשר בדיוק כפי שהיו מוצגים
const DEFAULT_CONTACT_ITEMS = [
  {
    key: 'whatsapp',
    title: 'תמיכה ושירות בדיגיטל',
    subtitle: '054-434-7547',
    icon: 'whatsapp',
    clickable: false,
    link_url: 'https://wa.me/972544347547',
  },
  {
    key: 'monitor',
    title: 'תמיכה בתקלות מערכת',
    subtitle: 'באתר הפניות דרך ענן התומכ״ל',
    icon: 'monitor',
    clickable: false,
    link_url: '',
  },
  {
    key: 'instagram',
    title: '@MAHSAN_IDF',
    subtitle: '',
    icon: 'instagram',
    clickable: false,
    link_url: 'https://instagram.com/MAHSAN_IDF',
  },
  {
    key: 'tiktok',
    title: '@mashan_idf',
    subtitle: '',
    icon: 'tiktok',
    clickable: false,
    link_url: 'https://tiktok.com/@mashan_idf',
  },
  {
    key: 'facebook',
    title: 'חיל משאבי האנוש | מדברים משאנית',
    subtitle: '',
    icon: 'facebook',
    clickable: false,
    link_url: 'https://facebook.com',
  },
  {
    key: 'email',
    title: 'במייל הצבאי',
    subtitle: '״בהדרכה עד אליך״',
    icon: 'email',
    clickable: true,
    link_url: 'mailto:hadraha@idf.il',
    email: 'hadraha@idf.il',
  },
  {
    key: 'support360',
    title: 'מרכז משא״ן 360',
    subtitle: 'פתיחת פנייה למרכז 360 ←',
    icon: 'support360',
    clickable: false,
    link_url: '',
  },
];

export const StandAtYourServiceBoard = () => {
  const [items, setItems] = useState(DEFAULT_CONTACT_ITEMS);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const fetched = await api.crud.list('contact');
        if (mounted && Array.isArray(fetched) && fetched.length > 0) {
          // מיזוג הגדרות השרת לפי מפתח/כותרת
          const merged = DEFAULT_CONTACT_ITEMS.map((def) => {
            const match = fetched.find(
              (f) =>
                (f.category === def.key || f.title?.includes(def.title) || f.title === def.title) &&
                f.active !== false
            );
            if (match) {
              return {
                ...def,
                title: match.title || def.title,
                subtitle: match.subtitle !== undefined && match.subtitle !== null ? match.subtitle : def.subtitle,
                clickable: Boolean(match.clickable),
                link_url: match.link_url || (match.email ? `mailto:${match.email}` : def.link_url),
                email: match.email || def.email,
                icon: match.icon || def.icon,
              };
            }
            return def;
          });
          setItems(merged);
        }
      } catch (e) {
        // במידה וטבלת contact ריקה, נשארים עם ברירת המחדל האותנטית
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const handleClick = (item) => {
    if (!item.clickable) return;
    if (item.link_url) {
      if (item.link_url.startsWith('mailto:')) {
        window.location.href = item.link_url;
      } else {
        window.open(item.link_url, '_blank', 'noopener,noreferrer');
      }
    } else if (item.email) {
      window.location.href = `mailto:${item.email}`;
    }
  };

  const getItem = (key) => items.find((i) => i.key === key) || DEFAULT_CONTACT_ITEMS.find((i) => i.key === key);

  const itemWhatsapp = getItem('whatsapp');
  const itemMonitor = getItem('monitor');
  const itemInstagram = getItem('instagram');
  const itemTiktok = getItem('tiktok');
  const itemFacebook = getItem('facebook');
  const itemEmail = getItem('email');
  const itemSupport360 = getItem('support360');

  const renderBadgeIcon = (iconType) => {
    switch (iconType) {
      case 'whatsapp':
        return (
          <svg viewBox="0 0 24 24" className="w-6 h-6 sm:w-7 sm:h-7" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 20.5l1.35-4.35A8.5 8.5 0 1 1 7.8 19.6L3 20.5z" />
            <path d="M9.6 8.8c.2-.35.42-.36.62-.36h.44c.14 0 .34.04.46.33l.54 1.3c.08.2.04.42-.1.58l-.38.44c-.12.14-.14.34-.04.5.42.7 1.08 1.38 1.85 1.82.16.09.36.06.49-.07l.48-.5c.14-.14.37-.19.57-.1l1.28.6c.24.11.34.33.3.56-.11.67-.66 1.24-1.35 1.38-.52.1-1.38.03-2.67-.63-1.46-.75-2.68-2.06-3.44-3.44-.74-1.35-.73-2.25-.4-2.83z" />
          </svg>
        );
      case 'monitor':
        return (
          <svg viewBox="0 0 26 26" className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2.5" y="7" width="16.5" height="11" rx="1.8" />
            <path d="M8 21.5h5.5M10.75 18v3.5" />
            <circle cx="6.2" cy="11.5" r="1.3" />
            <path d="M5 15h3M9.5 11.2h4.2M9.5 13.8h3" />
            <path d="M15.2 9.2h5.8a2.3 2.3 0 0 0 .3-4.58A3.2 3.2 0 0 0 15.1 4.2a2.2 2.2 0 0 0 .1 5z" fill="#0D1838" stroke="currentColor" />
            <circle cx="19.5" cy="18.2" r="3.4" fill="#0D1838" stroke="currentColor" />
            <path d="M19.5 16.5v1.9" strokeWidth="1.6" />
            <circle cx="19.5" cy="19.9" r="0.55" fill="currentColor" stroke="none" />
          </svg>
        );
      case 'instagram':
        return (
          <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="5" />
            <circle cx="12" cy="12" r="4" />
            <circle cx="17.5" cy="6.5" r="1.1" fill="currentColor" stroke="none" />
          </svg>
        );
      case 'tiktok':
        return (
          <svg viewBox="0 0 24 24" className="w-6 h-6 fill-current">
            <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15.2a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.81a8.23 8.23 0 0 0 4.76 1.5v-3.4a4.85 4.85 0 0 1-1-.22z" />
          </svg>
        );
      case 'facebook':
        return (
          <svg viewBox="0 0 24 24" className="w-6 h-6 fill-current">
            <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
          </svg>
        );
      case 'email':
        return (
          <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <path d="M3.5 6.5l8.5 6.5 8.5-6.5" />
          </svg>
        );
      case 'support360':
      default:
        return (
          <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 13v-1a8 8 0 0 1 16 0v1" />
            <rect x="3" y="12" width="3.5" height="5.5" rx="1.5" />
            <rect x="17.5" y="12" width="3.5" height="5.5" rx="1.5" />
            <path d="M19 17.5v1a2.5 2.5 0 0 1-2.5 2.5H13" />
          </svg>
        );
    }
  };

  return (
    <section
      aria-label="עומדים לרשותכם - ערוצי יצירת קשר"
      className="light-surface relative rounded-3xl overflow-hidden border border-[#C9A24A]/45 shadow-xl bg-white text-[#15244E] px-5 sm:px-10 md:px-14 py-5 sm:py-6"
      dir="rtl"
    >
      {/* Embossed Watermark on the left side */}
      <div className="absolute left-0 top-0 bottom-0 w-72 sm:w-96 pointer-events-none opacity-[0.045] flex items-center justify-start overflow-hidden">
        <img
          src="/img/hr-corps-outline.png"
          alt=""
          className="w-full h-auto object-contain -translate-x-10 scale-110"
        />
      </div>

      {/* Concentric rings watermark */}
      <div className="absolute -bottom-24 -right-20 w-72 h-72 rounded-full border-[14px] border-[#F1F3F6] pointer-events-none" />
      <div className="absolute -bottom-8 right-6 w-52 h-52 rounded-full border-[12px] border-[#F1F3F6] pointer-events-none" />
      <div className="absolute bottom-14 -right-12 w-36 h-36 rounded-full border-[10px] border-[#F1F3F6] pointer-events-none" />

      {/* Main Title + Gold Underline */}
      <div className="text-center relative z-10 mb-5 sm:mb-6">
        <h1
          className="text-3xl sm:text-4xl font-extrabold text-[#15244E] tracking-wide"
          style={{ fontFamily: "'Playpen Sans Hebrew', 'Frank Ruhl Libre', serif" }}
        >
          עומדים לרשותכם.
        </h1>
        <svg
          viewBox="0 0 320 18"
          className="w-48 sm:w-64 h-3.5 mx-auto mt-0.5"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="goldUnderline" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#D8B96A" stopOpacity="0.4" />
              <stop offset="50%" stopColor="#B88E35" stopOpacity="1" />
              <stop offset="100%" stopColor="#E4C87E" stopOpacity="0.65" />
            </linearGradient>
          </defs>
          <path
            d="M8 12 Q160 2 312 10 Q160 11 8 15 Z"
            fill="url(#goldUnderline)"
          />
        </svg>
      </div>

      {/* Content Stack */}
      <div className="max-w-3xl mx-auto relative z-10 space-y-5 sm:space-y-6">
        {/* Row 1: תמיכה ושירות בדיגיטל + תמיכה בתקלות מערכת */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-0 items-start relative">
          <div
            className="hidden sm:block absolute top-2 bottom-2 left-1/2 -translate-x-1/2 w-[1.5px] bg-[#C9A24A]/55"
            aria-hidden="true"
          />

          {/* Item 1: תמיכה ושירות בדיגיטל */}
          <div
            onClick={() => handleClick(itemWhatsapp)}
            className={`flex flex-col items-center text-center px-4 group transition-transform ${
              itemWhatsapp.clickable ? 'cursor-pointer hover:scale-105' : 'cursor-default select-none'
            }`}
          >
            <NavyGoldBadge>{renderBadgeIcon(itemWhatsapp.icon)}</NavyGoldBadge>
            <h2 className="mt-3 text-sm sm:text-base font-black text-[#15244E] group-hover:text-[#8C671E] transition-colors">
              {itemWhatsapp.title}
            </h2>
            {itemWhatsapp.subtitle && (
              <span className="mt-0.5 text-sm sm:text-base font-bold font-mono tabular-nums text-[#1C2A57]" dir="ltr">
                {itemWhatsapp.subtitle}
              </span>
            )}
          </div>

          {/* Item 2: תמיכה בתקלות מערכת */}
          <div
            onClick={() => handleClick(itemMonitor)}
            className={`flex flex-col items-center text-center px-4 group transition-transform ${
              itemMonitor.clickable ? 'cursor-pointer hover:scale-105' : 'cursor-default select-none'
            }`}
          >
            <NavyGoldBadge>{renderBadgeIcon(itemMonitor.icon)}</NavyGoldBadge>
            <h2 className="mt-3 text-sm sm:text-base font-black text-[#15244E] group-hover:text-[#8C671E] transition-colors">
              {itemMonitor.title}
            </h2>
            {itemMonitor.subtitle && (
              <span className="mt-0.5 text-xs sm:text-sm font-medium text-[#2A3866]">
                {itemMonitor.subtitle}
              </span>
            )}
          </div>
        </div>

        {/* Row 2: Social Channels (Instagram, TikTok, Facebook) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-0 items-start relative">
          <div
            className="hidden sm:block absolute top-2 bottom-2 right-1/3 w-[1.5px] bg-[#C9A24A]/55"
            aria-hidden="true"
          />
          <div
            className="hidden sm:block absolute top-2 bottom-2 right-2/3 w-[1.5px] bg-[#C9A24A]/55"
            aria-hidden="true"
          />

          {/* Instagram */}
          <div
            onClick={() => handleClick(itemInstagram)}
            className={`flex flex-col items-center text-center px-3 group transition-transform ${
              itemInstagram.clickable ? 'cursor-pointer hover:scale-105' : 'cursor-default select-none'
            }`}
          >
            <NavyGoldBadge>{renderBadgeIcon(itemInstagram.icon)}</NavyGoldBadge>
            <span className="mt-3 text-sm font-bold text-[#15244E] tracking-wide" dir="ltr">
              {itemInstagram.title}
            </span>
          </div>

          {/* TikTok */}
          <div
            onClick={() => handleClick(itemTiktok)}
            className={`flex flex-col items-center text-center px-3 group transition-transform ${
              itemTiktok.clickable ? 'cursor-pointer hover:scale-105' : 'cursor-default select-none'
            }`}
          >
            <NavyGoldBadge>{renderBadgeIcon(itemTiktok.icon)}</NavyGoldBadge>
            <span className="mt-3 text-sm font-bold text-[#15244E] tracking-wide" dir="ltr">
              {itemTiktok.title}
            </span>
          </div>

          {/* Facebook */}
          <div
            onClick={() => handleClick(itemFacebook)}
            className={`flex flex-col items-center text-center px-3 group transition-transform ${
              itemFacebook.clickable ? 'cursor-pointer hover:scale-105' : 'cursor-default select-none'
            }`}
          >
            <NavyGoldBadge>{renderBadgeIcon(itemFacebook.icon)}</NavyGoldBadge>
            <span className="mt-3 text-xs sm:text-sm font-bold text-[#15244E] leading-snug">
              {itemFacebook.title}
            </span>
          </div>
        </div>

        {/* Row 3: תומי עוזר המשא"ן הדיגיטלי */}
        <div className="flex items-center justify-center pt-1">
          <div className="w-[290px] sm:w-[370px] overflow-hidden bg-white" dir="ltr">
            <img
              src="/assets/aistudio/__________3__649a6bad.png"
              alt="תומי - עוזר המשא״ן הדיגיטלי"
              className="w-[128%] max-w-none h-auto block select-none pointer-events-none"
              style={{ marginLeft: '-26%' }}
            />
          </div>
        </div>

        {/* Row 4: במייל הצבאי + פנייה למרכז משא״ן 360 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-0 items-start relative pt-1">
          <div
            className="hidden sm:block absolute top-2 bottom-2 left-1/2 -translate-x-1/2 w-[1.5px] bg-[#C9A24A]/55"
            aria-hidden="true"
          />

          {/* במייל הצבאי - לחיץ ופותח חלונית מייל */}
          <div className="flex flex-col items-center text-center px-4">
            <div
              onClick={() => handleClick(itemEmail)}
              className={`flex flex-col items-center group transition-transform ${
                itemEmail.clickable ? 'cursor-pointer hover:scale-105' : 'cursor-default select-none'
              }`}
            >
              <NavyGoldBadge>{renderBadgeIcon(itemEmail.icon)}</NavyGoldBadge>
              <h3 className="mt-2.5 text-sm sm:text-base font-black text-[#15244E] group-hover:text-[#8C671E]">
                {itemEmail.title}
              </h3>
              {itemEmail.subtitle && (
                <span className="mt-0.5 text-xs sm:text-sm font-semibold text-[#1C2A57]">
                  {itemEmail.subtitle}
                </span>
              )}
            </div>
          </div>

          {/* מרכז משא"ן 360 */}
          <div className="flex flex-col items-center text-center px-4">
            <div
              onClick={() => handleClick(itemSupport360)}
              className={`flex flex-col items-center group transition-transform ${
                itemSupport360.clickable ? 'cursor-pointer hover:scale-105' : 'cursor-default select-none'
              }`}
            >
              <NavyGoldBadge>{renderBadgeIcon(itemSupport360.icon)}</NavyGoldBadge>
              <h3 className="mt-2.5 text-sm sm:text-base font-black text-[#15244E] group-hover:text-[#8C671E]">
                {itemSupport360.title}
              </h3>
              <span className="mt-0.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#15244E] text-[#e2c27a] border border-[#C9A24A] text-xs font-bold shadow-xs group-hover:bg-[#1e3166] transition-colors">
                {itemSupport360.subtitle || 'פתיחת פנייה למרכז 360 ←'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Center Strip */}
      <div className="mt-8 pt-3 flex items-center justify-center text-center text-xs sm:text-sm font-bold text-[#15244E] relative z-10">
        <span>חיל משאבי האנוש - מצוינים באנשים</span>
      </div>
    </section>
  );
};
