import React, { useState, useEffect, useCallback } from 'react';
import { Loader2 } from 'lucide-react';
import { api } from '../../api/axiosClient';
import { PageHeroHeader } from './PageHeroHeader';
import { SlimDocumentRow } from './SlimDocumentRow';
import { fuzzyMatch } from '../../utils/textSearch.js';

export const GenericDocumentBrowser = ({
  screenId,
  documentTypeCode,
  title,
  subtitle,
}) => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      if (screenId) {
        const res = await api.loader.loadScreen(screenId);
        setItems(res.data?.items || []);
      } else {
        const allDocs = await api.crud.list('documents');
        const docTypes = await api.crud.list('document_types');
        const matchedType = docTypes.find(
          (dt) => dt.title?.includes(documentTypeCode) || dt.description?.includes(documentTypeCode)
        );
        const filtered = matchedType
          ? allDocs.filter((d) => d.document_type_uuid === matchedType.uuid)
          : allDocs;
        setItems(filtered);
      }
    } catch (err) {
      setErrorMsg(err?.message || 'שגיאה בטעינת הנתונים מהשרת');
    } finally {
      setLoading(false);
    }
  }, [screenId, documentTypeCode]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredItems = items.filter((item) => {
    if (!searchTerm.trim()) return true;
    return fuzzyMatch(
      searchTerm,
      item.title,
      item.description,
      item.unit?.pkd,
      item.unit?.ugd,
      item.unit?.htv,
      item.unit?.unit
    );
  });

  return (
    <section className="pk view-screen active w-full min-h-[60vh] flex flex-col gap-6 pb-10" dir="rtl">
      <PageHeroHeader
        title={title}
        subtitle={subtitle}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder="חיפוש ברשימה..."
      />

      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center gap-2 text-slate-400 text-xs">
          <Loader2 className="w-6 h-6 animate-spin text-[#c9a24a]" />
          <span>טוען רשומות ומסמכים מהשרת...</span>
        </div>
      ) : errorMsg ? (
        <div className="p-4 bg-red-50 text-red-700 text-xs rounded-xl border border-red-200 max-w-[1140px] mx-auto w-full">
          {errorMsg}
        </div>
      ) : (
        <div className="space-y-2.5 max-w-[1140px] mx-auto w-full px-4">
          {filteredItems.map((item) => {
            const unitBadges = [
              item.unit?.pkd && { uuid: 'pkd', title: item.unit.pkd },
              item.unit?.ugd && { uuid: 'ugd', title: item.unit.ugd },
              item.unit?.htv && { uuid: 'htv', title: item.unit.htv },
            ].filter(Boolean);

            const previewObj = item.document
              ? {
                  ...item.document,
                  title: item.title || item.document.title,
                  description: item.description || item.document.description,
                  document_type_title: title,
                }
              : {
                  ...item,
                  document_type_title: title,
                };

            return (
              <SlimDocumentRow
                key={item.uuid}
                item={item}
                previewItem={previewObj}
                title={item.title}
                description={item.description}
                typeLabel={item.document_type_title || 'מסמך'}
                domains={unitBadges}
                date={item.document_date || item.created_at}
                domainFallback={title}
                mode="document"
              />
            );
          })}

          {filteredItems.length === 0 && (
            <div className="text-center p-12 bg-white rounded-2xl border border-slate-200 text-slate-400 text-xs">
              לא נמצאו פריטים רשומים במסך זה.
            </div>
          )}
        </div>
      )}
    </section>
  );
};
