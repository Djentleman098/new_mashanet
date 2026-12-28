import React from 'react';
import { LibraryScreen } from '../components/common/LibraryScreen';

export const HatmaaPage = () => {
  const hatmaaVisual = (
    <div className="mk-box" aria-hidden="true">
      <span className="mk-card c2" />
      <span className="mk-card c1" />
      <span className="mk-body">
        <i />
      </span>
      <span className="mk-lid" />
    </div>
  );

  return (
    <LibraryScreen
      screenId="screen_hatmaa"
      title="מארזי הדרכה"
      subtitle="חומרי הדרכה מוכנים, ללמידה עצמית ולהעברה ביחידה."
      searchPlaceholder="חפשו מארז, נושא, מצגת או מערך שיעור..."
      heroVisual={hatmaaVisual}
      wrapperClass="pk mk"
      itemNoun="מארזים"
      emptyText="לא נמצא מארז מתאים לסינונים המבוקשים"
      resetButtonText="הצגת כל המארזים"
      loadingText="טוען מארזי הדרכה..."
      domainFallback="הטמעה והדרכה"
      showFolderGrid
      showDocTypes={false}
    />
  );
};
