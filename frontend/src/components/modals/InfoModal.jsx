import React from 'react';
import { createPortal } from 'react-dom';
import { X, ArrowLeft, ExternalLink } from 'lucide-react';

export const InfoModal = ({
  isOpen,
  onClose,
  title,
  text,
  tag,
  targetView,
  onJumpToView,
  linkUrl,
}) => {
  if (!isOpen) return null;

  const handleJump = () => {
    onClose();
    if (targetView && onJumpToView) {
      onJumpToView(targetView);
    }
  };

  const modalContent = (
    <div className="fixed inset-0 bg-[#08223A]/60 backdrop-blur-xs flex items-center justify-center p-4 z-[99995] animate-in fade-in duration-200" dir="rtl">
      <div className="bg-white w-full max-w-md rounded-2xl p-6 shadow-2xl border border-slate-200 relative text-right">
        <button
          onClick={onClose}
          className="absolute top-5 left-5 text-slate-400 hover:text-slate-700 p-1 rounded-full hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {tag && (
          <span className="inline-block text-xs font-bold px-2.5 py-0.5 rounded-full bg-sky-100 text-[#125488] mb-3">
            {tag}
          </span>
        )}

        <h3 className="text-lg font-bold text-[#08223A] mb-3">
          {title}
        </h3>

        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-4 whitespace-pre-line">
          {text}
        </p>

        {linkUrl && (
          <div className="mb-5 p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-mono text-slate-600 truncate" dir="ltr">
            {linkUrl}
          </div>
        )}

        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-full border border-slate-300 hover:border-[#c9a24a] text-xs font-semibold text-slate-700 hover:bg-[#fbfaf6] transition-all cursor-pointer shadow-2xs"
          >
            סגירה
          </button>

          {linkUrl ? (
            <a
              href={linkUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#0f1c3c] hover:bg-[#1b2557] text-[#e2c27a] border border-[#c9a24a]/50 text-xs font-bold transition-all shadow-xs"
            >
              <span>מעבר למערכת</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          ) : (
            targetView &&
            onJumpToView && (
              <button
                onClick={handleJump}
                className="flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#0f1c3c] hover:bg-[#1b2557] text-[#e2c27a] border border-[#c9a24a]/50 text-xs font-bold transition-all shadow-xs cursor-pointer"
              >
                <span>מעבר למסך המלא</span>
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
            )
          )}
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined'
    ? createPortal(modalContent, document.body)
    : modalContent;
};
