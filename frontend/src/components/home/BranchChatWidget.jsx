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

export const BranchChatWidget = ({ onNavigate, currentView = 'home', activeContext = null }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [notice, setNotice] = useState('');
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

  // Auto-open chat 2 seconds after home screen loads
  useEffect(() => {
    if (currentView !== 'home') return;
    const autoOpenTimer = setTimeout(() => {
      setIsOpen(true);
    }, 2000);
    return () => clearTimeout(autoOpenTimer);
  }, [currentView]);

  // Initial load of bulletins on mount to populate notification badge and ticker
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await api.loader.loadScreen('bulletins');
        if (!mounted) return;
        const serverUpdates = res.data?.updates || [];
        if (serverUpdates.length > 0) {
          const formatted = serverUpdates.map((u, i) => {
            const dateObj = new Date(u.date_created || u.created_at || Date.now());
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
          setMessages(formatted);
          setNotice('');
        }
      } catch {
        // silent initial load
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // When chat is open, refresh bulletins if not already loaded
  useEffect(() => {
    if (!isOpen || messages.length > 0) return;
    setNotice('טוען עדכונים…');
    let mounted = true;
    (async () => {
      try {
        const res = await api.loader.loadScreen('bulletins');
        if (!mounted) return;
        const serverUpdates = res.data?.updates || [];

        if (serverUpdates.length > 0) {
          const formatted = serverUpdates.map((u, i) => {
            const dateObj = new Date(u.date_created || u.created_at || Date.now());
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

          setMessages(formatted);
          setNotice('');
        } else {
          setNotice('אין עדכונים להצגה.');
        }
      } catch {
        if (mounted) setNotice('טעינת העדכונים נכשלה. אפשר לסגור ולפתוח שוב.');
      }
    })();
    return () => {
      mounted = false;
    };
  }, [isOpen, messages.length]);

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
    setPeekState('hidden');
  };

  const handleCloseChat = () => {
    setIsOpen(false);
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
      <div className={`mch ${isOpen ? 'open' : ''}`} dir="rtl">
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

            {notice && <p role="status" className="p-4 text-center">{notice}</p>}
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

        {/* FAB Button with Red Notification Badge */}
        <button
          type="button"
          className="mch-fab cursor-pointer relative"
          onClick={() => (isOpen ? handleCloseChat() : handleOpenChat())}
          aria-label="צ׳אט הענפים והמבזקים"
          title="צ׳אט הענפים והמבזקים"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 5h16v11H9l-5 4z" />
            <path d="M8 9h8M8 12h5" />
          </svg>

          {/* Red Notification Badge Circle */}
          {messages.length > 0 && !isOpen && (
            <span
              className="absolute -top-1 -right-1 bg-[#dc2626] text-white text-[10.5px] font-black w-5 h-5 rounded-full flex items-center justify-center border-2 border-white shadow-md z-30 pointer-events-none"
              aria-label={`${messages.length} התראות`}
            >
              {messages.length}
            </span>
          )}
        </button>
      </div>
    </>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content;
};
