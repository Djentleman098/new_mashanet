import React, { useState, useEffect, useCallback, useMemo, useDeferredValue } from 'react';
import { api } from '../../api/axiosClient';
import { fuzzyMatch } from '../../utils/textSearch.js';
import { PageHeroHeader } from './PageHeroHeader';
import { LookupFilterBar } from './LookupFilterBar';
import { SlimDocumentRow } from './SlimDocumentRow';

export const LibraryScreen = ({
  screenId,
  title,
  subtitle,
  searchPlaceholder,
  searchHint,
  heroVisual,
  wrapperClass = 'pk',
  itemNoun = 'מסמכים',
  emptyText = 'לא נמצא מסמך מתאים לסינונים המבוקשים',
  resetButtonText = 'הצגת כל המסמכים',
  loadingText = 'טוען נתונים מהשרת...',
  domainFallback = 'ספריית תוכן',
  showFolderGrid = true,
  showDocTypes = true,
}) => {
  const [items, setItems] = useState([]);
  const [lookups, setLookups] = useState({ domains: [], document_types: [], subjects: [] });
  const [loading, setLoading] = useState(true);

  const [selectedDomain, setSelectedDomain] = useState('all');
  const [selectedSubjects, setSelectedSubjects] = useState([]);
  const [selectedDocType, setSelectedDocType] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [highlightedId, setHighlightedId] = useState(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const targetId = params.get('id');
    if (targetId) {
      setHighlightedId(targetId);
    }
  }, []);

  const fetchLibraryData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.loader.loadScreen(screenId);
      setItems(res.data?.items || []);
      setLookups(res.lookups || {});
    } finally {
      setLoading(false);
    }
  }, [screenId]);

  useEffect(() => {
    fetchLibraryData();
  }, [fetchLibraryData]);

  const handleResetFilters = () => {
    setSelectedDomain('all');
    setSelectedSubjects([]);
    setSelectedDocType('all');
    setSearchTerm('');
  };

  const domainCounts = useMemo(() => {
    const counts = new Map();
    for (const item of items) {
      for (const id of new Set(item.domain_uuids || [])) counts.set(id, (counts.get(id) || 0) + 1);
    }
    return counts;
  }, [items]);
  const deferredSearch = useDeferredValue(searchTerm);
  const filteredItems = useMemo(() => items.filter((item) => {
    // When a search term is present, search broadly across the collection
    if (selectedDomain !== 'all' && !deferredSearch.trim()) {
      const hasDomain = item.domain_uuids?.includes(selectedDomain);
      if (!hasDomain) return false;
    }

    if (selectedSubjects.length > 0 && !deferredSearch.trim()) {
      const hasAnySubject = selectedSubjects.some((subjId) => item.subject_uuids?.includes(subjId));
      if (!hasAnySubject) return false;
    }

    if (selectedDocType !== 'all' && !deferredSearch.trim()) {
      if (item.document_type_uuid !== selectedDocType && item.document_type_title !== selectedDocType) {
        return false;
      }
    }

    if (deferredSearch.trim()) {
      const subjectsStr = item.subjects?.map((s) => s.title).join(' ') || '';
      const domainsStr = item.domains?.map((d) => d.title).join(' ') || '';
      const match = fuzzyMatch(
        deferredSearch,
        item.title,
        item.description,
        item.technical_title,
        item.file_path,
        item.document_type_title,
        item.category_title,
        item.author,
        subjectsStr,
        domainsStr
      );
      if (!match) return false;
    }

    return true;
  }), [items, deferredSearch, selectedDocType, selectedSubjects, selectedDomain]);

  // Limit mounted rows. A direct document link must still work far down the list.
  const [visibleLimit, setVisibleLimit] = useState(40);
  useEffect(() => { setVisibleLimit(40); }, [filteredItems]);
  const visibleItems = useMemo(() => {
    const batch = filteredItems.slice(0, visibleLimit);
    if (highlightedId && !batch.some(item => item.uuid === highlightedId)) {
      const linked = filteredItems.find(item => item.uuid === highlightedId);
      if (linked) batch.unshift(linked);
    }
    return batch;
  }, [filteredItems, visibleLimit, highlightedId]);

  const hasActiveFilters =
    selectedDomain !== 'all' ||
    selectedSubjects.length > 0 ||
    selectedDocType !== 'all' ||
    Boolean(searchTerm.trim());

  useEffect(() => {
    if (!loading && items.length > 0 && highlightedId) {
      const el = document.getElementById(`doc-row-${highlightedId}`);
      if (el) {
        setTimeout(() => {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 220);
      }
    }
  }, [loading, items, highlightedId]);

  const viewKey = screenId === 'screen_hatmaa' || screenId === 'hatmaa' ? 'hatmaa' : 'torah';

  return (
    <div className={`${wrapperClass} w-full`} dir="rtl">
      {/* 1. Compact Hero Header (No breadcrumbs, shared search bar) */}
      <PageHeroHeader
        title={title}
        subtitle={subtitle}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder={searchPlaceholder}
        searchHint={searchHint}
        visual={heroVisual}
      />

      {/* 2. תיקיות התחומים */}
      {showFolderGrid && lookups.domains?.length > 0 && (
        <section className="pk-folders" id="domains">
          <div className="pk-wrap">
            <div className="pk-shead">
              <span className="pk-eb">תיקיות התחומים</span>
              <h2 className="pk-h2">בחרו תחום מקצועי</h2>
            </div>

            <div className="pk-fgrid">
              {lookups.domains.map((dom) => {
                const dKey = dom.uuid;
                const count = domainCounts.get(dKey) || 0;
                const isSelected = selectedDomain === dKey;
                return (
                  <div
                    key={dKey}
                    onClick={() => {
                      setSelectedDomain(isSelected ? 'all' : dKey);
                      document.getElementById('library')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className={`pk-f cursor-pointer ${isSelected ? 'border-[#c9a24a] bg-[#fbfaf6]' : ''}`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-bold text-base text-[#0f1c3c]">{dom.title}</span>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-[#c9a24a]/20 text-[#8c6b1f] tabular-nums">
                        <bdi dir="ltr">{count}</bdi> {itemNoun}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 line-clamp-2">
                      {dom.description || 'כלל התכנים והחומרים המקצועיים בתחום'}
                    </p>
                    <span className="text-xs text-[#c9a24a] font-bold mt-3 block">
                      {isSelected ? '✓ תחום נבחר' : 'כניסה לתיקייה ←'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 3. ספריית התוכן וסננים */}
      <section className="pk-lib" id="library">
        <div className="pk-wrap">
          {/* סרגל תחומים מהיר */}
          <div className="pk-bar">
            <div className="pk-scr">
              <div className="pk-cats" role="tablist">
                <button
                  type="button"
                  onClick={() => setSelectedDomain('all')}
                  className={`pk-cat cursor-pointer ${selectedDomain === 'all' ? 'is-active is-on' : ''}`}
                >
                  כלל התחומים ({items.length})
                </button>
                {lookups.domains?.map((dom) => {
                  const dKey = dom.uuid;
                  const isSelected = selectedDomain === dKey;
                  const count = domainCounts.get(dKey) || 0;
                  return (
                    <button
                      key={dKey}
                      type="button"
                      onClick={() => setSelectedDomain(dKey)}
                      className={`pk-cat cursor-pointer ${isSelected ? 'is-active is-on' : ''}`}
                    >
                      {dom.title} ({count})
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* סנני סוג מסמך ותת־נושא בבחירה מרובה ללא שמות טבלאות באנגלית */}
          <div className="mt-4">
            <LookupFilterBar
              lookups={lookups}
              showDomainSelect={false}
              showDocTypes={showDocTypes}
              showSearch={true}
              searchTerm={searchTerm}
              onSearchChange={setSearchTerm}
              searchPlaceholder={searchPlaceholder}
              selectedSubjects={selectedSubjects}
              onChangeSubjects={setSelectedSubjects}
              selectedDocType={selectedDocType}
              onSelectDocType={setSelectedDocType}
              totalCount={filteredItems.length}
              itemNoun={itemNoun}
              onReset={hasActiveFilters ? handleResetFilters : undefined}
            />
          </div>

          {/* רשימת השורות הצרות */}
          {loading ? (
            <div className="py-16 text-center text-xs text-slate-400">
              {loadingText}
            </div>
          ) : filteredItems.length > 0 ? (
            <div className="space-y-2.5 mt-4">
              {visibleItems.map((item) => (
                <SlimDocumentRow
                  key={item.uuid}
                  id={`doc-row-${item.uuid}`}
                  item={item}
                  title={item.title}
                  description={item.description}
                  typeLabel={item.document_type_title}
                  domains={item.domains}
                  subjects={item.subjects}
                  date={item.document_date}
                  domainFallback={item.domains?.[0]?.title || domainFallback}
                  mode="document"
                  isHighlighted={highlightedId === item.uuid}
                  shareUrl={`${window.location.origin}${window.location.pathname}?view=${viewKey}&id=${item.uuid}`}
                />
              ))}
              {visibleItems.length < filteredItems.length && (
                <button type="button" onClick={() => setVisibleLimit(n => n + 40)}
                  className="w-full rounded-xl border border-slate-300 p-3 cursor-pointer">
                  הצגת מסמכים נוספים ({filteredItems.length - visibleItems.length})
                </button>
              )}
            </div>
          ) : (
            <div className="pk-empty text-center py-12">
              <b>{emptyText}</b>
              <button
                type="button"
                onClick={handleResetFilters}
                className="pk-reset cursor-pointer block mx-auto mt-3"
              >
                {resetButtonText}
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
