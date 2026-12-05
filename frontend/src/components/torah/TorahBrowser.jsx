import React from 'react';
import { LibraryScreen } from '../common/LibraryScreen';

export const TorahBrowser = () => {
  const torahVisual = (
    <div className="pk-hero-vis" aria-hidden="true">
      <span className="pk-doc d3" />
      <span className="pk-doc d2" />
      <span className="pk-doc d1">
        <b />
        <s />
        <s />
        <s className="sh" />
        <s />
        <s className="sh" />
        <em />
      </span>
    </div>
  );

  return (
    <LibraryScreen
      screenId="screen_torah"
      title="התורה החילית"
      subtitle='ספרים מקצועיים, הוראות שעה, הוראות קמש"ר ועוד'
      searchPlaceholder='חיפוש בתורה החיילית'
      heroVisual={torahVisual}
      wrapperClass="pk"
      itemNoun="מסמכים"
      emptyText="לא נמצא מסמך מתאים לסינונים המבוקשים"
      resetButtonText="הצגת כל המסמכים"
      loadingText="טוען מאגר תורה חילית..."
      domainFallback="תורה חילית"
      showFolderGrid
    />
  );
};
