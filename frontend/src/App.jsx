import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Bell, ArrowDown } from 'lucide-react';

// מעטפת ניווט, פוטר ולוח עדכונים ממוקד הקשר
import { Navbar } from './components/Navbar';
import { HeroBanner } from './components/HeroBanner';
import { Footer } from './components/Footer';
import { UpdatesFeedWidget } from './components/home/UpdatesFeedWidget';
import { BackToHomeBar } from './components/common/BackToHomeBar';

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
import { TacharutPage } from './pages/TacharutPage';
import { ContactPage } from './pages/ContactPage';
import { AdminPage } from './pages/AdminPage';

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

const VIEWS_WITH_UPDATES = new Set(['home', 'torah', 'hatmaa', 'maarachot', 'asmachta']);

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
  const [activeHomeSection, setActiveHomeSection] = useState(null);
  const [maarachotState, setMaarachotState] = useState({
    tab: initialRoute.tab,
    cat: initialRoute.cat,
    incidentId: initialRoute.incident,
  });
  const [showScrollToUpdatesHint, setShowScrollToUpdatesHint] = useState(true);
  const scrollSpyLockRef = useRef({ until: 0 });

  // האזנה לגלילה במסך הראשי כדי לעדכן את הקונטקסט בטאב ובקומפוננטת העדכונים הפתוחה
  useEffect(() => {
    if (currentView !== 'home') return;

    const sectionIds = [
      'commander',
      'moreshet',
      'torah',
      'hadracha',
      'maarachot',
      'tachkirim',
      'tacharut',
    ];

    const handleScrollSpy = () => {
      // עדכון חיווי ההתראות המקפץ מיד כשהן מתחילות להופיע בחלון התצוגה
      const updatesEl = document.getElementById('updates-feed-anchor');
      if (updatesEl) {
        const rect = updatesEl.getBoundingClientRect();
        setShowScrollToUpdatesHint(rect.top >= window.innerHeight - 60);
      } else {
        setShowScrollToUpdatesHint(window.scrollY < 160);
      }

      // מניעת קפיצות סימון בין כפתורים בזמן גלילה מתוכנתת חלקה
      if (Date.now() < scrollSpyLockRef.current.until) {
        return;
      }

      // מדידה ביחס לחלון התצוגה; בראש העמוד לפני כניסה ל"דבר המפקד" אף טאב לא מסומן
      const threshold = Math.min(220, Math.max(130, window.innerHeight * 0.25));
      const sectionsWithTop = sectionIds
        .map((id) => {
          const el = document.getElementById(id);
          return el ? { id, top: el.getBoundingClientRect().top } : null;
        })
        .filter(Boolean)
        .sort((a, b) => a.top - b.top);

      if (sectionsWithTop.length === 0) return;

      let currentSection = null;
      for (const sec of sectionsWithTop) {
        if (sec.top <= threshold) {
          currentSection = sec.id;
        }
      }

      // אם המשתמש הגיע לתחתית העמוד והמקטע האחרון נראה היטב במסך
      const nearBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24;
      const lastSec = sectionsWithTop[sectionsWithTop.length - 1];
      if (nearBottom && lastSec && lastSec.top < window.innerHeight * 0.8) {
        currentSection = lastSec.id;
      }

      setActiveHomeSection(currentSection);
    };

    const releaseSpyLock = () => {
      scrollSpyLockRef.current.until = 0;
    };

    window.addEventListener('scroll', handleScrollSpy, { passive: true });
    window.addEventListener('resize', handleScrollSpy, { passive: true });
    window.addEventListener('wheel', releaseSpyLock, { passive: true });
    window.addEventListener('touchstart', releaseSpyLock, { passive: true });
    handleScrollSpy();
    return () => {
      window.removeEventListener('scroll', handleScrollSpy);
      window.removeEventListener('resize', handleScrollSpy);
      window.removeEventListener('wheel', releaseSpyLock);
      window.removeEventListener('touchstart', releaseSpyLock);
    };
  }, [currentView]);

  const activeContextKey = useMemo(() => {
    if (currentView === 'home') return activeHomeSection;
    return VIEW_TO_CONTEXT[currentView] || null;
  }, [currentView, activeHomeSection]);

  const showUpdatesSidebar = VIEWS_WITH_UPDATES.has(currentView);

  const handleNavigate = (view, targetSectionId = null, options = {}) => {
    if (view === 'home' && targetSectionId) {
      setActiveHomeSection(targetSectionId);
      scrollSpyLockRef.current.until = Date.now() + 950;
      if (currentView !== 'home') {
        setCurrentView('home');
        setTimeout(() => {
          const el = document.getElementById(targetSectionId);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 120);
      } else {
        const el = document.getElementById(targetSectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
      return;
    }

    if (view === 'home') {
      scrollSpyLockRef.current.until = Date.now() + 650;
      setActiveHomeSection(null);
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
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <AdminPage />
          </div>
        ) : (
          <div className="max-w-[1440px] mx-auto px-3 sm:px-5 lg:px-6 flex flex-col lg:flex-row gap-6 items-start">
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
              {currentView === 'tacharut' && <TacharutPage />}
              {currentView === 'contact' && <ContactPage />}
            </div>
          </div>
        )}
      </main>

      {/* אייקון מקפץ עם חץ למטה - מופיע רק בראש העמוד הראשי לפני שההתראות גלויות */}
      {currentView === 'home' && showScrollToUpdatesHint && (
        <button
          type="button"
          onClick={() => {
            const el = document.getElementById('updates-feed-anchor');
            if (el) {
              el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
          }}
          className="fixed bottom-6 right-6 z-40 animate-bounce flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-gradient-to-br from-[#1b2557] to-[#0f1c3c] text-[#e2c27a] border-2 border-[#c9a24a] shadow-2xl cursor-pointer hover:brightness-110 transition-all"
          title="גלול למטה לצפייה בכל ההתראות והעדכונים"
          aria-label="גלול למטה לצפייה בכל ההתראות"
        >
          <span className="relative flex items-center justify-center">
            <Bell className="w-5 h-5" />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 border border-[#0f1c3c] animate-pulse" />
          </span>
          <span className="text-xs font-black tracking-wide whitespace-nowrap">
            לכל ההתראות
          </span>
          <ArrowDown className="w-4 h-4 stroke-[2.5]" />
        </button>
      )}

      {/* פוטר המערכת האותנטי */}
      <Footer onNavigate={handleNavigate} />
    </div>
  );
}
