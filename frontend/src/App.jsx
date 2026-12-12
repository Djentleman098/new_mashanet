import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Bell, ArrowDown, BookOpen, Flame, Users, Images } from 'lucide-react';

// מעטפת ניווט, פוטר ולוח עדכונים ממוקד הקשר
import { Navbar } from './components/Navbar';
import { HeroBanner } from './components/HeroBanner';
import { Footer } from './components/Footer';
import { UpdatesFeedWidget } from './components/home/UpdatesFeedWidget';
import { BackToHomeBar } from './components/common/BackToHomeBar';
import { api } from './api/axiosClient';

// עמודי המערכת מתיקיית pages
import { HomePage } from './pages/HomePage';
import { TorahPage } from './pages/TorahPage';
import { AsmachtaPage } from './pages/AsmachtaPage';
import { MaarachotPage } from './pages/MaarachotPage';
import { BikoretPage } from './pages/BikoretPage';
import { TachkirimPage } from './pages/TachkirimPage';
import { KoadPage } from './pages/KoadPage';
import { HatmaaPage } from './pages/HatmaaPage';
import { MoreshetPage } from './pages/MoreshetPage';
import { MoreshetBookPage } from './pages/MoreshetBookPage';
import { YizkorPage } from './pages/YizkorPage';
import { SegalPage } from './pages/SegalPage';
import { GalleryPage } from './pages/GalleryPage';
import { TacharutPage } from './pages/TacharutPage';
import { ContactPage } from './pages/ContactPage';
import { AdminPage } from './pages/AdminPage';
import { UnderConstructionPage } from './pages/UnderConstructionPage';
import { FloatingUpdatesBell } from './components/home/FloatingUpdatesBell';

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

const VIEWS_WITH_UPDATES = new Set(['torah', 'hatmaa', 'maarachot', 'asmachta']);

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
  const [currentUser, setCurrentUser] = useState(null);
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
        }
      } catch {
        if (mounted) {
          setCurrentUser({ username: 'אורח', roles: [] });
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // ניטור שימושיות 1: כניסה לאתר (התחלת סשן) - פעם אחת בכל סשן דפדפן
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const sessionKey = 'mashanet_session_logged';
      if (!sessionStorage.getItem(sessionKey)) {
        sessionStorage.setItem(sessionKey, '1');
        api.activity.log('session_start', initialRoute.view, 'התחלת סשן משתמש באתר');
      }
    }
  }, [initialRoute.view]);

  // ניטור שימושיות 2: מעבר וכניסה לכל אחד מעמודי האתר
  useEffect(() => {
    api.activity.log('page_view', currentView, `כניסה לעמוד ${currentView}`);
  }, [currentView]);

  const activeContextKey = useMemo(() => {
    return VIEW_TO_CONTEXT[currentView] || null;
  }, [currentView]);

  const showUpdatesSidebar = VIEWS_WITH_UPDATES.has(currentView);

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

  const handleNavigate = (view, targetSectionId = null, options = {}) => {
    if (view === 'admin' && currentUser && !canAccessAdmin) {
      return;
    }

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
    <div className="min-h-screen flex flex-col bg-[#0F1C3C] text-[#1C2647] pt-[68px]">
      {/* מעטפת ניווט עליונה אותנטית של משא״נט */}
      <Navbar
        currentView={currentView}
        activeTabId={activeContextKey}
        onNavigate={handleNavigate}
        currentUser={currentUser}
      />

      {/* באנר חיפוש ראשי עם במת תלת-ממד - מופיע במסך הראשי בלבד */}
      {currentView === 'home' && (
        <HeroBanner onSelectSearchResult={handleNavigate} />
      )}

      {/* תוכן העמוד הנבחר + קומפוננטת עדכונים בצד ימין בעמודים המורשים בלבד */}
      <main className="flex-1 w-full bg-[#fbfaf6] relative">
        {/* כפתור חזרה לעמוד הראשי אחיד בפינה הימנית העליונה בכל העמודים הפנימיים */}
        {currentView !== 'home' && (
          <BackToHomeBar onGoHome={() => handleNavigate('home')} />
        )}

        {currentView === 'admin' ? (
          <div className="max-w-[1560px] mx-auto px-2 sm:px-4 lg:px-6 py-6">
            <AdminPage />
          </div>
        ) : (
          <div className="max-w-[1560px] mx-auto px-2 sm:px-4 lg:px-6 flex flex-col lg:flex-row gap-6 items-start">
            {/* לוח עדכונים בצד ימין (RTL: איבר ראשון בשורת flex מופיע מימין) */}
            {showUpdatesSidebar && (
              <div
                id="updates-feed-anchor"
                className="w-full lg:w-[300px] xl:w-[325px] shrink-0 lg:sticky lg:top-[84px] py-4 z-20 order-2 lg:order-1 scroll-mt-24"
              >
                <UpdatesFeedWidget
                  activeContext={activeContextKey}
                  onNavigate={handleNavigate}
                />
              </div>
            )}

            <div className={`flex-1 min-w-0 w-full ${showUpdatesSidebar ? 'order-1 lg:order-2' : ''}`}>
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
      </main>

      {/* פוטר המערכת האותנטי */}
      <Footer onNavigate={handleNavigate} />

      {/* אייקון התראות מקפץ וצף בפינה התחתונה במסך הבית בלבד */}
      {currentView === 'home' && <FloatingUpdatesBell onNavigate={handleNavigate} />}
    </div>
  );
}
