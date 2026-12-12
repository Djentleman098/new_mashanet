import React, { useState, useEffect, useCallback } from 'react';
import { Loader2 } from 'lucide-react';
import { api } from '../../api/axiosClient';
import { LookupFilterBar } from '../common/LookupFilterBar';
import { SlimDocumentRow } from '../common/SlimDocumentRow';
import { fuzzyMatch } from '../../utils/textSearch.js';

export const SystemVersionsList = ({ searchTerm = '', onClearSearch }) => {
  const [versions, setVersions] = useState([]);
  const [lookups, setLookups] = useState({ domains: [], subjects: [] });
  const [loading, setLoading] = useState(true);

  const [selectedDomain, setSelectedDomain] = useState('all');
  const [selectedSubjects, setSelectedSubjects] = useState([]);
  const [targetVersionId, setTargetVersionId] = useState(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlId = params.get('id');
    if (urlId) {
      setTargetVersionId(urlId);
    }
  }, []);

  const fetchVersions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.loader.loadScreen('screen_maarachot');
      setVersions(res.data?.items || []);
      setLookups(res.lookups || {});
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchVersions();
  }, [fetchVersions]);

  const handleResetFilters = () => {
    setSelectedDomain('all');
    setSelectedSubjects([]);
    onClearSearch?.();
  };

  const filteredVersions = versions.filter((ver) => {
    if (selectedDomain !== 'all') {
      const hasDomain = ver.domain_uuids?.includes(selectedDomain);
      if (!hasDomain) return false;
    }

    if (selectedSubjects.length > 0) {
      const hasAnySubject = selectedSubjects.some((id) => ver.subject_uuids?.includes(id));
      if (!hasAnySubject) return false;
    }

    if (searchTerm.trim()) {
      const subjectsStr = ver.subjects?.map((s) => s.title).join(' ') || '';
      const docsStr = ver.documents?.map((d) => d.title).join(' ') || '';
      const domainsStr = ver.domains?.map((d) => d.title).join(' ') || '';
      const match = fuzzyMatch(
        searchTerm,
        ver.title,
        ver.description,
        subjectsStr,
        docsStr,
        domainsStr
      );
      if (!match) return false;
    }

    return true;
  });

  useEffect(() => {
    if (!loading && versions.length > 0 && targetVersionId) {
      const el = document.getElementById(`version-row-${targetVersionId}`);
      if (el) {
        setTimeout(() => {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 220);
      }
    }
  }, [loading, versions, targetVersionId]);

  if (loading) {
    return (
      <div className="py-16 flex flex-col items-center justify-center gap-2 text-slate-400 text-xs">
        <Loader2 className="w-6 h-6 animate-spin text-[#c9a24a]" />
        <span>טוען גרסאות מערכת מהשרת...</span>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <LookupFilterBar
        lookups={lookups}
        showSearch={false}
        showDocTypes={false}
        selectedDomain={selectedDomain}
        onSelectDomain={setSelectedDomain}
        selectedSubjects={selectedSubjects}
        onChangeSubjects={setSelectedSubjects}
        totalCount={filteredVersions.length}
        itemNoun="גרסאות"
        onReset={handleResetFilters}
      />

      <div className="space-y-2.5">
        {filteredVersions.map((version) => {
          const primaryDoc = version.documents?.[0];
          const previewItem = version.file_path
            ? {
                ...version,
                document_type_title: 'חוזר גרסה ועדכון',
                document_date: version.version_date,
              }
            : primaryDoc
            ? {
                ...primaryDoc,
                domains: version.domains,
                subjects: version.subjects,
                document_type_title: 'חוזר גרסה ועדכון',
                document_date: primaryDoc.document_date || version.version_date,
              }
            : {
                ...version,
                document_type_title: 'עדכון גרסת מערכת',
                document_date: version.version_date,
              };

          return (
            <SlimDocumentRow
              key={version.uuid}
              id={`version-row-${version.uuid}`}
              item={version}
              previewItem={previewItem}
              title={version.title}
              description={version.description}
              typeLabel="עדכון גרסה"
              domains={version.domains}
              subjects={version.subjects}
              date={version.version_date}
              domainFallback="מערכות ותשתיות"
              mode="document"
              isHighlighted={targetVersionId === version.uuid}
              shareUrl={`${window.location.origin}${window.location.pathname}?view=maarachot&tab=versions&id=${version.uuid}`}
            />
          );
        })}

        {filteredVersions.length === 0 && (
          <div className="text-center p-10 bg-white rounded-2xl border border-slate-200 text-slate-400 text-xs">
            לא נמצאו גרסאות מערכת התואמות את הסננים שנבחרו.
          </div>
        )}
      </div>
    </div>
  );
};
