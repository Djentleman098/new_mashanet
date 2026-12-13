import React from 'react';

export const PageHeroHeader = ({
  title,
  subtitle,
  searchTerm,
  onSearchChange,
  searchPlaceholder = 'חיפוש חופשי...',
  searchHint,
  visual,
  extraClassName = '',
}) => {
  return (
    <header className={`pk-hero ${extraClassName}`} id="top">
      <svg className="pk-rings" viewBox="0 0 600 600" aria-hidden="true">
        <g fill="none" stroke="#c9a24a">
          <circle cx="300" cy="300" r="140" opacity=".25" />
          <circle cx="300" cy="300" r="200" opacity=".15" strokeDasharray="2 7" />
          <circle cx="300" cy="300" r="270" opacity=".1" />
        </g>
      </svg>

      {visual}

      <div className="pk-wrap">
        <h1 className="pk-h1">{title}</h1>
        <div className="pk-line" />
        {subtitle && <p className="pk-sub">{subtitle}</p>}

        {typeof onSearchChange === 'function' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const target = document.getElementById('library') || document.getElementById('domains') || document.getElementById('results-section');
              target?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="w-full flex justify-center"
          >
            <label className="pk-search">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="M20 20l-4-4" />
              </svg>
              <input
                type="search"
                value={searchTerm || ''}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="pk-clear cursor-pointer"
                  aria-label="ניקוי החיפוש"
                >
                  ✕
                </button>
              )}
            </label>
          </form>
        )}

        {searchHint && <p className="pk-hint">{searchHint}</p>}
      </div>
    </header>
  );
};
