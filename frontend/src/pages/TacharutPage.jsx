import React from 'react';
import { Trophy } from 'lucide-react';
import { PageHeroHeader } from '../components/common/PageHeroHeader';
import { HierarchicalUnitsChart } from '../components/tacharut/HierarchicalUnitsChart';
import { AcaInspectionBoard } from '../components/tacharut/AcaInspectionBoard';

export const TacharutPage = () => {
  const leagueVisual = (
    <div className="pk-hero-vis flex items-center justify-center" aria-hidden="true">
      <div className="w-44 h-44 rounded-3xl bg-gradient-to-br from-[#1b2557] to-[#0f1c3c] border-2 border-[#c9a24a] shadow-2xl flex flex-col items-center justify-center p-4 text-center">
        <Trophy className="w-16 h-16 text-[#e2c27a]" />
      </div>
    </div>
  );

  return (
    <div className="w-full pb-12" dir="rtl">
      <div className="pk w-full mb-6">
        <PageHeroHeader
          title="ליגת המשא״ן"
          subtitle="דירוג מצוינות יחידתי, ציונים היררכיים מפיקוד ועד גדוד וביקורת אכ״א."
          visual={leagueVisual}
        />
      </div>

      <div className="max-w-[1140px] mx-auto px-4 sm:px-6 space-y-6">
        {/* 1. גרף עמודות היררכי לציוני יחידות */}
        <HierarchicalUnitsChart />

        {/* 2. קומפוננטת ביקורת אכ"א - סיווג לפי לחיוב / תקינה / לשלילה */}
        <AcaInspectionBoard />
      </div>
    </div>
  );
};
