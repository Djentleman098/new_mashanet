import React, { useState, useEffect } from 'react';
import { ExternalLink, Layers, Loader2 } from 'lucide-react';
import { api } from '../../api/axiosClient';

export const QuickLinksWidget = () => {
  const [links, setLinks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadLinks() {
      try {
        const data = await api.crud.list('links');
        setLinks(data.filter((l) => l.active));
      } finally {
        setLoading(false);
      }
    }
    loadLinks();
  }, []);

  if (loading) {
    return (
      <div className="py-4 flex items-center justify-center text-slate-400 gap-2 text-xs">
        <Loader2 className="w-4 h-4 animate-spin text-[#00A8E8]" />
        <span>טוען קישורי מערכות...</span>
      </div>
    );
  }

  return (
    <div className="quick-links-bar">
      <div className="widget-title mb-3 flex items-center gap-2">
        <Layers className="w-4 h-4 text-[#00A8E8]" />
        <span className="font-bold text-sm text-[#08223A]">מערכות מרכזיות</span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {links.map((link) => (
          <a
            key={link.uuid}
            href={link.link}
            target="_blank"
            rel="noreferrer"
            className="p-3 bg-white hover:bg-sky-50 border border-slate-200 hover:border-[#00A8E8] rounded-xl flex items-center justify-between transition-all group shadow-xs cursor-pointer"
          >
            <div className="min-w-0">
              <span className="font-bold text-xs text-[#08223A] group-hover:text-[#0C3B60] block truncate">
                {link.title}
              </span>
              <span className="text-[10px] text-slate-400 truncate block">
                {link.description || 'כניסה למערכת'}
              </span>
            </div>
            <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#00A8E8] shrink-0" />
          </a>
        ))}
      </div>
    </div>
  );
};
