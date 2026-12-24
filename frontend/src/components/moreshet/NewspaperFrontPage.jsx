import { DeferredImage } from '../common/DeferredImage';
import { copyLink } from '../../utils/copyLink';
import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, Link2, Check } from 'lucide-react';
import { api } from '../../api/axiosClient';
import leadArchiveImg from '../../assets/images/moreshet_lead_archive_1795068102674.jpg';
import vintageLedgerImg from '../../assets/images/moreshet_vintage_ledger_1795068101414.jpg';

const HISTORICAL_ARTICLES = [
  {
    id: 'iron_swords_sac',
    isLead: true,
    period: 'iron_swords',
    periodLabel: 'חרבות ברזל',
    date: '2023–2026',
    kicker: 'כתבת שער ראשית · תיעוד מהחזית ומהעורף',
    title: 'עוצמת האדם בחזית: סיפורם של אנשי המשא״ן במלחמת חרבות ברזל',
    deck: 'מהקמת מרכזי הגיוס בצו 8 תוך שעות ספורות, דרך ניהול המצבות תחת אש ועד הליווי הרגיש של אלפי משפחות ופצועים — פרק הגבורה השקטה של חיל משאבי האנוש.',
    image: leadArchiveImg,
    imageCaption: 'תצלום ארכיון · מכלול שליטה וכוח אדם בשטח בזמן פעילות מבצעית',
    desc: 'בבוקר ה-7 באוקטובר 2023 התייצבו קציני ומש״קי המשא״ן בסדיר ובמילואים בקו הראשון של המענה הלאומי, והוכיחו כי ניהול האדם הוא תשתית הניצחון.',
    fullContent: `בבוקר ה-7 באוקטובר 2023, מצאו עצמם אנשי חיל משאבי האנוש – סדיר, קבע ומילואים – בקו הראשון של הלחימה והמענה הלאומי.
קציני השלישות הגדודיים והחטיבתיים פעלו תחת אש ישירה, ניהלו את תמונת הקרב של המצבות, קלטו עשרות אלפי לוחמי מילואים תוך שעות ספורות בצו 8, והובילו את המערך הרגיש והקדוש של הודעות הנפגעים והליווי המתמשך.

במפקדות הקדמיות ובחמ״לים העורפיים הוקמו מוקדי שליטה אחודים שאפשרו למפקדי השדה לדעת בכל רגע נתון את כשירות הכוח, לבצע השלמות סד״כ מהירות, ולהעניק מעטפת שלמה למשפחות הלוחמים.

"עוצמתו של צה״ל היא באדם, ועוצמתו של חיל המשא״ן היא ביכולת לראות כל אדם ואדם גם בסערת הקרב."`,
    author: 'ענף מורשת וחינוך · חיל משאבי האנוש',
    readTime: '4 דקות קריאה',
  },
  {
    id: 'yom_kippur_turning',
    period: 'yom_kippur',
    periodLabel: 'יום הכיפורים',
    date: 'אוקטובר 1973',
    kicker: 'מוסף היסטורי · אבן דרך',
    title: 'הלקח הגדול: מהפכת השליטה ומערך הנפגעים במלחמת יום הכיפורים',
    deck: 'כיצד הפכה הפתעת אוקטובר 1973 לבית היוצר של מרכז השליטה המטכ״לי ונוהלי אימות המצבות בצה״ל.',
    image: vintageLedgerImg,
    imageCaption: 'תצלום ארכיון · פנקסי רישום מקוריים, מצפן ומסמכי שלישות מתקופת מלחמת ההתשה ו-1973',
    desc: 'מלחמת יום הכיפורים הייתה נקודת המפנה המשמעותית ביותר בתולדות חיל השלישות, שהובילה להקמת מערך הנפגעים המקצועי ולשיטות דיווח מחייבות.',
    fullContent: `מלחמת יום הכיפורים הייתה נקודת המפנה המשמעותית ביותר בתולדות חיל השלישות. הפתעת המלחמה וגיוס המילואים החפוז הציבו אתגרים חסרי תקדים בזיהוי חללים, במעקב אחר פצועים ובניהול השליטה בכוח האדם תחת אש בשתי חזיתות.
בעקבות המלחמה הוקם מרכז השליטה המטכ״לי לכוח אדם, פותחו נהלי חירום מחמירים למניעת אי-בהירות בדיווחים, והונחה התשתית להקמת מערך הנפגעים של צה״ל – המעניק ליווי מקצועי, רגיש ומסור למשפחות השכולות ולפצועים.`,
    author: 'ארכיון צה״ל ומערכת הביטחון',
    readTime: '3 דקות קריאה',
  },
  {
    id: 'foundation_agam4',
    period: 'foundation',
    periodLabel: 'הקמת החיל',
    date: 'יוני 1948',
    kicker: 'שורשי החיל · 1948',
    title: 'מאג״ם 4 ועד חיל המשא״ן: ימים ראשונים של ארגון הלוחמים',
    deck: 'בפקודת יום מספר 1 של צה״ל הונחו אבני היסוד לשלישות הצבאית.',
    desc: 'עם הקמת צה״ל במלחמת העצמאות הוקם אגף שלישות ראשי בפיקודו של אלוף משה צדוק, מתוך הכרה כי הניצחון נשען על ארגון קפדני של הכוח הלוחם.',
    fullContent: `בפקודת יום מספר 1 של צבא ההגנה לישראל הוגדר תפקיד השלישות: גיוס, ארגון, רישום ושיבוץ הלוחמים ביחידות המתהוות תוך כדי קרבות הבלימה של תש״ח.
מאז ועד ימינו עבר החיל גלגולים רבים – מחיל השלישות ההיסטורי, דרך אגף כוח האדם (אכ״א), ועד להקמת חיל משאבי האנוש המשלב תורה מקצועית, שירות דיגיטלי וטיפול באדם.`,
    author: 'המחלקה להיסטוריה של צה״ל',
    readTime: '3 דקות קריאה',
  },
  {
    id: 'transformation_digital',
    period: 'transformation',
    periodLabel: 'מחשוב ודיגיטל',
    date: '1985–2020',
    kicker: 'חדשנות וטכנולוגיה',
    title: 'מפנקסי השליש ועד משא״ן 1: המהפכה הדיגיטלית',
    deck: 'מכרטיסיות ניקוב ומחשבים מרכזיים ועד דו״ח 1 דיגיטלי בידי המפקד בשטח.',
    desc: 'המעבר מניהול ידני בפנקסי שליש לכרטיסיות מנוקבות ולמערכות זמן אמת הפך את חיל המשא״ן לחלוץ טכנולוגי בצבא.',
    fullContent: `המעבר מניהול ידני בפנקסי שליש לכרטיסיות מנוקבות ולבסוף למסדי נתונים מוצפנים הפך את חיל המשא״ן לחלוץ טכנולוגי בצבא.
כיום, מערכות כגון דו״ח 1 דיגיטלי, שחר שלישות ומשא״ן 1 מאפשרות למפקד לקבל תמונת מצב אמינה בזמן אמת, בלחיצת כפתור אחת.`,
    author: 'מחלקת מערכות מידע ואמל״ח משא״ן',
    readTime: '2 דקות קריאה',
  },
  {
    id: 'values_human_spirit',
    period: 'iron_swords',
    periodLabel: 'קודקס הערכים',
    date: 'מצפן החיל',
    kicker: 'דבר המערכת · ערכי יסוד',
    title: 'האדם יקר, מקצועיות ללא פשרות ואחריות עליונה',
    deck: 'שלושת ערכי הליבה המנחים כל מש״ק, קצין ומפקד במערך משאבי האנוש.',
    desc: 'ראיית החייל כעולם ומלואו, דיוק מוחלט בדיווחי הסד״כ ושליחות מתמדת למען המשרתים ומשפחותיהם.',
    fullContent: `ערכי חיל משאבי האנוש מהווים תעודת זהות מוסרית ומקצועית:
1. האדם יקר – ראיית החייל כעולם ומלואו, מתוך אמפתיה, כבוד והקשבה.
2. אמינות ודיוק – נתוני כוח האדם הם בסיס קבלת ההחלטות המבצעיות, ואין מקום לעגל פינות.
3. שליחות ומסירות – מחויבות בלתי מתפשרת להצלחת המשימה ולרווחת המשרתים.`,
    author: 'לשכת קצין משאבי האנוש הראשי',
    readTime: '2 דקות קריאה',
  },
];

const TIMELINE_MILESTONES = [
  { year: '1948', event: 'הקמת מערך השלישות (אג״ם 4) במלחמת העצמאות' },
  { year: '1973', event: 'הקמת מרכז השליטה המטכ״לי ומערך הנפגעים לאחר יום הכיפורים' },
  { year: '1992', event: 'מעבר לדיווח מצבות ממוחשב ותשתית מחשוב חילית' },
  { year: '2016', event: 'כינון חיל משאבי האנוש והטמעת משא״ן 1' },
  { year: '2023–2026', event: 'גיוס חירום היסטורי וליווי יחידות במלחמת חרבות ברזל' },
];

export const NewspaperFrontPage = () => {
  const [dbArticles, setDbArticles] = useState([]);
  const [dbPeriods, setDbPeriods] = useState([]);
  const [dbMilestones, setDbMilestones] = useState([]);
  const [selectedPeriod, setSelectedPeriod] = useState('all');
  const [selectedArticle, setSelectedArticle] = useState(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await api.loader.loadScreen('screen_moreshet');
        if (!mounted) return;

        if (res.data?.periods && res.data.periods.length > 0) {
          const sortedP = [...res.data.periods].sort((a, b) => (Number(a.order_) || 0) - (Number(b.order_) || 0));
          setDbPeriods(sortedP);
        }

        if (res.data?.milestones && res.data.milestones.length > 0) {
          const sortedM = [...res.data.milestones].sort((a, b) => (Number(a.order_) || 0) - (Number(b.order_) || 0));
          setDbMilestones(sortedM);
        }

        if (res.data?.articles && res.data.articles.length > 0) {
          const mapped = res.data.articles.map((a, idx) => ({
            id: a.uuid || `db_art_${idx}`,
            isLead: a.article_type === 'main' || idx === 0,
            articleType: a.article_type || 'standard',
            period: a.period || 'iron_swords',
            periodLabel: a.period_label || 'מורשת',
            date: a.date || '2026',
            kicker: a.kicker || 'כתבת מורשת',
            title: a.title,
            deck: a.deck || '',
            image: a.file_path ? api.file.getPreviewUrl(a.file_path) : (a.image ? api.file.getPreviewUrl(a.image) : leadArchiveImg),
            imageCaption: a.image_caption || '',
            desc: a.description || a.desc || '',
            fullContent: a.full_content || a.description || '',
            author: a.author || 'ענף מורשת וחינוך',
            readTime: a.read_time || '3 דקות קריאה',
          }));
          setDbArticles(mapped);
        }
      } catch (e) {
        // Fallback to defaults
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const articlesToDisplay = dbArticles.length > 0 ? dbArticles : HISTORICAL_ARTICLES;
  const [copiedArticleId, setCopiedArticleId] = useState(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const target = params.get('article') || params.get('id');
    if (target && articlesToDisplay.length > 0) {
      const found = articlesToDisplay.find(
        (a) => String(a.id) === target || String(a.uuid) === target
      );
      if (found) {
        setSelectedArticle(found);
      }
    }
  }, [articlesToDisplay]);

  const handleCopyArticleLink = async (art, e) => {
    e?.stopPropagation?.();
    const artId = art.id || art.uuid;
    const url = `${window.location.origin}${window.location.pathname}?view=moreshet&article=${encodeURIComponent(artId)}`;
    if (!(await copyLink(url))) return;
    setCopiedArticleId(artId);
    setTimeout(() => setCopiedArticleId(null), 2200);
  };

  const DEFAULT_PERIODS = [
    { id: 'all', label: 'המהדורה המלאה' },
    { id: 'iron_swords', label: 'חרבות ברזל (2023–2026)' },
    { id: 'transformation', label: 'עידן המחשוב (1985–2020)' },
    { id: 'yom_kippur', label: 'יום הכיפורים (1973)' },
    { id: 'foundation', label: 'הקמת החיל (1948)' },
  ];

  const periods = useMemo(() => {
    if (dbPeriods.length === 0) return DEFAULT_PERIODS;
    return [
      { id: 'all', label: 'המהדורה המלאה' },
      ...dbPeriods.map((p) => ({
        id: p.period_key || p.uuid,
        label: p.title,
      })),
    ];
  }, [dbPeriods]);

  const milestonesToDisplay = useMemo(() => {
    if (dbMilestones.length === 0) return TIMELINE_MILESTONES;
    return dbMilestones.map((m) => ({ year: m.year, event: m.event }));
  }, [dbMilestones]);

  const filteredArticles = articlesToDisplay.filter((art) => {
    return selectedPeriod === 'all' || art.period === selectedPeriod;
  });

  const mainArticles = filteredArticles.filter((a) => a.articleType !== 'dispatch');
  const dispatchArticles = filteredArticles.filter((a) => a.articleType === 'dispatch');

  const leadStory = mainArticles[0] || filteredArticles[0] || null;
  const secondaryRight = mainArticles[1] || (mainArticles.length === 0 && filteredArticles[1]) || null;
  const sideDispatches = dispatchArticles.length > 0
    ? dispatchArticles
    : (mainArticles.length > 2 ? mainArticles.slice(2) : filteredArticles.slice(2));

  return (
    <div className="max-w-[1540px] mx-auto px-2 sm:px-6 py-4" dir="rtl">
      {/* Broadsheet Newspaper Sheet */}
      <article className="bg-[#F7F4EE] text-stone-900 border border-stone-300 shadow-lg px-5 sm:px-8 py-4 sm:py-5">
        {/* Top Dateline & Edition Ribbon */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-stone-400 text-[11px] sm:text-xs font-medium text-stone-600 tabular-nums">
          <div className="flex items-center gap-2">
            <span className="font-bold text-stone-900">גיליון מיוחד</span>
          </div>
          <div className="flex items-center gap-3">
            <span>ארכיון חיל משאבי האנוש</span>
          </div>
        </div>

        {/* Compact Double-Rule Masthead */}
        <header className="py-3 sm:py-4 text-center border-b-4 border-double border-stone-900">
          <div className="flex items-center justify-center gap-2.5 mb-1">
            <DeferredImage
              src="/img/hr-corps-logo.png"
              alt="סמל חיל משאבי האנוש"
              className="w-8 h-8 object-contain opacity-90"
            />
            <span className="text-[11px] font-serif text-stone-600 font-semibold">
              חיל משאבי האנוש וחטיבת הנפגעים
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold font-serif text-stone-950 leading-tight">
            ידיעות המשא״ן
          </h1>
          <p className="mt-1 text-xs sm:text-sm font-serif text-stone-600">
            עיתון המורשת של חיל משאבי האנוש
          </p>
        </header>

        {/* Newspaper Section Navigation */}
        <div className="py-3 border-b-2 border-stone-900 flex items-center justify-between gap-3">
          <nav className="flex items-center gap-1.5 overflow-x-auto w-full pb-1 md:pb-0" aria-label="מדורי העיתון">
            {periods.map((p) => {
              const isSelected = selectedPeriod === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedPeriod(p.id)}
                  className={`px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap border ${
                    isSelected
                      ? 'bg-stone-900 text-[#F7F4EE] border-stone-900'
                      : 'bg-transparent text-stone-700 border-transparent hover:border-stone-400 hover:text-stone-950'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Main Front Page Broadsheet Columns */}
        {filteredArticles.length === 0 ? (
          <div className="py-16 text-center font-serif text-stone-600">
            <p className="text-lg font-bold mb-2">לא נמצאו כתבות בקטגוריה זו.</p>
            <button
              type="button"
              onClick={() => setSelectedPeriod('all')}
              className="px-4 py-1.5 bg-stone-900 text-[#F7F4EE] text-xs font-bold cursor-pointer"
            >
              חזרה לעמוד השער המלא
            </button>
          </div>
        ) : (
          <div className="pt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-0 lg:divide-x lg:divide-x-reverse lg:divide-stone-300">
            {/* LEAD COLUMN (8 of 12 cols) */}
            {leadStory && (
              <div className="lg:col-span-8 lg:pl-7 space-y-5">
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold text-[#8c6b1f] mb-1.5">
                    <span>{leadStory.kicker}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums text-stone-600">{leadStory.date}</span>
                  </div>

                  <h2
                    onClick={() => setSelectedArticle(leadStory)}
                    className="text-3xl sm:text-4xl lg:text-[2.65rem] font-bold font-serif text-stone-950 leading-[1.2] hover:text-[#1b2557] transition-colors cursor-pointer"
                  >
                    {leadStory.title}
                  </h2>

                  <p className="mt-3 text-base sm:text-lg font-serif font-medium text-stone-700 leading-relaxed">
                    {leadStory.deck}
                  </p>

                  <div className="mt-2.5 flex items-center justify-between text-xs text-stone-500 border-y border-stone-300 py-1.5 flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-stone-800">{leadStory.author}</span>
                      <span aria-hidden="true">·</span>
                      <span>{leadStory.periodLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{leadStory.readTime}</span>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => handleCopyArticleLink(leadStory, e)}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#8c6b1f] hover:underline cursor-pointer"
                      title="העתקת קישור ישיר לכתבה"
                    >
                      {copiedArticleId === (leadStory.id || leadStory.uuid) ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Link2 className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedArticleId === (leadStory.id || leadStory.uuid) ? 'הועתק!' : 'העתק קישור'}</span>
                    </button>
                  </div>
                </div>

                {/* Lead Photo */}
                {leadStory.image && (
                  <figure className="space-y-1.5">
                    <div className="w-full bg-stone-100 border border-stone-400 overflow-hidden rounded-sm flex items-center justify-center p-1.5">
                      <DeferredImage
                        src={leadStory.image}
                        alt={leadStory.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-auto max-h-[480px] object-contain grayscale contrast-110 hover:grayscale-0 transition-all duration-300 cursor-pointer"
                        onClick={() => setSelectedArticle(leadStory)}
                      />
                    </div>
                    {leadStory.imageCaption && (
                      <figcaption className="text-xs font-serif text-stone-600">
                        {leadStory.imageCaption}
                      </figcaption>
                    )}
                  </figure>
                )}

                {/* Two-column Broadsheet Prose with Drop Cap */}
                <div className="md:columns-2 gap-6 text-sm text-stone-800 font-serif leading-relaxed space-y-3">
                  <p className="first-letter:text-5xl first-letter:font-serif first-letter:font-bold first-letter:float-start first-letter:me-2.5 first-letter:leading-none first-letter:text-stone-950">
                    {leadStory.fullContent.split('\n\n')[0]}
                  </p>
                  <p>{leadStory.desc}</p>
                </div>

                <div className="pt-2 flex items-center justify-between border-t border-stone-300">
                  <button
                    type="button"
                    onClick={() => setSelectedArticle(leadStory)}
                    className="text-xs sm:text-sm font-bold font-serif text-[#0f1c3c] hover:text-[#8c6b1f] cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>המשך הכתבה המלאה בעמוד הפנימי ←</span>
                  </button>
                  <span className="text-[11px] font-mono text-stone-500">מדור א׳ · עמוד 1</span>
                </div>

                {/* Secondary Feature inside main column if available */}
                {secondaryRight && (
                  <div className="pt-6 mt-4 border-t-2 border-stone-900 grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                    <div className="md:col-span-5">
                      {secondaryRight.image ? (
                        <figure className="space-y-1">
                          <div className="w-full bg-stone-100 border border-stone-400 overflow-hidden rounded-sm flex items-center justify-center p-1.5">
                            <DeferredImage
                              src={secondaryRight.image}
                              alt={secondaryRight.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-auto max-h-[360px] object-contain grayscale contrast-110 cursor-pointer"
                              onClick={() => setSelectedArticle(secondaryRight)}
                            />
                          </div>
                          {secondaryRight.imageCaption && (
                            <figcaption className="text-[11px] font-serif italic text-stone-600">
                              {secondaryRight.imageCaption}
                            </figcaption>
                          )}
                        </figure>
                      ) : null}
                    </div>
                    <div className={secondaryRight.image ? 'md:col-span-7' : 'md:col-span-12'}>
                      <div className="text-[11px] font-bold text-stone-500 mb-1">
                        {secondaryRight.kicker} · {secondaryRight.date}
                      </div>
                      <h3
                        onClick={() => setSelectedArticle(secondaryRight)}
                        className="text-xl sm:text-2xl font-bold font-serif text-stone-950 hover:text-[#8c6b1f] cursor-pointer leading-snug mb-2"
                      >
                        {secondaryRight.title}
                      </h3>
                      <p className="text-xs sm:text-sm font-serif text-stone-700 leading-relaxed mb-3">
                        {secondaryRight.desc}
                      </p>
                      <button
                        type="button"
                        onClick={() => setSelectedArticle(secondaryRight)}
                        className="text-xs font-semibold text-[#0f1c3c] hover:underline cursor-pointer"
                      >
                        קרא את הכתבה המלאה ←
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* SIDE COLUMN (4 of 12 cols - Dispatches & Timeline, Quote removed) */}
            <aside className="lg:col-span-4 lg:pe-7 space-y-6">
              {/* Briefs Column */}
              <div>
                <h3 className="text-sm font-bold font-serif text-stone-950 pb-2 border-b-2 border-stone-900 mb-3">
                  מבזקי ארכיון ומדורים נוספים
                </h3>
                <div className="divide-y divide-stone-300">
                  {sideDispatches.map((art) => (
                    <div
                      key={art.id}
                      onClick={() => setSelectedArticle(art)}
                      className="py-3.5 first:pt-1 cursor-pointer group"
                    >
                      <div className="flex items-center justify-between text-[11px] text-stone-500 mb-1">
                        <span className="font-bold text-[#8c6b1f]">{art.periodLabel}</span>
                        <span className="font-mono tabular-nums">{art.date}</span>
                      </div>
                      <h4 className="text-base font-bold font-serif text-stone-900 group-hover:text-[#0f1c3c] group-hover:underline leading-snug mb-1">
                        {art.title}
                      </h4>
                      <p className="text-xs font-serif text-stone-700 leading-relaxed line-clamp-2">
                        {art.desc}
                      </p>
                    </div>
                  ))}
                  {sideDispatches.length === 0 && (
                    <div className="py-6 text-center text-xs text-stone-400 font-serif">
                      אין מבזקים להצגה במדור זה.
                    </div>
                  )}
                </div>
              </div>

              {/* Historical Timeline Column */}
              <div className="border-t-2 border-stone-900 pt-4">
                <h3 className="text-sm font-bold font-serif text-stone-950 mb-3">
                  כרוניקה: ציוני דרך בתולדות החיל
                </h3>
                <ol className="space-y-2.5 text-xs border-t border-stone-300 pt-2.5">
                  {milestonesToDisplay.map((m, idx) => (
                    <li key={m.year + idx} className="flex items-baseline gap-2.5 pb-2 border-b border-stone-200 last:border-none">
                      <span className="font-mono tabular-nums font-bold text-stone-900 shrink-0">
                        {m.year}
                      </span>
                      <span className="font-serif text-stone-700 leading-snug">
                        {m.event}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            </aside>
          </div>
        )}

        {/* Newspaper Bottom Colophon */}
        <footer className="mt-8 pt-3 border-t-2 border-stone-900 flex flex-wrap items-center justify-between gap-2 text-[11px] font-serif text-stone-600">
          <span>ידיעות המשא״ן · עיתון המורשת של חיל משאבי האנוש</span>
          <span className="tabular-nums">כל הזכויות שמורות</span>
        </footer>
      </article>

      {/* Broadsheet Inner Page Reader Modal */}
      {selectedArticle &&
        (typeof document !== 'undefined'
          ? createPortal(
              <div
                className="fixed inset-0 bg-[#0F1C3C]/75 backdrop-blur-xs flex items-center justify-center p-4 z-[99995]"
                dir="rtl"
                onClick={() => setSelectedArticle(null)}
              >
                <div
                  className="bg-[#FBF9F5] text-stone-900 w-full max-w-2xl border-2 border-stone-900 p-6 sm:p-8 shadow-2xl relative text-start max-h-[88vh] overflow-y-auto"
                  onClick={(e) => e.stopPropagation()}
                >
            <div className="flex items-center justify-between pb-2 border-b border-stone-300 mb-4">
              <div className="flex items-center gap-2 text-xs text-stone-600">
                <span className="font-bold text-[#8c6b1f]">{selectedArticle.kicker}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{selectedArticle.date}</span>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={(e) => handleCopyArticleLink(selectedArticle, e)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold bg-stone-200 hover:bg-stone-300 text-stone-800 rounded border border-stone-300 cursor-pointer"
                  title="העתקת קישור ישיר לכתבה זו"
                >
                  {copiedArticleId === (selectedArticle.id || selectedArticle.uuid) ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Link2 className="w-3.5 h-3.5 text-[#8c6b1f]" />
                  )}
                  <span>{copiedArticleId === (selectedArticle.id || selectedArticle.uuid) ? 'הועתק!' : 'העתקת קישור'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedArticle(null)}
                  className="text-stone-500 hover:text-stone-950 p-1 cursor-pointer font-bold text-sm"
                  aria-label="סגור כתבה"
                >
                  ✕
                </button>
              </div>
            </div>

            <h2 className="text-2xl sm:text-3xl font-bold font-serif text-stone-950 mb-3 leading-tight">
              {selectedArticle.title}
            </h2>

            <p className="text-sm sm:text-base font-serif text-stone-700 mb-4">
              {selectedArticle.deck}
            </p>

            {selectedArticle.image && (
              <figure className="mb-5">
                <div className="w-full bg-stone-100 border border-stone-400 overflow-hidden rounded-sm flex items-center justify-center p-2">
                  <DeferredImage
                    src={selectedArticle.image}
                    alt={selectedArticle.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-auto max-h-[500px] object-contain grayscale contrast-110"
                  />
                </div>
                {selectedArticle.imageCaption && (
                  <figcaption className="text-xs font-serif text-stone-600 mt-1.5">
                    {selectedArticle.imageCaption}
                  </figcaption>
                )}
              </figure>
            )}

            <div className="text-xs font-bold text-stone-600 pb-3 mb-4 border-b border-stone-300">
              מאת: {selectedArticle.author}
            </div>

            <div className="text-sm sm:text-base text-stone-800 leading-loose space-y-4 whitespace-pre-line font-serif">
              {selectedArticle.fullContent}
            </div>

            <div className="mt-8 pt-4 border-t-2 border-stone-900 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedArticle(null)}
                className="px-6 py-2 bg-stone-900 hover:bg-stone-800 text-[#F7F4EE] font-bold text-xs cursor-pointer transition-colors"
              >
                חזרה לשער העיתון
              </button>
            </div>
          </div>
        </div>,
        document.body
      )
      : (
        <div className="fixed inset-0 bg-[#0F1C3C]/75 backdrop-blur-xs flex items-center justify-center p-4 z-[99995]">
          <div className="bg-[#FBF9F5] text-stone-900 w-full max-w-2xl border-2 border-stone-900 p-6 sm:p-8 shadow-2xl relative text-start max-h-[88vh] overflow-y-auto">
            <h2 className="text-2xl font-bold font-serif">{selectedArticle.title}</h2>
          </div>
        </div>
      ))}
    </div>
  );
};
