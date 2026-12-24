import { useEffect, useRef, useState } from 'react';
import { api } from './axiosClient';
import { TAB_ENTITY, navigationPage, refreshNavigation, useNavigationRows } from './navigationTabs';

// One instance per mounted entity. Keep dropdown labels only for the active table.
export function useTablePage(entity, search, mode = 'table', subject = 'all') {
  const size = mode === 'gallery' ? 24 : 25;
  const [query, setQuery] = useState({ page: 1, q: '', sort: null, subject });
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState('');
  const [result, setResult] = useState({ items: [], total: 0, page: 1, lookups: {} });
  const optionsRevision = useRef(-1);
  const navigation = useNavigationRows(entity === TAB_ENTITY);

  useEffect(() => {
    const q = search.trim();
    if (query.q === q && query.subject === subject) return;
    const timer = setTimeout(() => {
      setQuery(prev => ({ ...prev, q, subject, page: 1 }));
    }, query.subject !== subject ? 0 : 280);
    return () => clearTimeout(timer);
  }, [search, subject, query.q, query.subject]);

  useEffect(() => {
    if (entity === TAB_ENTITY) return;
    const controller = new AbortController();
    const includeOptions = revision !== optionsRevision.current;
    setLoading(true);
    setFailure('');
    api.crud.page(entity, {
      mode, page: query.page, size, q: query.q || undefined,
      sort: query.sort?.key, direction: query.sort?.direction,
      subject: query.subject === 'all' ? undefined : query.subject,
      include_options: includeOptions,
    }, controller.signal).then(data => {
      if (controller.signal.aborted) return;
      optionsRevision.current = revision;
      setResult(prev => ({
        ...data,
        lookups: includeOptions ? data.lookups : prev.lookups,
        all_count: data.all_count ?? prev.all_count,
      }));
    }).catch(() => {
      if (controller.signal.aborted) return;
      setResult(prev => ({ ...prev, items: [], total: 0 }));
      setFailure('טעינת הנתונים נכשלה. בדקו את החיבור ואת גרסת השרת ונסו שוב.');
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [entity, query, mode, size, revision]);

  function sortBy(key) {
    setQuery(prev => {
      const old = prev.sort;
      const sort = old?.key !== key ? { key, direction: 'asc' }
        : old.direction === 'asc' ? { key, direction: 'desc' } : null;
      return { ...prev, page: 1, sort };
    });
  }
  return {
    ...result, size, loading, failure, sortConfig: query.sort, sortBy,
    ...(entity === TAB_ENTITY ? navigationPage(navigation, query, size) : {}),
    goTo: page => setQuery(prev => ({ ...prev, page })),
    reload: () => entity === TAB_ENTITY ? refreshNavigation(true) : setRevision(prev => prev + 1),
  };
}
