import React, { useState, useEffect, useMemo } from 'react';
import {
  Award,
  ShieldCheck,
  AlertTriangle,
  FileCheck2,
  Loader2,
  Download,
  FileText,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import { api } from '../../api/axiosClient';
import { triggerDocumentDownload } from '../../utils/fileActions';

const STATUS_CONFIG = {
  'ביקורת לחיוב': {
    label: 'ביקורת לחיוב',
    icon: Award,
    textColor: 'text-emerald-800',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    activeTabClass: 'bg-emerald-700 text-white border-emerald-800',
  },
  'ביקורת תקינה': {
    label: 'ביקורת תקינה',
    icon: ShieldCheck,
    textColor: 'text-sky-800',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
    activeTabClass: 'bg-sky-700 text-white border-sky-800',
  },
  'ביקורת לשלילה': {
    label: 'ביקורת לשלילה',
    icon: AlertTriangle,
    textColor: 'text-red-800',
    badgeClass: 'bg-red-50 text-red-800 border-red-200',
    activeTabClass: 'bg-red-700 text-white border-red-800',
  },
};

export const AcaInspectionBoard = () => {
  const [inspections, setInspections] = useState([]);
  const [lookupCommands, setLookupCommands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [selectedCommand, setSelectedCommand] = useState('all');
  const [sortConfig, setSortConfig] = useState(null); // { key, direction: 'asc' | 'desc' }

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await api.loader.loadScreen('screen_tacharut');
        if (mounted) {
          setInspections(res.data?.aca_inspections || []);
          setLookupCommands(res.lookups?.commands || []);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const counts = useMemo(() => {
    return {
      all: inspections.length,
      'ביקורת לחיוב': inspections.filter((i) => i.status === 'ביקורת לחיוב').length,
      'ביקורת תקינה': inspections.filter((i) => i.status === 'ביקורת תקינה').length,
      'ביקורת לשלילה': inspections.filter((i) => i.status === 'ביקורת לשלילה').length,
    };
  }, [inspections]);

  const commands = useMemo(() => {
    const fromLookups = (lookupCommands || []).map((c) =>
      typeof c === 'object' && c !== null ? c.title || c.pkd || '' : c
    );
    const fromInspections = (inspections || []).map((i) =>
      typeof i.command === 'object' && i.command !== null
        ? i.command.title || i.command.pkd || ''
        : i.command || i.unit?.pkd || ''
    );
    const merged = [...fromLookups, ...fromInspections]
      .filter((c) => typeof c === 'string' && c.trim() !== '' && c !== 'לא משויך');
    return [...new Set(merged)];
  }, [lookupCommands, inspections]);

  const filteredInspections = useMemo(() => {
    return inspections.filter((item) => {
      if (selectedStatus !== 'all' && item.status !== selectedStatus) return false;
      if (selectedCommand !== 'all') {
        const itemCmd =
          typeof item.command === 'object' && item.command !== null
            ? item.command.title || item.command.pkd || ''
            : item.command || item.unit?.pkd || '';
        if (itemCmd !== selectedCommand) return false;
      }
      return true;
    });
  }, [inspections, selectedStatus, selectedCommand]);

  const handleSortToggle = (key) => {
    setSortConfig((prev) => {
      if (!prev || prev.key !== key) return { key, direction: 'asc' };
      if (prev.direction === 'asc') return { key, direction: 'desc' };
      return null;
    });
  };

  const sortedInspections = useMemo(() => {
    if (!sortConfig) return filteredInspections;
    const { key, direction } = sortConfig;
    const dir = direction === 'asc' ? 1 : -1;

    return [...filteredInspections].sort((a, b) => {
      let va = '';
      let vb = '';

      if (key === 'status') {
        va = a.status || '';
        vb = b.status || '';
      } else if (key === 'unit') {
        va = a.unitName || a.unit?.unit || a.title || '';
        vb = b.unitName || b.unit?.unit || b.title || '';
      } else if (key === 'hierarchy') {
        va = a.hierarchy || a.unit?.pkd || '';
        vb = b.hierarchy || b.unit?.pkd || '';
      } else if (key === 'findings') {
        va = a.findings || a.description || '';
        vb = b.findings || b.description || '';
      } else if (key === 'date') {
        const msA = new Date(a.assessment_date || a.date || a.created_at || 0).getTime();
        const msB = new Date(b.assessment_date || b.date || b.created_at || 0).getTime();
        return (msA - msB) * dir;
      } else if (key === 'score') {
        const scA = a.score != null ? Number(a.score) : -1;
        const scB = b.score != null ? Number(b.score) : -1;
        return (scA - scB) * dir;
      }

      return String(va).localeCompare(String(vb), 'he', { numeric: true }) * dir;
    });
  }, [filteredInspections, sortConfig]);

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-10 flex flex-col items-center justify-center gap-2 text-slate-400 text-xs">
        <Loader2 className="w-5 h-5 animate-spin text-[#c9a24a]" />
        <span>טוען תוצאות ביקורות אכ״א...</span>
      </div>
    );
  }

  return (
    <section
      className="aca-inspection-board bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden"
      dir="rtl"
      aria-label="ביקורת אכ״א - סיווג יחידות"
    >
      {/* Header */}
      <div className="p-4 sm:px-6 border-b border-slate-200 bg-gradient-to-l from-[#fbfaf6] to-white flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-[#8c6b1f] mb-0.5">
            <FileCheck2 className="w-4 h-4" />
            <span>ענף ביקורת אכ״א · סיכום ממצאים וסיווג יחידות</span>
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-[#0f1c3c] font-serif">
            ביקורת אכ״א — התפלגות יחידות לפי תוצאה
          </h2>
        </div>

        {/* Summary Counters */}
        <div className="flex items-center gap-4 text-xs tabular-nums flex-wrap">
          <div className="flex items-center gap-1.5 text-emerald-800 font-semibold">
            <Award className="w-4 h-4" />
            <span>לחיוב: <bdi dir="ltr">{counts['ביקורת לחיוב']}</bdi></span>
          </div>
          <span className="text-slate-300" aria-hidden="true">|</span>
          <div className="flex items-center gap-1.5 text-sky-800 font-semibold">
            <ShieldCheck className="w-4 h-4" />
            <span>תקינה: <bdi dir="ltr">{counts['ביקורת תקינה']}</bdi></span>
          </div>
          <span className="text-slate-300" aria-hidden="true">|</span>
          <div className="flex items-center gap-1.5 text-red-800 font-semibold">
            <AlertTriangle className="w-4 h-4" />
            <span>לשלילה: <bdi dir="ltr">{counts['ביקורת לשלילה']}</bdi></span>
          </div>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="px-4 sm:px-6 py-3 bg-[#F8FAFC] border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 flex-wrap min-w-0">
          <button
            type="button"
            onClick={() => setSelectedStatus('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors duration-150 cursor-pointer whitespace-nowrap tabular-nums ${
              selectedStatus === 'all'
                ? 'bg-[#0f1c3c] text-[#e2c27a] border-[#c9a24a] shadow-xs'
                : 'bg-white text-slate-700 border-slate-300 hover:border-[#c9a24a]'
            }`}
          >
            כל היחידות (<bdi dir="ltr">{counts.all}</bdi>)
          </button>

          {(['ביקורת לחיוב', 'ביקורת תקינה', 'ביקורת לשלילה']).map((statusKey) => {
            const cfg = STATUS_CONFIG[statusKey];
            const Icon = cfg.icon;
            const isActive = selectedStatus === statusKey;
            return (
              <button
                key={statusKey}
                type="button"
                onClick={() => setSelectedStatus(statusKey)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors duration-150 cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap tabular-nums ${
                  isActive
                    ? cfg.activeTabClass
                    : 'bg-white text-slate-700 border-slate-300 hover:border-slate-400'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{cfg.label} (<bdi dir="ltr">{counts[statusKey]}</bdi>)</span>
              </button>
            );
          })}
        </div>

        <div className="shrink-0">
          <select
            value={selectedCommand}
            onChange={(e) => setSelectedCommand(e.target.value)}
            aria-label="סינון לפי פיקוד"
            className="aca-command-select bg-white border border-slate-300 focus:border-[#c9a24a] rounded-lg text-xs font-bold text-[#0f1c3c] outline-none cursor-pointer"
          >
            <option value="all">כל הפיקודים</option>
            {commands.map((c) => {
              const cmdName = typeof c === 'object' && c !== null ? c.title || c.name || '' : String(c);
              return (
                <option key={cmdName} value={cmdName}>
                  {cmdName}
                </option>
              );
            })}
          </select>
        </div>
      </div>

      {/* Slim Compact Table fitted to 100% width with zero horizontal scrolling */}
      <div className="w-full">
        {sortedInspections.length > 0 ? (
          <table className="aca-table w-full table-fixed text-right text-xs border-collapse">
            <thead className="bg-[#F8FAFC] border-b border-slate-200 text-slate-500 font-bold">
              <tr>
                <th
                  onClick={() => handleSortToggle('status')}
                  className="py-2 px-3 w-[112px] select-none cursor-pointer hover:bg-slate-100 transition-colors"
                >
                  <div className="inline-flex items-center gap-1">
                    <span>סיווג</span>
                    {sortConfig?.key === 'status' ? (
                      sortConfig.direction === 'asc' ? <ArrowUp className="w-3 h-3 text-[#c9a24a]" /> : <ArrowDown className="w-3 h-3 text-[#c9a24a]" />
                    ) : (
                      <ArrowUpDown className="w-3 h-3 text-slate-300 opacity-60" />
                    )}
                  </div>
                </th>
                <th
                  onClick={() => handleSortToggle('unit')}
                  className="py-2 px-3 w-[18%] select-none cursor-pointer hover:bg-slate-100 transition-colors"
                >
                  <div className="inline-flex items-center gap-1">
                    <span>יחידה</span>
                    {sortConfig?.key === 'unit' ? (
                      sortConfig.direction === 'asc' ? <ArrowUp className="w-3 h-3 text-[#c9a24a]" /> : <ArrowDown className="w-3 h-3 text-[#c9a24a]" />
                    ) : (
                      <ArrowUpDown className="w-3 h-3 text-slate-300 opacity-60" />
                    )}
                  </div>
                </th>
                <th
                  onClick={() => handleSortToggle('hierarchy')}
                  className="py-2 px-3 hidden lg:table-cell w-[16%] select-none cursor-pointer hover:bg-slate-100 transition-colors"
                >
                  <div className="inline-flex items-center gap-1">
                    <span>שיוך פיקודי</span>
                    {sortConfig?.key === 'hierarchy' ? (
                      sortConfig.direction === 'asc' ? <ArrowUp className="w-3 h-3 text-[#c9a24a]" /> : <ArrowDown className="w-3 h-3 text-[#c9a24a]" />
                    ) : (
                      <ArrowUpDown className="w-3 h-3 text-slate-300 opacity-60" />
                    )}
                  </div>
                </th>
                <th
                  onClick={() => handleSortToggle('findings')}
                  className="py-2 px-3 hidden sm:table-cell select-none cursor-pointer hover:bg-slate-100 transition-colors"
                >
                  <div className="inline-flex items-center gap-1">
                    <span>ממצאים עיקריים</span>
                    {sortConfig?.key === 'findings' ? (
                      sortConfig.direction === 'asc' ? <ArrowUp className="w-3 h-3 text-[#c9a24a]" /> : <ArrowDown className="w-3 h-3 text-[#c9a24a]" />
                    ) : (
                      <ArrowUpDown className="w-3 h-3 text-slate-300 opacity-60" />
                    )}
                  </div>
                </th>
                <th
                  onClick={() => handleSortToggle('score')}
                  className="py-2 px-3 w-[75px] text-center select-none cursor-pointer hover:bg-slate-100 transition-colors"
                >
                  <div className="inline-flex items-center justify-center gap-1 w-full">
                    <span>ציון</span>
                    {sortConfig?.key === 'score' ? (
                      sortConfig.direction === 'asc' ? <ArrowUp className="w-3 h-3 text-[#c9a24a]" /> : <ArrowDown className="w-3 h-3 text-[#c9a24a]" />
                    ) : (
                      <ArrowUpDown className="w-3 h-3 text-slate-300 opacity-60" />
                    )}
                  </div>
                </th>
                <th
                  onClick={() => handleSortToggle('date')}
                  className="py-2 px-3 hidden md:table-cell w-[90px] select-none cursor-pointer hover:bg-slate-100 transition-colors"
                >
                  <div className="inline-flex items-center gap-1">
                    <span>תאריך</span>
                    {sortConfig?.key === 'date' ? (
                      sortConfig.direction === 'asc' ? <ArrowUp className="w-3 h-3 text-[#c9a24a]" /> : <ArrowDown className="w-3 h-3 text-[#c9a24a]" />
                    ) : (
                      <ArrowUpDown className="w-3 h-3 text-slate-300 opacity-60" />
                    )}
                  </div>
                </th>
                <th className="py-2 px-3 w-[84px] text-center">קובץ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sortedInspections.map((item) => {
                const cfg = STATUS_CONFIG[item.status] || STATUS_CONFIG['ביקורת תקינה'];
                const Icon = cfg.icon;
                const rawDate = item.assessment_date || item.date || item.created_at;
                const dateDisplay =
                  rawDate && !Number.isNaN(new Date(rawDate).getTime())
                    ? new Date(rawDate).toLocaleDateString('he-IL')
                    : '-';
                const unitDisplayName =
                  typeof item.unitName === 'string' && item.unitName
                    ? item.unitName
                    : typeof item.unit?.unit === 'string' && item.unit.unit
                    ? item.unit.unit
                    : typeof item.title === 'string' && item.title
                    ? item.title
                    : 'יחידה';
                const hierarchyDisplay =
                  typeof item.hierarchy === 'string' && item.hierarchy
                    ? item.hierarchy
                    : typeof item.unit?.pkd === 'string' && item.unit.pkd
                    ? item.unit.pkd
                    : 'כללי';
                const findingsDisplay =
                  typeof item.findings === 'string' && item.findings
                    ? item.findings
                    : typeof item.description === 'string' && item.description
                    ? item.description
                    : '-';
                const scoreDisplay =
                  item.score != null ? (
                    <span className="font-mono tabular-nums font-bold text-[#0f1c3c]">
                      {Number(item.score).toFixed(1)}
                    </span>
                  ) : (
                    <span className="text-slate-300">-</span>
                  );

                return (
                  <tr key={item.uuid} className="hover:bg-[#fbfaf6]/80 transition-colors">
                    <td className="py-2 px-3 align-middle">
                      <span
                        className={`inline-flex items-center gap-1 font-bold px-2 py-0.5 rounded-md border text-[10.5px] whitespace-nowrap ${cfg.badgeClass}`}
                      >
                        <Icon className="w-3 h-3 shrink-0" />
                        <span>{cfg.label}</span>
                      </span>
                    </td>
                    <td className="py-2 px-3 align-middle">
                      <div className="font-bold text-[#0f1c3c] leading-snug break-words">
                        {unitDisplayName}
                      </div>
                      <div className="text-[11px] text-slate-500 lg:hidden truncate mt-0.5">
                        {hierarchyDisplay}
                      </div>
                    </td>
                    <td className="py-2 px-3 text-slate-500 align-middle hidden lg:table-cell break-words leading-snug">
                      {hierarchyDisplay}
                    </td>
                    <td className="py-2 px-3 text-slate-600 align-middle hidden sm:table-cell">
                      <div className="truncate" title={findingsDisplay}>
                        {findingsDisplay}
                      </div>
                    </td>
                    <td className="py-2 px-3 text-center align-middle">
                      {scoreDisplay}
                    </td>
                    <td className="py-2 px-3 font-mono tabular-nums text-slate-500 align-middle hidden md:table-cell whitespace-nowrap">
                      {dateDisplay}
                    </td>
                    <td className="py-2 px-3 align-middle text-center">
                      {item.file_path ? (
                        <button
                          type="button"
                          onClick={() => triggerDocumentDownload(item, 'ביקורת אכ״א')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#0f1c3c] hover:bg-[#1b2557] text-[#e2c27a] text-[11px] font-bold cursor-pointer transition-colors shadow-2xs"
                          title="הורדת קובץ ביקורת"
                        >
                          <Download className="w-3 h-3" />
                          <span>קובץ</span>
                        </button>
                      ) : (
                        <span className="text-slate-300 text-xs">-</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <div className="p-10 text-center text-xs text-slate-500">
            לא נמצאו ביקורות אכ״א התואמות את הסינון שנבחר.
          </div>
        )}
      </div>
    </section>
  );
};
