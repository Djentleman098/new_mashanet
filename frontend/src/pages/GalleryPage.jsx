import React, { useState, useEffect, useMemo } from 'react';
import { Images, Loader2, Search, X, Tag, Download, Calendar } from 'lucide-react';
import { PageHeroHeader } from '../components/common/PageHeroHeader';
import { api } from '../api/axiosClient';

export const GalleryPage = () => {
  const [images, setImages] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSubject, setSelectedSubject] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [activeModalImage, setActiveModalImage] = useState(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await api.loader.loadScreen('screen_gallery');
        if (mounted) {
          setImages(res.data?.images || res.data?.items || []);
          setSubjects(res.data?.subjects || res.lookups?.gallery_subjects || []);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const subjectsMap = useMemo(() => {
    const m = {};
    subjects.forEach((s) => {
      m[s.uuid] = s.title;
    });
    return m;
  }, [subjects]);

  const filteredImages = useMemo(() => {
    return images.filter((img) => {
      if (selectedSubject !== 'all' && img.gallery_subject_uuid !== selectedSubject) {
        return false;
      }
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const hit =
          img.title?.toLowerCase().includes(q) ||
          img.description?.toLowerCase().includes(q) ||
          subjectsMap[img.gallery_subject_uuid]?.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [images, selectedSubject, searchTerm, subjectsMap]);

  const galleryVisual = (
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
    <div className="gallery-page-container w-full pb-12" dir="rtl">
      <PageHeroHeader
        title='גלריית חיל המשא"ן'
        subtitle="רגעים מרגשים, טקסים, אירועי הוקרה וימי שטח של אנשי מערך משאבי האנוש"
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder="חיפוש תמונות לפי אירוע, כותרת או תיאור..."
        visual={galleryVisual}
      />

      <div className="max-w-[1340px] mx-auto px-4 sm:px-6 space-y-6">
        {/* Subjects Filter Bar */}
        <div className="bg-white border border-slate-200 rounded-2xl p-3 sm:p-4 shadow-2xs flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 overflow-x-auto py-1">
            <span className="text-xs font-semibold text-[#0f1c3c] flex items-center gap-1.5 pe-2 border-e border-slate-200 shrink-0">
              <Tag className="w-3.5 h-3.5 text-[#c9a24a]" />
              <span>נושא תמונות:</span>
            </span>

            <button
              type="button"
              onClick={() => setSelectedSubject('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                selectedSubject === 'all'
                  ? 'bg-[#0f1c3c] text-[#e2c27a] border border-[#c9a24a] shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
              }`}
            >
              כלל התמונות (<bdi dir="ltr">{images.length}</bdi>)
            </button>

            {subjects.map((sub) => {
              const count = images.filter((i) => i.gallery_subject_uuid === sub.uuid).length;
              return (
                <button
                  key={sub.uuid}
                  type="button"
                  onClick={() => setSelectedSubject(sub.uuid)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                    selectedSubject === sub.uuid
                      ? 'bg-[#0f1c3c] text-[#e2c27a] border border-[#c9a24a] shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
                  }`}
                >
                  {sub.title} (<bdi dir="ltr">{count}</bdi>)
                </button>
              );
            })}
          </div>

          <span className="text-xs text-slate-400 font-mono tabular-nums shrink-0">
            מוצגות <bdi dir="ltr">{filteredImages.length}</bdi> תמונות
          </span>
        </div>

        {/* Gallery Grid */}
        {loading ? (
          <div className="bg-white border border-slate-200 rounded-xl p-16 flex flex-col items-center justify-center gap-2 text-slate-400 text-xs">
            <Loader2 className="w-6 h-6 animate-spin text-[#c9a24a]" />
            <span>טוען תמונות גלריה...</span>
          </div>
        ) : filteredImages.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
            {filteredImages.map((img) => {
              const subTitle = subjectsMap[img.gallery_subject_uuid] || 'אירוע';
              return (
                <div
                  key={img.uuid}
                  onClick={() => setActiveModalImage(img)}
                  className="group relative bg-white border border-slate-200/90 rounded-xl overflow-hidden shadow-2xs hover:shadow-sm hover:border-[#c9a24a] transition-colors duration-150 cursor-pointer flex flex-col"
                >
                  {/* Photo Container */}
                  <div className="w-full aspect-[4/3] bg-slate-100 overflow-hidden relative">
                    <img
                      src={api.file.getPreviewUrl(img.file_path)}
                      alt={img.title || 'תמונת גלריה'}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                    <span className="absolute top-2.5 end-2.5 px-2.5 py-0.5 rounded-md text-[10.5px] font-semibold bg-[#0f1c3c]/85 text-[#e2c27a] border border-white/20">
                      {subTitle}
                    </span>
                  </div>

                  {/* Caption Info */}
                  <div className="p-3.5 flex flex-col justify-between flex-1 gap-1.5">
                    <h3 className="font-semibold text-xs sm:text-sm text-[#0f1c3c] font-serif line-clamp-1 group-hover:text-[#8c6b1f] transition-colors">
                      {img.title || ''}
                    </h3>
                    {img.description && (
                      <p className="text-[11.5px] text-slate-500 line-clamp-2 leading-relaxed">
                        {img.description}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-2xl p-16 text-center text-xs text-slate-400 space-y-2">
            <Images className="w-8 h-8 mx-auto opacity-30 text-[#0f1c3c]" />
            <p>לא נמצאו תמונות התואמות את הסינון שנבחר.</p>
          </div>
        )}
      </div>

      {/* Lightbox Modal */}
      {activeModalImage && (
        <div
          className="fixed inset-0 bg-[#0F1C3C]/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 z-[99995] animate-in fade-in duration-200"
          dir="rtl"
          onClick={() => setActiveModalImage(null)}
        >
          <div
            className="bg-white rounded-3xl overflow-hidden shadow-2xl border border-[#c9a24a] max-w-4xl w-full flex flex-col relative"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="bg-[#0f1c3c] text-white p-4 flex items-center justify-between border-b border-[#c9a24a]/40">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#e2c27a] text-[#0f1c3c]">
                  {subjectsMap[activeModalImage.gallery_subject_uuid] || 'גלריה'}
                </span>
                <h3 className="font-bold text-sm sm:text-base font-serif text-[#e2c27a]">
                  {activeModalImage.title || ''}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveModalImage(null)}
                className="text-slate-300 hover:text-white p-1 rounded-full hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Large Image Stage */}
            <div className="w-full max-h-[65vh] bg-slate-950 flex items-center justify-center overflow-hidden">
              <img
                src={api.file.getPreviewUrl(activeModalImage.file_path)}
                alt={activeModalImage.title || 'תמונה'}
                className="max-w-full max-h-[65vh] object-contain"
              />
            </div>

            {/* Footer with Description & Download */}
            <div className="p-4 sm:p-5 bg-[#fbfaf6] flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-200">
              <div className="flex-1">
                {activeModalImage.description ? (
                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed font-serif">
                    {activeModalImage.description}
                  </p>
                ) : (
                  <p className="text-xs text-slate-400">ללא תיאור נוסף.</p>
                )}
              </div>

              <a
                href={api.file.getDownloadUrl(activeModalImage.file_path)}
                target="_blank"
                rel="noreferrer"
                download
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0f1c3c] hover:bg-[#1b2557] text-[#e2c27a] border border-[#c9a24a]/50 rounded-lg text-xs font-semibold transition-colors duration-150 shadow-2xs cursor-pointer shrink-0 self-end sm:self-center"
              >
                <Download className="w-3.5 h-3.5" />
                <span>הורדת תמונה</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
