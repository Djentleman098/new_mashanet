import { DeferredImage, useNearViewport } from '../common/DeferredImage';
import React, { useState, useEffect, useMemo } from 'react';
import { ChevronRight, ChevronLeft, ArrowLeft, Loader2, Eye } from 'lucide-react';
import { api } from '../../api/axiosClient';
import { GalleryLightboxModal } from '../modals/GalleryLightboxModal';

// Authentic fallback samples if gallery has few or no items in DB yet
const FALLBACK_SAMPLES = [
  {
    uuid: 'sample-1',
    title: 'טקס מצטייני חיל משאבי האנוש',
    description: 'הענקת תעודות הצטיינות לקצינים ונגדים מצטיינים במעמד קמש״ר',
    file_path: '/assets/aistudio/__________1__52bbe9d8.png',
    date: '2026-11-15',
  },
  {
    uuid: 'sample-2',
    title: 'כנס כשירות ומוכנות חילי',
    description: 'יום עיון מבצעי לכלל סגלי המשא״ן בזירות השונות',
    file_path: '/assets/aistudio/__________2__d2f47148.png',
    date: '2026-11-10',
  },
  {
    uuid: 'sample-3',
    title: 'הכשרת מש״קיות ת״ש בבה״ד 11',
    description: 'סיום מחזור הכשרה של מש״קיות ת״ש במערך המשא״ן',
    file_path: '/assets/aistudio/__________3__649a6bad.png',
    date: '2026-11-05',
  },
  {
    uuid: 'sample-4',
    title: 'פעילות הפוגה והווי לוחמים',
    description: 'מעטפת רווחה והפוגה לכוחות הלוחמים בגזרות הפעילות',
    file_path: '/assets/aistudio/WhatsApp_Image_2026-11-16_at_15.19.03_93405ffd.jpeg',
    date: '2026-10-28',
  },
  {
    uuid: 'sample-5',
    title: 'יום המשא״ן המבצעי',
    description: 'תרגיל פריסה מהירה ומענה לכוחות בשטח',
    file_path: '/assets/aistudio/WhatsApp_Image_2026-11-19_at_20.28.55_4dbbca73.jpeg',
    date: '2026-10-20',
  },
];

// Individual Strip Card with skeleton placeholder and smooth hover lift
function StripCard({ img, idx, onSelect }) {
  const [isLoaded, setIsLoaded] = useState(false);
  const rawPath = img.file_path || '';
  const src =
    rawPath.startsWith('/') || rawPath.startsWith('http')
      ? rawPath
      : api.file.getPreviewUrl(rawPath);

  return (
    <div
      onClick={() => onSelect(img)}
      className="relative rounded-xl overflow-hidden border border-[#c9a24a]/50 bg-slate-200/90 shadow-xs hover:shadow-xl hover:border-[#c9a24a] hover:-translate-y-1.5 transition-all duration-300 ease-out cursor-pointer group aspect-[4/3] flex items-center justify-center"
      title={img.title || 'תמונה מהגלריה'}
    >
      {/* Shimmer placeholder while loading */}
      {!isLoaded && (
        <div className="absolute inset-0 bg-gradient-to-tr from-slate-200 via-slate-100 to-slate-200 animate-pulse flex items-center justify-center">
          <Loader2 className="w-4 h-4 text-[#c9a24a]/60 animate-spin" />
        </div>
      )}

      <img
        src={src}
        alt={img.title || 'גלריית חיל המשא״ן'}
        className={`absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-all duration-300 ease-out ${
          isLoaded ? 'opacity-100' : 'opacity-0'
        }`}
        loading={idx < 5 ? 'eager' : 'lazy'}
        decoding="async"
        onLoad={() => setIsLoaded(true)}
        onError={(e) => {
          setIsLoaded(true);
          const fallback = FALLBACK_SAMPLES[idx % FALLBACK_SAMPLES.length]?.file_path;
          if (fallback && e.target.getAttribute('src') !== fallback) {
            e.target.src = fallback;
          }
        }}
      />

      {/* Hover Quick-view Icon */}
      <div className="absolute top-2 left-2 z-10 w-6 h-6 rounded-full bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
        <Eye className="w-3 h-3 text-[#e2c27a]" />
      </div>
    </div>
  );
}

export const LatestGalleryStrip = ({ onNavigate }) => {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [startIndex, setStartIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [visibleCount, setVisibleCount] = useState(5);
  const [selectedImage, setSelectedImage] = useState(null);

  // Responsive visible count: 5 on desktop, 3 on tablet, 2 on mobile
  useEffect(() => {
    const updateVisibleCount = () => {
      if (window.innerWidth >= 1024) {
        setVisibleCount(5);
      } else if (window.innerWidth >= 640) {
        setVisibleCount(3);
      } else {
        setVisibleCount(2);
      }
    };
    updateVisibleCount();
    window.addEventListener('resize', updateVisibleCount);
    return () => window.removeEventListener('resize', updateVisibleCount);
  }, []);

  const [stripRef, inView] = useNearViewport('180px', false);
  const [requested, setRequested] = useState(false);
  useEffect(() => { if (inView) setRequested(true); }, [inView]);
  // Only request metadata for the preview strip as it approaches the viewport.
  useEffect(() => {
    if (!requested) return;
    let mounted = true;
    const controller = new AbortController();
    (async () => {
      try {
        const res = await api.crud.page('gallery_images', { mode: 'strip' }, controller.signal);
        if (!mounted) return;
        const serverImgs = res.items || [];

        // Deduplicate images by uuid or file_path
        const seen = new Set();
        const unique = [];
        const sortedServerImgs = [...serverImgs].sort((a, b) => {
          const timeA = new Date(a.image_date || a.created_at || 0).getTime();
          const timeB = new Date(b.image_date || b.created_at || 0).getTime();
          return timeB - timeA;
        });

        for (const img of sortedServerImgs) {
          const key = img.uuid || img.file_path;
          if (key && !seen.has(key)) {
            seen.add(key);
            unique.push(img);
          }
        }

        if (unique.length > 0) {
          if (unique.length < 5) {
            const combined = [...unique];
            for (const fallback of FALLBACK_SAMPLES) {
              if (combined.length >= 8) break;
              if (!seen.has(fallback.uuid)) {
                combined.push(fallback);
              }
            }
            setImages(combined);
          } else {
            setImages(unique);
          }
        } else {
          setImages(FALLBACK_SAMPLES);
        }
      } catch (err) {
        if (mounted) setImages(FALLBACK_SAMPLES);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
      controller.abort();
    };
  }, [requested]);

  // Auto-advance loop every 5.5 seconds (advances by visible page count, paused on hover)
  useEffect(() => {
    if (!inView || isHovered || images.length <= visibleCount) return;

    const timer = setInterval(() => {
      setStartIndex((prev) => (prev + visibleCount) % images.length);
    }, 5500);

    return () => clearInterval(timer);
  }, [inView, isHovered, images.length, visibleCount]);

  // RTL navigation:
  // "Next" (Left Arrow) advances to next page of 5 images
  // "Prev" (Right Arrow) goes back to previous page of 5 images
  const handleNext = () => {
    if (images.length === 0) return;
    setStartIndex((prev) => (prev + visibleCount) % images.length);
  };

  const handlePrev = () => {
    if (images.length === 0) return;
    setStartIndex((prev) => (prev - visibleCount + images.length) % images.length);
  };

  // Slice circular items so exactly visibleCount items are always shown without gaps
  const currentItems = useMemo(() => {
    if (images.length === 0) return [];
    return Array.from({ length: visibleCount }, (_, i) => {
      const idx = (startIndex + i) % images.length;
      return images[idx];
    });
  }, [images, startIndex, visibleCount]);

  return (
    <section ref={stripRef}
      className="w-full max-w-[1100px] mx-auto px-4 py-2 select-none"
      dir="rtl"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Outer Card - matching .happ styling with thin gold/blue border */}
      <div className="w-full rounded-[22px] bg-[#F0F3FA] border-2 border-[#c9a24a]/35 ring-1 ring-[#1b2557]/15 p-5 sm:p-6 shadow-[0_12px_32px_-16px_rgba(27,37,87,0.18)]">
        {/* Header with Title and Navigation Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-[#d6dbea]">
          <div>
            <span className="text-[12.5px] font-extrabold tracking-[0.12em] text-[#b8902f] block">
             גלריה
            </span>
            <h3 className="text-[20px] sm:text-[22px] font-black text-[#1b2557] font-serif leading-tight">
              תמונות אחרונות שהועלו
            </h3>
          </div>

          {/* Action Controls: Arrows and Full Gallery Link */}
          <div className="flex items-center gap-2.5 self-end sm:self-auto">
            {/* Arrow Right: Previous 5 in RTL */}
            <button
              type="button"
              onClick={handlePrev}
              disabled={images.length <= visibleCount}
              className="w-8 h-8 rounded-full bg-white hover:bg-slate-50 text-[#1b2557] border border-[#d6dbea] shadow-xs flex items-center justify-center cursor-pointer hover:border-[#c9a24a] transition-all disabled:opacity-40 disabled:cursor-not-allowed"
              title="ל-5 התמונות הקודמות (ימינה)"
              aria-label="הקודם"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            {/* Arrow Left: Next 5 in RTL */}
            <button
              type="button"
              onClick={handleNext}
              disabled={images.length <= visibleCount}
              className="w-8 h-8 rounded-full bg-white hover:bg-slate-50 text-[#1b2557] border border-[#d6dbea] shadow-xs flex items-center justify-center cursor-pointer hover:border-[#c9a24a] transition-all disabled:opacity-40 disabled:cursor-not-allowed"
              title="ל-5 התמונות הבאות (שמאלה)"
              aria-label="הבא"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {/* Direct Button to Full Gallery */}
            <button
              type="button"
              onClick={() => onNavigate?.('gallery')}
              className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#24356f] to-[#1b2557] text-[#e2c27a] hover:text-white border border-[#c9a24a]/40 text-xs font-bold flex items-center gap-1.5 shadow-xs hover:border-[#c9a24a] transition-all cursor-pointer"
              title="פתיחת גלריית חיל המשא״ן המלאה"
            >
              <span>לכל הגלריה</span>
              <ArrowLeft className="w-3.5 h-3.5 text-[#c9a24a]" />
            </button>
          </div>
        </div>

        {/* The 5-Card Horizontal Strip */}
        {loading ? (
          <div className="py-10 flex flex-col items-center justify-center gap-2 text-[#1b2557]">
            <Loader2 className="w-5 h-5 animate-spin text-[#c9a24a]" />
            <span className="text-xs font-bold">טוען תמונות אחרונות...</span>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 transition-opacity duration-300">
            {currentItems.map((img, idx) => (
              <StripCard
                key={img.uuid || img.file_path || idx}
                img={img}
                idx={idx}
                onSelect={setSelectedImage}
              />
            ))}
          </div>
        )}

        {/* Pagination Dots (Grouped by visibleCount pages) */}
        {images.length > visibleCount && (
          <div className="flex items-center justify-center gap-1.5 mt-3 pt-2">
            {Array.from({ length: Math.ceil(images.length / visibleCount) }).map((_, pageIdx) => {
              const currentPage = Math.floor(startIndex / visibleCount);
              return (
                <button
                  key={pageIdx}
                  type="button"
                  onClick={() => setStartIndex((pageIdx * visibleCount) % images.length)}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    pageIdx === currentPage
                      ? 'w-5 bg-[#c9a24a]'
                      : 'w-1.5 bg-slate-300 hover:bg-slate-400'
                  }`}
                  title={`מעבר לעמוד ${pageIdx + 1}`}
                  aria-label={`עמוד ${pageIdx + 1}`}
                />
              );
            })}
          </div>
        )}
      </div>

      {/* Identical Gallery Lightbox Modal */}
      <GalleryLightboxModal
        image={selectedImage}
        onClose={() => setSelectedImage(null)}
        subjectTitle="גלריה"
      />
    </section>
  );
};
