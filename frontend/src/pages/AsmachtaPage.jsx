import React from 'react';
import { AsmachtaManager } from '../components/asmachta/AsmachtaManager';

export const AsmachtaPage = ({ canPublish = true, currentUserRole }) => {
  return (
    <div className="asmachta-page-container w-full">
      <AsmachtaManager
        canPublish={canPublish}
        currentUserRole={currentUserRole}
      />
    </div>
  );
};
