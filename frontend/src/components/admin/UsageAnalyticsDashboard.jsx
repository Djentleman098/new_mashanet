import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Activity,
  Users,
  Clock,
  Calendar,
  Flame,
  BarChart3,
  RefreshCw,
  TrendingUp,
  Globe,
  Loader2,
} from 'lucide-react';
import { api } from '../../api/axiosClient';

const PAGE_NAMES_HE = {
  home: 'דף הבית',
  torah: 'מאגר הידע (תורה)',
  hatmaa: 'הדרכה והטמעה',
  segal: 'סגל ופקודות',
  koad: 'דבר המפקד',
  tachkirim: 'תחקירים ולמידה',
  maarachot: 'מערכות',
  moreshet: 'מורשת החיל',
  moreshet_book: 'ספר המורשת החיילי',
  yizkor: 'יזכור',
  gallery: 'גלריית תמונות',
  tacharut: 'ליגת המשא״ן',
  contact: 'צור קשר',
  asmachta: 'אסמכתאות',
  bikoret: 'ביקורת כשירות',
  admin: 'ניהול ומנהלן',
};

function formatDuration(totalSeconds) {
  if (!totalSeconds || totalSeconds <= 0) return '-';
  const mins = Math.floor(totalSeconds / 60);
  const remainingSecs = Math.round(totalSeconds % 60);
  if (mins === 0) return `${remainingSecs} שנ'`;
  if (mins < 60) {
    return remainingSecs > 0 ? `${mins} דק' ו-${remainingSecs} שנ'` : `${mins} דק'`;
  }
  const hours = Math.floor(mins / 60);
  const remainingMins = mins % 60;
  return remainingMins > 0 ? `${hours} שע' ו-${remainingMins} דק'` : `${hours} שעות`;
}

export const UsageAnalyticsDashboard = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [timeFilter, setTimeFilter] = useState('month'); // 'today' | 'month' | 'custom'
  const [metricMode, setMetricMode] = useState('total'); // 'total' | 'unique'

  // Custom date range inputs (YYYY-MM-DD)
  const todayStr = new Date().toISOString().slice(0, 10);
  const thirtyDaysAgoStr = new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString().slice(0, 10);
  const [customStart, setCustomStart] = useState(thirtyDaysAgoStr);
  const [customEnd, setCustomEnd] = useState(todayStr);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.crud.list('usage_logs');
      setLogs(Array.isArray(data) ? data : []);
    } catch {
      setLogs([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  // Filter logs by selected date range
  const filteredLogs = useMemo(() => {
    const now = new Date();
    let minTime = 0;
    let maxTime = Infinity;

    if (timeFilter === 'today') {
      const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      minTime = startOfDay.getTime();
    } else if (timeFilter === 'month') {
      minTime = now.getTime() - 30 * 24 * 3600 * 1000;
    } else if (timeFilter === 'custom') {
      if (customStart) {
        minTime = new Date(`${customStart}T00:00:00`).getTime() || 0;
      }
      if (customEnd) {
        maxTime = new Date(`${customEnd}T23:59:59.999`).getTime() || Infinity;
      }
    }

    return logs.filter((log) => {
      const logTime = new Date(log.created_at || log.updated_at || 0).getTime();
      return logTime >= minTime && logTime <= maxTime;
    });
  }, [logs, timeFilter, customStart, customEnd]);

  // Metrics computation
  const stats = useMemo(() => {
    const sessionRows = filteredLogs.filter(
      (l) => l.action_type === 'session_start' || l.action_type === 'session'
    );
    const pageViewRows = filteredLogs.filter((l) => l.action_type === 'page_view');

    // Unique active users in the range
    const uniqueUsernames = new Set(
      filteredLogs.map((l) => (l.username || '').trim()).filter(Boolean)
    );
    const uniqueUserCount = uniqueUsernames.size;

    // 1. Total Entrances / Visits
    let entranceCount = 0;
    if (metricMode === 'unique') {
      const usersWithSession = new Set(
        sessionRows.map((l) => (l.username || '').trim()).filter(Boolean)
      );
      entranceCount = usersWithSession.size;
    } else {
      entranceCount = sessionRows.length;
    }

    // 2. Average Session Duration
    // Filter rows that have duration_seconds recorded and positive
    // Cap at 1800s (30 mins) to prevent old overnight zombie sessions from distorting averages
    const MAX_REALISTIC_SESSION_SEC = 1800;
    const rowsWithDuration = sessionRows.filter(
      (l) => typeof l.duration_seconds === 'number' && l.duration_seconds > 0
    );

    let avgDurationSec = 0;
    let measuredUsersCount = 0;
    if (rowsWithDuration.length > 0) {
      if (metricMode === 'unique') {
        // שלב 1: חישוב ממוצע סשנים פר משתמש (User-level average)
        const userDurationsMap = new Map();
        rowsWithDuration.forEach((l) => {
          const u = (l.username || 'אורח').trim().toLowerCase();
          if (!userDurationsMap.has(u)) userDurationsMap.set(u, []);
          const cleanSec = Math.min(l.duration_seconds, MAX_REALISTIC_SESSION_SEC);
          userDurationsMap.get(u).push(cleanSec);
        });
        measuredUsersCount = userDurationsMap.size;

        // שלב 2: חישוב ממוצע רגיל בין כל המשתמשים
        const userAverages = Array.from(userDurationsMap.values()).map(
          (arr) => arr.reduce((a, b) => a + b, 0) / arr.length
        );
        avgDurationSec =
          userAverages.length > 0
            ? Math.round(userAverages.reduce((a, b) => a + b, 0) / userAverages.length)
            : 0;
      } else {
        const totalDuration = rowsWithDuration.reduce(
          (acc, l) => acc + Math.min(l.duration_seconds, MAX_REALISTIC_SESSION_SEC),
          0
        );
        avgDurationSec = Math.round(totalDuration / rowsWithDuration.length);
      }
    }

    // 3. Hot Areas / Most Visited Pages
    const pageMap = new Map();
    if (metricMode === 'unique') {
      // Map page -> Set of unique usernames
      pageViewRows.forEach((l) => {
        const page = (l.page_name || 'home').trim();
        const user = (l.username || '').trim();
        if (!pageMap.has(page)) pageMap.set(page, new Set());
        if (user) pageMap.get(page).add(user);
      });
    } else {
      // Map page -> Total hit count
      pageViewRows.forEach((l) => {
        const page = (l.page_name || 'home').trim();
        pageMap.set(page, (pageMap.get(page) || 0) + 1);
      });
    }

    const pageStatsList = Array.from(pageMap.entries()).map(([rawKey, val]) => {
      const count = metricMode === 'unique' ? val.size : val;
      const label = PAGE_NAMES_HE[rawKey] || rawKey;
      return { rawKey, label, count };
    });

    pageStatsList.sort((a, b) => b.count - a.count);

    const maxPageCount = pageStatsList.length > 0 ? pageStatsList[0].count : 1;
    const totalPageViews = pageStatsList.reduce((acc, p) => acc + p.count, 0);

    return {
      entranceCount,
      uniqueUserCount,
      avgDurationSec,
      measuredSessionsCount: rowsWithDuration.length,
      measuredUsersCount,
      totalPageViews,
      pageStatsList,
      maxPageCount,
    };
  }, [filteredLogs, metricMode]);

  return (
    <div
      className="bg-white border-2 border-[#c9a24a]/30 rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col gap-5 text-right transition-all"
      dir="rtl"
    >
      {/* Top Header & Filter Controls Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200/80">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#0f1c3c] text-[#e2c27a] flex items-center justify-center shadow-xs">
              <BarChart3 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-base sm:text-lg text-[#0f1c3c] font-serif">
                דשבורד ניתוח שימושיות ומדדי פעילות
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                נתוני כניסות, זמני שהייה ופילוח הדפים הנצפים ביותר במערכת
              </p>
            </div>
          </div>
        </div>

        {/* Filter Controls Bar */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Mode Segmented Toggle */}
          <div className="inline-flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-bold shadow-2xs">
            <button
              type="button"
              onClick={() => setMetricMode('total')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                metricMode === 'total'
                  ? 'bg-[#0f1c3c] text-[#e2c27a] shadow-xs'
                  : 'text-slate-600 hover:text-[#0f1c3c]'
              }`}
            >
              סך הכל
            </button>
            <button
              type="button"
              onClick={() => setMetricMode('unique')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                metricMode === 'unique'
                  ? 'bg-[#0f1c3c] text-[#e2c27a] shadow-xs'
                  : 'text-slate-600 hover:text-[#0f1c3c]'
              }`}
            >
              <Users className="w-3 h-3" />
              <span>משתמשים ייחודיים</span>
            </button>
          </div>

          {/* Time Filter Pills */}
          <div className="inline-flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-semibold shadow-2xs">
            <button
              type="button"
              onClick={() => setTimeFilter('today')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                timeFilter === 'today'
                  ? 'bg-white text-[#0f1c3c] font-bold shadow-2xs border border-slate-200'
                  : 'text-slate-600 hover:text-[#0f1c3c]'
              }`}
            >
              היום
            </button>
            <button
              type="button"
              onClick={() => setTimeFilter('month')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                timeFilter === 'month'
                  ? 'bg-white text-[#0f1c3c] font-bold shadow-2xs border border-slate-200'
                  : 'text-slate-600 hover:text-[#0f1c3c]'
              }`}
            >
              החודש (30 יום)
            </button>
            <button
              type="button"
              onClick={() => setTimeFilter('custom')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                timeFilter === 'custom'
                  ? 'bg-white text-[#0f1c3c] font-bold shadow-2xs border border-slate-200'
                  : 'text-slate-600 hover:text-[#0f1c3c]'
              }`}
            >
              <Calendar className="w-3 h-3" />
              <span>טווח מותאם</span>
            </button>
          </div>

          {/* Refresh Button */}
          <button
            type="button"
            onClick={fetchLogs}
            disabled={loading}
            className="p-2 rounded-xl bg-white border border-slate-200 hover:border-[#c9a24a] text-slate-600 hover:text-[#0f1c3c] shadow-2xs transition-colors cursor-pointer"
            title="רענון נתוני ניטור"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#c9a24a]' : ''}`} />
          </button>
        </div>
      </div>

      {/* Custom Date Range Row (Rendered only when 'custom' is active) */}
      {timeFilter === 'custom' && (
        <div className="flex flex-wrap items-center gap-3 bg-[#f8fafc] border border-slate-200 rounded-xl p-3 text-xs">
          <span className="font-bold text-slate-700 flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5 text-[#0f1c3c]" />
            <span>בחירת טווח תאריכים:</span>
          </span>
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500">מתאריך:</span>
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="bg-white border border-slate-300 rounded-lg px-2.5 py-1 text-xs outline-none focus:border-[#c9a24a]"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500">עד תאריך:</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="bg-white border border-slate-300 rounded-lg px-2.5 py-1 text-xs outline-none focus:border-[#c9a24a]"
            />
          </div>
        </div>
      )}

      {/* KPI Hero Stat Tiles - 2 Focused Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Tile 1: Visits / Entrances */}
        <div className="bg-[#f4f7fb] border border-[#cad5e8] rounded-2xl p-5 flex flex-col justify-between shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold mb-1">
            <span>{metricMode === 'unique' ? 'כניסות משתמשים ייחודיים' : 'סך כל הכניסות לאתר'}</span>
            <Globe className="w-4 h-4 text-[#1b2557]" />
          </div>
          <div className="text-3xl sm:text-4xl font-black font-serif text-[#0f1c3c] tracking-tight">
            {loading ? (
              <Loader2 className="w-7 h-7 animate-spin text-[#c9a24a]" />
            ) : (
              stats.entranceCount.toLocaleString('he-IL')
            )}
          </div>
        </div>

        {/* Tile 2: Average Session Duration */}
        <div className="bg-[#fcf9f2] border border-[#e5dec9] rounded-2xl p-5 flex flex-col justify-between shadow-2xs">
          <div className="flex items-center justify-between text-[#8c6b1f] text-xs font-bold mb-1">
            <span>{metricMode === 'unique' ? 'ממוצע זמן פר משתמש' : 'ממוצע זמן סשן (מדוד)'}</span>
            <Clock className="w-4 h-4 text-[#8c6b1f]" />
          </div>
          <div className="text-3xl sm:text-4xl font-black font-serif text-[#0f1c3c] tracking-tight">
            {loading ? (
              <Loader2 className="w-7 h-7 animate-spin text-[#c9a24a]" />
            ) : (
              formatDuration(stats.avgDurationSec)
            )}
          </div>
          <div className="text-xs text-slate-500 mt-2.5 pt-2.5 border-t border-[#e5dec9]/80 flex items-center justify-between">
            <span>
              {metricMode === 'unique' ? 'משתמשים מדודים שנכללו:' : 'סשנים מדודים שנכללו:'}
            </span>
            <strong className="text-[#8c6b1f] font-bold">
              {metricMode === 'unique'
                ? `${stats.measuredUsersCount} משתמשים`
                : `${stats.measuredSessionsCount} סשנים`}
            </strong>
          </div>
        </div>
      </div>

      {/* Hot Areas Breakdown - Horizontal Progress Bars Chart */}
      <div className="bg-[#f8fafc] border border-slate-200 rounded-2xl p-5 flex flex-col gap-3 shadow-2xs">
        <div className="flex items-center justify-between pb-2 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <Flame className="w-4 h-4 text-amber-600" />
            <h4 className="font-bold text-sm text-[#0f1c3c]">
              האזורים החמים באתר — עמודים מובילים לפי תנועה
            </h4>
          </div>
          <span className="text-[11.5px] font-semibold text-slate-500">
            {metricMode === 'unique' ? 'מדד: משתמשים ייחודיים' : 'מדד: כמות כניסות כוללת'}
          </span>
        </div>

        {loading ? (
          <div className="py-8 flex items-center justify-center gap-2 text-slate-400 text-xs">
            <Loader2 className="w-4 h-4 animate-spin text-[#c9a24a]" />
            <span>טוען נתונים...</span>
          </div>
        ) : stats.pageStatsList.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400">
            לא תועדה פעילות בטווח התאריכים הנבחר.
          </div>
        ) : (
          <div className="space-y-2.5 pt-1">
            {stats.pageStatsList.slice(0, 10).map((item, idx) => {
              const pct = Math.round((item.count / stats.maxPageCount) * 100);
              const shareOfTotal =
                stats.totalPageViews > 0
                  ? Math.round((item.count / stats.totalPageViews) * 100)
                  : 0;

              return (
                <div key={item.rawKey} className="group flex flex-col gap-1">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-slate-200/80 text-[#0f1c3c] text-[10px] font-bold flex items-center justify-center font-mono">
                        {idx + 1}
                      </span>
                      <span className="text-[#0f1c3c] font-bold">{item.label}</span>
                    </div>

                    <div className="flex items-center gap-2 font-mono text-[11.5px] text-slate-600">
                      <span className="font-bold text-[#0f1c3c]">
                        {item.count.toLocaleString('he-IL')}{' '}
                        <span className="font-sans text-[11px] font-normal text-slate-500">
                          {metricMode === 'unique' ? 'משתמשים' : 'כניסות'}
                        </span>
                      </span>
                      <span className="text-slate-400">({shareOfTotal}%)</span>
                    </div>
                  </div>

                  {/* Horizontal Bar with 4px rounded end as per dataviz standard */}
                  <div className="w-full h-3 bg-slate-200/80 rounded-full overflow-hidden flex">
                    <div
                      style={{ width: `${pct}%` }}
                      className={`h-full rounded-r-full transition-all duration-500 ${
                        idx === 0
                          ? 'bg-gradient-to-l from-[#c9a24a] to-[#0f1c3c]'
                          : idx === 1
                          ? 'bg-gradient-to-l from-[#d4af37] to-[#1b2557]'
                          : 'bg-gradient-to-l from-[#e2c27a] to-[#2a6e9c]'
                      }`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
