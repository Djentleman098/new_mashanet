import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../../api/axiosClient';
import { SlimDocumentRow } from '../common/SlimDocumentRow';
import { fuzzyMatch } from '../../utils/textSearch.js';
import { RotateCcw, Calendar } from 'lucide-react';

export const IncidentsPanel = ({
  searchTerm = '',
  onClearSearch,
  canPublish = true,
  highlightedIncidentId = null,
}) => {
  const [items, setItems] = useState([]);
  const [lookups, setLookups] = useState({
    reference_types: [],
    domains: [],
    subjects: [],
  });
  const [loading, setLoading] = useState(true);

  const [selectedRefType, setSelectedRefType] = useState('all');
  const [selectedDomain, setSelectedDomain] = useState('all');
  const [selectedSubject, setSelectedSubject] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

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

  // גלילה אוטומטית לאסמכתא מקושרת אם נפתחה ישירות מקישור
  useEffect(() => {
    if (!loading && highlightedIncidentId) {
      const el = document.getElementById(`incident-row-${highlightedIncidentId}`);
      if (el) {
        setTimeout(() => {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 180);
      }
    }
  }, [loading, highlightedIncidentId]);

  const handleResetFilters = () => {
    setSelectedRefType('all');
    setSelectedDomain('all');
    setSelectedSubject('all');
    setSelectedStatus('all');
    setFromDate('');
    setToDate('');
    onClearSearch?.();
  };

  const handleMarkDone = async (uuid) => {
    await api.crud.update('references', uuid, { end_date: new Date().toISOString() });
    await fetchAsmachtaData();
  };

  const filterStartMs = fromDate ? new Date(`${fromDate}T00:00:00`).getTime() : -Infinity;
  const filterEndMs = toDate ? new Date(`${toDate}T23:59:59.999`).getTime() : Infinity;

  const filteredItems = items.filter((item) => {
    if (selectedRefType !== 'all' && item.reference_type_uuid !== selectedRefType) {
      return false;
    }

    if (selectedDomain !== 'all' && !item.domain_uuids?.includes(selectedDomain)) {
      return false;
    }

    if (selectedSubject !== 'all' && !item.subject_uuids?.includes(selectedSubject)) {
      return false;
    }

    if (selectedStatus !== 'all') {
      const isDone =
        item.status === 'הסתיים' ||
        (item.end_date && new Date(item.end_date).getTime() < Date.now());
      if (selectedStatus === 'done' && !isDone) return false;
      if (selectedStatus === 'active' && isDone) return false;
    }

    if (fromDate || toDate) {
      const itemStartMs = item.start_date ? new Date(item.start_date).getTime() : -Infinity;
      const itemEndMs = item.end_date ? new Date(item.end_date).getTime() : Infinity;
      const validItemStart = Number.isNaN(itemStartMs) ? -Infinity : itemStartMs;
      const validItemEnd = Number.isNaN(itemEndMs) ? Infinity : itemEndMs;
      // חפיפה כלשהי בין טווח התאריכים שנבחר לטווח האסמכתא [start_date, end_date]
      if (!(validItemStart <= filterEndMs && validItemEnd >= filterStartMs)) {
        return false;
      }
    }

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

  const hasActiveFilter =
    selectedRefType !== 'all' ||
    selectedDomain !== 'all' ||
    selectedSubject !== 'all' ||
    selectedStatus !== 'all' ||
    Boolean(fromDate) ||
    Boolean(toDate) ||
    Boolean(searchTerm);

  const buildDirectLink = (uuid) => {
    if (typeof window === 'undefined') return `?view=maarachot&tab=incidents&incident=${uuid}`;
    return `${window.location.origin}${window.location.pathname}?view=maarachot&tab=incidents&incident=${uuid}`;
  };

  return (
    <div className="space-y-4" dir="rtl">
      {/* Filter Bar: סוגי אסמכתא, עולמות תוכן, תחומים, סטאטוסים וטווח תאריכים */}
      <div className="bg-[#F8FAFC] border border-slate-200 rounded-2xl p-4 shadow-2xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 items-center">
          <select
            value={selectedRefType}
            onChange={(e) => setSelectedRefType(e.target.value)}
            aria-label="סינון לפי סוג אסמכתא"
            className="bg-white border border-slate-300 rounded-xl px-2.5 py-2 text-xs font-bold text-[#0f1c3c] outline-none cursor-pointer"
          >
            <option value="all">כל סוגי האסמכתאות</option>
            {(lookups.reference_types || []).map((rt) => (
              <option key={rt.uuid} value={rt.uuid}>
                {rt.title}
              </option>
            ))}
          </select>

          <select
            value={selectedDomain}
            onChange={(e) => setSelectedDomain(e.target.value)}
            aria-label="סינון לפי עולם תוכן"
            className="bg-white border border-slate-300 rounded-xl px-2.5 py-2 text-xs font-bold text-[#0f1c3c] outline-none cursor-pointer"
          >
            <option value="all">כל עולמות התוכן</option>
            {(lookups.domains || []).map((d) => (
              <option key={d.uuid} value={d.uuid}>
                {d.title}
              </option>
            ))}
          </select>

          <select
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
            aria-label="סינון לפי תחום"
            className="bg-white border border-slate-300 rounded-xl px-2.5 py-2 text-xs font-bold text-[#0f1c3c] outline-none cursor-pointer"
          >
            <option value="all">כל התחומים</option>
            {(lookups.subjects || []).map((s) => (
              <option key={s.uuid} value={s.uuid}>
                {s.title}
              </option>
            ))}
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            aria-label="סינון לפי סטאטוס"
            className="bg-white border border-slate-300 rounded-xl px-2.5 py-2 text-xs font-bold text-[#0f1c3c] outline-none cursor-pointer"
          >
            <option value="all">כל הסטטוסים</option>
            <option value="active">תקלה / השבתה פעילה</option>
            <option value="done">טופלה והסתיימה</option>
          </select>
        </div>

        {/* טווח תאריכים (חפיפה) + ספירה וניקוי */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-slate-200/80">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-700">
              <Calendar className="w-3.5 h-3.5 text-[#c9a24a]" />
              <span>טווח תאריכים:</span>
            </span>

            <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 font-semibold">
              <span>מתאריך</span>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="bg-white border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-[#0f1c3c] outline-none focus:border-[#c9a24a]"
              />
            </label>

            <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 font-semibold">
              <span>עד תאריך</span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="bg-white border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-[#0f1c3c] outline-none focus:border-[#c9a24a]"
              />
            </label>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="tabular-nums bg-white border border-slate-200 px-2.5 py-1.5 rounded-xl font-bold whitespace-nowrap">
              נמצאו <b className="text-[#0f1c3c]">{filteredItems.length}</b>
            </span>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1 text-xs text-[#0f1c3c] bg-[#fff8e6] border border-[#c9a24a] px-2.5 py-1.5 rounded-full font-bold cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3 text-[#8c6b1f]" />
                <span>ניקוי</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Slim Rows List */}
      {loading ? (
        <div className="py-16 text-center text-xs text-slate-400">
          טוען תקלות והשבתות מהשרת...
        </div>
      ) : filteredItems.length > 0 ? (
        <div className="space-y-2.5">
          {filteredItems.map((item) => {
            const isDone = item.status === 'הסתיים';
            const itemType = item.reference_type_title || item.type || 'תקלה';
            const markDoneBtn =
              canPublish && !isDone ? (
                <button
                  type="button"
                  onClick={() => handleMarkDone(item.uuid)}
                  className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors whitespace-nowrap bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-300"
                >
                  סימון כטופל
                </button>
              ) : null;

            return (
              <SlimDocumentRow
                key={item.uuid}
                id={`incident-row-${item.uuid}`}
                item={item}
                title={item.title}
                description={item.description}
                typeLabel={itemType}
                domains={item.domains}
                subjects={item.subjects}
                date={item.start_date}
                statusLabel={isDone ? 'טופלה' : 'פעילה'}
                isDone={isDone}
                mode="incident"
                shareUrl={buildDirectLink(item.uuid)}
                isHighlighted={highlightedIncidentId === item.uuid}
                actionExtra={markDoneBtn}
              />
            );
          })}
        </div>
      ) : (
        <div className="text-center py-12 bg-white rounded-2xl border border-slate-200">
          <p className="font-bold text-sm text-[#0f1c3c] mb-2">
            לא נמצאו תקלות או השבתות התואמות את הסינון
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="px-4 py-1.5 bg-[#EEF3FA] text-[#0f1c3c] font-bold text-xs rounded-lg border border-[#CAD5E8] cursor-pointer"
          >
            הצגת כל הדיווחים
          </button>
        </div>
      )}
    </div>
  );
};
