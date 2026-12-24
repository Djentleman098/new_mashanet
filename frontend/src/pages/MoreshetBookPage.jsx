import React, { useEffect, useState } from 'react';
import { Download, FileText, ExternalLink, BookOpen } from 'lucide-react';
import { PageHeroHeader } from '../components/common/PageHeroHeader';

export const MoreshetBookPage = () => {
  // קובץ PDF קבוע לספר המורשת החיילי
  // הנתיב נשמר בתיקייה קבועה במערכת
  const bookPdfPath = '/assets/moreshet/moreshet_book.pdf';
  const [available, setAvailable] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    // This optional file can be supplied on the server after the build.
    // Some IIS installations do not handle HEAD. Keep normal GET links there.
    fetch(bookPdfPath, { method: 'HEAD', signal: controller.signal })
      .then(response => {
        const isHtml = response.headers.get('content-type')?.includes('text/html');
        setAvailable([405, 501].includes(response.status) || (response.ok && !isHtml));
      })
      .catch(() => { if (!controller.signal.aborted) setAvailable(false); });
    return () => controller.abort();
  }, []);

  const bookVisual = (
    <div className="as-mon" aria-hidden="true">
      <div className="as-scr">
        <span className="as-dot" />
        <span className="as-bar1" />
        <span className="as-bar2" />
      </div>
      <span className="as-stand" />
      <span className="as-base" />
    </div>
  );

  return (
    <div className="pk as moreshet-book-page w-full pb-12" dir="rtl">
      <PageHeroHeader
        title="ספר המורשת החיילי"
        subtitle="סיפור חיל משאבי האנוש במלחמת התקומה"
        visual={bookVisual}
        extraClassName="mb-6"
      />

      <div className="max-w-[1540px] mx-auto px-2 sm:px-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm flex flex-col items-center text-center space-y-6">

          {available !== true ? (
            <p role="status" className="py-6 text-center text-[#0f1c3c]">
              {available === null ? 'בודקים את זמינות הספר…' : 'ספר המורשת אינו זמין כרגע.'}
            </p>
          ) : <>
          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <a
              href={bookPdfPath}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0f1c3c] hover:bg-[#1b2557] text-[#e2c27a] border border-[#c9a24a] rounded-lg text-xs sm:text-sm font-semibold shadow-sm transition-colors duration-150 cursor-pointer"
            >
              <ExternalLink className="w-4 h-4" />
              <span>פתיחה בחלון חדש</span>
            </a>

            <a
              href={bookPdfPath}
              download="ספר_המורשת_החילי.pdf"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-white hover:bg-slate-100 text-[#0f1c3c] border border-slate-300 rounded-lg text-xs sm:text-sm font-semibold shadow-2xs transition-colors duration-150 cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#8c6b1f]" />
              <span>הורדת הספר המלא</span>
            </a>
          </div>

          {/* PDF Viewer Frame / Container */}
          <div className="w-full mt-6 rounded-xl overflow-hidden border border-slate-200 bg-slate-900 aspect-[16/10] sm:aspect-[16/11] relative shadow-inner flex flex-col items-center justify-center p-4">
            <object
              data={bookPdfPath}
              type="application/pdf"
              className="w-full h-full rounded-xl"
            >
              <div className="w-full h-full flex flex-col items-center justify-center text-center gap-3">
                <FileText className="w-12 h-12 text-[#c9a24a] opacity-80" />
                <span className="text-base font-bold text-[#e2c27a]">
                  לא נמצאו תוצאות
                </span>
              </div>
            </object>
          </div>
          </>}
        </div>
      </div>
    </div>
  );
};
