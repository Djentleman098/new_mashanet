import React, { useState, useEffect, useMemo } from 'react';
import { ChevronRight, ChevronLeft, ArrowLeft, Loader2, Eye } from 'lucide-react';
import { api } from '../../api/axiosClient';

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

  // Fetch latest uploaded images from screen_gallery
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await api.loader.loadScreen('screen_gallery');
        if (!mounted) return;
        const serverImgs = res.data?.images || res.data?.items || [];

        // Deduplicate images by uuid or file_path
        const seen = new Set();
        const unique = [];
        for (const img of serverImgs) {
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
    };
  }, []);

  // Auto-advance loop every 4.5 seconds (paused on hover)
  useEffect(() => {
    if (isHovered || images.length <= visibleCount) return;

    const timer = setInterval(() => {
      setStartIndex((prev) => (prev + 1) % images.length);
    }, 4500);

    return () => clearInterval(timer);
  }, [isHovered, images.length, visibleCount]);

  // RTL navigation:
  // "Next" (Left Arrow) advances to later images
  // "Prev" (Right Arrow) goes back to earlier images
  const handleNext = () => {
    if (images.length === 0) return;
    setStartIndex((prev) => (prev + 1) % images.length);
  };

  const handlePrev = () => {
    if (images.length === 0) return;
    setStartIndex((prev) => (prev - 1 + images.length) % images.length);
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
    <section
      className="w-full max-w-[1100px] mx-auto px-4 py-2 select-none"
      dir="rtl"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Outer Card - matching .happ styling: #F0F3FA, rounded 22px */}
      <div className="w-full rounded-[22px] bg-[#F0F3FA] border border-[#e3e7f1] p-5 sm:p-6 shadow-[0_10px_30px_-16px_rgba(27,37,87,0.12)]">
        {/* Header with Title and Navigation Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-[#d6dbea]">
          <div>
            <span className="text-[12.5px] font-extrabold tracking-[0.12em] text-[#b8902f] block">
              גלריית הווי
            </span>
            <h3 className="text-[20px] sm:text-[22px] font-black text-[#1b2557] font-serif leading-tight">
              תמונות אחרונות שהועלו
            </h3>
          </div>

          {/* Action Controls: Arrows and Full Gallery Link */}
          <div className="flex items-center gap-2.5 self-end sm:self-auto">
            {/* Arrow Right: Previous in RTL */}
            <button
              type="button"
              onClick={handlePrev}
              disabled={images.length <= visibleCount}
              className="w-8 h-8 rounded-full bg-white hover:bg-slate-50 text-[#1b2557] border border-[#d6dbea] shadow-xs flex items-center justify-center cursor-pointer hover:border-[#c9a24a] transition-all disabled:opacity-40 disabled:cursor-not-allowed"
              title="לתמונה הקודמת (ימינה)"
              aria-label="הקודם"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            {/* Arrow Left: Next in RTL */}
            <button
              type="button"
              onClick={handleNext}
              disabled={images.length <= visibleCount}
              className="w-8 h-8 rounded-full bg-white hover:bg-slate-50 text-[#1b2557] border border-[#d6dbea] shadow-xs flex items-center justify-center cursor-pointer hover:border-[#c9a24a] transition-all disabled:opacity-40 disabled:cursor-not-allowed"
              title="לתמונה הבאה (שמאלה)"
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
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 transition-all duration-300">
            {currentItems.map((img, idx) => {
              const rawPath = img.file_path || '';
              const src =
                rawPath.startsWith('/') || rawPath.startsWith('http')
                  ? rawPath
                  : api.file.getPreviewUrl(rawPath);

              return (
                <div
                  key={`${img.uuid || idx}-${startIndex}`}
                  onClick={() => setSelectedImage(img)}
                  className="relative rounded-xl overflow-hidden border border-[#c9a24a]/30 bg-slate-900 shadow-xs hover:shadow-md hover:border-[#c9a24a] transition-all duration-200 cursor-pointer group aspect-[4/3] flex flex-col justify-end"
                  title={img.title || 'תמונה מהגלריה'}
                >
                  {/* Image */}
                  <img
                    src={src}
                    alt={img.title || 'גלריית חיל המשא״ן'}
                    className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 ease-out"
                    loading="lazy"
                    onError={(e) => {
                      if (e.target.src !== FALLBACK_SAMPLES[idx % FALLBACK_SAMPLES.length].file_path) {
                        e.target.src = FALLBACK_SAMPLES[idx % FALLBACK_SAMPLES.length].file_path;
                      }
                    }}
                  />

                  {/* Subtle dark gradient overlay at bottom for legible caption */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none" />

                  {/* Caption / Title */}
                  <div className="relative z-10 p-2 text-right">
                    <h4 className="text-[11.5px] font-bold text-white line-clamp-1 group-hover:text-[#fde68a] transition-colors">
                      {img.title || 'אירוע חילי'}
                    </h4>
                  </div>

                  {/* Hover Quick-view Icon */}
                  <div className="absolute top-2 left-2 z-10 w-6 h-6 rounded-full bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Eye className="w-3 h-3 text-[#e2c27a]" />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination Dots */}
        {images.length > visibleCount && (
          <div className="flex items-center justify-center gap-1.5 mt-3 pt-2">
            {images.map((_, dotIdx) => (
              <button
                key={dotIdx}
                type="button"
                onClick={() => setStartIndex(dotIdx)}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  dotIdx === startIndex % images.length
                    ? 'w-5 bg-[#c9a24a]'
                    : 'w-1.5 bg-slate-300 hover:bg-slate-400'
                }`}
                title={`מעבר לתמונה ${dotIdx + 1}`}
                aria-label={`שקופית ${dotIdx + 1}`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Quick Image Preview Lightbox Modal */}
      {selectedImage && (
        <div
          className="fixed inset-0 z-[99999] bg-black/85 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setSelectedImage(null)}
        >
          <div
            className="relative max-w-3xl w-full bg-[#0F1C3C] border border-[#c9a24a]/50 rounded-2xl overflow-hidden shadow-2xl p-4 text-right"
            onClick={(e) => e.stopPropagation()}
            dir="rtl"
          >
            <button
              type="button"
              onClick={() => setSelectedImage(null)}
              className="absolute top-4 left-4 w-9 h-9 rounded-full bg-black/50 hover:bg-black/80 text-white border border-white/20 flex items-center justify-center cursor-pointer transition-colors z-20"
            >
              ✕
            </button>

            <div className="w-full max-h-[70vh] flex items-center justify-center overflow-hidden rounded-xl bg-black/50 mb-3">
              <img
                src={
                  selectedImage.file_path?.startsWith('/') || selectedImage.file_path?.startsWith('http')
                    ? selectedImage.file_path
                    : api.file.getPreviewUrl(selectedImage.file_path)
                }
                alt={selectedImage.title || 'תמונה'}
                className="max-h-[68vh] w-auto object-contain rounded-lg"
              />
            </div>

            <div className="flex items-center justify-between gap-4 px-2">
              <div>
                <h3 className="text-lg font-bold text-[#e2c27a] font-serif">
                  {selectedImage.title || 'תמונה מגלריית חיל המשא״ן'}
                </h3>
                {selectedImage.description && (
                  <p className="text-xs text-slate-300 mt-1">{selectedImage.description}</p>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedImage(null);
                  onNavigate?.('gallery');
                }}
                className="px-4 py-2 rounded-xl bg-[#c9a24a] hover:bg-[#b8902f] text-[#0F1C3C] font-bold text-xs flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
              >
                <span>לכל הגלריה</span>
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
