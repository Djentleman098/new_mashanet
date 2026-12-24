import { DeferredImage } from '../components/common/DeferredImage';
import { useTablePage } from '../api/useTablePage';
import { PageControls } from '../components/common/PageControls';
import React, { useState, useMemo } from 'react';
import { Images, Loader2, Search, X, Tag, Download, Calendar } from 'lucide-react';
import { PageHeroHeader } from '../components/common/PageHeroHeader';
import { GalleryLightboxModal } from '../components/modals/GalleryLightboxModal';
import { api } from '../api/axiosClient';

// Individual Gallery Card with skeleton loading and upward hover lift
function GalleryCard({ img, subTitle, onSelect }) {
  const [loaded, setLoaded] = useState(false);
  const src = api.file.getPreviewUrl(img.file_path);

  return (
    <div
      onClick={() => onSelect(img)}
      className="group relative bg-white border border-slate-200/90 rounded-xl overflow-hidden shadow-xs hover:shadow-xl hover:border-[#c9a24a] hover:-translate-y-1.5 transition-all duration-300 ease-out cursor-pointer flex flex-col"
    >
      {/* Photo Container with skeleton placeholder */}
      <div className="w-full aspect-[4/3] bg-slate-100 overflow-hidden relative">
        {!loaded && (
          <div className="absolute inset-0 bg-gradient-to-tr from-slate-200 via-slate-100 to-slate-200 animate-pulse flex items-center justify-center">
            <Loader2 className="w-4 h-4 text-[#c9a24a]/50 animate-spin" />
          </div>
        )}
        <img
          src={src}
          alt={img.title || 'תמונת גלריה'}
          className={`w-full h-full object-cover group-hover:scale-105 transition-all duration-300 ease-out ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
          loading="lazy"
          decoding="async"
          onLoad={() => setLoaded(true)}
        />
      </div>

      {/* Caption Info */}
      <div className="p-3 flex flex-col justify-between flex-1 gap-1">
        <h3 className="font-semibold text-xs sm:text-sm text-[#0f1c3c] font-serif line-clamp-1 group-hover:text-[#8c6b1f] transition-colors">
          {img.title || ''}
        </h3>
        {img.description && (
          <p className="text-[11.5px] text-slate-500 line-clamp-1 leading-relaxed">
            {img.description}
          </p>
        )}
      </div>
    </div>
  );
}

export const GalleryPage = () => {
  const [selectedSubject, setSelectedSubject] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [activeModalImage, setActiveModalImage] = useState(null);

  const data = useTablePage('gallery_images', searchTerm, 'gallery', selectedSubject);
  const { items: filteredImages, loading } = data;
  const subjects = data.lookups.gallery_subjects || [];

  const subjectsMap = useMemo(() => {
    const m = {};
    subjects.forEach((s) => {
      m[s.uuid] = s.title;
    });
    return m;
  }, [subjects]);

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
              כלל התמונות (<bdi dir="ltr">{data.all_count ?? 0}</bdi>)
            </button>

            {subjects.map((sub) => {
              const count = sub.count;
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

        <PageControls data={data} />
        {/* Gallery Grid */}
        {data.failure ? null : loading ? (
          <div className="bg-white border border-slate-200 rounded-xl p-16 flex flex-col items-center justify-center gap-2 text-slate-400 text-xs">
            <Loader2 className="w-6 h-6 animate-spin text-[#c9a24a]" />
            <span>טוען תמונות גלריה...</span>
          </div>
        ) : filteredImages.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
            {filteredImages.map((img) => (
              <GalleryCard
                key={img.uuid}
                img={img}
                subTitle={subjectsMap[img.gallery_subject_uuid] || 'אירוע'}
                onSelect={setActiveModalImage}
              />
            ))}
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-2xl p-16 text-center text-xs text-slate-400 space-y-2">
            <Images className="w-8 h-8 mx-auto opacity-30 text-[#0f1c3c]" />
            <p>לא נמצאו תמונות התואמות את הסינון שנבחר.</p>
          </div>
        )}
      </div>

      {/* Lightbox Modal */}
      <GalleryLightboxModal
        image={activeModalImage}
        onClose={() => setActiveModalImage(null)}
        subjectTitle={activeModalImage ? subjectsMap[activeModalImage.gallery_subject_uuid] : ''}
      />
    </div>
  );
};
