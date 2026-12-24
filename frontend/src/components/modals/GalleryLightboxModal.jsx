import React, { useEffect, useState } from 'react';
import { X, Download, Calendar, Loader2 } from 'lucide-react';
import { api } from '../../api/axiosClient';

export const GalleryLightboxModal = ({
  image,
  onClose,
  subjectTitle,
}) => {
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    setIsLoaded(false);
  }, [image]);
  useEffect(() => {
    if (!image) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [image, onClose]);

  if (!image) return null;

  const rawPath = image.file_path || '';
  const isDirect = rawPath.startsWith('/') || rawPath.startsWith('http') || rawPath.startsWith('blob:');
  const previewSrc = isDirect ? rawPath : api.file.getPreviewUrl(rawPath);
  const downloadHref = isDirect ? rawPath : api.file.getDownloadUrl(rawPath);
  const displaySubject = subjectTitle || image.subject_title || image.subjectTitle || 'גלריה';
  const displayDate = image.image_date || image.date || image.created_at;

  return (
    <div
      className="fixed inset-0 bg-[#0F1C3C]/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 z-[99995] animate-in fade-in duration-200"
      dir="rtl"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl overflow-hidden shadow-2xl border border-[#c9a24a] max-w-4xl w-full flex flex-col relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#0f1c3c] text-white p-4 flex items-center justify-between border-b border-[#c9a24a]/40">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#e2c27a] text-[#0f1c3c] shrink-0">
              {displaySubject}
            </span>
            <h3 className="font-bold text-sm sm:text-base font-serif text-[#e2c27a] truncate">
              {image.title || 'תמונה מגלריית חיל המשא״ן'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-300 hover:text-white p-1 rounded-full hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            title="סגירה (ESC)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Large Image Stage - fixed minimum height and loading spinner */}
        <div className="w-full h-[55vh] min-h-[380px] sm:min-h-[460px] bg-slate-950 flex items-center justify-center overflow-hidden select-none relative">
          {!isLoaded && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 text-[#e2c27a]">
              <Loader2 className="w-8 h-8 animate-spin" />
              <span className="text-xs font-semibold text-slate-400">טוען תמונה באיכות מלאה...</span>
            </div>
          )}
          <img
            decoding="async"
            src={previewSrc}
            alt={image.title || 'תמונת גלריה'}
            onLoad={() => setIsLoaded(true)}
            className={`max-w-full max-h-[55vh] object-contain transition-opacity duration-300 ${
              isLoaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </div>

        {/* Footer with Description, Date & Download */}
        <div className="p-4 sm:p-5 bg-[#fbfaf6] flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-200">
          <div className="flex-1 min-w-0">
            {image.description ? (
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed font-serif">
                {image.description}
              </p>
            ) : (
              <p className="text-xs text-slate-400">ללא תיאור נוסף.</p>
            )}
            {displayDate && (
              <div className="flex items-center gap-1.5 text-[11px] text-slate-400 font-mono mt-1">
                <Calendar className="w-3.5 h-3.5 text-[#c9a24a]" />
                <bdi dir="ltr">{new Date(displayDate).toLocaleDateString('he-IL')}</bdi>
              </div>
            )}
          </div>

          <a
            href={downloadHref}
            target="_blank"
            rel="noreferrer"
            download={image.title || 'תמונת_גלריה'}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0f1c3c] hover:bg-[#1b2557] text-[#e2c27a] border border-[#c9a24a]/50 rounded-lg text-xs font-semibold transition-colors duration-150 shadow-2xs cursor-pointer shrink-0 self-end sm:self-center"
          >
            <Download className="w-3.5 h-3.5" />
            <span>הורדת תמונה</span>
          </a>
        </div>
      </div>
    </div>
  );
};
