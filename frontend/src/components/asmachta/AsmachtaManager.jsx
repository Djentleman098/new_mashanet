import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../../api/axiosClient';
import { NewAsmachtaModal } from '../modals/NewAsmachtaModal';
import { fuzzyMatch } from '../../utils/textSearch.js';

export const AsmachtaManager = ({
  canPublish = true,
  currentUserRole,
}) => {
  const [items, setItems] = useState([]);
  const [lookups, setLookups] = useState({ reference_types: [], domains: [], subjects: [] });
  const [loading, setLoading] = useState(true);

  // סננים
  const [selectedCat, setSelectedCat] = useState('all'); // all, planned, doch1, cross
  const [selectedStatus, setSelectedStatus] = useState('all'); // all, active, planned, done
  const [selectedSystem, setSelectedSystem] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // טעינת אסמכתאות מהשרת דרך api.loader
  const fetchAsmachtaData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.loader.loadScreen('screen_asmachta');
      setItems(res.data?.items || []);
      setLookups(res.lookups || {});
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAsmachtaData();
  }, [fetchAsmachtaData]);

  const handleResetFilters = () => {
    setSelectedCat('all');
    setSelectedStatus('all');
    setSelectedSystem('all');
    setSearchTerm('');
  };

  // סימון סטטוס (עדכון end_date דרך api.crud.update)
  const handleUpdateStatus = async (uuid, newStatus) => {
    const endDate = newStatus === 'הסתיים' ? new Date().toISOString() : new Date(Date.now() + 7 * 86400000).toISOString();
    await api.crud.update('references', uuid, { end_date: endDate });
    await fetchAsmachtaData();
  };

  // יצירת אסמכתא חדשה
  const handleCreateAsmachta = async (payload) => {
    const created = await api.crud.create('references', {
      title: payload.title,
      description: payload.description,
      reference_type_uuid: payload.reference_type_uuid,
      start_date: payload.start_date,
      end_date: payload.end_date || null,
    });

    if (created.uuid) {
      if (payload.domain_uuids?.length > 0) {
        await api.crud.syncRelations('reference_domain', 'reference_uuid', created.uuid, 'domain_uuid', payload.domain_uuids);
      }
      if (payload.subject_uuids?.length > 0) {
        await api.crud.syncRelations('reference_subject', 'reference_uuid', created.uuid, 'subject_uuid', payload.subject_uuids);
      }
    }

    // הוספת מבזק אוטומטי
    await api.crud.create('updates', {
      title: `פורסמה אסמכתא: ${payload.title}`,
      description: payload.description,
      active_from: payload.start_date,
    });

    await fetchAsmachtaData();
  };

  const filteredItems = items.filter((item) => {
    // 1. קטגוריית אסמכתא
    if (selectedCat !== 'all') {
      const type = item.reference_type_title || item.type || '';
      if (selectedCat === 'planned' && !type.includes('השבתה') && !item.title?.includes('השבתה')) return false;
      if (selectedCat === 'doch1' && !item.title?.includes('דוח 1') && !item.title?.includes('דו"ח 1') && !item.description?.includes('דוח 1')) return false;
      if (selectedCat === 'cross' && !type.includes('תקלה') && !item.title?.includes('תקלה')) return false;
    }

    // 2. סטטוס
    if (selectedStatus !== 'all') {
      const isDone = item.status === 'הסתיים' || (item.end_date && new Date(item.end_date) < new Date());
      if (selectedStatus === 'done' && !isDone) return false;
      if (selectedStatus === 'active' && isDone) return false;
    }

    // 3. מערכת
    if (selectedSystem !== 'all') {
      const matchSys = item.title?.includes(selectedSystem) || item.description?.includes(selectedSystem);
      if (!matchSys) return false;
    }

    // 4. חיפוש חופשי גמיש (Fuzzy Match)
    if (searchTerm.trim()) {
      const subjectsStr = item.subjects?.map((s) => s.title).join(' ') || '';
      const domainsStr = item.domains?.map((d) => d.title).join(' ') || '';
      const match = fuzzyMatch(
        searchTerm,
        item.title,
        item.description,
        item.reference_type_title,
        subjectsStr,
        domainsStr
      );
      if (!match) return false;
    }

    return true;
  });

  return (
    <div className="pk as w-full" dir="rtl">
      {/* 1. Hero Header */}
      <header className="pk-hero" id="top">
        <div className="pk-stars" aria-hidden="true" />
        <svg className="pk-rings" viewBox="0 0 600 600" aria-hidden="true">
          <g fill="none" stroke="#c9a24a">
            <circle cx="300" cy="300" r="140" opacity=".35" />
            <circle cx="300" cy="300" r="200" opacity=".22" strokeDasharray="2 7" />
            <circle cx="300" cy="300" r="270" opacity=".14" />
          </g>
        </svg>

        <div className="as-mon" aria-hidden="true">
          <div className="as-mon-h">
            <i />
            <i />
            <i />
          </div>
          <svg viewBox="0 0 220 60">
            <path
              d="M0 34h46l10-22 14 40 12-30 8 12h130"
              fill="none"
              stroke="#e2c27a"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <div className="as-mon-r">
            <b className="g" />
            <s />
          </div>
          <div className="as-mon-r">
            <b className="a" />
            <s />
          </div>
          <div className="as-mon-r">
            <b className="r" />
            <s />
          </div>
        </div>

        <div className="pk-wrap">
          <nav className="pk-crumbs" aria-label="מיקום">
            <span>משא״נט</span>
            <span>›</span>
            <b>אסמכתאות: השבתות ותקלות</b>
          </nav>
          <h1 className="pk-h1">
            אסמכתאות
            <br />
            השבתות ותקלות
          </h1>
          <div className="pk-line" />
          <p className="pk-sub">כשמערכת נעצרת, כאן תמצאו את האסמכתא ואיך ממשיכים לעבוד.</p>

          <label className="pk-search">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-4-4" />
            </svg>
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="חפשו לפי מערכת, מספר אסמכתא או תיאור..."
              aria-label="חיפוש אסמכתא"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="pk-clear cursor-pointer"
                aria-label="ניקוי החיפוש"
              >
                ✕
              </button>
            )}
          </label>
        </div>
      </header>

      {/* 2. Library & Filters */}
      <section className="pk-lib" id="library">
        <div className="pk-wrap">
          <div className="pk-bar">
            <div className="pk-scr">
              <div className="pk-cats" role="tablist">
                <button
                  type="button"
                  onClick={() => setSelectedCat('all')}
                  className={`pk-cat cursor-pointer ${selectedCat === 'all' ? 'is-active is-on' : ''}`}
                >
                  כלל האסמכתאות ({items.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCat('planned')}
                  className={`pk-cat cursor-pointer ${selectedCat === 'planned' ? 'is-active is-on' : ''}`}
                >
                  הודעות על השבתות יזומות
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCat('doch1')}
                  className={`pk-cat cursor-pointer ${selectedCat === 'doch1' ? 'is-active is-on' : ''}`}
                >
                  תקלות בדוח 1
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCat('cross')}
                  className={`pk-cat cursor-pointer ${selectedCat === 'cross' ? 'is-active is-on' : ''}`}
                >
                  תקלות רוחביות
                </button>
              </div>
            </div>
          </div>

          <div className="pk-filters as-filters">
            <div className="pk-selects">
              <label className="pk-fs">
                <span>מערכת</span>
                <select
                  value={selectedSystem}
                  onChange={(e) => setSelectedSystem(e.target.value)}
                  className="as-sys cursor-pointer"
                >
                  <option value="all">כל המערכות</option>
                  {(lookups.links || []).map((lnk) => (
                    <option key={lnk.uuid} value={lnk.title}>
                      {lnk.title}
                    </option>
                  ))}
                </select>
              </label>

              <label className="pk-fs">
                <span>סטטוס</span>
                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="as-st cursor-pointer"
                >
                  <option value="all">כל הסטטוסים</option>
                  <option value="active">פעילה</option>
                  <option value="planned">מתוכננת</option>
                  <option value="done">טופלה</option>
                </select>
              </label>
            </div>

            {canPublish && (
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="px-4 py-2 bg-[#0f1c3c] hover:bg-[#172a59] text-[#e2c27a] rounded-lg text-xs font-semibold border border-[#c9a24a] shadow-xs cursor-pointer transition-colors duration-150 flex items-center gap-1.5"
              >
                + פרסום תקלה/השבתה
              </button>
            )}
          </div>

          <div className="pk-head">
            <div className="pk-count" aria-live="polite">
              נמצאו <b><bdi dir="ltr">{filteredItems.length}</bdi></b> אסמכתאות
            </div>
            {(selectedCat !== 'all' || selectedStatus !== 'all' || selectedSystem !== 'all' || searchTerm) && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="pk-resetall cursor-pointer"
              >
                ניקוי כל הסינונים
              </button>
            )}
          </div>

          {/* Cards List */}
          {loading ? (
            <div className="py-20 text-center text-xs text-slate-400">
              טוען אסמכתאות מהשרת...
            </div>
          ) : filteredItems.length > 0 ? (
            <div className="space-y-4 my-6">
              {filteredItems.map((item) => {
                const isDone = item.status === 'הסתיים';
                const itemType = item.reference_type_title || item.type || 'תקלה';

                return (
                  <div
                    key={item.uuid}
                    className={`as-it bg-white border rounded-xl p-5 shadow-2xs transition-colors duration-150 ${
                      isDone
                        ? 'border-slate-200 opacity-80'
                        : 'border-[#c9a24a]/30 hover:border-[#c9a24a]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 mb-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${
                            itemType.includes('השבתה')
                              ? 'bg-amber-100 text-amber-900 border border-amber-300'
                              : 'bg-amber-50 text-amber-950 border border-amber-300/80'
                          }`}
                        >
                          {itemType}
                        </span>
                        <span className="font-mono text-xs font-semibold text-slate-400">
                          {item.uuid ? `תוב״ם/2026/${item.uuid.slice(0, 4)}` : 'תוב״ם/2026/101'}
                        </span>
                      </div>

                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${
                          isDone
                            ? 'bg-slate-200 text-slate-700'
                            : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        }`}
                      >
                        {isDone ? 'טופלה' : 'פעילה'}
                      </span>
                    </div>

                    <h3 className="font-bold text-lg text-[#0f1c3c] mb-2 font-serif">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-600 mb-3 leading-relaxed">
                      {item.description}
                    </p>

                    <div className="bg-[#fbfaf6] border border-[#c9a24a]/20 rounded-xl p-3 mb-3 text-xs text-[#0f1c3c]">
                      <b className="text-[#b8902f] block mb-0.5">הנחיית עבודה בזמן תקלה:</b>
                      <span>יש לתעד פעולות במערכת גיבוי ולהזין בדיעבד לאחר סיום ההשבתה.</span>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs text-slate-400">
                      <div className="flex items-center gap-3">
                        <span>
                          התחלה: {item.start_date ? new Date(item.start_date).toLocaleDateString('he-IL') : 'היום'}
                        </span>
                        <span>אחראי: ענף תוב״ם</span>
                      </div>

                      {canPublish && (
                        <div>
                          {!isDone ? (
                            <button
                              onClick={() => handleUpdateStatus(item.uuid, 'הסתיים')}
                              className="px-3 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-lg font-bold cursor-pointer transition-colors"
                            >
                              ✓ סימון כטופל
                            </button>
                          ) : (
                            <button
                              onClick={() => handleUpdateStatus(item.uuid, 'פעיל')}
                              className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 rounded-lg font-bold cursor-pointer transition-colors"
                            >
                              ↩ החזרה לפעיל
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="pk-empty text-center py-12">
              <b>לא נמצאו אסמכתאות התואמות את הסינון</b>
              <button
                type="button"
                onClick={handleResetFilters}
                className="pk-reset cursor-pointer block mx-auto mt-3"
              >
                הצגת כל האסמכתאות
              </button>
            </div>
          )}
        </div>
      </section>

      {/* 3. Help Section */}
      <section className="pk-help">
        <div className="pk-wrap pk-help-in">
          <div className="pk-help-tx">
            <h3>נתקלתם בתקלה שלא מופיעה כאן?</h3>
            <p>כתבו למוקד הוואטסאפ של מרכז משא״ן 360, וצוות תוב״ם יבדוק ויוציא אסמכתא במידת הצורך.</p>
          </div>
          <a
            className="pk-help-btn cursor-pointer"
            href="https://wa.me/"
            target="_blank"
            rel="noopener noreferrer"
          >
            דיווח למרכז משא״ן 360
          </a>
        </div>
      </section>

      {/* Modal create */}
      <NewAsmachtaModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleCreateAsmachta}
        lookups={{
          reference_types: lookups.reference_types || [],
          domains: lookups.domains || [],
          subjects: lookups.subjects || [],
        }}
        currentUserRole={currentUserRole}
      />
    </div>
  );
};
