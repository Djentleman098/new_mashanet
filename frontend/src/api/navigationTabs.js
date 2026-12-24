import { useEffect, useSyncExternalStore } from 'react';
import { api } from './axiosClient';

// Both the navigation bar and its admin table consume the same small configuration.
// The existing IIS CRUD route supports navigation_tabs even on versions where
// it is absent from the allowlist of the paged table reader.
export const TAB_ENTITY = 'navigation_tabs';
const subscribers = new Set();
const initial = { rows: null, loading: true, failure: '' };
let state = initial;
let pending;

function subscribe(callback) {
  subscribers.add(callback);
  return () => subscribers.delete(callback);
}

function publish(value) {
  state = value;
  for (const notify of subscribers) notify();
}

const snapshot = () => state;
const idle = () => initial;
const doNothing = () => () => {};

export function refreshNavigation(force = false) {
  if (pending && !force) return pending;
  publish({ ...state, loading: true, failure: '' });
  const request = api.crud.list(TAB_ENTITY).then(rows => {
    if (pending !== request) return;
    if (!Array.isArray(rows)) throw new Error('Invalid navigation response');
    publish({ rows, loading: false, failure: '' });
  }).catch(() => {
    if (pending !== request) return;
    publish({ rows: state.rows, loading: false,
      failure: 'קריאת הטאבים נכשלה. בדקו את הגישה לטבלת navigation_tabs בשרת.' });
  }).finally(() => {
    if (pending === request) pending = undefined;
  });
  pending = request;
  return request;
}

export function useNavigationRows(enabled = true) {
  const data = useSyncExternalStore(enabled ? subscribe : doNothing, enabled ? snapshot : idle);
  useEffect(() => {
    if (enabled) refreshNavigation();
  }, [enabled]);
  return data;
}

const columns = ['tab_name', 'sub_tab_name', 'view_key', 'order_', 'active'];
const collator = new Intl.Collator('he', { numeric: true, sensitivity: 'base' });

export function navigationPage(data, query, size) {
  const search = query.q.toLowerCase();
  const rows = (data.rows || []).filter(row => !search || columns.some(key =>
    String(row[key] ?? '').toLowerCase().includes(search)));
  const { key, direction } = query.sort || { key: 'order_', direction: 'asc' };
  rows.sort((a, b) => {
    const order = collator.compare(String(a[key] ?? ''), String(b[key] ?? ''));
    return (direction === 'desc' ? -order : order) || collator.compare(a.tab_name, b.tab_name)
      || collator.compare(a.uuid, b.uuid);
  });
  const page = Math.min(query.page, Math.max(1, Math.ceil(rows.length / size)));
  return {
    items: rows.slice((page - 1) * size, page * size), total: rows.length,
    page, lookups: {}, sortable: columns, loading: data.loading, failure: data.failure,
  };
}
