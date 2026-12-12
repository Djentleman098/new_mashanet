import React, { useState, useEffect, useMemo } from 'react';
import { Phone, Mail, Clock, Search, Loader2, Building2 } from 'lucide-react';
import { api } from '../../api/axiosClient';

export const ContactDirectory = () => {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await api.loader.loadScreen('screen_contact');
        if (mounted) {
          setContacts(res.data?.contacts || []);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const categories = useMemo(() => {
    return [...new Set(contacts.map((c) => c.category).filter(Boolean))];
  }, [contacts]);

  const filteredContacts = useMemo(() => {
    return contacts.filter((c) => {
      if (selectedCategory !== 'all' && c.category !== selectedCategory) return false;
      if (searchTerm.trim()) {
        const q = searchTerm.trim();
        const hit =
          c.title?.includes(q) ||
          c.description?.includes(q) ||
          c.phone_number?.includes(q) ||
          c.matkal_ext?.includes(q) ||
          c.category?.includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [contacts, selectedCategory, searchTerm]);

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-12 flex flex-col items-center justify-center gap-2 text-slate-400 text-xs">
        <Loader2 className="w-6 h-6 animate-spin text-[#c9a24a]" />
        <span>טוען ספר טלפונים ומוקדי סיוע...</span>
      </div>
    );
  }

  return (
    <section className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden" dir="rtl">
      <div className="p-5 sm:p-6 border-b border-slate-200 bg-gradient-to-l from-[#fbfaf6] to-white flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-[#8c6b1f] mb-1">
            <Phone className="w-4 h-4" />
            <span>ספר טלפונים חילי · אזרחי ומטכ״לי</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#0f1c3c] font-serif">
            טלפונים ומוקדי סיוע בחיל המשא״ן
          </h2>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute start-3 top-2.5 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="חיפוש מוקד, מדור או מספר טלפון..."
            className="w-full bg-[#F8FAFC] border border-slate-300 focus:border-[#c9a24a] rounded-lg ps-9 pe-3 py-1.5 text-xs text-[#0f1c3c] outline-none"
          />
        </div>
      </div>

      {/* Category Filter Row */}
      <div className="px-5 py-3 bg-[#F8FAFC] border-b border-slate-200 flex items-center gap-2 overflow-x-auto">
        <button
          type="button"
          onClick={() => setSelectedCategory('all')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer whitespace-nowrap ${
            selectedCategory === 'all'
              ? 'bg-[#0f1c3c] text-[#e2c27a] border-[#c9a24a]'
              : 'bg-white text-slate-700 border-slate-300 hover:border-[#c9a24a]'
          }`}
        >
          כלל המוקדים ({contacts.length})
        </button>
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer whitespace-nowrap ${
              selectedCategory === cat
                ? 'bg-[#0f1c3c] text-[#e2c27a] border-[#c9a24a]'
                : 'bg-white text-slate-700 border-slate-300 hover:border-[#c9a24a]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Contacts Grid */}
      {filteredContacts.length > 0 ? (
        <div className="p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredContacts.map((contact) => (
            <div
              key={contact.uuid}
              className="p-5 rounded-xl border border-slate-200 hover:border-[#c9a24a] bg-[#fbfaf6] hover:bg-white transition-all flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1.5">
                  <span className="font-bold text-[#8c6b1f] inline-flex items-center gap-1">
                    <Building2 className="w-3.5 h-3.5" />
                    {contact.category || 'מוקד חילי'}
                  </span>
                </div>
                <h3 className="text-base font-bold text-[#0f1c3c] font-serif mb-1">
                  {contact.title}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {contact.description}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-200 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-medium">טלפון:</span>
                  <a
                    href={`tel:${(contact.phone_number || '').replace(/[^0-9*]/g, '')}`}
                    className="font-bold font-mono tabular-nums text-[#0f1c3c] hover:text-[#8c6b1f] inline-flex items-center gap-1.5"
                    dir="ltr"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#c9a24a]" />
                    <span><bdi dir="ltr">{contact.phone_number}</bdi></span>
                  </a>
                </div>

                {contact.matkal_ext && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-medium">שלוחה מטכ״לית:</span>
                    <span className="font-semibold font-mono tabular-nums text-slate-700" dir="ltr">
                      <bdi dir="ltr">{contact.matkal_ext}</bdi>
                    </span>
                  </div>
                )}

                {contact.email && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500 font-medium shrink-0">דוא״ל:</span>
                    <a
                      href={`mailto:${contact.email}`}
                      className="text-slate-700 hover:text-[#0f1c3c] hover:underline truncate inline-flex items-center gap-1"
                      dir="ltr"
                    >
                      <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                      <span>{contact.email}</span>
                    </a>
                  </div>
                )}

                {contact.hours && (
                  <div className="flex items-center justify-between gap-2 pt-1 text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      שעות מענה:
                    </span>
                    <span className="font-semibold text-slate-700">{contact.hours}</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="p-12 text-center text-xs text-slate-500">
          לא נמצאו מוקדים התואמים את החיפוש.
        </div>
      )}
    </section>
  );
};
