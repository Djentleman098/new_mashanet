import React, { useState, useEffect } from 'react';
import { User } from 'lucide-react';

export const Navbar = ({
  currentView = 'home',
  activeTabId = 'commander',
  onNavigate,
  currentUser = null,
}) => {
  const [scrollProgress, setScrollProgress] = useState(0);
  const [hoverMenu, setHoverMenu] = useState(null); // { item, left, top }
  const [showUserModal, setShowUserModal] = useState(false);
  const [customUsername, setCustomUsername] = useState('');
  const hoverTimerRef = React.useRef(null);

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
        title="משא״נט - חיל משאבי האנוש"
      >
        <img
          decoding="async"
          src="/img/hr-corps-logo.png"
          alt="לוגו חיל משאבי האנוש"
          className="w-10 h-10 rounded-full border-2 border-[#c9a24a] bg-white p-0.5 object-contain"
        />
        <span className="text-white font-serif font-bold text-xl hidden sm:inline">
          משא״נט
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

        {/* Current Logged-in User Display (Clickable for local IWA simulation / testing) */}
        <button
          type="button"
          onClick={() => setShowUserModal(true)}
          className="ms-3 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 hover:border-[#c9a24a] text-[#e2c27a] text-xs shrink-0 cursor-pointer transition-all duration-150"
          title="לחצו להחלפת משתמש / בדיקת הרשאות ענף (סימולציית IWA מקומית)"
        >
          <User className="w-3.5 h-3.5 text-[#c9a24a]" />
          <span className="font-mono text-[11.5px] text-white font-medium">
            <bdi dir="ltr">{currentUser?.username || 'אורח'}</bdi>
          </span>
          {currentUser?.is_admin && (
            <span className="text-[9.5px] px-1.5 py-0.2 rounded bg-[#c9a24a]/25 text-[#fde68a] font-semibold border border-[#c9a24a]/30">
              מנהל
            </span>
          )}
        </button>
      </div>

      {/* Local IWA Simulation Modal */}
      {showUserModal && (
        <div
          className="fixed inset-0 bg-[#0f1c3c]/80 backdrop-blur-xs flex items-center justify-center p-4 z-[99999] animate-in fade-in duration-150"
          dir="rtl"
          onClick={() => setShowUserModal(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl border border-[#c9a24a] max-w-md w-full p-6 text-right space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <User className="w-5 h-5 text-[#c9a24a]" />
                <h3 className="font-bold text-base text-[#0f1c3c]">
                  בדיקת IWA וסימולציית משתמשים
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowUserModal(false)}
                className="text-slate-400 hover:text-slate-700 text-sm font-bold p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              בסביבה המבצעית הסגורה, זיהוי המשתמש מתבצע אוטומטית ע״י Windows Authentication (Kerberos / NTLM על גבי IIS).
              כדי לבדוק את המערכת וההרשאות לוקאלית מחוץ לרשת הסגורה, בחר זהות מהרשימה או הזן שם משתמש (לדוגמה <b>s8638260</b>):
            </p>

            <div className="space-y-1.5">
              {[
                { u: 'admin', label: 'מנהלן מערכת (הרשאות מלאות לכל הטבלאות)' },
                { u: 's8638260', label: 's8638260 (משתמש אישי לדוגמה - ענף תוה"ד)' },
                { u: 'tohad_user', label: 'tohad_user (ענף תוה"ד)' },
                { u: 'tovam_user', label: 'tovam_user (ענף תוב"ם)' },
                { u: 'ka_user', label: 'ka_user (ענף כ"א)' },
                { u: 'aka_user', label: 'aka_user (ענף ביקורת אכ"א)' },
                { u: 'bahad11_user', label: 'bahad11_user (בה"ד 11)' },
                { u: 'hov_user', label: 'hov_user (רמ"ד הו"ב)' },
              ].map(({ u, label }) => {
                const isCurrent = (currentUser?.username || '').toLowerCase() === u.toLowerCase();
                return (
                  <button
                    key={u}
                    type="button"
                    onClick={() => {
                      localStorage.setItem('mashanet_dev_user', u);
                      window.location.reload();
                    }}
                    className={`w-full text-right px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between border cursor-pointer transition-colors ${
                      isCurrent
                        ? 'bg-[#0f1c3c] text-[#e2c27a] border-[#c9a24a]'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                    }`}
                  >
                    <span>{label}</span>
                    {isCurrent && <span className="text-[11px] font-bold">✓ מחובר</span>}
                  </button>
                );
              })}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (customUsername.trim()) {
                  localStorage.setItem('mashanet_dev_user', customUsername.trim());
                  window.location.reload();
                }
              }}
              className="pt-2 border-t border-slate-200 flex gap-2"
            >
              <input
                type="text"
                placeholder="הזנת שם משתמש חופשי..."
                value={customUsername}
                onChange={(e) => setCustomUsername(e.target.value)}
                className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs outline-none focus:border-[#c9a24a]"
              />
              <button
                type="submit"
                className="px-4 py-1.5 bg-[#0f1c3c] hover:bg-[#1b2557] text-[#e2c27a] border border-[#c9a24a]/50 rounded-lg text-xs font-bold cursor-pointer"
              >
                החלף
              </button>
              {localStorage.getItem('mashanet_dev_user') && (
                <button
                  type="button"
                  onClick={() => {
                    localStorage.removeItem('mashanet_dev_user');
                    window.location.reload();
                  }}
                  className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-xs font-semibold cursor-pointer"
                  title="איפוס לברירת המחדל"
                >
                  איפוס
                </button>
              )}
            </form>
          </div>
        </div>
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
