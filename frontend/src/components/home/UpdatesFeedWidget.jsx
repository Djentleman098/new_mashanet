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
import { InfoModal } from '../modals/InfoModal';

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
  canAdd = true,
  onNavigate,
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

  // Selected update detail modal
  const [selectedUpdate, setSelectedUpdate] = useState(null);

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
        className="w-full rounded-[24px] border border-[#c9a24a]/45 shadow-xl overflow-hidden flex flex-col max-h-[calc(100vh-105px)] relative bg-gradient-to-b from-[#171f42] via-[#2b1f43] to-[#111936]"
        dir="rtl"
        aria-label="מרכז העדכונים"
      >
        {/* Subtle Phone Wallpaper Ambient Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-10 -left-10 w-44 h-44 rounded-full bg-[#c9a24a]/15 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-12 -right-8 w-40 h-40 rounded-full bg-[#5b3d7a]/25 blur-2xl"
        />

        {/* Header: Phone Notification Center Top */}
        <div className="px-4 pt-4 pb-3 border-b border-white/15 bg-[#0f1735]/65 backdrop-blur-md shrink-0 relative z-10">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 flex-1">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#233770] to-[#0f1c3c] border border-[#e2c27a]/60 flex items-center justify-center text-[#e2c27a] shrink-0 shadow-sm">
                <Bell className="w-4 h-4" />
              </div>
              <div className="flex-1">
                <h3
                  className="m-0 text-base sm:text-[17px] font-black text-white leading-tight break-words"
                  style={{ color: '#ffffff', margin: 0 }}
                >
                  מרכז העדכונים
                </h3>
              </div>
            </div>

            {canAdd && (
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="px-2.5 py-1 bg-white/15 hover:bg-white/25 text-[#e2c27a] border border-white/25 rounded-full text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors shrink-0 whitespace-nowrap"
                title="הוספת עדכון חדש"
              >
                <Plus className="w-3 h-3" />
                <span>עדכון</span>
              </button>
            )}
          </div>

          {/* Mode Toggle: Contextual vs All Notifications */}
          <div className="mt-3 flex items-center gap-1 p-1 bg-black/30 rounded-xl border border-white/15">
            <button
              type="button"
              onClick={() => setViewMode('contextual')}
              className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap tabular-nums ${
                viewMode === 'contextual'
                  ? 'bg-[#c9a24a] text-[#0f1c3c] shadow-xs'
                  : 'text-white/80 hover:text-white'
              }`}
            >
              לתחום זה ({contextualUpdates.length})
            </button>
            <button
              type="button"
              onClick={() => setViewMode('all')}
              className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap tabular-nums ${
                viewMode === 'all'
                  ? 'bg-[#c9a24a] text-[#0f1c3c] shadow-xs'
                  : 'text-white/80 hover:text-white'
              }`}
            >
              כלל המבזקים ({updates.length})
            </button>
          </div>
        </div>

        {/* Slim Phone Notification Stack */}
        <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2.5 relative z-10">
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
                  onClick={() => setSelectedUpdate(item)}
                  title={`${meta?.label || domainShort} · ${item.title}`}
                  style={{
                    width: '100%',
                    borderRightColor: domainStripe,
                    borderRightWidth: '3px',
                  }}
                  className="!w-full text-right rounded-lg bg-white/[0.14] hover:bg-white/[0.24] backdrop-blur-md border border-white/[0.22] px-2.5 py-1.5 transition-all cursor-pointer group flex items-center justify-between gap-2 min-h-[28px] shrink-0"
                >
                  {/* Full Notification Title */}
                  <span className="flex-1 min-w-0 text-right text-[11px] font-bold text-white group-hover:text-[#fde68a] transition-colors leading-tight break-words">
                    {item.title}
                  </span>

                  {/* Compact Domain Marker + Specific Date (same row, zero height change) */}
                  <span className="flex items-center gap-1.5 shrink-0">
                    <span
                      style={{ backgroundColor: badgeBg, color: badgeText }}
                      className="text-[9.5px] font-bold leading-none px-1.5 py-[2px] rounded whitespace-nowrap"
                    >
                      {domainShort}
                    </span>
                    <span className="text-[10px] font-mono text-white/75 whitespace-nowrap tabular-nums text-left">
                      {specificDate}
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

      {/* Detail Modal for Selected Update */}
      <InfoModal
        isOpen={!!selectedUpdate}
        onClose={() => setSelectedUpdate(null)}
        title={selectedUpdate?.title || ''}
        text={selectedUpdate?.description || selectedUpdate?.desc || ''}
        tag={
          CONTEXT_META[selectedUpdate?.section_key]?.label ||
          selectedUpdate?.category_title ||
          selectedUpdate?.tag
        }
        targetView={
          selectedUpdate?.target_view ||
          CONTEXT_META[selectedUpdate?.section_key]?.targetView
        }
        onJumpToView={(v) => {
          setSelectedUpdate(null);
          onNavigate?.(v);
        }}
      />

      {/* Manual Update Creation Modal */}
      {typeof document !== 'undefined' && createModalContent
        ? createPortal(createModalContent, document.body)
        : createModalContent}
    </>
  );
};
