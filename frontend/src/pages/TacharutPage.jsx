import React from 'react';
import { Trophy } from 'lucide-react';
import { PageHeroHeader } from '../components/common/PageHeroHeader';
import { HierarchicalUnitsChart } from '../components/tacharut/HierarchicalUnitsChart';
import { AcaInspectionBoard } from '../components/tacharut/AcaInspectionBoard';

export const TacharutPage = () => {
  const leagueVisual = (
    <div className="pk-hero-vis flex items-center justify-center" aria-hidden="true">
      <div className="w-36 h-36 rounded-2xl bg-[#0f1c3c] border border-[#c9a24a]/60 shadow-lg flex flex-col items-center justify-center p-4 text-center">
        <Trophy className="w-14 h-14 text-[#e2c27a]" />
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

      <div className="max-w-[1540px] mx-auto px-2 sm:px-4 space-y-6">
        {/* 1. גרף עמודות היררכי לציוני יחידות */}
        <HierarchicalUnitsChart />

        {/* 2. קומפוננטת ביקורת אכ"א - סיווג לפי לחיוב / תקינה / לשלילה */}
        <AcaInspectionBoard />
      </div>
    </div>
  );
};
