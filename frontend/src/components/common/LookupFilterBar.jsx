import React from 'react';
import { Search, RotateCcw, Tag, Folder, FileType, AlertTriangle, Check } from 'lucide-react';

export const LookupFilterBar = ({
  lookups = {},
  selectedDomain = 'all',
  onSelectDomain,
  showDomainSelect = true,
  selectedSubjects = [],
  onChangeSubjects,
  selectedDocType = 'all',
  onSelectDocType,
  showDocTypes = true,
  selectedRefType = 'all',
  onSelectRefType,
  showRefTypes = false,
  showSearch = true,
  searchTerm = '',
  onSearchChange,
  searchPlaceholder = 'חיפוש חופשי...',
  totalCount,
  itemNoun = 'פריטים',
  onReset,
}) => {
  const domains = lookups.domains || [];
  const subjects = lookups.subjects || [];
  const documentTypes = lookups.document_types || [];
  const referenceTypes = lookups.reference_types || [];

  const normalizedSubjects = Array.isArray(selectedSubjects)
    ? selectedSubjects
    : selectedSubjects && selectedSubjects !== 'all'
    ? [selectedSubjects]
    : [];

  const toggleSubject = (uuid) => {
    if (!onChangeSubjects) return;
    if (normalizedSubjects.includes(uuid)) {
      onChangeSubjects(normalizedSubjects.filter((id) => id !== uuid));
    } else {
      onChangeSubjects([...normalizedSubjects, uuid]);
    }
  };

  const hasActiveFilters =
    (showDomainSelect && selectedDomain !== 'all') ||
    normalizedSubjects.length > 0 ||
    (showDocTypes && selectedDocType !== 'all') ||
    (showRefTypes && selectedRefType !== 'all') ||
    Boolean(showSearch && searchTerm.trim());

  return (
    <div
      className="lookup-filter-bar bg-[#F8FAFC] border border-slate-200/90 rounded-xl p-3.5 shadow-2xs flex flex-col gap-3 mb-5"
      dir="rtl"
    >
      {/* שורה עליונה: חיפוש אופציונלי, ספירת תוצאות ואיפוס */}
      {(showSearch || typeof totalCount === 'number' || hasActiveFilters) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {showSearch ? (
            <div className="relative flex-1 min-w-[240px] max-w-md">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => onSearchChange?.(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full bg-white border border-slate-300 focus:border-[#c9a24a] rounded-lg ps-3.5 pe-9 py-1.5 text-xs sm:text-sm text-[#08223A] outline-none shadow-2xs transition-colors"
              />
              <Search className="w-4 h-4 text-slate-400 absolute end-3 top-2.5 pointer-events-none" />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => onSearchChange?.('')}
                  className="absolute end-9 top-2.5 text-slate-400 hover:text-slate-600 text-xs px-1 cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2">
            {typeof totalCount === 'number' && (
              <span className="text-xs font-semibold text-slate-600 bg-white border border-slate-200/90 px-3 py-1.5 rounded-lg shadow-xs tabular-nums">
                נמצאו <strong className="text-[#0f1c3c] font-bold"><bdi dir="ltr">{totalCount}</bdi></strong> {itemNoun}
              </span>
            )}

            {hasActiveFilters && onReset && (
              <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-1.5 text-xs text-[#0f1c3c] bg-[#fff8e6] hover:bg-[#faeed0] border border-[#c9a24a] px-3 py-1.5 rounded-lg font-semibold cursor-pointer transition-colors shadow-2xs"
                title="ניקוי כל הסינונים"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#8c6b1f]" />
                <span>ניקוי סינונים</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* שורת סננים: תחום ראשי, סוג מסמך, סוג אסמכתא */}
      <div
        className={`grid grid-cols-1 sm:grid-cols-2 ${
          showDomainSelect && showDocTypes && showRefTypes ? 'lg:grid-cols-3' : 'lg:grid-cols-2'
        } gap-3 ${showSearch || typeof totalCount === 'number' ? 'pt-3 border-t border-slate-200/80' : ''}`}
      >
        {showDomainSelect && (
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
              <Folder className="w-3.5 h-3.5 text-[#0f1c3c]" />
              <span>תחום ראשי</span>
            </label>
            <select
              value={selectedDomain}
              onChange={(e) => onSelectDomain?.(e.target.value)}
              className="w-full bg-white border border-slate-300 focus:border-[#c9a24a] rounded-xl px-2.5 py-1.5 text-xs text-[#0f1c3c] font-semibold outline-none cursor-pointer transition-colors shadow-2xs"
            >
              <option value="all">כלל התחומים</option>
              {domains.map((dom) => (
                <option key={dom.uuid || dom.id} value={dom.uuid || dom.id}>
                  {dom.title || dom.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {showDocTypes && documentTypes.length > 0 && (
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
              <FileType className="w-3.5 h-3.5 text-[#1b2557]" />
              <span>סוג מסמך</span>
            </label>
            <select
              value={selectedDocType}
              onChange={(e) => onSelectDocType?.(e.target.value)}
              className="w-full bg-white border border-slate-300 focus:border-[#c9a24a] rounded-xl px-2.5 py-1.5 text-xs text-[#0f1c3c] font-semibold outline-none cursor-pointer transition-colors shadow-2xs"
            >
              <option value="all">כלל סוגי המסמכים</option>
              {documentTypes.map((dt) => (
                <option key={dt.uuid || dt.id} value={dt.uuid || dt.id}>
                  {dt.title}
                </option>
              ))}
            </select>
          </div>
        )}

        {showRefTypes && referenceTypes.length > 0 && (
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-[#c9a24a]" />
              <span>סוג אסמכתא</span>
            </label>
            <select
              value={selectedRefType}
              onChange={(e) => onSelectRefType?.(e.target.value)}
              className="w-full bg-white border border-slate-300 focus:border-[#c9a24a] rounded-xl px-2.5 py-1.5 text-xs text-[#0f1c3c] font-semibold outline-none cursor-pointer transition-colors shadow-2xs"
            >
              <option value="all">כלל סוגי האסמכתא</option>
              {referenceTypes.map((rt) => (
                <option key={rt.uuid || rt.id} value={rt.uuid || rt.id}>
                  {rt.title}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* תת־נושא (בחירה מרובה) */}
      {subjects.length > 0 && onChangeSubjects && (
        <div className="pt-2.5 border-t border-slate-200/80 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-[#c9a24a]" />
              <span>תת־נושא (בחירה מרובה)</span>
            </span>
            {normalizedSubjects.length > 0 && (
              <button
                type="button"
                onClick={() => onChangeSubjects([])}
                className="text-[11px] font-bold text-[#8c6b1f] hover:underline cursor-pointer"
              >
                נקה בחירת נושאים ({normalizedSubjects.length})
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 flex-wrap" role="group" aria-label="סינון לפי תת־נושא">
            <button
              type="button"
              onClick={() => onChangeSubjects([])}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                normalizedSubjects.length === 0
                  ? 'bg-[#0f1c3c] text-[#e2c27a] border-[#c9a24a]'
                  : 'bg-white text-slate-600 border-slate-300 hover:border-[#c9a24a]'
              }`}
            >
              כל הנושאים
            </button>

            {subjects.map((subj) => {
              const sId = subj.uuid || subj.id;
              const isSelected = normalizedSubjects.includes(sId);
              return (
                <button
                  key={sId}
                  type="button"
                  onClick={() => toggleSubject(sId)}
                  aria-pressed={isSelected}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#0f1c3c] text-[#e2c27a] border-[#c9a24a] shadow-2xs'
                      : 'bg-white text-slate-700 border-slate-300 hover:border-[#c9a24a] hover:bg-[#fbfaf6]'
                  }`}
                >
                  {isSelected && <Check className="w-3 h-3 text-[#e2c27a]" />}
                  <span>{subj.title}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
