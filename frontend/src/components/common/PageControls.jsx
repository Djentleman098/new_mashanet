import React from 'react';

export function PageControls({ data }) {
  const { page, size, total, loading, failure, reload, goTo } = data;
  const pages = Math.ceil(total / size);
  const button = 'rounded-lg border border-slate-300 bg-white px-4 py-2 cursor-pointer disabled:opacity-40 disabled:cursor-default';
  if (failure) return (
    <div role="alert" className="p-3 text-red-800 text-sm">
      {failure} <button className={button} type="button" onClick={reload}>נסו שוב</button>
    </div>
  );
  if (pages < 2) return null;
  return (
    <nav className="flex items-center justify-center gap-4 text-sm py-3" aria-label="דפדוף בתוצאות">
      <button className={button} type="button" disabled={loading || page <= 1}
        onClick={() => goTo(page - 1)}>הקודם</button>
      <span aria-live="polite">עמוד {page} מתוך {pages} · {total} תוצאות</span>
      <button className={button} type="button" disabled={loading || page >= pages}
        onClick={() => goTo(page + 1)}>הבא</button>
    </nav>
  );
}
