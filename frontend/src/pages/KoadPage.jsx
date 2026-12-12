import React, { useState, useEffect } from 'react';
import { Check, Loader2, FileText, AlignLeft, Download, Link2 } from 'lucide-react';
import { api } from '../api/axiosClient';
import { PageHeroHeader } from '../components/common/PageHeroHeader';

export const KoadPage = () => {
  const [letters, setLetters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeLetterUuid, setActiveLetterUuid] = useState(null);
  const [displayMode, setDisplayMode] = useState('text'); // 'text' | 'pdf'
  const [copiedLetterUuid, setCopiedLetterUuid] = useState(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const list = await api.crud.list('commander_message');
        if (!mounted) return;
        const rows = Array.isArray(list) ? list : [];
        setLetters(rows);

        const params = new URLSearchParams(window.location.search);
        const urlId = params.get('id');
        const target = urlId ? rows.find((r) => r.uuid === urlId) : null;
        if (target) {
          setActiveLetterUuid(target.uuid);
          setTimeout(() => {
            document.getElementById('hlt-sheet')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 200);
        } else if (rows[0]?.uuid) {
          setActiveLetterUuid(rows[0].uuid);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const selectedLetter = letters.find((l) => l.uuid === activeLetterUuid) || letters[0] || null;

  useEffect(() => {
    if (selectedLetter) {
      const mode =
        selectedLetter.display_mode === 'pdf' ||
        (selectedLetter.file_path && selectedLetter.file_path.toLowerCase().endsWith('.pdf') && selectedLetter.display_mode !== 'text')
          ? 'pdf'
          : 'text';
      setDisplayMode(mode);
    }
  }, [activeLetterUuid, letters]);

  const handleCopyLetterLink = (uuid, e) => {
    e?.stopPropagation?.();
    const url = `${window.location.origin}${window.location.pathname}?view=koad&id=${uuid}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedLetterUuid(uuid);
    setTimeout(() => setCopiedLetterUuid(null), 2200);
  };

  const letterVisual = (
    <div className="pk-hero-vis" aria-hidden="true">
      <span className="pk-doc d2" />
      <span className="pk-doc d1">
        <b />
        <s />
        <s />
        <s className="sh" />
        <s />
        <em />
      </span>
    </div>
  );

  return (
    <div className="w-full pb-12" dir="rtl">
      <div className="pk w-full mb-6">
        <PageHeroHeader
          title="דבר המפקד"
          subtitle="איגרות קצין משאבי האנוש הראשי וראש חטיבת הנפגעים"
          visual={letterVisual}
        />
      </div>

      <div className="hlt max-w-[1540px] w-full mx-auto px-2 sm:px-4" id="hlt-root">

      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center gap-2 text-slate-400 text-xs">
          <Loader2 className="w-6 h-6 animate-spin text-[#c9a24a]" />
          <span>טוען אגרות מפקד...</span>
        </div>
      ) : letters.length === 0 ? (
        <div className="my-8 p-12 text-center bg-white rounded-2xl border border-slate-200 text-xs text-slate-500">
          לא נמצאו אגרות מפקד פעילות במערכת.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start my-6">
          {/* Right side: Letters navigation list */}
          <div className="lg:col-span-4 space-y-3">
            <div className="flex items-center justify-between mb-2 px-1">
              <span className="text-xs font-semibold text-[#b8902f]">
                כל האגרות (<bdi dir="ltr">{letters.length}</bdi>)
              </span>
            </div>

            <div className="space-y-2.5">
              {letters.map((l) => {
                const isSelected = l.uuid === selectedLetter?.uuid;
                const displayDate = l.letter_date || l.created_at;
                return (
                  <div
                    key={l.uuid}
                    onClick={() => setActiveLetterUuid(l.uuid)}
                    className={`p-4 rounded-xl border transition-colors duration-150 cursor-pointer text-start ${
                      isSelected
                        ? 'bg-[#0f1c3c] text-white border-[#c9a24a] shadow-md'
                        : 'bg-white hover:bg-slate-50 text-[#0f1c3c] border-slate-200'
                    }`}
                  >
                    {displayDate && (
                      <div className="flex items-center justify-end gap-2 mb-1.5">
                        <span
                          className={`text-[11px] font-mono tabular-nums ${
                            isSelected ? 'text-slate-300' : 'text-slate-400'
                          }`}
                        >
                          <bdi dir="ltr">{new Date(displayDate).toLocaleDateString('he-IL')}</bdi>
                        </span>
                      </div>
                    )}

                    <h4 className="font-semibold text-sm font-serif line-clamp-2">
                      {l.title}
                    </h4>

                    <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={(e) => handleCopyLetterLink(l.uuid, e)}
                        className={`inline-flex items-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                          copiedLetterUuid === l.uuid
                            ? 'text-emerald-600 font-bold'
                            : isSelected
                            ? 'text-[#e2c27a] hover:underline'
                            : 'text-slate-500 hover:text-[#0f1c3c]'
                        }`}
                        title="העתקת קישור ישיר לאיגרת זו"
                      >
                        {copiedLetterUuid === l.uuid ? (
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                        ) : (
                          <Link2 className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedLetterUuid === l.uuid ? 'הקישור הועתק!' : 'העתקת קישור'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Left side: The Authentic Letter Sheet (.hlt-sheet) */}
          {selectedLetter && (
            <div className="lg:col-span-8">
              <article className="hlt-sheet" id="hlt-sheet">
                <div className="text-center mb-6">
                  <img
                    src={selectedLetter.file_path || '/img/hr-corps-seal-v4.jpg'}
                    alt="חותם חיל המשא״ן"
                    className="hlt-seal w-28 h-28 mx-auto rounded-full shadow-md mb-4 object-cover"
                  />
                  {(selectedLetter.letter_date || selectedLetter.created_at) && (
                    <p className="text-xs text-slate-400 mt-1">
                      תאריך פרסום:{' '}
                      <bdi dir="ltr">{new Date(selectedLetter.letter_date || selectedLetter.created_at).toLocaleDateString('he-IL')}</bdi>
                    </p>
                  )}
                </div>

                <header className="hlt-lhead text-center mb-6 pb-4 border-b border-[#c9a24a]/30">
                  <h3 className="hlt-title text-2xl sm:text-3xl font-bold text-[#0f1c3c] font-serif leading-[1.2]">
                    {selectedLetter.title}
                  </h3>
                  {selectedLetter.author && (
                    <p className="text-xs font-semibold text-[#b8902f] mt-2">
                      {selectedLetter.author}
                    </p>
                  )}
                </header>

                {/* View Mode Switcher Button: Free Text vs PDF */}
                <div className="flex items-center justify-center gap-2 mb-4">
                  <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setDisplayMode('text')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors duration-150 cursor-pointer ${
                        displayMode === 'text'
                          ? 'bg-[#0f1c3c] text-[#e2c27a] shadow-xs'
                          : 'text-slate-600 hover:text-[#0f1c3c]'
                      }`}
                    >
                      <AlignLeft className="w-3.5 h-3.5" />
                      <span>טקסט חופשי</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setDisplayMode('pdf')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors duration-150 cursor-pointer ${
                        displayMode === 'pdf'
                          ? 'bg-[#0f1c3c] text-[#e2c27a] shadow-xs'
                          : 'text-slate-600 hover:text-[#0f1c3c]'
                      }`}
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>מסמך PDF</span>
                    </button>
                  </div>
                </div>

                {displayMode === 'pdf' ? (
                  <div className="w-full my-4 rounded-xl overflow-hidden border border-slate-300 bg-slate-900 aspect-[16/11] relative shadow-inner flex flex-col items-center justify-center">
                    {selectedLetter.file_path ? (
                      <object
                        data={api.file.getPreviewUrl(selectedLetter.file_path)}
                        type="application/pdf"
                        className="w-full h-full rounded-lg"
                      >
                        <div className="w-full h-full flex flex-col items-center justify-center text-center p-6 gap-3 bg-slate-50 text-[#0f1c3c]">
                          <FileText className="w-12 h-12 text-[#c9a24a]" />
                          <p className="text-sm font-semibold">תצוגה מקדימה של קובץ ה-PDF זמינה לפתיחה ישירה.</p>
                          <a
                            href={api.file.getDownloadUrl(selectedLetter.file_path)}
                            target="_blank"
                            rel="noreferrer"
                            className="px-4 py-2 bg-[#0f1c3c] text-[#e2c27a] rounded-lg text-xs font-semibold hover:bg-[#1b2557] transition-colors"
                          >
                            פתיחת קובץ ה-PDF בחלון חדש
                          </a>
                        </div>
                      </object>
                    ) : (
                      <div className="p-8 text-center text-slate-300 text-xs">
                        טרם הועלה קובץ PDF עבור איגרת זו.
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="hlt-body text-sm sm:text-base text-[#1c2647] leading-relaxed whitespace-pre-line text-start font-serif max-w-2xl mx-auto py-4">
                    {selectedLetter.description}
                  </div>
                )}

                <footer className="hlt-actions flex flex-wrap items-center justify-center gap-3 pt-6 border-t border-[#c9a24a]/30 mt-8">
                  <button
                    type="button"
                    onClick={(e) => handleCopyLetterLink(selectedLetter.uuid, e)}
                    className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-[#0f1c3c] border border-slate-300 font-semibold rounded-xl text-xs flex items-center gap-2 cursor-pointer transition-colors duration-150 shadow-sm"
                  >
                    {copiedLetterUuid === selectedLetter.uuid ? (
                      <Check className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <Link2 className="w-4 h-4 text-[#8c6b1f]" />
                    )}
                    <span>{copiedLetterUuid === selectedLetter.uuid ? 'הקישור הישיר הועתק!' : 'העתקת קישור ישיר לאיגרת'}</span>
                  </button>

                  <button
                    onClick={() => {
                      window.print();
                    }}
                    className="hlt-btn px-5 py-2.5 bg-[#0f1c3c] hover:bg-[#172a59] text-[#e2c27a] border border-[#c9a24a] font-semibold rounded-xl text-xs flex items-center gap-2 cursor-pointer transition-colors duration-150 shadow-sm"
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true" className="w-4 h-4">
                      <path
                        d="M12 3v11m0 0-4.5-4.5M12 14l4.5-4.5M4 17v3h16v-3"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <span>הורדת האיגרת / הדפסה (PDF)</span>
                  </button>
                </footer>
              </article>
            </div>
          )}
        </div>
      )}
      </div>
    </div>
  );
};
