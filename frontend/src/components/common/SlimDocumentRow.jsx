import { copyLink } from '../../utils/copyLink';
import React, { useState } from 'react';
import { Eye, Download, Check, Link2 } from 'lucide-react';
import { PdfPreviewModal } from '../modals/PdfPreviewModal';
import { triggerDocumentDownload } from '../../utils/fileActions';

/**
 * שורת מסמך / פריט צרה וגנרית המשותפת לתורה, הדרכה, מערכות ותחקירים.
 * לחיצה על השורה עצמה אינה עושה דבר - הפעולות זמינות אך ורק דרך הכפתורים המפורשים.
 *
 * mode:
 * - 'document': כפתורי "צפייה" (פותח מודאל תצוגת PDF של המסמך) ו-"הורדה"
 * - 'incident': כפתור "העתק קישור" לשמירת קישור ישיר לאסמכתא (ללא צפייה/הורדה)
 */
export const SlimDocumentRow = ({
  id,
  item,
  previewItem,
  title,
  description,
  typeLabel,
  domains = [],
  subjects = [],
  date,
  dateDisplay,
  statusLabel,
  isDone = false,
  mode = 'document',
  domainFallback = 'משא״נט',
  shareUrl,
  isHighlighted = false,
  actionExtra,
}) => {
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const targetPreviewObj = previewItem || item;
  const formattedDate = dateDisplay || (date ? new Date(date).toLocaleDateString('he-IL') : null);

  const handleDownloadClick = () => {
    triggerDocumentDownload(targetPreviewObj, domainFallback);
    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 2000);
  };

  const handleCopyLinkClick = async () => {
    if (!shareUrl) return;
    if (!(await copyLink(shareUrl))) return;
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2200);
  };

  return (
    <div
      id={id}
      className={`rounded-xl border transition-colors duration-150 ${
        isHighlighted
          ? 'bg-[#fff8e6] border-[#c9a24a] ring-1 ring-[#c9a24a]/35 shadow-xs'
          : isDone
          ? 'bg-white/80 border-slate-200'
          : 'bg-white border-slate-200/90 hover:border-[#c9a24a]/60'
      }`}
      dir="rtl"
    >
      {/* Slim Non-Clickable Row Strip */}
      <div className="px-3.5 py-2.5 flex flex-col md:flex-row md:items-center justify-between gap-2.5">
        {/* Right/Main Info */}
        <div className="min-w-0 flex-1 flex flex-col gap-0.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            {typeLabel && (
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-[#c9a24a]/15 text-[#8c6b1f] border border-[#c9a24a]/25 whitespace-nowrap">
                {typeLabel}
              </span>
            )}
            {domains.map((d) => (
              <span
                key={d.uuid || d.title}
                className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 whitespace-nowrap"
              >
                {d.title}
              </span>
            ))}
            {subjects.map((s) => (
              <span
                key={s.uuid || s.title}
                className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-sky-50 text-sky-800 whitespace-nowrap"
              >
                {s.title}
              </span>
            ))}
            {statusLabel && (
              <span
                className={`text-[10px] font-semibold px-2 py-0.5 rounded-md whitespace-nowrap ${
                  isDone ? 'bg-slate-100 text-slate-600' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                }`}
              >
                {statusLabel}
              </span>
            )}
            {formattedDate && (
              <span className="text-[11px] text-slate-400 font-mono tabular-nums whitespace-nowrap">
                <bdi dir="ltr">{formattedDate}</bdi>
              </span>
            )}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-2.5 min-w-0">
            <h3 className="font-semibold text-sm text-[#0f1c3c] font-serif truncate">
              {title}
            </h3>
            {description && (
              <p className="text-xs text-slate-500 truncate flex-1">
                {description}
              </p>
            )}
          </div>
        </div>

        {/* Explicit Action Buttons Only */}
        <div className="flex items-center gap-1.5 shrink-0">
          {actionExtra}

          {shareUrl && mode === 'document' && (
            <button
              type="button"
              onClick={handleCopyLinkClick}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer border whitespace-nowrap ${
                copiedLink
                  ? 'bg-emerald-600 text-white border-emerald-700'
                  : 'bg-slate-100 hover:bg-slate-200 text-[#0f1c3c] border-slate-200 hover:border-[#c9a24a]'
              }`}
              title="העתקת קישור ישיר לשיתוף"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-white" /> : <Link2 className="w-3.5 h-3.5 text-[#8c6b1f]" />}
              <span>{copiedLink ? 'הועתק!' : 'העתק קישור'}</span>
            </button>
          )}

          {mode === 'document' && (
            <>
              <button
                type="button"
                onClick={() => setShowPdfModal(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer border whitespace-nowrap bg-slate-100 hover:bg-slate-200 text-[#0f1c3c] border-slate-200"
              >
                <Eye className="w-3.5 h-3.5 text-[#8c6b1f]" />
                <span>צפייה</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadClick}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer border whitespace-nowrap ${
                  downloaded
                    ? 'bg-emerald-600 text-white border-emerald-700'
                    : 'bg-[#0f1c3c] hover:bg-[#1b2557] text-[#e2c27a] border-[#c9a24a]/40'
                }`}
              >
                {downloaded ? <Check className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
                <span>{downloaded ? 'הורד' : 'הורדה'}</span>
              </button>
            </>
          )}

          {mode === 'incident' && (
            <button
              type="button"
              onClick={handleCopyLinkClick}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer border whitespace-nowrap ${
                copiedLink
                  ? 'bg-emerald-600 text-white border-emerald-700'
                  : 'bg-[#EEF3FA] hover:bg-[#E2EAF6] text-[#0f1c3c] border-[#CAD5E8] hover:border-[#c9a24a]'
              }`}
            >
              {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Link2 className="w-3.5 h-3.5 text-[#8c6b1f]" />}
              <span>{copiedLink ? 'הקישור הועתק' : 'העתק קישור'}</span>
            </button>
          )}
        </div>
      </div>

      {/* PDF Preview Modal opened exclusively via 'צפייה' button */}
      {mode === 'document' && (
        <PdfPreviewModal
          isOpen={showPdfModal}
          onClose={() => setShowPdfModal(false)}
          item={targetPreviewObj}
          domainLabel={domainFallback}
        />
      )}
    </div>
  );
};
