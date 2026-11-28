import React, { useState, useEffect } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { api } from '../api/axiosClient';
import { PageHeroHeader } from '../components/common/PageHeroHeader';

export const KoadPage = () => {
  const [letters, setLetters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeLetterUuid, setActiveLetterUuid] = useState(null);
  const [copiedShare, setCopiedShare] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const list = await api.crud.list('commander_message');
        if (!mounted) return;
        const rows = Array.isArray(list) ? list : [];
        setLetters(rows);
        if (rows[0]?.uuid) {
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

  const handleShare = () => {
    navigator.clipboard?.writeText(window.location.href).catch(() => {});
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 2200);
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
          subtitle="איגרות מפקד החיל, דגשים פיקודיים ומדיניות החיל במבט ישיר."
          visual={letterVisual}
        />
      </div>

      <div className="hlt w-full px-4 sm:px-6" id="hlt-root">

      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center gap-2 text-slate-400 text-xs">
          <Loader2 className="w-6 h-6 animate-spin text-[#c9a24a]" />
          <span>טוען אגרות מפקד מהשרת...</span>
        </div>
      ) : letters.length === 0 ? (
        <div className="my-8 p-12 text-center bg-white rounded-2xl border border-slate-200 text-xs text-slate-500">
          לא נמצאו אגרות מפקד פעילות במערכת. ניתן להוסיף איגרת דרך מסך ניהול ומנהלן.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start my-6">
          {/* Right side: Letters navigation list */}
          <div className="lg:col-span-4 space-y-3">
            <div className="flex items-center justify-between mb-2 px-1">
              <span className="text-xs font-bold text-[#b8902f] tracking-wider">
                כל האגרות ({letters.length})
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
                    className={`p-4 rounded-2xl border transition-all cursor-pointer text-right ${
                      isSelected
                        ? 'bg-[#0f1c3c] text-white border-[#c9a24a] shadow-lg'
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
                          {new Date(displayDate).toLocaleDateString('he-IL')}
                        </span>
                      </div>
                    )}

                    <h4 className="font-bold text-sm font-serif line-clamp-2">
                      {l.title}
                    </h4>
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
                      {new Date(selectedLetter.letter_date || selectedLetter.created_at).toLocaleDateString('he-IL')}
                    </p>
                  )}
                </div>

                <header className="hlt-lhead text-center mb-6 pb-4 border-b border-[#c9a24a]/30">
                  <h3 className="hlt-title text-2xl sm:text-3xl font-black text-[#0f1c3c] font-serif leading-tight">
                    {selectedLetter.title}
                  </h3>
                  {selectedLetter.author && (
                    <p className="text-xs font-bold text-[#b8902f] mt-2">
                      {selectedLetter.author}
                    </p>
                  )}
                </header>

                <div className="hlt-body text-sm sm:text-base text-[#1c2647] leading-relaxed whitespace-pre-line text-right font-serif max-w-2xl mx-auto py-4">
                  {selectedLetter.description}
                </div>

                <footer className="hlt-actions flex items-center justify-between pt-6 border-t border-[#c9a24a]/30 mt-8">
                  <button
                    onClick={() => {
                      window.print();
                    }}
                    className="hlt-btn px-5 py-2.5 bg-gradient-to-r from-[#1b2557] to-[#0f1c3c] hover:from-[#22336b] hover:to-[#172a59] text-[#e2c27a] border-2 border-[#c9a24a] font-black rounded-full text-xs flex items-center gap-2 cursor-pointer transition-all shadow-md"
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

                  <button
                    onClick={handleShare}
                    className="hlt-btn hlt-btn-ghost px-4 py-2 bg-[#EEF3FA] hover:bg-[#E2EAF6] border-1.5 border-[#CAD5E8] hover:border-[#c9a24a] text-[#0f1c3c] font-bold rounded-full text-xs cursor-pointer transition-all shadow-2xs inline-flex items-center gap-1.5"
                    type="button"
                  >
                    {copiedShare ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>הקישור הועתק</span>
                      </>
                    ) : (
                      <span>שיתוף האיגרת 🔗</span>
                    )}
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
