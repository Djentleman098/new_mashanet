import { DeferredImage } from '../common/DeferredImage';
import React, { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { api } from '../../api/axiosClient';
import { InfoModal } from '../modals/InfoModal';

// Authentic default platforms from ogmashanet line 652 with exact SVGs
const DEFAULT_PLATFORMS = [
  {
    uuid: 'def-1',
    title: 'אנשים',
    link: '#',
    is360: false,
    svg: (
      <>
        <circle cx="9" cy="8" r="3.2" />
        <path d="M3 20c.8-3.5 3.2-5.5 6-5.5s5.2 2 6 5.5" />
        <circle cx="17" cy="9" r="2.5" />
        <path d="M16 14.6c2.6.2 4.4 2 5 5.4" />
      </>
    ),
    description: 'מערכת אנשים המרכזית לניהול כוח האדם והמשרתים בצה״ל',
  },
  {
    uuid: 'def-2',
    title: 'תנופה',
    link: '#',
    is360: false,
    svg: (
      <>
        <path d="M4 17l5-5 4 4 7-8" />
        <path d="M15 8h5v5" />
      </>
    ),
    description: 'פלטפורמת תנופה למעקב אחר פרויקטים, תהליכים ויעדי חיל משאבי האנוש',
  },
  {
    uuid: 'def-3',
    title: 'ינשוף',
    link: '#',
    is360: false,
    svg: (
      <>
        <path d="M5 4l3 3.5M19 4l-3 3.5" />
        <path d="M5 9.5a7 7 0 0 0 14 0V7H5z" />
        <circle cx="9.5" cy="10.5" r="1.7" />
        <circle cx="14.5" cy="10.5" r="1.7" />
        <path d="M11 14l1 1 1-1M8 21h8" />
      </>
    ),
    description: 'מערכת ינשוף לתמונת מצב שליטה, דוחות מטה וניתוח נתוני כוח אדם',
  },
  {
    uuid: 'def-4',
    title: 'מערכת הפניות',
    link: '#',
    is360: false,
    svg: (
      <>
        <path d="M4 5h16v11H8l-4 4z" />
        <path d="M8 9h8M8 12h5" />
      </>
    ),
    description: 'מערכת הפניות הדיגיטלית לניתוב וטיפול בבקשות המשרתים',
  },
  {
    uuid: 'def-5',
    title: 'גאנט חילי',
    link: '#',
    is360: false,
    svg: (
      <>
        <rect x="3" y="4" width="18" height="17" rx="2" />
        <path d="M3 9h18M7 13h7M10 17h7M8 2v4M16 2v4" />
      </>
    ),
    description: 'לוח אירועים, גאנט שנתי ומועדי מפתח בחיל משאבי האנוש',
  },
  {
    uuid: 'def-6',
    title: 'מרכז משא״ן 1',
    link: '#',
    is360: true,
    svg: (
      <>
        <path d="M3.5 20.5l1.3-4.2A8.5 8.5 0 1 1 8 19.3z" />
        <path d="M9 9.5c.4 2.4 2.1 4.2 4.5 5l1.3-1.3 2 .9v1.5c-3.9.4-7.9-3.6-7.6-7.6h1.5l.9 2z" />
      </>
    ),
    description: 'מוקד שירות וסיוע משא״ן 1 לפניות, בירורים וליווי אישי',
  },
];

export const CorpsPlatforms = ({ onNavigate }) => {
  const [platforms, setPlatforms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [infoModalData, setInfoModalData] = useState(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await api.loader.loadScreen('screen_home');
        if (!mounted) return;
        const links = (res.data?.links || []).filter((l) => l.active !== false);
        if (links.length > 0) {
          const getOrder = (item) => {
            const val = item.order_ !== undefined && item.order_ !== null ? item.order_ : item.order;
            const num = Number(val);
            return Number.isFinite(num) ? num : 999;
          };
          const sorted = [...links].sort((a, b) => getOrder(a) - getOrder(b));
          setPlatforms(sorted);
        } else {
          setPlatforms(DEFAULT_PLATFORMS);
        }
      } catch (e) {
        if (mounted) setPlatforms(DEFAULT_PLATFORMS);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const handleCardClick = (app, e) => {
    if (app.is360 || app.title?.includes('360')) {
      if (onNavigate) {
        e.preventDefault();
        onNavigate('contact');
        return;
      }
    }

    if (!app.link || app.link === '#' || app.link === '') {
      e.preventDefault();
      setInfoModalData({
        title: app.title,
        text: app.description || `קישור ישיר למערכת ${app.title} יתעדכן בקרוב ברשת הצבאית.`,
        tag: 'פלטפורמה חילית',
      });
    }
  };

  return (
    <div className="w-full max-w-[1100px] mx-auto px-4" dir="rtl">
      <div className="happ">
        {/* Header Block */}
        <div className="happ-head">
          <span className="happ-eb">קישורים מהירים</span>
          <span className="happ-ttl">הפלטפורמות החיליות</span>
        </div>

        {/* Grid Block */}
        <div className="happ-grid">
          {loading ? (
            <div style={{ gridColumn: '1 / -1', padding: '24px 0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
              <Loader2 className="w-5 h-5 animate-spin text-[#c9a24a]" />
              <span style={{ fontSize: '13px', fontWeight: 700, color: '#1b2557' }}>טוען פלטפורמות...</span>
            </div>
          ) : (
            platforms.map((app, idx) => {
              const is360 = Boolean(app.is360 || app.title?.includes('360'));
              const imgUrl = app.file_path ? api.file.getPreviewUrl(app.file_path) : '';
              const defaultMatch = DEFAULT_PLATFORMS[idx % DEFAULT_PLATFORMS.length];

              return (
                <a
                  key={app.uuid || idx}
                  href={app.link && app.link !== '#' ? app.link : undefined}
                  target={app.link && app.link !== '#' ? '_blank' : undefined}
                  rel="noopener noreferrer"
                  onClick={(e) => handleCardClick(app, e)}
                  className={`happ-a ${is360 ? 'is-360' : ''}`}
                  aria-label={app.title}
                >
                  <span className="happ-ic">
                    {imgUrl ? (
                      <DeferredImage
                        src={imgUrl}
                        alt={app.title}
                        style={{ width: '28px', height: '28px', objectFit: 'contain' }}
                        onError={(e) => {
                          e.target.style.display = 'none';
                        }}
                      />
                    ) : (
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        {app.svg || defaultMatch.svg}
                      </svg>
                    )}

                    {is360 && <span className="happ-badge">360</span>}
                  </span>

                  <span className="happ-n">{app.title}</span>
                </a>
              );
            })
          )}
        </div>
      </div>

      {/* Info Modal when no direct link is configured */}
      {infoModalData && (
        <InfoModal
          isOpen={true}
          onClose={() => setInfoModalData(null)}
          title={infoModalData.title}
          text={infoModalData.text}
          tag={infoModalData.tag}
        />
      )}
    </div>
  );
};
