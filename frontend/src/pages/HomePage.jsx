import React from 'react';
import { CorpsPlatforms } from '../components/home/CorpsPlatforms';
import { LatestGalleryStrip } from '../components/home/LatestGalleryStrip';

export const HomePage = ({ onNavigate }) => {
  return (
    <div className="home-page-container w-full space-y-4 py-4" dir="rtl">
      {/* 1. הפלטפורמות החיליות - רכיב קישורים מהירים אותנטי */}
      <CorpsPlatforms onNavigate={onNavigate} />

      {/* 2. סטריפ תמונות אופקי (5 תמונות) - מעבר חלק ודפדוף חצים ואוטומטי */}
      <LatestGalleryStrip onNavigate={onNavigate} />
    </div>
  );
};
