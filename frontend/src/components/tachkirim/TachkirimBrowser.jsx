import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../../api/axiosClient';
import { PageHeroHeader } from '../common/PageHeroHeader';
import { SlimDocumentRow } from '../common/SlimDocumentRow';
import { fuzzyMatch } from '../../utils/textSearch.js';

export const TachkirimBrowser = () => {
  const [items, setItems] = useState([]);
  const [unitsLookup, setUnitsLookup] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedEffort, setSelectedEffort] = useState('all');
  const [selectedCommand, setSelectedCommand] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [targetTachkirId, setTargetTachkirId] = useState(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlId = params.get('id');
    if (urlId) {
      setTargetTachkirId(urlId);
    }
  }, []);

  const fetchTachkirimData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.loader.loadScreen('screen_tachkirim');
      setItems(res.data?.items || []);
      setUnitsLookup(res.lookups?.units || []);
    } finally {
      setLoading(false);
    }
  }, []);

  const commandsList = React.useMemo(() => {
    return [...new Set(unitsLookup.map((u) => u.pkd).filter(Boolean))];
  }, [unitsLookup]);

  useEffect(() => {
    fetchTachkirimData();
  }, [fetchTachkirimData]);

  const handleResetFilters = () => {
    setSelectedEffort('all');
    setSelectedCommand('all');
    setSearchTerm('');
  };

  const filteredItems = items.filter((item) => {
    if (selectedEffort !== 'all') {
      const matchEffort =
        (selectedEffort === 'miluim' && (item.title?.includes('מילואים') || item.description?.includes('מילואים'))) ||
        (selectedEffort === 'shlita' && (item.title?.includes('שליטה') || item.title?.includes('כוח אדם') || item.description?.includes('שליטה'))) ||
        (selectedEffort === 'nifgaim' && (item.title?.includes('נפגעים') || item.description?.includes('נפגעים'))) ||
        (selectedEffort === 'prat' && (item.title?.includes('פרט') || item.title?.includes('תנאי') || item.description?.includes('פרט')));
      if (!matchEffort) return false;
    }

    if (selectedCommand !== 'all') {
      const unitStr = `${item.unit?.pkd || ''} ${item.unit?.ugd || ''} ${item.unit?.unit || ''}`;
      if (!unitStr.includes(selectedCommand)) return false;
    }

    if (searchTerm.trim()) {
      const match = fuzzyMatch(
        searchTerm,
        item.title,
        item.description,
        item.unit?.pkd,
        item.unit?.ugd,
        item.unit?.unit,
        item.document?.title,
        item.document?.description
      );
      if (!match) return false;
    }

    return true;
  });

  useEffect(() => {
    if (!loading && items.length > 0 && targetTachkirId) {
      const el = document.getElementById(`tachkirim-row-${targetTachkirId}`);
      if (el) {
        setTimeout(() => {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 220);
      }
    }
  }, [loading, items, targetTachkirId]);

  const tachkirimVisual = (
    <div className="tk-vis" aria-hidden="true">
      <span className="tk-card k3" />
      <span className="tk-card k2" />
      <span className="tk-card k1">
        <span className="tk-bulb">
          <svg viewBox="0 0 24 24">
            <path d="M9 18h6M10 21h4" />
            <path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V16h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z" />
          </svg>
        </span>
        <s />
        <s />
        <s className="sh" />
      </span>
    </div>
  );

  return (
    <div className="pk as tk w-full" dir="rtl">
      <PageHeroHeader
        title="תחקירים ולמידה"
        subtitle="התחקירים והלקחים של החיל, כדי שלא נלמד את אותו לקח פעמיים."
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder="חיפוש בתחקירים, לקחים, יחידות ונושאים..."
        visual={tachkirimVisual}
      />

      <section className="pk-lib" id="library">
        <div className="pk-wrap">
          <div className="pk-bar">
            <div className="pk-scr">
              <div className="pk-cats" role="tablist">
                {[
                  { id: 'all', t: 'כלל המאמצים' },
                  { id: 'miluim', t: 'מילואים' },
                  { id: 'shlita', t: 'שליטה בכוח אדם' },
                  { id: 'nifgaim', t: 'נפגעים' },
                  { id: 'prat', t: 'פרט ות״ש' },
                ].map((eff) => (
                  <button
                    key={eff.id}
                    type="button"
                    onClick={() => setSelectedEffort(eff.id)}
                    className={`pk-cat cursor-pointer ${selectedEffort === eff.id ? 'is-active is-on' : ''}`}
                  >
                    {eff.t}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="pk-filters as-filters">
            <div className="pk-selects">
              <label className="pk-fs">
                <span>פיקוד</span>
                <select
                  value={selectedCommand}
                  onChange={(e) => setSelectedCommand(e.target.value)}
                  className="as-sys cursor-pointer"
                >
                  <option value="all">כל הפיקודים והזרועות</option>
                  {commandsList.map((cmd) => (
                    <option key={cmd} value={cmd}>
                      {cmd}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div className="pk-head">
            <div className="pk-count" aria-live="polite">
              נמצאו <b><bdi dir="ltr">{filteredItems.length}</bdi></b> תחקירים
            </div>
            {(selectedEffort !== 'all' || selectedCommand !== 'all') && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="pk-resetall cursor-pointer"
              >
                ניקוי כל הסינונים
              </button>
            )}
          </div>

          {loading ? (
            <div className="py-16 text-center text-xs text-slate-400">
              טוען תחקירים מהשרת...
            </div>
          ) : filteredItems.length > 0 ? (
            <div className="space-y-2.5 my-4">
              {filteredItems.map((item) => {
                const unitBadges = [
                  item.unit?.pkd && { uuid: 'pkd', title: item.unit.pkd },
                  item.unit?.ugd && { uuid: 'ugd', title: item.unit.ugd },
                ].filter(Boolean);

                const previewObj = item.document
                  ? {
                      ...item.document,
                      title: item.title || item.document.title,
                      description: item.description || item.document.description,
                      document_type_title: 'תחקיר ולמידה',
                    }
                  : {
                      ...item,
                      document_type_title: 'תחקיר ולמידה',
                    };

                return (
                  <SlimDocumentRow
                    key={item.uuid}
                    id={`tachkirim-row-${item.uuid}`}
                    item={item}
                    previewItem={previewObj}
                    title={item.title}
                    description={item.description}
                    typeLabel="קובץ תחקיר"
                    domains={unitBadges}
                    date={item.created_at}
                    domainFallback="תחקירים ולמידה"
                    mode="document"
                    isHighlighted={targetTachkirId === item.uuid}
                    shareUrl={`${window.location.origin}${window.location.pathname}?view=tachkirim&id=${item.uuid}`}
                  />
                );
              })}
            </div>
          ) : (
            <div className="pk-empty text-center py-12">
              <b>לא נמצא תחקיר מתאים לסינונים המבוקשים</b>
              <button
                type="button"
                onClick={handleResetFilters}
                className="pk-reset cursor-pointer block mx-auto mt-3"
              >
                הצגת כל התחקירים
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
