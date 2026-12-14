import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Search, Monitor, Loader2 } from 'lucide-react';
import { api } from '../api/axiosClient';
import { InfoModal } from './modals/InfoModal';

export const HeroBanner = ({ onSelectSearchResult }) => {
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isOpenDropdown, setIsOpenDropdown] = useState(false);
  const [platformModal, setPlatformModal] = useState(null);
  const [platforms, setPlatforms] = useState([]);
  const [loadingPlatforms, setLoadingPlatforms] = useState(true);
  const [galleryImages, setGalleryImages] = useState([]);
  const [loadingGallery, setLoadingGallery] = useState(true);
  const searchInputRef = useRef(null);
  const wrapperRef = useRef(null);

  // טעינת לינקים לפלטפורמות ותמונות אחרונות לגלריה מהשרת
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await api.loader.loadScreen('screen_home');
        if (!mounted) return;
        const getOrder = (item) => {
          const val = item.order_ !== undefined && item.order_ !== null ? item.order_ : item.order;
          const num = Number(val);
          return Number.isFinite(num) ? num : 999;
        };
        const sortedLinks = [...(res.data?.links || [])]
          .filter((l) => l.active !== false)
          .sort((a, b) => getOrder(a) - getOrder(b));
        setPlatforms(sortedLinks);
      } catch (e) {
        console.error('Failed loading HeroBanner data', e);
      } finally {
        if (mounted) setLoadingPlatforms(false);
      }

      try {
        const galRes = await api.loader.loadScreen('screen_gallery');
        if (!mounted) return;
        const imgs = galRes.data?.images || galRes.data?.items || [];
        setGalleryImages(imgs);
      } catch (e) {
        console.error('Failed loading gallery images for HeroBanner', e);
      } finally {
        if (mounted) setLoadingGallery(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // חיפוש דינמי רוחבי בכל הטבלאות (Lookups + מידע תפעולי מקושר)
  useEffect(() => {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    let isCurrent = true;
    setIsSearching(true);
    const debounceTimer = setTimeout(async () => {
      try {
        const results = await api.search.query(query);
        if (isCurrent) {
          setSearchResults(results);
          setIsOpenDropdown(true);
        }
      } finally {
        if (isCurrent) setIsSearching(false);
      }
    }, 150);

    return () => {
      isCurrent = false;
      clearTimeout(debounceTimer);
    };
  }, [query]);

  // סגירת ה-dropdown בלחיצה מחוץ לרכיב או במקש Escape
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setIsOpenDropdown(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsOpenDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleSelect = (view, title) => {
    setIsOpenDropdown(false);
    onSelectSearchResult?.(view, title);
  };

  // Deduplicate gallery images so every image appears once only across the screen (Item 3)
  const uniqueGalleryImages = useMemo(() => {
    const seen = new Set();
    const result = [];
    for (const img of galleryImages) {
      const key = img.uuid || img.file_path;
      if (key && !seen.has(key)) {
        seen.add(key);
        result.push(img);
      }
    }
    return result;
  }, [galleryImages]);

  // Distribute unique images across right and left tickers without duplicating any image (Item 3)
  const { rightTickerImages, leftTickerImages } = useMemo(() => {
    if (uniqueGalleryImages.length === 0) {
      return { rightTickerImages: [], leftTickerImages: [] };
    }
    if (uniqueGalleryImages.length === 1) {
      return { rightTickerImages: uniqueGalleryImages, leftTickerImages: [] };
    }
    const right = [];
    const left = [];
    uniqueGalleryImages.forEach((img, idx) => {
      if (idx % 2 === 0) {
        right.push(img);
      } else {
        left.push(img);
      }
    });
    return { rightTickerImages: right, leftTickerImages: left };
  }, [uniqueGalleryImages]);

  return (
    <>
      <section className="relative w-full min-h-[calc(100vh-68px)] flex flex-col justify-between overflow-x-hidden bg-gradient-to-b from-[#0F1C3C] via-[#152349] to-[#0F1C3C] border-b border-[#c9a24a]/25 pt-8 pb-6 md:pt-10 md:pb-8 select-none">
        {/* Background Seal Watermark Wrapper */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="hrc-wm" aria-hidden="true">
            <img
              src="/img/hr-corps-outline.png"
              alt=""
              className="opacity-15 pointer-events-none"
            />
          </div>
        </div>

        {/* Right Side Ticker - Full Height from bottom of Navbar to bottom of HeroBanner */}
        <div
          onClick={() => onSelectSearchResult?.('gallery')}
          className="absolute top-0 bottom-0 end-0 z-20 hidden xl:flex flex-col items-center w-40 2xl:w-48 overflow-hidden bg-[#070f24]/90 border-s border-[#c9a24a]/35 cursor-pointer group shadow-2xl ticker-container select-none"
          title="מעבר לגלריית חיל המשא״ן (לחצו לפתיחה)"
        >
          <div className="absolute top-0 inset-x-0 z-30 py-2.5 bg-[#0F1C3C]/95 text-xs font-bold text-[#e2c27a] text-center border-b border-[#c9a24a]/40 shadow-sm">
            גלריית חיל המשא״ן ↓
          </div>
          <div className="pointer-events-none absolute inset-x-0 top-9 h-12 bg-gradient-to-b from-[#070f24] to-transparent z-25" />

          {loadingGallery ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-2 text-[#e2c27a] text-xs py-16">
              <Loader2 className="w-5 h-5 animate-spin text-[#c9a24a]" />
              <span className="text-[11px] font-semibold text-slate-300">טוען תמונות...</span>
            </div>
          ) : rightTickerImages.length > 0 ? (
            <div className="flex flex-col gap-3 pt-12 pb-12 animate-ticker-down">
              {rightTickerImages.map((img, idx) => (
                <div
                  key={`ticker-r-${img.uuid || idx}`}
                  className="w-34 2xl:w-40 h-24 2xl:h-28 rounded-xl overflow-hidden border border-white/20 bg-slate-900 shrink-0 shadow-md group-hover:border-[#c9a24a]/60 transition-colors"
                >
                  <img
                    src={
                      img.file_path?.startsWith('/') || img.file_path?.startsWith('http')
                        ? img.file_path
                        : api.file.getPreviewUrl(img.file_path)
                    }
                    alt={img.title || 'גלריה'}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-4 text-[11px] text-white/40">
              אין תמונות בגלריה
            </div>
          )}

          <div className="pointer-events-none absolute inset-x-0 bottom-9 h-12 bg-gradient-to-t from-[#070f24] to-transparent z-25" />
          <div className="absolute bottom-0 inset-x-0 z-30 py-2 bg-[#0F1C3C]/95 text-[11px] font-bold text-[#e2c27a] text-center border-t border-[#c9a24a]/40 group-hover:bg-[#1b2557] transition-colors">
            פתיחת הגלריה המלאה ←
          </div>
        </div>

        {/* Left Side Ticker - Full Height from bottom of Navbar to bottom of HeroBanner */}
        <div
          onClick={() => onSelectSearchResult?.('gallery')}
          className="absolute top-0 bottom-0 start-0 z-20 hidden xl:flex flex-col items-center w-40 2xl:w-48 overflow-hidden bg-[#070f24]/90 border-e border-[#c9a24a]/35 cursor-pointer group shadow-2xl ticker-container select-none"
          title="מעבר לגלריית חיל המשא״ן (לחצו לפתיחה)"
        >
          <div className="absolute top-0 inset-x-0 z-30 py-2.5 bg-[#0F1C3C]/95 text-xs font-bold text-[#e2c27a] text-center border-b border-[#c9a24a]/40 shadow-sm">
            גלריית חיל המשא״ן ↑
          </div>
          <div className="pointer-events-none absolute inset-x-0 top-9 h-12 bg-gradient-to-b from-[#070f24] to-transparent z-25" />

          {loadingGallery ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-2 text-[#e2c27a] text-xs py-16">
              <Loader2 className="w-5 h-5 animate-spin text-[#c9a24a]" />
              <span className="text-[11px] font-semibold text-slate-300">טוען תמונות...</span>
            </div>
          ) : leftTickerImages.length > 0 ? (
            <div className="flex flex-col gap-3 pt-12 pb-12 animate-ticker-up">
              {leftTickerImages.map((img, idx) => (
                <div
                  key={`ticker-l-${img.uuid || idx}`}
                  className="w-34 2xl:w-40 h-24 2xl:h-28 rounded-xl overflow-hidden border border-white/20 bg-slate-900 shrink-0 shadow-md group-hover:border-[#c9a24a]/60 transition-colors"
                >
                  <img
                    src={
                      img.file_path?.startsWith('/') || img.file_path?.startsWith('http')
                        ? img.file_path
                        : api.file.getPreviewUrl(img.file_path)
                    }
                    alt={img.title || 'גלריה'}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-4 text-[11px] text-white/40">
              אין תמונות בגלריה
            </div>
          )}

          <div className="pointer-events-none absolute inset-x-0 bottom-9 h-12 bg-gradient-to-t from-[#070f24] to-transparent z-25" />
          <div className="absolute bottom-0 inset-x-0 z-30 py-2 bg-[#0F1C3C]/95 text-[11px] font-bold text-[#e2c27a] text-center border-t border-[#c9a24a]/40 group-hover:bg-[#1b2557] transition-colors">
            פתיחת הגלריה המלאה ←
          </div>
        </div>

        {/* Central Stage Container */}
        <div className="max-w-[1560px] w-full mx-auto px-4 xl:px-44 2xl:px-52 relative z-40 flex-1 flex flex-col justify-between gap-6">
          {/* Main Stage */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center flex-1 w-full">
            {/* Right Column: Titles, Headline, Search Bar */}
            <div className="lg:col-span-7 text-start flex flex-col items-start justify-center">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-[#c9a24a]/15 border border-[#c9a24a]/30 text-[#e2c27a] text-xs font-semibold mb-3">
                <span>משא״נט · מרכז הידע והפלטפורמה המרכזית של חיל המשא״ן</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-[1.2] mb-3 font-serif" style={{ color: '#ffffff' }}>
                <span className="block" style={{ color: '#ffffff' }}>
                  חיל משאבי
                </span>
                <span className="block" style={{ color: '#e2c27a' }}>
                  האנוש
                </span>
              </h1>

              {/* Gold line */}
              <div className="hrc-hl mb-3" />

              <p className="text-lg sm:text-2xl font-bold text-[#e2c27a] mb-1.5">
                מצוינים <b className="text-white font-bold">באנשים</b>
              </p>

              <p className="text-sm sm:text-base text-slate-300 max-w-lg mb-5 leading-relaxed font-normal">
                התורה, הפקודות וחומרי העבודה של סגלי החיל, במקום אחד – נגיש, מעודכן ומדויק.
              </p>

              {/* Search Input Bar (Fuzzy Search & Cross-table) */}
              <div ref={wrapperRef} className="w-full max-w-xl relative z-50">
                <div className="relative flex items-center bg-white/95 rounded-xl shadow-lg border border-[#c9a24a]/50 p-1.5 focus-within:border-[#c9a24a] focus-within:ring-1 focus-within:ring-[#c9a24a]/30 transition-colors duration-150">
                  <Search className="w-4 h-4 text-slate-400 ms-3 shrink-0" aria-hidden="true" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setIsOpenDropdown(true);
                    }}
                    onFocus={() => {
                      if (query.trim()) setIsOpenDropdown(true);
                    }}
                    placeholder="חיפוש"
                    className="w-full bg-transparent border-none outline-none text-[#0F1C3C] text-sm font-medium px-2 placeholder:text-slate-400"
                  />
                  {query && (
                    <button
                      onClick={() => {
                        setQuery('');
                        setIsOpenDropdown(false);
                      }}
                      className="p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer rounded-full"
                      title="נקה"
                    >
                      ✕
                    </button>
                  )}
                </div>

                {/* Autocomplete Search Dropdown */}
                {isOpenDropdown && query.trim() && (
                  <div className="absolute top-[calc(100%+8px)] right-0 left-0 bg-white rounded-2xl shadow-2xl border border-slate-200 p-3 z-[100] max-h-80 overflow-y-auto text-right ring-1 ring-black/5 divide-y divide-slate-100">
                    {isSearching ? (
                      <div className="p-4 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                        <span className="w-4 h-4 border-2 border-[#c9a24a] border-t-transparent rounded-full animate-spin" />
                        <span>מחפש בכלל מאגרי החיל...</span>
                      </div>
                    ) : searchResults.length > 0 ? (
                      <div className="space-y-1">
                        <div className="px-3 py-1.5 text-[11px] text-slate-500 border-b border-slate-100 flex items-center justify-between">
                          <span className="font-bold text-[#0F1C3C]">
                            נמצאו {searchResults.length} תוצאות תפעוליות:
                          </span>
                          <span className="text-[10px] bg-[#c9a24a]/15 text-[#8c6b1f] px-2 py-0.5 rounded-full font-bold">
                            חיפוש גמיש (Fuzzy)
                          </span>
                        </div>
                        {searchResults.map((item, idx) => (
                          <div
                            key={item.uuid || idx}
                            onClick={() => handleSelect(item.view, item.title)}
                            className="p-3 hover:bg-slate-50 rounded-xl cursor-pointer flex flex-col gap-1 border border-transparent hover:border-[#c9a24a]/40 transition-all text-right group"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-xs sm:text-sm text-[#0F1C3C] group-hover:text-[#1b2557]">
                                {item.title}
                              </span>
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#fbf3e4] text-[#8c6b1f] border border-[#c9a24a]/30 font-bold shrink-0">
                                {item.badge || item.entity}
                              </span>
                            </div>

                            {item.description && (
                              <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed">
                                {item.description}
                              </p>
                            )}

                            <div className="flex items-center justify-between gap-2 mt-1">
                              {item.reasons && item.reasons.length > 0 && (
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="text-[10px] text-slate-400">התאמה:</span>
                                  {item.reasons.map((r, rIdx) => (
                                    <span
                                      key={rIdx}
                                      className="text-[9.5px] px-1.5 py-0.2 rounded bg-amber-50 text-amber-900 border border-amber-200 font-semibold"
                                    >
                                      {r}
                                    </span>
                                  ))}
                                </div>
                              )}
                              {item.date && (
                                <span className="text-[10px] text-slate-400 shrink-0">
                                  {new Date(item.date).toLocaleDateString('he-IL')}
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="p-5 text-center text-xs text-slate-500">
                        <p className="font-bold text-slate-700">לא נמצאו תוצאות עבור "{query}"</p>
                      </div>
                    )}
                  </div>
                )}
              </div>

            </div>

            {/* Left Column: 3D Rotating Emblem */}
            <div className="lg:col-span-5 flex flex-col items-center justify-center pt-4 lg:pt-6">
              <div className="hrc-stage mt-2">
                <div className="hrc-hero-logo">
                  <div className="hrc-glow" />
                  <div className="hrc-orbit o1">
                    <i />
                    <i />
                  </div>
                  <div className="hrc-orbit o2">
                    <i />
                  </div>
                  <div className="hrc-orbit o3">
                    <i />
                    <i />
                    <i />
                  </div>
                  <svg className="hrc-ring" viewBox="0 0 220 220" aria-hidden="true">
                    <circle className="r1" cx="110" cy="110" r="104" />
                    <circle className="r2" cx="110" cy="110" r="95" />
                  </svg>
                  <div className="hrc-mark">
                    <img
                      decoding="async"
                      src="/img/hr-corps-logo.png"
                      alt="לוגו חיל משאבי האנוש"
                    />
                    <span className="hrc-shine" />
                  </div>
                </div>
              </div>

            </div>
          </div>
        </div>

        {/* הפלטפורמות החיליות - שורה אחת רחבה בתחתית מסך הפתיחה */}
        <div className="max-w-[1560px] w-full mx-auto px-4 xl:px-44 2xl:px-52 relative z-10" dir="rtl">
          <div className="w-full bg-[#0F1C3C]/90 border border-[#c9a24a]/30 rounded-xl p-3 sm:p-4 shadow-lg">
            <div className="flex items-center justify-between mb-2.5 px-1">
              <span className="text-xs font-semibold text-[#e2c27a]">
                הפלטפורמות החיליות
              </span>
            </div>

            {loadingPlatforms ? (
              <div className="flex items-center justify-center gap-2 py-4 text-xs text-[#e2c27a]">
                <Loader2 className="w-4 h-4 animate-spin text-[#c9a24a]" />
                <span className="text-[11.5px] font-semibold text-slate-300">טוען פלטפורמות חיליות...</span>
              </div>
            ) : platforms.length > 0 ? (
              <div className="grid grid-flow-col auto-cols-fr gap-2.5 overflow-x-auto pb-0.5">
                {platforms.map((app) => {
                  const imgUrl = app.file_path ? api.file.getPreviewUrl(app.file_path) : '';
                  return (
                    <a
                      key={app.uuid}
                      href={app.link || '#'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-w-[120px] bg-[#14234b] hover:bg-[#1b2f63] px-3 py-2.5 rounded-lg border border-white/10 hover:border-[#c9a24a] transition-colors duration-150 cursor-pointer flex flex-col items-center justify-center text-center gap-1.5 group"
                      title={`מעבר למערכת ${app.title}`}
                    >
                      {imgUrl ? (
                        <img
                          src={imgUrl}
                          alt={app.title}
                          className="w-7 h-7 rounded-md object-cover border border-white/20"
                        />
                      ) : (
                        <span className="w-7 h-7 rounded-md bg-[#c9a24a]/15 border border-[#c9a24a]/35 flex items-center justify-center">
                          <Monitor className="w-4 h-4 text-[#e2c27a]" />
                        </span>
                      )}
                      <span className="font-semibold text-xs text-white group-hover:text-[#e2c27a] leading-tight whitespace-nowrap">
                        {app.title}
                      </span>
                    </a>
                  );
                })}
              </div>
            ) : (
              <div className="py-2 text-center text-xs text-slate-400">
                לא הוגדרו פלטפורמות פעילות
              </div>
            )}
          </div>
        </div>
      </section>

      <InfoModal
        isOpen={!!platformModal}
        onClose={() => setPlatformModal(null)}
        title={platformModal?.title || ''}
        text={platformModal?.text || ''}
        tag={platformModal?.tag}
        linkUrl={platformModal?.linkUrl}
      />
    </>
  );
};
