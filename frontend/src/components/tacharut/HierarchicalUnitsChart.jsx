import React, { useState, useEffect, useMemo } from 'react';
import { BarChart3, ChevronLeft, RotateCcw, Layers, Loader2 } from 'lucide-react';
import { api } from '../../api/axiosClient';

const LEVEL_NAMES = ['פיקודים', 'אוגדות / זרועות', 'חטיבות ומחוזות', 'גדודים ויחידות קצה'];

export const HierarchicalUnitsChart = () => {
  const [tree, setTree] = useState([]);
  const [loading, setLoading] = useState(true);
  const [path, setPath] = useState([]); // Array of selected parent nodes
  const [hoveredId, setHoveredId] = useState(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await api.loader.loadScreen('screen_tacharut');
        if (mounted) {
          setTree(res.data?.league_tree || []);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const currentNodes = useMemo(() => {
    if (path.length === 0) return tree;
    const last = path[path.length - 1];
    return last?.children || [];
  }, [tree, path]);

  const sortedNodes = useMemo(() => {
    return [...currentNodes].sort((a, b) => b.score - a.score);
  }, [currentNodes]);

  const avgScore = useMemo(() => {
    if (sortedNodes.length === 0) return 0;
    const sum = sortedNodes.reduce((acc, n) => acc + n.score, 0);
    return (sum / sortedNodes.length).toFixed(1);
  }, [sortedNodes]);

  const topUnit = sortedNodes[0] || null;
  const currentLevelLabel = LEVEL_NAMES[Math.min(path.length, LEVEL_NAMES.length - 1)];

  const handleDrillDown = (node) => {
    if (node.children && node.children.length > 0) {
      setPath((prev) => [...prev, node]);
      setHoveredId(null);
    }
  };

  const handleBreadcrumbClick = (index) => {
    if (index === -1) {
      setPath([]);
    } else {
      setPath((prev) => prev.slice(0, index + 1));
    }
  };

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-12 flex flex-col items-center justify-center gap-2 text-slate-400 text-xs">
        <Loader2 className="w-6 h-6 animate-spin text-[#c9a24a]" />
        <span>טוען נתוני דירוג ליגת המשא״ן...</span>
      </div>
    );
  }

  return (
    <section
      className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden"
      dir="rtl"
      aria-label="גרף ציוני יחידות היררכי - ליגת המשא״ן"
    >
      {/* Top Bar: Title, Breadcrumb & Up Navigation */}
      <div className="p-5 sm:p-6 border-b border-slate-200 bg-gradient-to-l from-[#fbfaf6] to-white flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-[#8c6b1f] mb-1">
            <BarChart3 className="w-4 h-4" />
            <span>ליגת המשא״ן · מדד מצוינות היררכי ({currentLevelLabel})</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#0f1c3c] font-serif">
            דירוג ציונים לפי יחידות
          </h2>
        </div>

        {/* Summary KPI Strip */}
        <div className="flex items-center gap-5 text-xs border-t md:border-t-0 pt-3 md:pt-0 border-slate-200">
          <div>
            <span className="text-slate-500 block">ממוצע רמה</span>
            <b className="text-base font-bold text-[#0f1c3c] font-mono tabular-nums"><bdi dir="ltr">{avgScore}</bdi></b>
          </div>
          <div className="h-7 w-px bg-slate-200" aria-hidden="true" />
          <div>
            <span className="text-slate-500 block">יחידה מובילה</span>
            <b className="text-sm font-bold text-[#8c6b1f] truncate max-w-[160px] block">
              {topUnit ? `${topUnit.name} (${topUnit.score})` : '—'}
            </b>
          </div>
        </div>
      </div>

      {/* Hierarchical Breadcrumb Bar */}
      <div className="px-5 sm:px-6 py-3 bg-[#F8FAFC] border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <nav className="flex items-center gap-1.5 flex-wrap text-xs" aria-label="מסלול היררכיה">
          <button
            type="button"
            onClick={() => handleBreadcrumbClick(-1)}
            className={`px-2.5 py-1 rounded-md font-bold transition-colors cursor-pointer ${
              path.length === 0
                ? 'bg-[#0f1c3c] text-[#e2c27a]'
                : 'text-slate-600 hover:text-[#0f1c3c] hover:bg-slate-200/70'
            }`}
          >
            כלל צה״ל (פיקודים)
          </button>

          {path.map((node, idx) => {
            const isLast = idx === path.length - 1;
            return (
              <React.Fragment key={node.id}>
                <ChevronLeft className="w-3.5 h-3.5 text-slate-400" />
                <button
                  type="button"
                  onClick={() => handleBreadcrumbClick(idx)}
                  className={`px-2.5 py-1 rounded-md font-bold transition-colors cursor-pointer ${
                    isLast
                      ? 'bg-[#0f1c3c] text-[#e2c27a]'
                      : 'text-slate-600 hover:text-[#0f1c3c] hover:bg-slate-200/70'
                  }`}
                >
                  {node.name}
                </button>
              </React.Fragment>
            );
          })}
        </nav>

        {path.length > 0 && (
          <button
            type="button"
            onClick={() => handleBreadcrumbClick(path.length - 2)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-300 text-[#0f1c3c] rounded-lg text-xs font-bold cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#8c6b1f]" />
            <span>חזרה רמה אחת למעלה</span>
          </button>
        )}
      </div>

      {/* Bar Chart Area */}
      <div className="p-5 sm:p-7">
        <div className="flex items-center justify-between mb-4 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Layers className="w-3.5 h-3.5 text-[#c9a24a]" />
            <span>לחצו על עמודת יחידה כדי לצלול לרמה הפיקודית שמתחתיה</span>
          </span>
          <span className="font-mono tabular-nums text-[11px]">סולם ציון: 0–100</span>
        </div>

        {/* Responsive Bar Chart Canvas */}
        <div className="relative pt-8 pb-2 px-2 sm:px-4 bg-[#fbfaf6] border border-slate-200/80 rounded-xl">
          {/* Y-Axis Gridlines (60..100 visual range mapped cleanly 0..100%) */}
          <div className="relative h-64 sm:h-72 flex items-end gap-3 sm:gap-6 justify-around">
            {/* Horizontal Reference Lines */}
            {[100, 90, 80, 70].map((mark) => {
              const bottomPct = Math.max(0, Math.min(100, ((mark - 60) / 40) * 100));
              return (
                <div
                  key={mark}
                  style={{ bottom: `${bottomPct}%` }}
                  className="absolute inset-x-0 border-t border-dashed border-slate-300/80 pointer-events-none flex items-center"
                >
                  <span className="text-[10px] font-mono tabular-nums text-slate-400 bg-[#fbfaf6] px-1 -translate-y-2">
                    {mark}
                  </span>
                </div>
              );
            })}

            {/* Bars */}
            {sortedNodes.map((node, index) => {
              const hasChildren = Boolean(node.children && node.children.length > 0);
              // Map score (e.g. 60-100) to bar height % so differences between 87 and 97 are super readable
              const heightPct = Math.max(12, Math.min(98, ((node.score - 60) / 40) * 100));
              const isTop = index === 0;
              const isHovered = hoveredId === node.id;

              const barColorClass =
                node.score >= 94
                  ? 'from-[#1b2557] via-[#13224e] to-[#0f1c3c] border-[#c9a24a]'
                  : node.score >= 90
                  ? 'from-[#1d4ed8] to-[#1e3a8a] border-[#93c5fd]'
                  : 'from-amber-600 to-amber-700 border-amber-400';

              return (
                <div
                  key={node.id}
                  onMouseEnter={() => setHoveredId(node.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => handleDrillDown(node)}
                  className={`relative z-10 flex-1 max-w-[120px] h-full flex flex-col justify-end items-center group ${
                    hasChildren ? 'cursor-pointer' : 'cursor-default'
                  }`}
                >
                  {/* Score Value Above Bar */}
                  <div className="mb-1.5 text-center transition-transform duration-150">
                    <span className="block text-xs sm:text-sm font-bold font-mono tabular-nums text-[#0f1c3c]">
                      <bdi dir="ltr">{Number(node.score || 0).toFixed(1)}</bdi>
                    </span>
                    {node.delta && (
                      <span
                        className={`text-[10px] font-mono tabular-nums font-semibold ${
                          String(node.delta).startsWith('-') ? 'text-red-600' : 'text-emerald-700'
                        }`}
                      >
                        <bdi dir="ltr">{node.delta}</bdi>
                      </span>
                    )}
                  </div>

                  {/* Bar Column */}
                  <div
                    style={{ height: `${heightPct}%` }}
                    className={`w-full max-w-[68px] rounded-t-xl border-t-2 border-x bg-gradient-to-b ${barColorClass} shadow-sm transition-all duration-300 relative flex flex-col items-center justify-between py-2 ${
                      isHovered ? 'brightness-110 shadow-md -translate-y-0.5' : ''
                    }`}
                  >
                    {isTop && (
                      <span className="text-[10px] font-bold text-[#e2c27a] px-1">
                        מקום 1
                      </span>
                    )}
                    {hasChildren && (
                      <span className="mt-auto text-[10px] font-bold text-white/90 bg-white/15 px-1.5 py-0.5 rounded opacity-85 group-hover:opacity-100 whitespace-nowrap">
                        פירוט ({node.children.length})
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* X-Axis Unit Labels Row */}
          <div className="mt-3 pt-3 border-t border-slate-300 flex items-start justify-around gap-2 sm:gap-6">
            {sortedNodes.map((node) => {
              const hasChildren = Boolean(node.children && node.children.length > 0);
              return (
                <button
                  key={node.id}
                  type="button"
                  disabled={!hasChildren}
                  onClick={() => handleDrillDown(node)}
                  className={`flex-1 max-w-[120px] text-center px-1 ${
                    hasChildren ? 'cursor-pointer hover:text-[#8c6b1f]' : 'cursor-default'
                  }`}
                >
                  <span className="block text-xs font-bold text-[#0f1c3c] leading-tight">
                    {node.name}
                  </span>
                  <span className="block text-[10px] text-slate-500 mt-0.5">
                    {node.level}
                    {hasChildren ? ' · פתח תת-רמה' : ' · יחידת קצה'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
