import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { api } from '../../api/axiosClient';

const BRANCH_ABBR = {
  'ענף כ״א': 'כ״א',
  'ענף כ"א': 'כ״א',
  'ענף תוב״ם': 'תוב״ם',
  'ענף תוב"ם': 'תוב״ם',
  'ענף ביקורת אכ״א': 'ביקורת',
  'ענף ביקורת אכ"א': 'ביקורת',
  'ענף תוה״ד': 'תוה״ד',
  'ענף תוה"ד': 'תוה״ד',
  'חטיבת הנפגעים': 'נפגעים',
  'לשכת קמש״ר': 'קמש״ר',
  'לשכת קמש"ר': 'קמש״ר',
  'רמ״ד הו״ב': 'הו״ב',
  'רמ"ד הו"ב': 'הו״ב',
  'בה״ד 11': 'בה״ד',
  'בה"ד 11': 'בה״ד',
};

function getBranchAbbr(name) {
  if (!name) return 'משא״ן';
  if (BRANCH_ABBR[name]) return BRANCH_ABBR[name];
  return name.replace(/^(ענף|חטיבת|מדור|לשכת)\s+/, '').split(/\s+/)[0] || 'משא״ן';
}

const CONTEXT_DOMAINS = {
  torah: {
    label: 'מאגר הידע · תורה',
    branch: 'ענף תוה״ד',
    samples: [
      {
        id: 'c-torah-1',
        branch: 'ענף תוה״ד',
        text: 'עלתה לתורה החילית פקודת קמש״ר מעודכנת בנושא שיבוץ מש״קיות ת״ש. הנוסח החדש נמצא בתיקיית ת״ש.',
        time: '11:40',
        targetView: 'torah',
      },
      {
        id: 'c-torah-2',
        branch: 'ענף כ״א',
        text: 'טבלאות התקן המעודכנות לשנת העבודה הופצו ליחידות. הן זמינות בתורה החילית, בתיקיית כוח אדם.',
        time: '09:02',
        targetView: 'torah',
      },
      {
        id: 'c-torah-3',
        branch: 'ענף ביקורת אכ״א',
        text: 'דוח הביקורת על ניהול ימי המילואים ביחידות פורסם. הממצאים וההמלצות נמצאים בתורה החילית, בתיקיית מילואים.',
        tag: 'event',
        time: 'אתמול',
        targetView: 'torah',
      },
    ],
  },
  hadracha: {
    label: 'הדרכה והטמעה',
    branch: 'ענף תוה״ד',
    samples: [
      {
        id: 'c-had-1',
        branch: 'ענף תוה״ד',
        text: 'מערך השיעור "שיחת זכויות" עודכן לפי הפקודה החדשה. מי שהוריד אותו מתבקש להוריד שוב את הגרסה המעודכנת ממארזי ההדרכה.',
        time: '09:40',
        targetView: 'hatmaa',
      },
      {
        id: 'c-had-2',
        branch: 'ענף תוה״ד',
        text: 'נוספה לומדה חדשה למש״קי ת״ש במארזי ההדרכה. מומלץ לשלב אותה בהכשרה הקרובה ביחידה.',
        time: '13:15',
        targetView: 'hatmaa',
      },
      {
        id: 'c-had-3',
        branch: 'בה״ד 11',
        text: 'מארז הדרכה מעודכן לקציני משא״ן חדשים ביחידות הלוחמות זמין להורדה בתיקיית ערכות הדרכה.',
        tag: 'event',
        time: 'אתמול',
        targetView: 'hatmaa',
      },
    ],
  },
  maarachot: {
    label: 'מערכות ותקלות',
    branch: 'ענף תוב״ם',
    samples: [
      {
        id: 'c-maar-1',
        branch: 'ענף תוב״ם',
        text: 'התקלה בהפקת דוח 1 תוקנה. אם הדוח עדיין לא מופק אצלכם, התנתקו מהמערכת והתחברו מחדש.',
        tag: 'urgent',
        time: '10:25',
        targetView: 'maarachot',
      },
      {
        id: 'c-maar-2',
        branch: 'ענף תוב״ם',
        text: 'עלה עדכון גרסה למערכת כוח האדם. השינויים העיקריים מפורטים במדריך שבתורה החילית.',
        time: '08:50',
        targetView: 'maarachot',
      },
      {
        id: 'c-maar-3',
        branch: 'ענף תוב״ם',
        text: 'השבתה יזומה של מערכת תמרה לצורך שדרוג שרתים ביום חמישי הקרוב בין השעות 22:00-01:00.',
        tag: 'urgent',
        time: 'אתמול',
        targetView: 'maarachot',
      },
    ],
  },
  tachkirim: {
    label: 'תחקירים ולמידה',
    branch: 'ענף ביקורת אכ״א',
    samples: [
      {
        id: 'c-tach-1',
        branch: 'ענף ביקורת אכ״א',
        text: 'סיכום ממצאי הביקורת בנושא תנאי שירות הופץ למפקדים. ההמלצות ליישום נמצאות במאגר התחקירים.',
        time: '12:00',
        targetView: 'tachkirim',
      },
      {
        id: 'c-tach-2',
        branch: 'ענף ביקורת אכ״א',
        text: 'תוכנית הביקורות לרבעון הקרוב פורסמה. היחידות שייבדקו יקבלו הודעה מוקדמת דרך קצין המשא״ן.',
        tag: 'event',
        time: 'אתמול',
        targetView: 'tachkirim',
      },
    ],
  },
  tacharut: {
    label: 'ליגת המשא״ן',
    branch: 'ענף ביקורת אכ״א',
    samples: [
      {
        id: 'c-tach-1',
        branch: 'ענף ביקורת אכ״א',
        text: 'לוח הציונים והדירוג של ליגת המשא״ן לרבעון עודכן. ניתן לצפות בדירוג היחידות והאוגדות.',
        time: '14:20',
        targetView: 'tacharut',
      },
    ],
  },
  commander: {
    label: 'דבר המפקד',
    branch: 'לשכת קמש״ר',
    samples: [
      {
        id: 'c-kom-1',
        branch: 'לשכת קמש״ר',
        text: 'איגרת מיוחדת מאת קצין משאבי האנוש הראשי פורסמה לעיון כלל סגלי המשא״ן.',
        time: '10:00',
        targetView: 'koad',
      },
    ],
  },
};

export const UpdatesFeedWidget = ({
  activeContext = null,
  onNavigate,
  onClose,
}) => {
  const [serverUpdates, setServerUpdates] = useState([]);
  const [loading, setLoading] = useState(true);
  const feedRef = useRef(null);

  const domainConfig = CONTEXT_DOMAINS[activeContext] || CONTEXT_DOMAINS.torah;

  const fetchUpdates = useCallback(async () => {
    try {
      const res = await api.loader.loadScreen('screen_home');
      setServerUpdates(res.data?.updates || []);
    } catch (e) {
      // Graceful fallback if loader fails
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUpdates();
  }, [fetchUpdates]);

  // Filter updates relevant specifically to this page's domain
  const filteredMessages = useMemo(() => {
    const domainKey = activeContext || 'torah';

    // 1. Filter server updates by section_key or keywords
    const matchingServer = serverUpdates.filter((u) => {
      const sec = (u.section_key || '').toLowerCase();
      const target = (u.target_view || '').toLowerCase();
      const title = (u.title || '').toLowerCase();
      const desc = (u.description || '').toLowerCase();
      const cat = (u.category_title || '').toLowerCase();

      if (sec === domainKey || target === domainKey) return true;

      if (domainKey === 'torah') {
        return title.includes('תורה') || desc.includes('תורה') || cat.includes('תורה') || title.includes('פקוד');
      }
      if (domainKey === 'hadracha') {
        return title.includes('הדרכ') || desc.includes('הדרכ') || title.includes('הטמע') || cat.includes('הדרכה');
      }
      if (domainKey === 'maarachot') {
        return (
          title.includes('מערכת') ||
          desc.includes('מערכת') ||
          title.includes('תקלה') ||
          desc.includes('תקלה') ||
          title.includes('גרס') ||
          title.includes('השבתה')
        );
      }
      if (domainKey === 'tachkirim') {
        return title.includes('תחקיר') || desc.includes('תחקיר') || title.includes('לקח');
      }
      if (domainKey === 'tacharut') {
        return title.includes('ליגה') || title.includes('ביקורת');
      }
      if (domainKey === 'commander') {
        return title.includes('איגרת') || title.includes('מפקד');
      }
      return false;
    });

    const formattedServer = matchingServer.map((u, i) => {
      const dateObj = u.date_created ? new Date(u.date_created) : new Date();
      const timeStr = dateObj.toLocaleTimeString('he-IL', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });
      const isUrgent =
        u.is_urgent ||
        u.title?.includes('דחוף') ||
        u.description?.includes('תקלה') ||
        u.description?.includes('השבתה');

      return {
        id: u.uuid || `srv-${i}`,
        branch: u.category_title || domainConfig.branch,
        text: u.description || u.title || '',
        tag: isUrgent ? 'urgent' : '',
        time: timeStr,
        targetView: u.target_view,
        section_key: u.section_key,
      };
    });

    // If fewer than 3 server updates, supplement with authentic domain samples
    const combined = [...formattedServer];
    for (const sample of domainConfig.samples) {
      if (combined.length >= 4) break;
      combined.push(sample);
    }
    return combined;
  }, [serverUpdates, activeContext, domainConfig]);

  const handleMessageClick = (msg) => {
    if (!onNavigate) return;
    const rawTarget = msg.targetView || activeContext;
    if (rawTarget === 'asmachta') {
      onNavigate('maarachot', null, { tab: 'incidents' });
    } else if (rawTarget) {
      onNavigate(rawTarget);
    }
    if (onClose) onClose();
  };

  return (
    <div
      className="mch-panel static w-full h-auto min-h-[440px] max-h-[calc(100vh-120px)] flex flex-col rounded-[20px] overflow-hidden border border-[#c9a24a]/30 shadow-lg select-none"
      style={{
        position: 'relative',
        bottom: 'auto',
        right: 'auto',
        opacity: 1,
        transform: 'none',
        pointerEvents: 'auto',
        backgroundColor: '#eef1f7',
        backgroundImage: 'radial-gradient(rgba(27,37,87,.07) 1px, transparent 1.2px)',
        backgroundSize: '18px 18px',
      }}
      dir="rtl"
    >
      {/* Top Header matching .mch-top */}
      <div className="mch-top flex items-center justify-between gap-3 px-4 py-3 bg-gradient-to-r from-[#1b2557] to-[#0F1C3C] text-white">
        <div className="flex items-center gap-2">
          <b className="font-serif text-[17px] text-white">צ׳אט הענפים</b>
          <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-white/15 text-[#e2c27a] border border-[#c9a24a]/35 whitespace-nowrap">
            {domainConfig.label}
          </span>
        </div>

        <span className="mch-st flex items-center gap-1.5 text-xs text-[#cfd5e8] font-bold shrink-0">
          <i className="mch-live" />
          מתעדכן
        </span>
      </div>

      {/* Messages Feed matching .mch-feed */}
      <div
        ref={feedRef}
        className="mch-feed flex-1 overflow-y-auto p-3.5 space-y-2.5"
        style={{
          backgroundColor: 'transparent',
        }}
      >
        <div className="mch-day text-center my-1">
          <span className="text-[11px] font-extrabold text-[#5a6488] bg-[#dfe4ef] px-3 py-0.5 rounded-full">
            היום
          </span>
        </div>

        {filteredMessages.map((m, idx) => {
          const isUrgent = m.tag === 'urgent';
          const isEvent = m.tag === 'event';
          const abbr = getBranchAbbr(m.branch);

          return (
            <div
              key={m.id || idx}
              className={`mch-m ${isUrgent ? 'urgent' : ''} in cursor-pointer group flex items-start gap-2`}
              onClick={() => handleMessageClick(m)}
              title="לחצו למעבר ישיר"
            >
              {/* Branch Avatar */}
              <span className="mch-av shrink-0">{abbr}</span>

              {/* Message Bubble Card */}
              <div className="mch-b flex-1 hover:bg-white/95 transition-colors">
                <div className="mch-n">
                  <span>{m.branch}</span>
                  {isUrgent && <span className="mch-tag urgent">דחוף</span>}
                  {isEvent && <span className="mch-tag event">אירוע</span>}
                </div>

                <p className="mch-tx group-hover:text-[#1b2557] transition-colors text-[13.5px]">
                  {m.text}
                </p>

                <span className="mch-t">{m.time || 'עכשיו'}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer matching .mch-foot */}
      <div className="mch-foot py-2 px-3 bg-white border-t border-[#e3e7f1] text-[11.5px] font-bold text-[#8a93b8] text-center">
        עדכונים ישירות מענפי המשא״ן · {domainConfig.label}
      </div>
    </div>
  );
};
