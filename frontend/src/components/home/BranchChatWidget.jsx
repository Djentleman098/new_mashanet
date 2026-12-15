import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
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

// Authentic fallback message samples from ogmashanet
const SAMPLE_MESSAGES = [
  {
    id: 's-1',
    branch: 'ענף ביקורת אכ״א',
    text: 'דוח הביקורת על ניהול ימי המילואים ביחידות פורסם. הממצאים וההמלצות לתיקון נמצאים בתורה החילית, בתיקיית מילואים.',
    tag: 'event',
    time: '16:20',
    targetView: 'torah',
  },
  {
    id: 's-2',
    branch: 'ענף כ״א',
    text: 'טבלאות התקן המעודכנות לשנת העבודה הופצו ליחידות. הן זמינות בתורה החילית, בתיקיית כוח אדם.',
    time: '09:02',
    targetView: 'torah',
  },
  {
    id: 's-3',
    branch: 'ענף תוה״ד',
    text: 'מערך השיעור "שיחת זכויות" עודכן לפי הפקודה החדשה. מומלץ להוריד את הגרסה המעודכנת ממארזי ההדרכה.',
    time: '09:40',
    targetView: 'hatmaa',
  },
  {
    id: 's-4',
    branch: 'ענף תוב״ם',
    text: 'התקלה בהפקת דוח 1 תוקנה. אם הדוח עדיין לא מופק אצלכם, התנתקו מהמערכת והתחברו מחדש.',
    tag: 'urgent',
    time: '11:15',
    targetView: 'maarachot',
  },
  {
    id: 's-5',
    branch: 'ענף תוה״ד',
    text: 'עלתה לתורה החילית פקודת קמש״ר מעודכנת בנושא שיבוץ מש״קיות ת״ש. הנוסח החדש נמצא בתיקיית ת״ש.',
    time: '13:04',
    targetView: 'torah',
  },
  {
    id: 's-6',
    branch: 'בה״ד 11',
    text: 'מארז הדרכה מעודכן לקציני משא״ן חדשים ביחידות הלוחמות זמין להורדה בתיקיית ערכות הדרכה.',
    tag: 'event',
    time: 'אתמול',
    targetView: 'hatmaa',
  },
  {
    id: 's-7',
    branch: 'חטיבת הנפגעים',
    text: 'נוהל מעודכן לקשר רציף עם משפחות הנפגעים הועלה למאגר הפקודות והנהלים בתורה החילית.',
    time: '14:10',
    targetView: 'torah',
  },
  {
    id: 's-8',
    branch: 'לשכת קמש״ר',
    text: 'איגרת מיוחדת מאת קצין משאבי האנוש הראשי פורסמה לעיון כלל סגלי המשא״ן.',
    time: '14:30',
    targetView: 'koad',
  },
];

export const BranchChatWidget = ({ onNavigate, currentView = 'home', activeContext = null }) => {
  // On additional screens (such as torah, hatmaa, etc.), start open in the bottom-right corner
  const [isOpen, setIsOpen] = useState(() => {
    return Boolean(currentView && currentView !== 'home' && currentView !== 'admin');
  });
  const [messages, setMessages] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [peekState, setPeekState] = useState('hidden'); // 'typing' | 'message' | 'hidden'
  const [activePeekMsg, setActivePeekMsg] = useState(null);

  const feedRef = useRef(null);
  const peekIdxRef = useRef(0);
  const peekTimerRef = useRef(null);
  const typingTimerRef = useRef(null);
  const hideTimerRef = useRef(null);

  // Smart routing on update click
  const handleMessageClick = (msg) => {
    if (!onNavigate) return;

    const title = (msg.branch || '').toLowerCase();
    const text = (msg.text || '').toLowerCase();
    const sec = msg.section_key || '';
    const rawTarget = msg.targetView || msg.target_view || '';

    if (
      rawTarget === 'asmachta' ||
      sec === 'asmachta' ||
      text.includes('אסמכתא') ||
      text.includes('תקלה') ||
      text.includes('השבתה')
    ) {
      onNavigate('maarachot', null, { tab: 'incidents' });
    } else if (rawTarget === 'maarachot' || sec === 'maarachot') {
      if (text.includes('גרס')) {
        onNavigate('maarachot', null, { tab: 'versions' });
      } else {
        onNavigate('maarachot', null, { tab: 'incidents' });
      }
    } else if (rawTarget === 'koad' || sec === 'commander' || text.includes('איגרת') || text.includes('מפקד')) {
      onNavigate('koad');
    } else if (rawTarget === 'hatmaa' || sec === 'hadracha' || text.includes('הדרכ') || text.includes('הטמע')) {
      onNavigate('hatmaa');
    } else if (rawTarget === 'torah' || sec === 'torah' || text.includes('תורה') || text.includes('פקוד')) {
      onNavigate('torah');
    } else if (rawTarget === 'tachkirim' || sec === 'tachkirim' || text.includes('תחקיר')) {
      onNavigate('tachkirim');
    } else if (rawTarget === 'segal' || sec === 'segal' || text.includes('סגל')) {
      onNavigate('segal');
    } else if (rawTarget === 'moreshet' || sec === 'moreshet' || text.includes('מורשת')) {
      onNavigate('moreshet');
    } else if (rawTarget === 'contact' || sec === 'contact' || text.includes('קשר')) {
      onNavigate('contact');
    } else if (rawTarget === 'tacharut' || sec === 'tacharut' || text.includes('ליגה')) {
      onNavigate('tacharut');
    } else if (rawTarget) {
      onNavigate(rawTarget);
    } else {
      onNavigate('home');
    }
  };

  // Fetch updates from screen_home or use authentic branch samples
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await api.loader.loadScreen('screen_home');
        if (!mounted) return;
        const serverUpdates = res.data?.updates || [];

        if (serverUpdates.length > 0) {
          const formatted = serverUpdates.map((u, i) => {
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
              id: u.uuid || `upd-${i}`,
              branch: u.category_title || u.title || 'ענף תוה״ד',
              text: u.description || u.title || '',
              tag: isUrgent ? 'urgent' : '',
              time: timeStr,
              targetView: u.target_view,
              section_key: u.section_key,
            };
          });

          // Combine server updates with authentic defaults if fewer than 5
          const combined = [...formatted];
          if (combined.length < 6) {
            for (const s of SAMPLE_MESSAGES) {
              if (combined.length >= 6) break;
              combined.push(s);
            }
          }
          setMessages(combined);
          setUnreadCount(combined.length);
        } else {
          setMessages(SAMPLE_MESSAGES);
          setUnreadCount(SAMPLE_MESSAGES.length);
        }
      } catch (err) {
        if (mounted) {
          setMessages(SAMPLE_MESSAGES);
          setUnreadCount(SAMPLE_MESSAGES.length);
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Open chat in bottom right corner on additional screens (Torah, Hatmaa/Hadracha, etc.)
  useEffect(() => {
    if (currentView && currentView !== 'home' && currentView !== 'admin') {
      setIsOpen(true);
      setUnreadCount(0);
    }
  }, [currentView]);

  // Requirement: Opens automatically after 3 seconds on landing page, unless closed by user in this session
  useEffect(() => {
    if (currentView === 'home') {
      let closedInSession = false;
      try {
        closedInSession = sessionStorage.getItem('mnt_chat_closed') === '1';
      } catch (e) {}

      if (!closedInSession) {
        const autoTimer = setTimeout(() => {
          setIsOpen(true);
          setUnreadCount(0);
        }, 3000);
        return () => clearTimeout(autoTimer);
      }
    }
  }, [currentView]);

  // Auto-scroll feed to bottom when chat opens or new message is added
  useEffect(() => {
    if (isOpen && feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [isOpen, messages]);

  // Requirement: Journalist ticker / Peek notification loop when chat is closed
  const triggerPeekLoop = useCallback(() => {
    if (peekTimerRef.current) clearTimeout(peekTimerRef.current);

    let peekOff = false;
    try {
      peekOff = sessionStorage.getItem('mchx_peek_off') === '1';
    } catch (e) {}

    if (peekOff || isOpen || messages.length === 0) return;

    // Pick next message from list
    const msg = messages[peekIdxRef.current % messages.length];
    peekIdxRef.current = (peekIdxRef.current + 1) % messages.length;
    setActivePeekMsg(msg);

    // 1. Show Typing indicator
    setPeekState('typing');

    // 2. After 2.2 seconds, transition to the message card
    typingTimerRef.current = setTimeout(() => {
      setPeekState('message');

      // 3. Keep visible for 6.5 seconds, then hide
      hideTimerRef.current = setTimeout(() => {
        setPeekState('hidden');
        setActivePeekMsg(null);

        // Schedule next peek in 22 seconds
        peekTimerRef.current = setTimeout(triggerPeekLoop, 22000);
      }, 6500);
    }, 2200);
  }, [isOpen, messages]);

  // Start/stop peek loop based on isOpen state
  useEffect(() => {
    if (isOpen) {
      setPeekState('hidden');
      setActivePeekMsg(null);
      if (peekTimerRef.current) clearTimeout(peekTimerRef.current);
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    } else {
      // First peek fires 4 seconds after closing or page load
      peekTimerRef.current = setTimeout(triggerPeekLoop, 4000);
    }

    return () => {
      if (peekTimerRef.current) clearTimeout(peekTimerRef.current);
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, [isOpen, triggerPeekLoop]);

  const handleOpenChat = () => {
    setIsOpen(true);
    setUnreadCount(0);
    setPeekState('hidden');
  };

  const handleCloseChat = () => {
    setIsOpen(false);
    try {
      sessionStorage.setItem('mnt_chat_closed', '1');
    } catch (e) {}
  };

  const handleDismissPeek = (e) => {
    e.stopPropagation();
    setPeekState('hidden');
    setActivePeekMsg(null);
    try {
      sessionStorage.setItem('mchx_peek_off', '1');
    } catch (e) {}
  };

  const content = (
    <>
      {/* 1. Journalist Peek Notification ("צ'אט כתבים") when chat is closed */}
      {!isOpen && activePeekMsg && peekState !== 'hidden' && (
        <div
          className={`mchx-peek on cursor-pointer`}
          onClick={() => {
            handleOpenChat();
            if (activePeekMsg) {
              handleMessageClick(activePeekMsg);
            }
          }}
          role="status"
          aria-live="polite"
        >
          <button
            type="button"
            className="mchx-x"
            onClick={handleDismissPeek}
            aria-label="סגירה"
            title="סגירת התראה"
          >
            ✕
          </button>

          {peekState === 'typing' ? (
            <span className="mchx-ty">
              <span>
                <i /> <i /> <i />
              </span>
              {activePeekMsg.branch} מקליד…
            </span>
          ) : (
            <>
              <b>
                {activePeekMsg.branch}
                {activePeekMsg.tag === 'urgent' && ' · דחוף'}
              </b>
              <p>{activePeekMsg.text}</p>
            </>
          )}
        </div>
      )}

      {/* 2. Chat Widget (FAB Button + Pop-up Panel) */}
      <div className={`mch ${isOpen ? 'open' : ''} ${unreadCount > 0 ? 'mchx-hot' : ''}`} dir="rtl">
        {/* Chat Panel */}
        <div className="mch-panel" role="dialog" aria-label="צ׳אט הענפים">
          {/* Top Bar */}
          <div className="mch-top">
            <b className="font-serif text-lg">צ׳אט הענפים</b>
            <span className="mch-st">
              <i className="mch-live" />
              מתעדכן
            </span>
            <button
              type="button"
              className="mch-x cursor-pointer"
              onClick={handleCloseChat}
              aria-label="סגירה"
              title="סגור צ׳אט"
            >
              ✕
            </button>
          </div>

          {/* Messages Feed */}
          <div className="mch-feed" ref={feedRef} aria-live="polite">
            <div className="mch-day">
              <span>היום</span>
            </div>

            {messages.map((m, idx) => {
              const isUrgent = m.tag === 'urgent';
              const isEvent = m.tag === 'event';
              const abbr = getBranchAbbr(m.branch);

              return (
                <div
                  key={m.id || idx}
                  className={`mch-m ${isUrgent ? 'urgent' : ''} in cursor-pointer group`}
                  onClick={() => handleMessageClick(m)}
                  title="לחצו למעבר ישיר לעמוד הרלוונטי"
                >
                  <span className="mch-av" aria-hidden="true">
                    {abbr}
                  </span>

                  <div className="mch-b hover:bg-slate-50 transition-colors">
                    <div className="mch-n">
                      <span>{m.branch}</span>
                      {isUrgent && <span className="mch-tag urgent">דחוף</span>}
                      {isEvent && <span className="mch-tag event">אירוע</span>}
                    </div>

                    <p className="mch-tx group-hover:text-[#1b2557] transition-colors">
                      {m.text}
                    </p>

                    <span className="mch-t">{m.time || 'עכשיו'}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Foot Note */}
          <div className="mch-foot">עדכונים שוטפים ישירות מענפי המשא״ן</div>
        </div>

        {/* FAB Button */}
        <button
          type="button"
          className="mch-fab cursor-pointer"
          onClick={() => (isOpen ? handleCloseChat() : handleOpenChat())}
          aria-label="צ׳אט הענפים והמבזקים"
          title="צ׳אט הענפים והמבזקים"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 5h16v11H9l-5 4z" />
            <path d="M8 9h8M8 12h5" />
          </svg>

          {unreadCount > 0 && !isOpen && (
            <span className="mch-badge">{unreadCount}</span>
          )}
        </button>
      </div>
    </>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content;
};
