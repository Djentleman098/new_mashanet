import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { User } from 'lucide-react';

export const Navbar = ({
  currentView = 'home',
  activeTabId = 'commander',
  onNavigate,
  currentUser = null,
}) => {
  const [scrollProgress, setScrollProgress] = useState(0);
  const [hoverMenu, setHoverMenu] = useState(null); // { item, left, top }
  const [userTooltip, setUserTooltip] = useState(null); // { left, top }
  const hoverTimerRef = React.useRef(null);

  const canAccessAdmin = Boolean(
    currentUser?.is_admin ||
    (currentUser?.allowed_entities && currentUser.allowed_entities.length > 0)
  );

  useEffect(() => {
    const handleScroll = () => {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      setScrollProgress(max > 0 ? Math.min(1, window.pageYOffset / max) : 0);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const openHoverMenu = (item, el) => {
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    const rect = el.getBoundingClientRect();
    const menuWidth = 204;
    const centeredLeft = rect.left + rect.width / 2 - menuWidth / 2;
    const clampedLeft = Math.max(12, Math.min(window.innerWidth - menuWidth - 12, centeredLeft));
    setHoverMenu({
      item,
      left: clampedLeft,
      top: rect.bottom,
    });
  };

  const scheduleCloseHoverMenu = () => {
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    hoverTimerRef.current = setTimeout(() => {
      setHoverMenu(null);
    }, 150);
  };

  const cancelCloseHoverMenu = () => {
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
  };

  const navItems = [
    { id: 'commander', view: 'koad', label: 'דבר המפקד' },
    {
      id: 'moreshet',
      view: 'moreshet',
      label: 'מורשת',
      hasDropdown: true,
      subItems: [
        { label: 'מורשת החיל', view: 'moreshet' },
        { label: 'ספר המורשת החיילי', view: 'moreshet_book' },
        { label: 'יזכור', view: 'yizkor' },
      ],
    },
    { id: 'torah', view: 'torah', label: 'מאגר הידע' },
    { id: 'hadracha', view: 'hatmaa', label: 'הדרכה' },
    { id: 'maarachot', view: 'maarachot', label: 'מערכות' },
    { id: 'segal', view: 'segal', label: 'סגל' },
    { id: 'tachkirim', view: 'tachkirim', label: 'תחקירים ולמידה' },
    { id: 'tacharut', view: 'tacharut', label: 'ליגת המשא״ן' },
  ];

  const handlePrimaryTabClick = (item) => {
    setHoverMenu(null);
    onNavigate(item.view);
  };

  return (
    <nav className="hrc-nav show" aria-label="ניווט בעמוד">
      {/* Scroll Progress Bar */}
      <div className="hrc-prog">
        <i style={{ transform: `scaleX(${scrollProgress})` }} />
      </div>

      {/* Brand Logo & Name */}
      <button
        type="button"
        onClick={() => {
          setHoverMenu(null);
          if (currentView !== 'home') {
            onNavigate('home');
          } else {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }}
        className="hrc-nav-brand cursor-pointer flex items-center gap-3 text-white shrink-0"
        title="משאנ״ט 2.0 - חיל משאבי האנוש"
      >
        <img
          decoding="async"
          src="/img/hr-corps-logo.png"
          alt="לוגו חיל משאבי האנוש"
          className="w-10 h-10 rounded-full border-2 border-[#c9a24a] bg-white p-0.5 object-contain"
        />
        <span className="text-white font-serif font-bold text-xl hidden sm:inline" dir="rtl">
          משא״נט 2.0
        </span>
      </button>

      {/* Navigation Links */}
      <div className="hrc-nav-links flex items-center gap-1 overflow-x-auto py-1">
        {navItems.map((item) => {
          const isActive =
            currentView === item.view ||
            (item.subItems && item.subItems.some((s) => s.view === currentView)) ||
            (currentView === 'asmachta' && item.id === 'maarachot');
          const isHovered = hoverMenu?.item?.id === item.id;
          return (
            <div
              key={item.id}
              className="relative shrink-0"
              onMouseEnter={(e) => {
                if (item.hasDropdown) openHoverMenu(item, e.currentTarget);
              }}
              onMouseLeave={() => {
                if (item.hasDropdown) scheduleCloseHoverMenu();
              }}
            >
              <button
                type="button"
                onClick={() => handlePrimaryTabClick(item)}
                className={`hrc-nav-tab cursor-pointer whitespace-nowrap shrink-0 ${
                  isActive ? 'is-active' : ''
                } ${isHovered && !isActive ? 'bg-white/10 text-white' : ''}`}
                aria-haspopup={item.hasDropdown ? 'menu' : undefined}
                aria-expanded={item.hasDropdown ? isHovered : undefined}
              >
                <span>{item.label}</span>
                {item.hasDropdown && (
                  <svg
                    viewBox="0 0 24 24"
                    className={`w-3 h-3 opacity-70 transition-transform duration-150 ${isHovered ? 'rotate-180' : ''}`}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                )}
              </button>
            </div>
          );
        })}

        <button
          type="button"
          onClick={() => {
            setHoverMenu(null);
            onNavigate('contact');
          }}
          className={`hrc-nav-tab hrc-nav-contact cursor-pointer whitespace-nowrap shrink-0 ${
            currentView === 'contact' ? 'is-active' : ''
          }`}
        >
          צור קשר
        </button>

        {canAccessAdmin && (
          <button
            type="button"
            onClick={() => {
              setHoverMenu(null);
              onNavigate('admin');
            }}
            className={`hrc-nav-tab hrc-nav-admin cursor-pointer whitespace-nowrap shrink-0 ${
              currentView === 'admin' ? 'is-active' : 'key'
            }`}
          >
            ניהול ומנהלן
          </button>
        )}

        {/* Current Logged-in Real Windows User Display */}
        <div
          onMouseEnter={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const width = 230;
            const left = Math.max(12, Math.min(window.innerWidth - width - 12, rect.left));
            setUserTooltip({
              top: rect.bottom + 6,
              left,
            });
          }}
          onMouseLeave={() => setUserTooltip(null)}
          className="ms-3 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-[#e2c27a] text-xs shrink-0 select-none cursor-pointer transition-colors"
          title={`משתמש: ${(currentUser?.details?.full_name !== 'N/A' && currentUser?.details?.full_name) || currentUser?.username || 'אורח'}\nשם משתמש: ${currentUser?.username || 'אורח'}\nתפקיד: ${currentUser?.roles?.join(', ') || (currentUser?.is_admin ? 'מנהלן' : 'ללא תפקיד')}`}
        >
          <User className="w-3.5 h-3.5 text-[#c9a24a] shrink-0" />
          <span className="font-mono text-[11.5px] text-white font-medium max-w-[85px] sm:max-w-[110px] truncate">
            <bdi dir="auto">{(currentUser?.details?.full_name !== 'N/A' && currentUser?.details?.full_name) || currentUser?.username || 'אורח'}</bdi>
          </span>
          {currentUser?.is_admin ? (
            <span className="text-[9px] px-1.5 py-0.2 rounded bg-[#c9a24a] text-[#0f1c3c] font-bold shrink-0">
              מנהלן
            </span>
          ) : currentUser?.roles?.length > 0 ? (
            <span className="text-[9px] px-1.5 py-0.2 rounded bg-white/15 text-[#e2c27a] font-semibold border border-[#c9a24a]/30 max-w-[70px] truncate shrink-0">
              {currentUser.roles[0]}
            </span>
          ) : null}
        </div>
      </div>

      {/* Floating User Details Popover via Portal (Rendered directly on document.body, outside navbar track) */}
      {userTooltip && typeof document !== 'undefined' && createPortal(
        <div
          style={{
            position: 'fixed',
            top: `${userTooltip.top}px`,
            left: `${userTooltip.left}px`,
            zIndex: 99999,
          }}
          className="bg-[#0F1C3C] border border-[#c9a24a]/85 rounded-xl shadow-[0_20px_50px_rgba(0,0,0,0.85)] p-3.5 text-right space-y-1.5 min-w-[220px] max-w-[300px] pointer-events-none backdrop-blur-xl animate-in fade-in duration-150"
          dir="rtl"
        >
          <div className="text-[11px] font-bold text-[#b8902f] border-b border-white/10 pb-1 flex items-center justify-between">
            <span>פרטי משתמש מחובר</span>
            {currentUser?.is_admin && (
              <span className="text-[9.5px] px-1.5 py-0.2 rounded bg-[#c9a24a] text-[#0f1c3c] font-bold">
                מנהלן
              </span>
            )}
          </div>
          <div className="text-xs font-bold text-white font-serif leading-tight">
            {(currentUser?.details?.full_name !== 'N/A' && currentUser?.details?.full_name) || currentUser?.username || 'אורח'}
          </div>
          <div className="text-[11px] text-slate-300 font-mono" dir="ltr">
            @{currentUser?.username || 'guest'}
          </div>
          {currentUser?.roles?.length > 0 && (
            <div className="pt-1.5 border-t border-white/10 flex items-start gap-1.5 text-xs">
              <span className="text-[10.5px] text-[#e2c27a] font-semibold shrink-0">תפקיד מלא:</span>
              <span className="text-[11.5px] text-slate-200 font-bold leading-snug">
                {currentUser.roles.join(', ')}
              </span>
            </div>
          )}
        </div>,
        document.body
      )}

      {/* Floating Dropdown for items with sub-items (e.g. Moreshet) */}
      {hoverMenu && hoverMenu.item?.subItems && (
        <div
          onMouseEnter={cancelCloseHoverMenu}
          onMouseLeave={scheduleCloseHoverMenu}
          style={{
            position: 'fixed',
            top: `${hoverMenu.top}px`,
            left: `${hoverMenu.left}px`,
            width: '210px',
            zIndex: 9990,
          }}
          className="pt-2"
          dir="rtl"
        >
          <div className="bg-[#0F1C3C] border border-[#c9a24a]/70 rounded-xl shadow-2xl p-1.5 text-right space-y-1">
            {hoverMenu.item.subItems.map((sub) => (
              <button
                key={sub.view}
                type="button"
                onClick={() => {
                  setHoverMenu(null);
                  onNavigate(sub.view);
                }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer text-right ${
                  currentView === sub.view
                    ? 'bg-[#c9a24a] text-[#0F1C3C]'
                    : 'text-white hover:bg-[#c9a24a] hover:text-[#0F1C3C]'
                }`}
              >
                <span>{sub.label}</span>
                <span className="text-[11px]">←</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </nav>
  );
};
