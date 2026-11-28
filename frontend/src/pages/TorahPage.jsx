import React from 'react';
import { TorahBrowser } from '../components/torah/TorahBrowser';

export const TorahPage = ({ canEdit = true }) => {
  return (
    <div className="torah-page-container w-full">
      <TorahBrowser canEdit={canEdit} />
    </div>
  );
};
