import { DeferredImage } from '../common/DeferredImage';
import React, { useState, useEffect } from 'react';
import { api } from '../../api/axiosClient';

// מדליון כחול כהה וזהב תואם לשקף הסיום (עיגול נייבי כהה עם טבעת זהב כפולה ואייקון זהב)
const NavyGoldBadge = ({ children }) => (
  <div
    className="relative w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center text-[#E5C474] shrink-0 overflow-hidden"
    style={{
      background: 'radial-gradient(circle at 35% 28%, #1C2E62 0%, #0D1838 68%, #070E23 100%)',
      border: '2px solid #D5B363',
      boxShadow: '0 0 0 1px rgba(15, 28, 60, 0.2), 0 4px 10px -2px rgba(12, 21, 48, 0.4)',
    }}
  >
    {/* טבעת זהב פנימית דקה */}
    <span
      aria-hidden="true"
      className="absolute inset-[2.5px] rounded-full border border-[#E5C474]/45 pointer-events-none"
    />
    <span className="relative z-10 flex items-center justify-center">{children}</span>
  </div>
);

// מדליון עגול של תמרה תואם למדליוני הזהב
const TamaraBadge = () => (
  <div
    className="relative w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center shrink-0 overflow-hidden bg-white"
    style={{
      border: '2px solid #D5B363',
      boxShadow: '0 0 0 1px rgba(15, 28, 60, 0.2), 0 4px 10px -2px rgba(12, 21, 48, 0.4)',
    }}
  >
    <DeferredImage
      src="/img/tamara.jpeg"
      alt="תמרה"
      className="w-full h-full object-cover rounded-full"
    />
  </div>
);

// רשימת ברירת מחדל של פריטי הקשר לפי שקף kesher
const DEFAULT_CONTACT_ITEMS = [
  {
    key: 'whatsapp',
    title: 'תמיכה ושירות בדיגיטל',
    subtitle: '054-434-7547',
    icon: 'whatsapp',
    clickable: true,
    link_url: '',
  },
  {
    key: 'tamara_support',
    title: 'תמיכה בתקלות מערכת',
    subtitle: 'במערכת תמרה S בענן התומכ"ל',
    icon: 'tamara',
    clickable: false,
    link_url: '',
  },
  {
    key: 'instagram',
    title: '@MAHSAN_IDF',
    subtitle: '',
    icon: 'instagram',
    clickable: true,
    link_url: '',
  },
  {
    key: 'tiktok',
    title: '@mashan_idf',
    subtitle: '',
    icon: 'tiktok',
    clickable: true,
    link_url: '',
  },
  {
    key: 'facebook',
    title: 'חיל משאבי האנוש | מדברים משאנית',
    subtitle: '',
    icon: 'facebook',
    clickable: true,
    link_url: '',
  },
  {
    key: 'tamara_guidance',
    title: 'הדרכה עד אלייך',
    subtitle: 'במערכת תמרה S בענן התומכ"ל',
    icon: 'tamara',
    clickable: false,
    link_url: '',
  },
];

function contactUrl(row) {
  if (!row.clickable) return '';
  const raw = row.link_url?.trim() || (row.email ? `mailto:${row.email}`
    : row.phone_number ? `tel:${row.phone_number}` : '');
  if (!raw) return '';
  try {
    const url = new URL(raw, window.location.href);
    return ['http:', 'https:', 'mailto:', 'tel:'].includes(url.protocol) ? url.href : '';
  } catch {
    return '';
  }
}

function contactCard(row, fallback = {}) {
  return {
    ...fallback,
    ...row,
    title: row.title || fallback.title,
    subtitle: row.subtitle ?? row.phone_number ?? fallback.subtitle ?? '',
    icon: row.icon || fallback.icon || row.category || 'link',
    order: Number(row.order_ ?? row.order ?? 99),
    href: contactUrl(row),
  };
}

function mergeContacts(rows) {
  const used = new Set();
  const fixed = {};
  const aliases = { tamara_support: ['monitor', 'tamara'], tamara_guidance: ['email'] };
  for (const item of DEFAULT_CONTACT_ITEMS) {
    const available = rows.filter(row => !used.has(row));
    const match = available.find(row => row.category === item.key)
      || available.find(row => aliases[item.key]?.includes(row.category))
      || available.find(row => row.title?.includes(item.title))
      || available.find(row => !row.category && (
        (item.key === 'tamara_support' && /תקלות|תמרה/.test(row.title)) ||
        (item.key === 'tamara_guidance' && row.title?.includes('הדרכה'))
      ));
    if (match) used.add(match);
    if (match?.active !== false) fixed[item.key] = contactCard(match || item, item);
  }
  const extra = rows.filter(row => row.uuid && !used.has(row) && row.active !== false)
    .map(row => contactCard(row))
    .sort((a, b) => a.order - b.order);
  return { fixed, extra };
}

function ContactCard({ item, className, children }) {
  if (!item) return null;
  if (!item.href) return <div className={className}>{children}</div>;
  const external = /^https?:/i.test(item.href);
  return (
    <a href={item.href} target={external ? '_blank' : undefined}
      rel={external ? 'noopener noreferrer' : undefined}
      className={`${className} cursor-pointer hover:opacity-90`}>
      {children}
    </a>
  );
}

export const StandAtYourServiceBoard = () => {
  const [{ fixed, extra: extraItems }, setContacts] = useState(() => mergeContacts([]));

  useEffect(() => {
    let mounted = true;
    api.crud.list('contact').then(rows => {
      if (mounted && Array.isArray(rows)) setContacts(mergeContacts(rows));
    }).catch(() => { /* Keep the built-in contact cards if the service is unavailable. */ });
    return () => { mounted = false; };
  }, []);

  const { whatsapp: itemWhatsapp, tamara_support: itemTamaraSupport,
    instagram: itemInstagram, tiktok: itemTiktok, facebook: itemFacebook,
    tamara_guidance: itemTamaraGuidance } = fixed;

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
      case 'phone':
        return (
          <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
          </svg>
        );
      case 'link':
      case 'external':
        return (
          <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
            <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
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
        <DeferredImage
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
          className="text-3xl sm:text-4xl font-bold text-[#15244E]"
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
      <div className="max-w-3xl mx-auto relative z-10 space-y-6 sm:space-y-7">
        {/* Row 1: תמיכה ושירות בדיגיטל (ימין) + תמיכה בתקלות מערכת (שמאל) */}
        <div className={itemWhatsapp && itemTamaraSupport ? 'grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-0 items-start relative' : 'flex justify-center'}>
          {itemWhatsapp && itemTamaraSupport && (<div
            className="hidden sm:block absolute top-2 bottom-2 left-1/2 -translate-x-1/2 w-[1.5px] bg-[#C9A24A]/55"
            aria-hidden="true"
          />)}

          {/* Item 1 (Right in RTL): תמיכה ושירות בדיגיטל */}
          <ContactCard item={itemWhatsapp} className="flex flex-col items-center text-center px-4 group">
            <NavyGoldBadge>{renderBadgeIcon(itemWhatsapp?.icon || 'whatsapp')}</NavyGoldBadge>
            <h2 className="mt-3 text-sm sm:text-base font-bold text-[#15244E] group-hover:text-[#8C671E] transition-colors">
              {itemWhatsapp?.title || 'תמיכה ושירות בדיגיטל'}
            </h2>
            {itemWhatsapp?.subtitle && (
              <span className="mt-0.5 text-xs sm:text-sm font-semibold font-mono tabular-nums text-[#1C2A57]" dir="ltr">
                {itemWhatsapp.subtitle}
              </span>
            )}
          </ContactCard>

          {/* Item 2 (Left in RTL): תמיכה בתקלות מערכת */}
          <ContactCard item={itemTamaraSupport} className="flex flex-col items-center text-center px-4 group">
            <TamaraBadge />
            <h2 className="mt-3 text-sm sm:text-base font-bold text-[#15244E] group-hover:text-[#8C671E] transition-colors">
              {itemTamaraSupport?.title || 'תמיכה בתקלות מערכת'}
            </h2>
            {itemTamaraSupport?.subtitle && (
              <span className="mt-0.5 text-xs sm:text-sm font-medium text-[#2A3866]">
                {itemTamaraSupport.subtitle}
              </span>
            )}
          </ContactCard>
        </div>

        {/* Row 2: Social Channels (Instagram, TikTok, Facebook) */}
        <div className={itemInstagram && itemTiktok && itemFacebook ? 'grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-0 items-start relative' : 'flex flex-wrap justify-center gap-6'}>
          {itemInstagram && itemTiktok && itemFacebook && (<div
            className="hidden sm:block absolute top-2 bottom-2 right-1/3 w-[1.5px] bg-[#C9A24A]/55"
            aria-hidden="true"
          />)}
          {itemInstagram && itemTiktok && itemFacebook && (<div
            className="hidden sm:block absolute top-2 bottom-2 right-2/3 w-[1.5px] bg-[#C9A24A]/55"
            aria-hidden="true"
          />)}

          {/* Instagram */}
          <ContactCard item={itemInstagram} className="flex flex-col items-center text-center px-3 group">
            <NavyGoldBadge>{renderBadgeIcon(itemInstagram?.icon || 'instagram')}</NavyGoldBadge>
            <span className="mt-3 text-sm font-semibold text-[#15244E]" dir="ltr">
              {itemInstagram?.title || '@MAHSAN_IDF'}
            </span>
            {itemInstagram?.subtitle && (
              <span className="mt-0.5 text-xs sm:text-sm font-medium text-[#2A3866]">
                {itemInstagram.subtitle}
              </span>
            )}
          </ContactCard>

          {/* TikTok */}
          <ContactCard item={itemTiktok} className="flex flex-col items-center text-center px-3 group">
            <NavyGoldBadge>{renderBadgeIcon(itemTiktok?.icon || 'tiktok')}</NavyGoldBadge>
            <span className="mt-3 text-sm font-semibold text-[#15244E]" dir="ltr">
              {itemTiktok?.title || '@mashan_idf'}
            </span>
            {itemTiktok?.subtitle && (
              <span className="mt-0.5 text-xs sm:text-sm font-medium text-[#2A3866]">
                {itemTiktok.subtitle}
              </span>
            )}
          </ContactCard>

          {/* Facebook */}
          <ContactCard item={itemFacebook} className="flex flex-col items-center text-center px-3 group">
            <NavyGoldBadge>{renderBadgeIcon(itemFacebook?.icon || 'facebook')}</NavyGoldBadge>
            <span className="mt-3 text-xs sm:text-sm font-semibold text-[#15244E] leading-snug">
              {itemFacebook?.title || 'חיל משאבי האנוש | מדברים משאנית'}
            </span>
            {itemFacebook?.subtitle && (
              <span className="mt-0.5 text-xs sm:text-sm font-medium text-[#2A3866]">
                {itemFacebook.subtitle}
              </span>
            )}
          </ContactCard>
        </div>

        {/* Row 3: תומי עוזר המשא"ן הדיגיטלי (ימין) + QR קוד של תומי (שמאל) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-0 items-center relative pt-1">
          <div
            className="hidden sm:block absolute top-2 bottom-2 left-1/2 -translate-x-1/2 w-[1.5px] bg-[#C9A24A]/55"
            aria-hidden="true"
          />

          {/* תומי - עוזר המשא"ן הדיגיטלי */}
          <div className="flex flex-col items-center justify-center text-center px-4">
            <div className="w-[230px] sm:w-[280px] overflow-hidden bg-white" dir="ltr">
              <DeferredImage
                src="/assets/aistudio/__________3__649a6bad.png"
                alt="תומי - עוזר המשא״ן הדיגיטלי"
                className="w-[128%] max-w-none h-auto block select-none pointer-events-none"
                style={{ marginLeft: '-26%' }}
              />
            </div>
          </div>

          {/* QR קוד של תומי */}
          <div className="flex flex-col items-center justify-center text-center px-4">
            <div className="w-28 h-28 sm:w-36 sm:h-36 md:w-40 md:h-40 flex items-center justify-center">
              <DeferredImage
                src="/img/tomi_qr.png"
                alt="QR קוד תומי"
                className="w-full h-full object-contain select-none"
              />
            </div>
          </div>
        </div>

        {/* Row 4: הדרכה עד אלייך (מרכז) */}
        <div className="flex justify-center items-center pt-1">
          <ContactCard item={itemTamaraGuidance} className="flex flex-col items-center text-center px-4 group">
            <TamaraBadge />
            <h3 className="mt-2.5 text-sm sm:text-base font-bold text-[#15244E] group-hover:text-[#8C671E] transition-colors">
              {itemTamaraGuidance?.title || 'הדרכה עד אלייך'}
            </h3>
            {itemTamaraGuidance?.subtitle && (
              <span className="mt-0.5 text-xs sm:text-sm font-medium text-[#2A3866]">
                {itemTamaraGuidance.subtitle}
              </span>
            )}
          </ContactCard>
        </div>

        {/* פריטי קשר דינאמיים נוספים שהוגדרו במנהלן */}
        {extraItems.length > 0 && (
          <div className="pt-6 border-t border-[#C9A24A]/40 mt-4">
            <div className="text-center mb-4">
              <span className="text-xs sm:text-sm font-bold text-[#8C671E] tracking-wide">
                ערוצי פנייה נוספים
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 items-start justify-center">
              {extraItems.map((extra) => (
                <ContactCard key={extra.uuid} item={extra} className="flex flex-col items-center text-center px-3 group">
                  <NavyGoldBadge>{renderBadgeIcon(extra.icon)}</NavyGoldBadge>
                  <h3 className="mt-2.5 text-sm sm:text-base font-bold text-[#15244E] group-hover:text-[#8C671E] transition-colors">
                    {extra.title}
                  </h3>
                  {extra.subtitle && (
                    <span className="mt-0.5 text-xs sm:text-sm font-medium text-[#2A3866]">
                      {extra.subtitle}
                    </span>
                  )}
                </ContactCard>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Footer Strip */}
      <div className="mt-8 pt-3 flex items-center justify-between text-xs sm:text-sm font-bold text-[#15244E] relative z-10 px-2 sm:px-4">
        <span>סיווג: שמור</span>
        <span>חיל משאבי האנוש - מצוינים באנשים</span>
      </div>
    </section>
  );
};
