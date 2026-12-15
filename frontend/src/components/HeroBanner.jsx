import React, { useState, useRef, useEffect } from 'react';
import { Search } from 'lucide-react';
import { api } from '../api/axiosClient';
import './HeroBanner.css';

export const HeroBanner = ({ onSelectSearchResult }) => {
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isOpenDropdown, setIsOpenDropdown] = useState(false);
  const searchInputRef = useRef(null);
  const wrapperRef = useRef(null);
  const logoRef = useRef(null);

  // 3D tilt interaction for the central emblem on mouse movement (from original ogmashanet)
  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!logoRef.current) return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const x = e.clientX / window.innerWidth - 0.5;
      const y = e.clientY / window.innerHeight - 0.5;
      logoRef.current.style.setProperty('--ry', `${(x * 14).toFixed(2)}deg`);
      logoRef.current.style.setProperty('--rx', `${(-y * 14).toFixed(2)}deg`);
    };
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMouseMove);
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

  return (
    <section
      id="top"
      className="hrc-hero-section elementor-element elementor-element-162a4eb select-none"
    >
      {/* Central Stage Container (.e-con-inner) */}
      <div className="hrc-hero-inner e-con-inner">
        {/* Background Seal Watermark - Positioned inside container matching reference ogmashanet */}
        <div className="hrc-wm-wrapper elementor-element elementor-element-69f430e" aria-hidden="true">
          <div className="hrc-wm">
            <img
              decoding="async"
              src="/img/hr-corps-outline.png"
              alt=""
            />
          </div>
        </div>

        {/* Right Column (c173951): 50% width desktop, authentic typography hierarchy */}
        <div className="hrc-hero-col-text elementor-element elementor-element-c173951">
          {/* Pre-title Badge / Tagline (d0e7441) */}
          <div className="hrc-tagline elementor-element elementor-element-d0e7441 elementor-heading-title">
            משא״נט · מרכז הידע והפלטפורמה המרכזית של חיל המשא״ן
          </div>

          {/* Main Headline (5fe3f97) */}
          <h1 className="hrc-headline elementor-element elementor-element-5fe3f97 elementor-heading-title">
            חיל משאבי<br />האנוש
          </h1>

          {/* Authentic Gold Gradient Accent Line (8f90d3e) */}
          <div className="hrc-hl elementor-element elementor-element-8f90d3e" />

          {/* Motto (ad4df3a) */}
          <p className="hrc-motto elementor-element elementor-element-ad4df3a elementor-heading-title">
            מצוינים <b style={{ fontWeight: 900 }}>באנשים</b>
          </p>

          {/* Subtitle / Description (9c91409) */}
          <p className="hrc-subtitle elementor-element elementor-element-9c91409">
            התורה, הפקודות וחומרי העבודה של סגלי החיל,{' '}
            <strong style={{ color: '#1B2557', fontWeight: 800 }}>זמינים לכם בכל שעה.</strong>
          </p>

          {/* Functional Search Bar - Integrated seamlessly, compact rounded-full capsule */}
          <div ref={wrapperRef} className="w-full max-w-[460px] relative z-50">
            <div className="relative flex items-center bg-white/95 rounded-full shadow-[0_10px_25px_-8px_rgba(27,37,87,0.18)] border-2 border-[#c9a24a]/55 px-4 py-2 focus-within:border-[#c9a24a] focus-within:ring-2 focus-within:ring-[#c9a24a]/25 transition-all">
              <Search className="w-4 h-4 text-[#b8902f] ms-1 shrink-0" aria-hidden="true" />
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
                placeholder="חיפוש מהיר במאגרי החיל..."
                className="w-full bg-transparent border-none outline-none text-[#1B2557] text-sm sm:text-base font-bold px-2.5 placeholder:text-slate-400 placeholder:font-normal font-['Assistant']"
              />
              {query && (
                <button
                  onClick={() => {
                    setQuery('');
                    setIsOpenDropdown(false);
                  }}
                  className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer rounded-full transition-colors text-xs"
                  title="נקה"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Autocomplete Search Dropdown */}
            {isOpenDropdown && query.trim() && (
              <div className="absolute top-[calc(100%+8px)] right-0 left-0 bg-white rounded-2xl shadow-[0_24px_50px_-15px_rgba(15,28,60,0.35)] border border-[#c9a24a]/35 p-3 z-[100] max-h-80 overflow-y-auto text-right ring-1 ring-black/5 divide-y divide-slate-100">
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
                  <div className="p-4 text-center text-xs text-slate-500">
                    <p className="font-bold text-slate-700">לא נמצאו תוצאות עבור "{query}"</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Left Column (b9c953b): 50% width desktop, Authentic 3D Rotating Emblem */}
        <div className="hrc-hero-col-emblem elementor-element elementor-element-b9c953b">
          <div className="hrc-stage elementor-element elementor-element-c29addf">
            <div
              ref={logoRef}
              className="hrc-hero-logo"
            >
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
    </section>
  );
};
