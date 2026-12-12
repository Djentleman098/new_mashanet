import React from 'react';
import { StandAtYourServiceBoard } from '../components/contact/StandAtYourServiceBoard';

export const ContactPage = () => {
  return (
    <div className="max-w-[1540px] mx-auto px-2 sm:px-4 py-4" dir="rtl">
      {/* הקומפוננטה הראשית בלבד כולל פנייה למרכז משא"ן 360 משולבת בפנים */}
      <StandAtYourServiceBoard />
    </div>
  );
};
