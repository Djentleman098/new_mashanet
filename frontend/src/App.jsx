import React, { useState, useEffect, useMemo, lazy, Suspense } from 'react';

// מעטפת ניווט, פוטר ולוח עדכונים ממוקד הקשר
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { api } from './api/axiosClient';

import { BranchChatWidget } from './components/home/BranchChatWidget';

// עמודי המערכת מתיקיית pages
const HomePage = lazy(() => import('./pages/HomePage').then(m => ({ default: m.HomePage })));
const HeroBanner = lazy(() => import('./components/HeroBanner').then(m => ({ default: m.HeroBanner })));
const TorahPage = lazy(() => import('./pages/TorahPage').then(m => ({ default: m.TorahPage })));
const AsmachtaPage = lazy(() => import('./pages/AsmachtaPage').then(m => ({ default: m.AsmachtaPage })));
const MaarachotPage = lazy(() => import('./pages/MaarachotPage').then(m => ({ default: m.MaarachotPage })));
const BikoretPage = lazy(() => import('./pages/BikoretPage').then(m => ({ default: m.BikoretPage })));
const TachkirimPage = lazy(() => import('./pages/TachkirimPage').then(m => ({ default: m.TachkirimPage })));
const KoadPage = lazy(() => import('./pages/KoadPage').then(m => ({ default: m.KoadPage })));
const HatmaaPage = lazy(() => import('./pages/HatmaaPage').then(m => ({ default: m.HatmaaPage })));
const MoreshetPage = lazy(() => import('./pages/MoreshetPage').then(m => ({ default: m.MoreshetPage })));
const MoreshetBookPage = lazy(() => import('./pages/MoreshetBookPage').then(m => ({ default: m.MoreshetBookPage })));
const YizkorPage = lazy(() => import('./pages/YizkorPage').then(m => ({ default: m.YizkorPage })));
const SegalPage = lazy(() => import('./pages/SegalPage').then(m => ({ default: m.SegalPage })));
const GalleryPage = lazy(() => import('./pages/GalleryPage').then(m => ({ default: m.GalleryPage })));
const TacharutPage = lazy(() => import('./pages/TacharutPage').then(m => ({ default: m.TacharutPage })));
const ContactPage = lazy(() => import('./pages/ContactPage').then(m => ({ default: m.ContactPage })));
const AdminPage = lazy(() => import('./pages/AdminPage').then(m => ({ default: m.AdminPage })));

const VIEW_TO_CONTEXT = {
  koad: 'commander',
  torah: 'torah',
  hatmaa: 'hadracha',
  maarachot: 'maarachot',
  asmachta: 'maarachot',
  tachkirim: 'tachkirim',
  moreshet: 'moreshet',
  tacharut: 'tacharut',
  bikoret: 'tacharut',
  contact: 'contact',
};

function getInitialRouteState() {
  if (typeof window === 'undefined') {
    return { view: 'home', tab: 'versions', cat: 'all', incident: null };
  }
  const params = new URLSearchParams(window.location.search);
  const view = params.get('view') || 'home';
  const tab = params.get('tab') || (view === 'asmachta' ? 'incidents' : 'versions');
  const cat = params.get('cat') || 'all';
  const incident = params.get('incident') || null;
  return {
    view: view === 'asmachta' ? 'maarachot' : view,
    tab,
    cat,
    incident,
  };
}

export default function App() {
  const initialRoute = useMemo(() => getInitialRouteState(), []);

  // ניהול ניווט מרכזי וראוטר
  const [currentView, setCurrentView] = useState(initialRoute.view);
  const [currentUser, setCurrentUser] = useState(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = sessionStorage.getItem('mashanet_user_info');
        if (stored) return JSON.parse(stored);
      } catch {}
    }
    return null;
  });
  const [maarachotState, setMaarachotState] = useState({
    tab: initialRoute.tab,
    cat: initialRoute.cat,
    incidentId: initialRoute.incident,
  });

  // טעינת פרטי המשתמש המחובר מהשרת / דפדפן
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const info = await api.auth.getMe();
        if (mounted && info) {
          setCurrentUser(info);
          if (typeof window !== 'undefined') {
            sessionStorage.setItem('mashanet_user_info', JSON.stringify(info));
          }
        }
      } catch {
        if (mounted) {
          setCurrentUser((prev) => prev || { username: 'אורח', roles: [] });
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // ניטור שימושיות 1: ניהול מחזור חיי סשן מלא (זיהוי חוסר פעילות של 1 דקה, דופק מקומי, ו-sendBeacon ביציאה)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const IDLE_THRESHOLD_MS = 60 * 1000; // 60 שניות ללא נגיעה בחלון = השהיית מונה הפעילות

    // א. בדיקת סשן קודם שלא נסגר (שחזור כיבוי פתאומי / הפסקת חשמל בדיעבד)
    try {
      const pendingRaw = localStorage.getItem('mashanet_active_session');
      if (pendingRaw) {
        const pending = JSON.parse(pendingRaw);
        const activeSec = Number(pending.activeSeconds || 0);
        if (activeSec >= 3 && pending.sessionId) {
          const mins = Math.floor(activeSec / 60);
          const secs = activeSec % 60;
          api.activity.log(
            'session_end',
            pending.lastView || 'home',
            `סיום סשן (שוחזר בדיעבד): ${mins} דק' ו-${secs} שנ'`,
            { session_id: pending.sessionId, duration_seconds: activeSec }
          );
        }
        localStorage.removeItem('mashanet_active_session');
      }
    } catch {}

    // ב. אתחול סשן נוכחי
    let sessionId = sessionStorage.getItem('mashanet_session_id');
    const now = Date.now();
    let sessionStartTime = now;
    let activeSeconds = Number(sessionStorage.getItem('mashanet_active_seconds') || 0);

    if (!sessionId) {
      sessionId =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `sess_${now}_${Math.random().toString(36).slice(2, 9)}`;
      sessionStorage.setItem('mashanet_session_id', sessionId);
      sessionStorage.setItem('mashanet_session_start', String(sessionStartTime));
      sessionStorage.setItem('mashanet_active_seconds', '0');
      activeSeconds = 0;
      api.activity.log('session_start', initialRoute.view, 'התחלת סשן משתמש באתר', {
        session_id: sessionId,
      });
    } else {
      sessionStartTime = Number(sessionStorage.getItem('mashanet_session_start') || now);
    }

    // ג. מנגנון מעקב פעילות חכם (ספירת זמן רק בעת שימוש אמיתי במערכת)
    let lastInteractionTime = Date.now();
    const onUserInteraction = () => {
      lastInteractionTime = Date.now();
    };

    window.addEventListener('mousemove', onUserInteraction, { passive: true });
    window.addEventListener('keydown', onUserInteraction, { passive: true });
    window.addEventListener('scroll', onUserInteraction, { passive: true });
    window.addEventListener('click', onUserInteraction, { passive: true });

    let lastTickTime = Date.now();
    const activeTrackingTimer = setInterval(() => {
      const currentNow = Date.now();
      const isVisible = !document.hidden;
      const isInteracting = currentNow - lastInteractionTime < IDLE_THRESHOLD_MS;

      // צבירת שניות רק כשהטאב גלוי והמשתמש היה פעיל בדקה האחרונה
      if (isVisible && isInteracting) {
        const delta = Math.round((currentNow - lastTickTime) / 1000);
        if (delta > 0 && delta < 15) {
          activeSeconds += delta;
          sessionStorage.setItem('mashanet_active_seconds', String(activeSeconds));
        }
      }
      lastTickTime = currentNow;

      // עדכון שעון דופק מקומי ב-localStorage עבור מקרה של כיבוי פתאומי
      try {
        localStorage.setItem(
          'mashanet_active_session',
          JSON.stringify({
            sessionId,
            activeSeconds,
            lastView: window.location.search || 'home',
          })
        );
      } catch {}
    }, 2000);

    // ד. סיום סשן מסודר בעת סגירת טאב / דפדפן באמצעות sendBeacon
    let sessionBeaconSent = false;
    const handleSessionEnd = () => {
      if (sessionBeaconSent) return;
      sessionBeaconSent = true;

      // מניעת נתוני סרק אם המשתמש היה פעיל פחות מ-2 שניות
      const finalDuration = Math.max(activeSeconds, 2);

      // ניקוי מזהי הסשן שהסתיים כדי שברענון או טעינה מחדש ייווצר סשן חדש ונקי
      try {
        localStorage.removeItem('mashanet_active_session');
        sessionStorage.removeItem('mashanet_session_id');
        sessionStorage.removeItem('mashanet_session_start');
        sessionStorage.removeItem('mashanet_active_seconds');
      } catch {}

      const mins = Math.floor(finalDuration / 60);
      const secs = finalDuration % 60;
      const payloadStr = JSON.stringify({
        action_type: 'session_end',
        page_name: 'exit',
        details: `משך שהייה: ${mins} דק' ו-${secs} שנ'`,
        session_id: sessionId,
        duration_seconds: finalDuration,
      });

      if (navigator.sendBeacon) {
        const blob = new Blob([payloadStr], { type: 'application/json' });
        navigator.sendBeacon('/api/auth/activity', blob);
      }
    };

    window.addEventListener('pagehide', handleSessionEnd);

    return () => {
      clearInterval(activeTrackingTimer);
      window.removeEventListener('mousemove', onUserInteraction);
      window.removeEventListener('keydown', onUserInteraction);
      window.removeEventListener('scroll', onUserInteraction);
      window.removeEventListener('click', onUserInteraction);
      window.removeEventListener('pagehide', handleSessionEnd);
    };
  }, [initialRoute.view]);

  // ניטור שימושיות 2: מעבר וכניסה לכל אחד מעמודי האתר
  useEffect(() => {
    const sessionId = typeof window !== 'undefined' ? sessionStorage.getItem('mashanet_session_id') : null;
    api.activity.log(
      'page_view',
      currentView,
      `כניסה לעמוד ${currentView}`,
      sessionId ? { session_id: sessionId } : {}
    );
  }, [currentView]);

  const activeContextKey = useMemo(() => {
    return VIEW_TO_CONTEXT[currentView] || null;
  }, [currentView]);

  const canAccessAdmin = Boolean(
    currentUser?.is_admin ||
    (currentUser?.allowed_entities && currentUser.allowed_entities.length > 0)
  );

  // חסימת גישה וניתוב החוצה ממסך מנהלן עבור משתמש ללא הרשאות
  useEffect(() => {
    if (currentUser && currentView === 'admin' && !canAccessAdmin) {
      setCurrentView('home');
      if (typeof window !== 'undefined' && window.history) {
        window.history.replaceState({}, '', window.location.pathname);
      }
    }
  }, [currentUser, currentView, canAccessAdmin]);

  // Keep deep links valid, including navigation away from an opened document.
  const [routeVersion, setRouteVersion] = useState(0);
  useEffect(() => {
    const restore = () => {
      const route = getInitialRouteState();
      setCurrentView(route.view);
      setMaarachotState({ tab: route.tab, cat: route.cat, incidentId: route.incident });
      setRouteVersion(v => v + 1);
    };
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, []);

  const handleNavigate = (view, targetSectionId = null, options = {}) => {
    if (view === 'admin' && currentUser && !canAccessAdmin) {
      return;
    }

    const next = new URL(window.location.pathname, window.location.origin);
    if (view !== 'home') next.searchParams.set('view', view === 'asmachta' ? 'maarachot' : view);
    if (view === 'maarachot' || view === 'asmachta') {
      next.searchParams.set('tab', view === 'asmachta' ? 'incidents' : options.tab || 'versions');
      if (options.cat) next.searchParams.set('cat', options.cat);
      if (options.incidentId) next.searchParams.set('incident', options.incidentId);
    }
    if (next.href !== window.location.href) window.history.pushState({}, '', next);
    setRouteVersion(v => v + 1);
    if (view === 'maarachot') {
      setMaarachotState({
        tab: options.tab || 'versions',
        cat: options.cat || 'all',
        incidentId: options.incidentId || null,
      });
    } else if (view === 'asmachta') {
      // ניתוב אחיד של אסמכתאות לתוך תת-טאב תקלות והשבתות במסך מערכות
      setCurrentView('maarachot');
      setMaarachotState({
        tab: 'incidents',
        cat: options.cat || 'all',
        incidentId: options.incidentId || null,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setCurrentView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#fbfaf6] text-[#1C2647] pt-[68px] font-['Assistant',sans-serif]">
      {/* מעטפת ניווט עליונה אותנטית של משא״נט */}
      <Navbar
        currentView={currentView}
        activeTabId={activeContextKey}
        onNavigate={handleNavigate}
        currentUser={currentUser}
      />

      {/* באנר חיפוש ראשי עם במת תלת-ממד - מופיע במסך הראשי בלבד */}
      {currentView === 'home' && (
        <Suspense fallback={<div className="min-h-[220px]" aria-hidden="true" />}>
          <HeroBanner onSelectSearchResult={handleNavigate} />
        </Suspense>
      )}

      {/* תוכן העמוד הנבחר + קומפוננטת עדכונים בצד ימין בעמודים המורשים בלבד */}
      <main className="flex-1 w-full bg-[#fbfaf6] relative">
        <Suspense key={routeVersion} fallback={<p role="status" className="p-6 text-center">טוען עמוד…</p>}>
        {currentView === 'admin' ? (
          <div className="max-w-[1240px] mx-auto px-2 sm:px-4 lg:px-6 py-6">
            {canAccessAdmin ? <AdminPage currentUser={currentUser} /> : <p role="status">בודק הרשאות…</p>}
          </div>
        ) : (
          <div className="max-w-[1240px] mx-auto px-2 sm:px-4 lg:px-6 py-4">
            <div className="w-full">
              {currentView === 'home' && <HomePage onNavigate={handleNavigate} />}
              {currentView === 'torah' && <TorahPage />}
              {currentView === 'asmachta' && <AsmachtaPage />}
              {currentView === 'maarachot' && (
                <MaarachotPage
                  initialTab={maarachotState.tab}
                  initialIncidentCat={maarachotState.cat}
                  highlightedIncidentId={maarachotState.incidentId}
                />
              )}
              {currentView === 'bikoret' && <BikoretPage />}
              {currentView === 'tachkirim' && <TachkirimPage />}
              {currentView === 'koad' && <KoadPage />}
              {currentView === 'hatmaa' && <HatmaaPage />}
              {currentView === 'moreshet' && <MoreshetPage />}
              {currentView === 'moreshet_book' && <MoreshetBookPage />}
              {currentView === 'yizkor' && <YizkorPage />}
              {currentView === 'segal' && <SegalPage />}
              {currentView === 'gallery' && <GalleryPage />}
              {currentView === 'tacharut' && <TacharutPage />}
              {currentView === 'contact' && <ContactPage />}
            </div>
          </div>
        )}
        </Suspense>
      </main>

      {/* פוטר המערכת האותנטי */}
      <Footer onNavigate={handleNavigate} />

      {/* צ׳אט הענפים והמבזקים בפינה הימנית התחתונה - מוצג במסך הבית בלבד */}
      {currentView === 'home' && (
        <BranchChatWidget
          onNavigate={handleNavigate}
          currentView={currentView}
          activeContext={activeContextKey}
        />
      )}
    </div>
  );
}
