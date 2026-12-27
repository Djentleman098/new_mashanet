import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Download,
  Check,
  ZoomIn,
  ZoomOut,
  Printer,
  FileText,
  ShieldCheck,
  Film,
  Volume2,
} from 'lucide-react';
import { triggerDocumentDownload, getDocumentDisplayName } from '../../utils/fileActions';
import { api } from '../../api/axiosClient';

export const PdfPreviewModal = ({
  isOpen,
  onClose,
  item,
  documentData,
  title,
  filePath: propFilePath,
  domainLabel = 'משא״נט',
  domainName,
}) => {
  const [zoom, setZoom] = useState(100);
  const [downloaded, setDownloaded] = useState(false);
  const iframeRef = React.useRef(null);

  const effectiveItem = item || documentData || {
    title: title || 'מסמך',
    file_path: propFilePath || '',
  };
  const effectiveDomainLabel = domainLabel || domainName || 'משא״נט';

  const handlePrint = () => {
    if (isPdfFile && iframeRef.current) {
      try {
        iframeRef.current.contentWindow?.focus();
        iframeRef.current.contentWindow?.print();
        return;
      } catch (err) {
        console.warn('Iframe print failed, falling back', err);
      }
    }

    if (previewUrl) {
      const printIframe = document.createElement('iframe');
      printIframe.style.position = 'fixed';
      printIframe.style.right = '0';
      printIframe.style.bottom = '0';
      printIframe.style.width = '0';
      printIframe.style.height = '0';
      printIframe.style.border = '0';
      printIframe.src = previewUrl;
      printIframe.onload = () => {
        try {
          printIframe.contentWindow?.focus();
          printIframe.contentWindow?.print();
        } catch (e) {
          window.print();
        }
        setTimeout(() => {
          if (printIframe.parentNode) printIframe.parentNode.removeChild(printIframe);
        }, 2000);
      };
      document.body.appendChild(printIframe);
      return;
    }

    window.print();
  };

  useEffect(() => {
    if (!isOpen) return;
    setZoom(100);
    setDownloaded(false);

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !effectiveItem) return null;

  const filePath = effectiveItem.file_path || '';
  const previewUrl = filePath ? api.file.getPreviewUrl(filePath) : '';
  const fileExt = (filePath.split('.').pop() || '').toLowerCase();
  const isImageFile = ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'].includes(fileExt);
  const isPdfFile = fileExt === 'pdf' || previewUrl.toLowerCase().includes('.pdf');
  const isVideoFile = ['mp4', 'webm', 'ogg', 'ogv', 'mov', 'm4v', 'mkv'].includes(fileExt);
  const isAudioFile = ['mp3', 'wav', 'ogg', 'm4a', 'aac', 'wma', 'flac'].includes(fileExt);
  const isWordFile = ['doc', 'docx'].includes(fileExt);
  const isPptFile = ['ppt', 'pptx'].includes(fileExt);
  const hasRealFile = Boolean(filePath);

  const dateVal = effectiveItem.document_date || effectiveItem.version_date || effectiveItem.created_at;
  const formattedDate = dateVal ? new Date(dateVal).toLocaleDateString('he-IL') : '2026';
  const fileName = getDocumentDisplayName(effectiveItem);

  const domainsText =
    effectiveItem.domains?.map((d) => d.title).join(' · ') || effectiveDomainLabel || 'חיל משאבי האנוש';
  const subjectsText = effectiveItem.subjects?.map((s) => s.title).join(' · ') || 'כללי';

  const handleDownload = () => {
    triggerDocumentDownload(effectiveItem, effectiveDomainLabel);
    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 2200);
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-[99999] bg-[#081226]/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-5"
      dir="rtl"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`תצוגה מקדימה - ${effectiveItem.title}`}
    >
      <div
        className="w-full max-w-5xl h-[90vh] bg-[#323639] rounded-2xl shadow-2xl border border-[#c9a24a]/40 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top PDF Reader Toolbar */}
        <div className="bg-[#1b2234] text-white px-4 py-2.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className={`w-8 h-8 rounded-lg ${
              isVideoFile
                ? 'bg-purple-600/20 border border-purple-400/40 text-purple-300'
                : isAudioFile
                ? 'bg-amber-600/20 border border-amber-400/40 text-amber-300'
                : 'bg-red-600/20 border border-red-400/40 text-red-300'
            } flex items-center justify-center shrink-0`}>
              {isVideoFile ? (
                <Film className="w-4 h-4" />
              ) : isAudioFile ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <FileText className="w-4 h-4" />
              )}
            </div>
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-bold text-white truncate max-w-[240px] sm:max-w-md">
                {effectiveItem.title}
              </div>
              <div className="text-[11px] text-slate-300 font-mono truncate" dir="ltr">
                {fileName}
              </div>
            </div>
          </div>

          {/* Center Zoom & Page Controls */}
          {!hasRealFile && (
            <div className="hidden md:flex items-center gap-2 bg-[#0f172a] border border-white/10 rounded-lg px-2.5 py-1 text-xs">
              <span className="text-slate-300 font-mono tabular-nums px-1.5">
                2 עמודים
              </span>
              <span className="text-white/20">|</span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(70, z - 10))}
                className="p-1 hover:bg-white/10 rounded text-slate-200 cursor-pointer"
                title="הקטנה"
                aria-label="הקטנת תצוגה"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono tabular-nums text-[#e2c27a] font-bold min-w-[42px] text-center">
                {zoom}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(140, z + 10))}
                className="p-1 hover:bg-white/10 rounded text-slate-200 cursor-pointer"
                title="הגדלה"
                aria-label="הגדלת תצוגה"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Right/Left Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePrint}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-slate-100 text-xs font-semibold cursor-pointer transition-colors"
              title="הדפסה"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>הדפסה</span>
            </button>

            <button
              type="button"
              onClick={handleDownload}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                downloaded
                  ? 'bg-emerald-600 text-white'
                  : 'bg-[#c9a24a] hover:bg-[#d8b45e] text-[#0f1c3c]'
              }`}
            >
              {downloaded ? <Check className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
              <span>{downloaded ? 'הורד' : 'הורדה'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer transition-colors"
              title="סגירה"
              aria-label="סגירת תצוגה מקדימה"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable PDF Viewport Canvas */}
        <div className="flex-1 overflow-y-auto bg-[#525659] p-3 sm:p-6 flex flex-col">
          {isImageFile ? (
            <div className="w-full h-full min-h-[70vh] flex items-center justify-center bg-white/95 rounded-lg shadow-2xl p-4">
              <img decoding="async"
                src={previewUrl}
                alt={effectiveItem.title}
                className="max-w-full max-h-[75vh] object-contain rounded-lg"
              />
            </div>
          ) : isVideoFile ? (
            <div className="w-full my-auto flex items-center justify-center">
              <div className="relative max-w-full max-h-[calc(90vh-130px)] flex items-center justify-center bg-black rounded-xl shadow-2xl overflow-hidden border border-white/15">
                <video
                  controls
                  playsInline
                  className="max-w-full max-h-[calc(90vh-130px)] w-auto h-auto object-contain block rounded-xl outline-none"
                  src={previewUrl}
                >
                  הדפדפן שלך אינו תומך בהצגת וידאו.
                </video>
              </div>
            </div>
          ) : isAudioFile ? (
            <div className="w-full min-h-[55vh] flex flex-col items-center justify-center bg-white rounded-xl shadow-2xl p-8 text-center space-y-5 max-w-xl mx-auto my-8">
              <div className="w-20 h-20 rounded-2xl bg-[#0f1c3c]/10 border border-[#c9a24a]/40 text-[#c9a24a] flex items-center justify-center shadow-inner">
                <Volume2 className="w-10 h-10 text-[#0f1c3c]" />
              </div>
              <div className="space-y-1">
                <h2 className="text-xl font-bold text-[#0f1c3c]">{effectiveItem.title}</h2>
                <p className="text-sm text-slate-500 font-mono" dir="ltr">{fileName}</p>
                {effectiveItem.description && (
                  <p className="text-xs text-slate-600 max-w-md pt-1">{effectiveItem.description}</p>
                )}
              </div>
              <audio
                controls
                className="w-full max-w-md rounded-lg outline-none shadow-md"
                src={previewUrl}
              >
                הדפדפן שלך אינו תומך בהשמעת אודיו.
              </audio>
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#0f1c3c] hover:bg-[#1b2557] text-[#e2c27a] font-bold text-sm cursor-pointer shadow-lg transition-all"
              >
                <Download className="w-4 h-4" />
                <span>הורדת הקלטת אודיו</span>
              </button>
            </div>
          ) : isPdfFile ? (
            <iframe
              ref={iframeRef}
              src={previewUrl}
              title={effectiveItem.title}
              className="w-full h-full min-h-[70vh] bg-white rounded-lg shadow-2xl border-0"
            />
          ) : isWordFile ? (
            <div className="w-full min-h-[60vh] flex flex-col items-center justify-center bg-white rounded-xl shadow-2xl p-8 text-center space-y-4 max-w-xl mx-auto my-8">
              <div className="w-16 h-16 rounded-2xl bg-blue-50 border border-blue-200 text-blue-600 flex items-center justify-center">
                <FileText className="w-8 h-8" />
              </div>
              <h2 className="text-xl font-bold text-[#0f1c3c]">{item.title}</h2>
              <p className="text-sm text-slate-500 font-mono" dir="ltr">{fileName}</p>
              <p className="text-xs text-slate-600 max-w-md">{item.description || 'מסמך Word לצפייה והורדה ישירה'}</p>
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#0f1c3c] hover:bg-[#1b2557] text-[#e2c27a] font-bold text-sm cursor-pointer shadow-lg transition-all"
              >
                <Download className="w-4 h-4" />
                <span>הורד / פתח קובץ Word</span>
              </button>
            </div>
          ) : isPptFile ? (
            <div className="w-full min-h-[60vh] flex flex-col items-center justify-center bg-white rounded-xl shadow-2xl p-8 text-center space-y-4 max-w-xl mx-auto my-8">
              <div className="w-16 h-16 rounded-2xl bg-orange-50 border border-orange-200 text-orange-600 flex items-center justify-center">
                <FileText className="w-8 h-8" />
              </div>
              <h2 className="text-xl font-bold text-[#0f1c3c]">{item.title}</h2>
              <p className="text-sm text-slate-500 font-mono" dir="ltr">{fileName}</p>
              <p className="text-xs text-slate-600 max-w-md">{item.description || 'מצגת PowerPoint לצפייה והורדה ישירה'}</p>
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#0f1c3c] hover:bg-[#1b2557] text-[#e2c27a] font-bold text-sm cursor-pointer shadow-lg transition-all"
              >
                <Download className="w-4 h-4" />
                <span>הורד / פתח מצגת PowerPoint</span>
              </button>
            </div>
          ) : hasRealFile ? (
            <div className="w-full min-h-[60vh] flex flex-col items-center justify-center bg-white rounded-xl shadow-2xl p-8 text-center space-y-4 max-w-xl mx-auto my-8">
              <div className="w-16 h-16 rounded-2xl bg-slate-100 border border-slate-300 text-slate-700 flex items-center justify-center">
                <FileText className="w-8 h-8" />
              </div>
              <h2 className="text-xl font-bold text-[#0f1c3c]">{item.title}</h2>
              <p className="text-sm text-slate-500 font-mono" dir="ltr">{fileName}</p>
              <p className="text-xs text-slate-600 max-w-md">{item.description}</p>
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#0f1c3c] hover:bg-[#1b2557] text-[#e2c27a] font-bold text-sm cursor-pointer shadow-lg transition-all"
              >
                <Download className="w-4 h-4" />
                <span>הורד קובץ</span>
              </button>
            </div>
          ) : (
            <div
              className="mx-auto space-y-6 transition-all duration-200 origin-top"
              style={{ width: `${Math.min(100, zoom)}%`, maxWidth: `${(760 * zoom) / 100}px` }}
            >
              {/* PDF Page 1 */}
              <article className="bg-white text-[#0f1c3c] shadow-2xl rounded-xs border border-stone-300 px-6 sm:px-12 py-8 sm:py-10 min-h-[760px] flex flex-col justify-between text-right">
                <div className="space-y-6">
                  {/* Official Document Letterhead */}
                  <header className="flex items-start justify-between gap-4 pb-4 border-b-2 border-[#0f1c3c]">
                    <div className="flex items-center gap-3">
                      <img decoding="async"
                        src="/img/hr-corps-logo.png"
                        alt="סמל חיל משאבי האנוש"
                        className="w-12 h-12 object-contain"
                      />
                      <div>
                        <div className="text-[11px] font-bold text-[#8c6b1f]">
                          צבא ההגנה לישראל · חיל משאבי האנוש
                        </div>
                        <div className="text-xs font-bold text-[#0f1c3c]">
                          {item.document_type_title || domainLabel}
                        </div>
                      </div>
                    </div>

                    <div className="text-left text-[11px] text-slate-600 font-mono tabular-nums space-y-0.5">
                      <div>סימוכין: <bdi dir="ltr">{item.technical_title || item.uuid?.slice(0, 8) || 'MSN-2026'}</bdi></div>
                      <div>תאריך: <bdi dir="ltr">{formattedDate}</bdi></div>
                    </div>
                  </header>

                  {/* Title & Classification Strip */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                      <span className="font-bold text-[#8c6b1f]">{domainsText}</span>
                      {subjectsText !== 'כללי' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>נושאים: {subjectsText}</span>
                        </>
                      )}
                    </div>

                    <h1 className="text-2xl sm:text-3xl font-bold font-serif text-[#0f1c3c] leading-snug">
                      {item.title}
                    </h1>
                    <div className="w-16 h-0.5 bg-[#c9a24a]" />
                  </div>

                  {/* Section 1 */}
                  <section className="space-y-2">
                    <h2 className="text-sm sm:text-base font-bold text-[#0f1c3c] border-b border-slate-200 pb-1">
                      1. כללי ומטרת המסמך
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-800 leading-relaxed">
                      {item.description ||
                        'מסמך זה מפרט את הנהלים, סמכויות הביצוע ועקרונות העבודה המחייבים לסגלי המשא״ן ביחידות צה״ל בשגרה ובחירום.'}
                    </p>
                  </section>

                  {/* Section 2 */}
                  <section className="space-y-2.5">
                    <h2 className="text-sm sm:text-base font-bold text-[#0f1c3c] border-b border-slate-200 pb-1">
                      2. הוראות ביצוע ותהליכי עבודה
                    </h2>
                    <ol className="text-xs sm:text-sm text-slate-800 leading-relaxed space-y-2 list-decimal list-inside">
                      <li>
                        קצין המשא״ן היחידתי אחראי על יישום ההנחיות המפורטות במסמך זה ועל הדרכת סגל המכלול בהתאם.
                      </li>
                      <li>
                        כלל הדיווחים והזנות המצבה יתבצעו במערכות הליבה המאושרות בלבד, תוך הקפדה על דיוק, שלמות הנתונים ועמידה בלוחות הזמנים שנקבעו.
                      </li>
                      <li>
                        במקרה של פער תפעולי או חריגה מהנוהל התקין, יש לתעד את האירוע באסמכתא מאושרת ולפנות לגורם המקצועי הממונה להשלמת הטיפול.
                      </li>
                    </ol>
                  </section>
                </div>

                {/* Page 1 Footer */}
                <footer className="pt-4 mt-8 border-t border-slate-300 flex items-center justify-between text-[11px] text-slate-500 font-mono tabular-nums">
                  <span className="inline-flex items-center gap-1 font-sans">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                    מסמך מבוקר · פורטל משא״נט
                  </span>
                  <span>עמוד 1 מתוך 2</span>
                </footer>
              </article>

              {/* PDF Page 2 */}
              <article className="bg-white text-[#0f1c3c] shadow-2xl rounded-xs border border-stone-300 px-6 sm:px-12 py-8 sm:py-10 min-h-[640px] flex flex-col justify-between text-right">
                <div className="space-y-6">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-300 text-[11px] text-slate-500">
                    <span className="font-bold text-[#0f1c3c] truncate max-w-sm">{item.title}</span>
                    <span className="font-mono tabular-nums">{formattedDate}</span>
                  </div>

                  <section className="space-y-3">
                    <h2 className="text-sm sm:text-base font-bold text-[#0f1c3c] border-b border-slate-200 pb-1">
                      3. טבלת אחריות, בקרה וזמינות מענה
                    </h2>
                    <table className="w-full text-right text-xs border border-slate-300 border-collapse">
                      <thead>
                        <tr className="bg-slate-100 text-[#0f1c3c] font-bold">
                          <th className="p-2.5 border border-slate-300">גורם אחראי</th>
                          <th className="p-2.5 border border-slate-300">תכולת הפעילות</th>
                          <th className="p-2.5 border border-slate-300">תדירות / בקרה</th>
                        </tr>
                      </thead>
                      <tbody className="text-slate-700">
                        <tr>
                          <td className="p-2.5 border border-slate-300 font-bold">קצין משא״ן יחידתי</td>
                          <td className="p-2.5 border border-slate-300">אימות דיווחים, חתימת מפקד ומעקב חריגים</td>
                          <td className="p-2.5 border border-slate-300">יומי / שוטף</td>
                        </tr>
                        <tr>
                          <td className="p-2.5 border border-slate-300 font-bold">מכלול השליטה החטיבתי</td>
                          <td className="p-2.5 border border-slate-300">בקרה רוחבית וסנכרון בין גדודי החטיבה</td>
                          <td className="p-2.5 border border-slate-300">שבועי</td>
                        </tr>
                        <tr>
                          <td className="p-2.5 border border-slate-300 font-bold">מרכז משא״ן 1</td>
                          <td className="p-2.5 border border-slate-300">מענה לשאלות, תמיכה במערכות ועדכון אסמכתאות</td>
                          <td className="p-2.5 border border-slate-300">זמינות מלאה</td>
                        </tr>
                      </tbody>
                    </table>
                  </section>

                  <section className="space-y-2 pt-2">
                    <h2 className="text-sm sm:text-base font-bold text-[#0f1c3c] border-b border-slate-200 pb-1">
                      4. תוקף ותפוצה
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                      מסמך זה נכנס לתוקף ממועד פרסומו ומחליף הנחיות קודמות בנושא. הפצת המסמך מיועדת לכלל קציני ומש״קי המשא״ן בסדיר ובמילואים.
                    </p>
                  </section>
                </div>

                {/* Page 2 Footer */}
                <footer className="pt-4 mt-8 border-t border-slate-300 flex items-center justify-between text-[11px] text-slate-500 font-mono tabular-nums">
                  <span className="font-sans">חיל משאבי האנוש · מפקדת החיל</span>
                  <span>עמוד 2 מתוך 2</span>
                </footer>
              </article>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined'
    ? createPortal(modalContent, document.body)
    : modalContent;
};
