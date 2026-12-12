import React, { useState, useEffect } from 'react';
import { Monitor, AlertTriangle } from 'lucide-react';
import { PageHeroHeader } from '../components/common/PageHeroHeader';
import { SystemVersionsList } from '../components/maarachot/SystemVersionsList';
import { IncidentsPanel } from '../components/maarachot/IncidentsPanel';

export const MaarachotPage = ({
  initialTab = 'versions',
  initialIncidentCat = 'all',
  highlightedIncidentId = null,
  canPublish = true,
  currentUserRole,
}) => {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    setActiveTab(initialTab || 'versions');
  }, [initialTab]);

  const systemVisual = (
    <div className="as-mon" aria-hidden="true">
      <div className="as-scr">
        <span className="as-dot" />
        <span className="as-bar1" />
        <span className="as-bar2" />
      </div>
      <span className="as-stand" />
      <span className="as-base" />
    </div>
  );

  return (
    <div className="pk as maarachot-page-container w-full pb-12" dir="rtl">
      <PageHeroHeader
        title="מערכות חיל המשא״ן"
        subtitle="מרכז השליטה למערכות החיל: מעקב אחר עליות גרסה, שדרוגים, תקלות מדווחות והשבתות יזומות."
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder="חיפוש גרסה, מערכת, תקלה או השבתה..."
        visual={systemVisual}
        extraClassName="mb-6"
      />

      <div className="max-w-[1540px] mx-auto px-2 sm:px-4">
        {/* 2 Primary Sub-Tabs: גרסאות מערכת | תקלות והשבתות */}
        <div
          className="flex items-center gap-1.5 p-1.5 bg-white border border-slate-200 rounded-xl shadow-xs mb-5 w-full sm:w-fit"
          role="tablist"
          aria-label="תתי טאבים במסך המערכות"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'versions'}
            onClick={() => setActiveTab('versions')}
            className={`flex-1 sm:flex-initial px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors duration-150 cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap ${
              activeTab === 'versions'
                ? 'bg-[#0f1c3c] text-[#e2c27a] border border-[#c9a24a] shadow-xs'
                : 'text-slate-600 hover:text-[#0f1c3c] hover:bg-slate-100'
            }`}
          >
            <Monitor className="w-4 h-4" />
            <span>גרסאות מערכת</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'incidents'}
            onClick={() => setActiveTab('incidents')}
            className={`flex-1 sm:flex-initial px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors duration-150 cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap ${
              activeTab === 'incidents'
                ? 'bg-[#0f1c3c] text-[#e2c27a] border border-[#c9a24a] shadow-xs'
                : 'text-slate-600 hover:text-[#0f1c3c] hover:bg-slate-100'
            }`}
          >
            <AlertTriangle className="w-4 h-4" />
            <span>תקלות והשבתות</span>
          </button>
        </div>

        {/* Active Sub-tab Content (חולק את תיבת החיפוש העליונה) */}
        {activeTab === 'versions' ? (
          <SystemVersionsList
            searchTerm={searchTerm}
            onClearSearch={() => setSearchTerm('')}
          />
        ) : (
          <IncidentsPanel
            searchTerm={searchTerm}
            onClearSearch={() => setSearchTerm('')}
            canPublish={canPublish}
            currentUserRole={currentUserRole}
            initialCategory={initialIncidentCat}
            highlightedIncidentId={highlightedIncidentId}
          />
        )}
      </div>
    </div>
  );
};
