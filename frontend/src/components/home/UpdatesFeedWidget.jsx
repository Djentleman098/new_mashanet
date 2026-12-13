import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Bell,
  Plus,
  X,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { api } from '../../api/axiosClient';

const HOME_TOP_META = {
  label: 'מבזקי החיל',
  targetView: 'home',
};

const CONTEXT_META = {
  commander: {
    label: 'דבר המפקד',
    shortLabel: 'מפקד',
    targetView: 'koad',
    stripe: '#e2c27a',
    badgeBg: 'rgba(226, 194, 122, 0.22)',
    badgeText: '#fde68a',
  },
  moreshet: {
    label: 'מורשת החיל',
    shortLabel: 'מורשת',
    targetView: 'moreshet',
    stripe: '#f59e0b',
    badgeBg: 'rgba(245, 158, 11, 0.22)',
    badgeText: '#fcd34d',
  },
  torah: {
    label: 'התורה החילית',
    shortLabel: 'תורה',
    targetView: 'torah',
    stripe: '#38bdf8',
    badgeBg: 'rgba(56, 189, 248, 0.22)',
    badgeText: '#bae6fd',
  },
  hadracha: {
    label: 'הדרכה והטמעה',
    shortLabel: 'הדרכה',
    targetView: 'hatmaa',
    stripe: '#34d399',
    badgeBg: 'rgba(52, 211, 153, 0.22)',
    badgeText: '#a7f3d0',
  },
  maarachot: {
    label: 'מערכות ותקלות',
    shortLabel: 'מערכות',
    targetView: 'maarachot',
    stripe: '#22d3ee',
    badgeBg: 'rgba(34, 211, 238, 0.22)',
    badgeText: '#a5f3fc',
  },
  tachkirim: {
    label: 'תחקירים ולמידה',
    shortLabel: 'תחקירים',
    targetView: 'tachkirim',
    stripe: '#a78bfa',
    badgeBg: 'rgba(167, 139, 250, 0.24)',
    badgeText: '#ddd6fe',
  },
  tacharut: {
    label: 'ליגת המשא״ן',
    shortLabel: 'ליגה',
    targetView: 'tacharut',
    stripe: '#fb923c',
    badgeBg: 'rgba(251, 146, 60, 0.24)',
    badgeText: '#fed7aa',
  },
  contact: {
    label: 'צור קשר ומשא״ן 360',
    shortLabel: 'קשר',
    targetView: 'contact',
    stripe: '#2dd4bf',
    badgeBg: 'rgba(45, 212, 191, 0.22)',
    badgeText: '#99f6e4',
  },
};

function formatSpecificDateHe(dateValue) {
  const date = dateValue ? new Date(dateValue) : new Date();
  if (Number.isNaN(date.getTime())) return String(dateValue || '');
  return date.toLocaleDateString('he-IL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export const UpdatesFeedWidget = ({
  activeContext = null,
  canAdd = false,
  onNavigate,
  onClose,
}) => {
  const [updates, setUpdates] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('contextual'); // 'contextual' | 'all'

  // Modal for adding a manual update
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [selectedCategoryUuid, setSelectedCategoryUuid] = useState('');
  const [selectedSectionKey, setSelectedSectionKey] = useState(activeContext || 'torah');
  const [submitting, setSubmitting] = useState(false);

  // Direct navigation handler without popup (Item 7)
  const handleUpdateClick = (item) => {
    if (!onNavigate) return;

    const title = (item.title || '').toLowerCase();
    const desc = (item.description || item.desc || '').toLowerCase();
    const cat = (item.category_title || '').toLowerCase();
    const sec = item.section_key || '';
    const rawTarget = item.target_view || '';

    // Asmachta / Incident / Outage check
    const isAsmachta =
      rawTarget === 'asmachta' ||
      sec === 'asmachta' ||
      title.includes('אסמכתא') ||
      desc.includes('אסמכתא') ||
      cat.includes('אסמכתא') ||
      title.includes('תקלה') ||
      desc.includes('תקלה') ||
      title.includes('השבתה') ||
      desc.includes('השבתה');

    // System version check
    const isVersion =
      title.includes('גרס') ||
      desc.includes('גרס') ||
      cat.includes('גרס');

    if (isAsmachta) {
      onNavigate('maarachot', null, { tab: 'incidents' });
    } else if (rawTarget === 'maarachot' || sec === 'maarachot') {
      if (isVersion) {
        onNavigate('maarachot', null, { tab: 'versions' });
      } else {
        onNavigate('maarachot', null, { tab: 'incidents' });
      }
    } else if (rawTarget === 'koad' || sec === 'commander' || title.includes('מפקד') || title.includes('איגרת')) {
      onNavigate('koad');
    } else if (rawTarget === 'hatmaa' || sec === 'hadracha' || title.includes('הדרכ') || title.includes('הטמע')) {
      onNavigate('hatmaa');
    } else if (rawTarget === 'torah' || sec === 'torah' || title.includes('תורה') || title.includes('הוראה')) {
      onNavigate('torah');
    } else if (rawTarget === 'tachkirim' || sec === 'tachkirim' || title.includes('תחקיר')) {
      onNavigate('tachkirim');
    } else if (rawTarget === 'segal' || sec === 'segal' || title.includes('סגל') || title.includes('פקודת סגל')) {
      onNavigate('segal');
    } else if (rawTarget === 'moreshet' || sec === 'moreshet' || title.includes('מורשת')) {
      onNavigate('moreshet');
    } else if (rawTarget === 'contact' || sec === 'contact' || title.includes('קשר')) {
      onNavigate('contact');
    } else if (rawTarget === 'tacharut' || sec === 'tacharut' || title.includes('ליגה')) {
      onNavigate('tacharut');
    } else if (rawTarget) {
      onNavigate(rawTarget);
    } else {
      const defaultView = CONTEXT_META[sec]?.targetView || 'home';
      onNavigate(defaultView);
    }

    if (typeof onClose === 'function') {
      onClose();
    }
  };

  const fetchUpdates = useCallback(async () => {
    try {
      const res = await api.loader.loadScreen('screen_home');
      setUpdates(res.data?.updates || []);
      setCategories(res.lookups?.categories || []);
      if (res.lookups?.categories?.[0]) {
        setSelectedCategoryUuid(res.lookups.categories[0].uuid);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUpdates();
  }, [fetchUpdates]);

  useEffect(() => {
    if (activeContext) {
      setSelectedSectionKey(activeContext);
    }
  }, [activeContext]);

  const handleCreateUpdate = async (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    setSubmitting(true);
    try {
      await api.crud.create('updates', {
        title: newTitle.trim(),
        description: newDesc.trim(),
        category_uuid: selectedCategoryUuid || null,
        section_key: selectedSectionKey || activeContext || 'torah',
        target_view: CONTEXT_META[selectedSectionKey]?.targetView || 'home',
        active_from: new Date().toISOString(),
      });
      setNewTitle('');
      setNewDesc('');
      setIsModalOpen(false);
      await fetchUpdates();
    } finally {
      setSubmitting(false);
    }
  };

  const ctxInfo = (activeContext && CONTEXT_META[activeContext]) || HOME_TOP_META;

  const contextualUpdates = useMemo(() => {
    if (!activeContext) return updates;
    return updates.filter((u) => {
      if (u.section_key) {
        return u.section_key === activeContext;
      }
      if (activeContext === 'torah') return u.category_title?.includes('תורה');
      if (activeContext === 'hadracha') return u.category_title?.includes('הדרכה');
      if (activeContext === 'maarachot') return u.category_title?.includes('מערכות');
      if (activeContext === 'tacharut') return u.category_title?.includes('ביקורת');
      return true;
    });
  }, [updates, activeContext]);

  const displayedUpdates = viewMode === 'contextual' ? contextualUpdates : updates;

  const createModalContent = isModalOpen ? (
    <div
      className="fixed inset-0 bg-[#0F1C3C]/75 backdrop-blur-xs flex items-center justify-center p-4 z-[99995]"
      dir="rtl"
      onClick={() => setIsModalOpen(false)}
    >
      <div
        className="bg-white w-full max-w-md rounded-2xl p-6 shadow-2xl border border-[#c9a24a] relative text-right"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => setIsModalOpen(false)}
          className="absolute top-4 left-4 text-slate-400 hover:text-slate-700 p-1.5 rounded-full hover:bg-slate-100 cursor-pointer"
          aria-label="סגור"
        >
          <X className="w-5 h-5" />
        </button>

        <h3 className="font-bold text-base text-[#0f1c3c] font-serif mb-3">
          פרסום עדכון חדש
        </h3>

        <form onSubmit={handleCreateUpdate} className="space-y-3.5 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">שיוך לטאב / תחום</label>
            <select
              value={selectedSectionKey}
              onChange={(e) => setSelectedSectionKey(e.target.value)}
              className="w-full bg-[#F8FAFC] border border-slate-300 rounded-xl p-2.5 outline-none font-semibold text-xs"
            >
              {Object.entries(CONTEXT_META).map(([key, meta]) => (
                <option key={key} value={key}>
                  {meta.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">קטגוריה</label>
            <select
              value={selectedCategoryUuid}
              onChange={(e) => setSelectedCategoryUuid(e.target.value)}
              className="w-full bg-[#F8FAFC] border border-slate-300 rounded-xl p-2.5 outline-none font-semibold text-xs"
            >
              {categories.map((c) => (
                <option key={c.uuid} value={c.uuid}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">כותרת העדכון *</label>
            <input
              type="text"
              required
              placeholder="למשל: עדכון דחוף לגבי מערכת שחר..."
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="w-full bg-[#F8FAFC] border border-slate-300 rounded-xl p-2.5 outline-none focus:border-[#c9a24a] text-xs"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">פירוט העדכון</label>
            <textarea
              rows={3}
              placeholder="פירוט קצר על מהות העדכון והנחיות למשרתים..."
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              className="w-full bg-[#F8FAFC] border border-slate-300 rounded-xl p-2.5 outline-none focus:border-[#c9a24a] text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 text-slate-600 hover:text-[#0f1c3c] font-semibold bg-white border border-slate-300 rounded-xl cursor-pointer"
            >
              ביטול
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-gradient-to-r from-[#1b2557] to-[#0f1c3c] text-[#e2c27a] font-bold rounded-xl border border-[#c9a24a] shadow-xs cursor-pointer disabled:opacity-50"
            >
              {submitting ? 'מפרסם...' : 'פרסם עדכון'}
            </button>
          </div>
        </form>
      </div>
    </div>
  ) : null;

  return (
    <>
      <aside
        className="w-full rounded-2xl border border-[#c9a24a]/35 shadow-lg overflow-hidden flex flex-col max-h-[calc(100vh-105px)] relative bg-[#0f1c3c]"
        dir="rtl"
        aria-label="מרכז העדכונים"
      >
        {/* Header: Phone Notification Center Top */}
        <div className="px-4 pt-4 pb-3 border-b border-white/10 bg-[#13234b] shrink-0 relative z-10">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 flex-1">
              <div className="w-8 h-8 rounded-lg bg-[#1b2b57] border border-[#e2c27a]/40 flex items-center justify-center text-[#e2c27a] shrink-0">
                <Bell className="w-4 h-4" />
              </div>
              <div className="flex-1">
                <h3
                  className="m-0 text-sm sm:text-base font-bold text-white leading-tight"
                  style={{ color: '#ffffff', margin: 0 }}
                >
                  מרכז העדכונים
                </h3>
              </div>
            </div>

            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="text-white/70 hover:text-white p-1.5 rounded-lg hover:bg-white/10 cursor-pointer transition-colors duration-150 shrink-0"
                aria-label="סגור מרכז עדכונים"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Mode Toggle: Contextual vs All Notifications */}
          <div className="mt-3 flex items-center gap-1 p-1 bg-black/25 rounded-lg border border-white/10">
            <button
              type="button"
              onClick={() => setViewMode('contextual')}
              className={`flex-1 py-1.5 px-2 rounded-md text-[11px] font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap tabular-nums ${
                viewMode === 'contextual'
                  ? 'bg-[#c9a24a] text-[#0f1c3c]'
                  : 'text-white/80 hover:text-white'
              }`}
            >
              לתחום זה (<bdi dir="ltr">{contextualUpdates.length}</bdi>)
            </button>
            <button
              type="button"
              onClick={() => setViewMode('all')}
              className={`flex-1 py-1.5 px-2 rounded-md text-[11px] font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap tabular-nums ${
                viewMode === 'all'
                  ? 'bg-[#c9a24a] text-[#0f1c3c]'
                  : 'text-white/80 hover:text-white'
              }`}
            >
              כלל המבזקים (<bdi dir="ltr">{updates.length}</bdi>)
            </button>
          </div>
        </div>

        {/* Slim Notification Stack */}
        <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2 relative z-10">
          {loading ? (
            <div className="py-8 flex flex-col items-center justify-center gap-2 text-white/75 text-xs">
              <Loader2 className="w-4 h-4 animate-spin text-[#e2c27a]" />
              <span>טוען התראות...</span>
            </div>
          ) : displayedUpdates.length > 0 ? (
            displayedUpdates.map((item) => {
              const specificDate = formatSpecificDateHe(item.active_from || item.created_at);
              const meta = CONTEXT_META[item.section_key];
              const domainShort = meta?.shortLabel || item.category_title || 'חיל';
              const domainStripe = meta?.stripe || '#c9a24a';
              const badgeBg = meta?.badgeBg || 'rgba(201, 162, 74, 0.2)';
              const badgeText = meta?.badgeText || '#fde68a';

              return (
                <button
                  type="button"
                  key={item.uuid || item.id}
                  onClick={() => handleUpdateClick(item)}
                  title={`${meta?.label || domainShort} · ${item.title}`}
                  style={{
                    width: '100%',
                    borderInlineStartColor: domainStripe,
                    borderInlineStartWidth: '3px',
                  }}
                  className="!w-full text-start rounded-lg bg-[#182752] hover:bg-[#1f3268] border border-white/10 px-2.5 py-1.5 transition-colors duration-150 cursor-pointer group flex items-center justify-between gap-2 min-h-[30px] shrink-0"
                >
                  {/* Full Notification Title */}
                  <span className="flex-1 min-w-0 text-start text-[11.5px] font-medium text-white group-hover:text-[#fde68a] transition-colors leading-snug">
                    {item.title}
                  </span>

                  {/* Compact Domain Marker + Specific Date */}
                  <span className="flex items-center gap-1.5 shrink-0">
                    <span
                      style={{ backgroundColor: badgeBg, color: badgeText }}
                      className="text-[9.5px] font-bold leading-none px-1.5 py-[2px] rounded whitespace-nowrap"
                    >
                      {domainShort}
                    </span>
                    <span className="text-[10px] font-mono text-white/60 whitespace-nowrap tabular-nums text-start">
                      <bdi dir="ltr">{specificDate}</bdi>
                    </span>
                  </span>
                </button>
              );
            })
          ) : (
            <div className="p-5 text-center text-xs text-white/85 space-y-2 rounded-xl bg-white/10 border border-white/15">
              <p className="font-bold text-white">אין התראות פתוחות בתחום {ctxInfo.label}</p>
              <button
                type="button"
                onClick={() => setViewMode('all')}
                className="text-[#e2c27a] font-bold underline cursor-pointer"
              >
                הצג את כל התראות החיל
              </button>
            </div>
          )}
        </div>

        {/* Minimal Footer */}
        <div className="px-3.5 py-2 bg-[#0c142d]/85 border-t border-white/15 flex items-center justify-between text-[11px] text-white/85 shrink-0 relative z-10">
          <span className="text-white/65 font-semibold">
            {displayedUpdates.length} התראות
          </span>
          <button
            type="button"
            onClick={fetchUpdates}
            className="inline-flex items-center gap-1 text-white/80 hover:text-white font-semibold cursor-pointer transition-colors"
            title="רענון עדכונים"
          >
            <RefreshCw className="w-3 h-3" />
            <span>רענן</span>
          </button>
        </div>
      </aside>

      {/* Manual Update Creation Modal */}
      {typeof document !== 'undefined' && createModalContent
        ? createPortal(createModalContent, document.body)
        : createModalContent}
    </>
  );
};
