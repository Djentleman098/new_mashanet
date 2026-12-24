const DEFAULT_NAV_ITEMS = [
  { id: 'commander', view: 'koad', label: 'דבר המפקד' },
  {
    id: 'moreshet',
    view: 'moreshet',
    label: 'מורשת',
    hasDropdown: true,
    subItems: [
      { label: 'מורשת החיל', view: 'moreshet' },
      { label: 'ספר המורשת החיילי', view: 'moreshet_book' },
      { label: 'יזכור', view: 'yizkor' },
    ],
  },
  { id: 'torah', view: 'torah', label: 'מאגר הידע' },
  { id: 'hadracha', view: 'hatmaa', label: 'הדרכה' },
  { id: 'maarachot', view: 'maarachot', label: 'מערכות' },
  { id: 'segal', view: 'segal', label: 'סגל' },
  { id: 'tachkirim', view: 'tachkirim', label: 'תחקירים ולמידה' },
  { id: 'tacharut', view: 'tacharut', label: 'ליגת המשא״ן' },
  { id: 'contact', view: 'contact', label: 'צור קשר' },
];

export const VIEW_OPTIONS = [
  { value: 'koad', label: 'דבר המפקד (koad)' },
  { value: 'moreshet', label: 'מורשת החיל (moreshet)' },
  { value: 'moreshet_book', label: 'ספר המורשת החיילי (moreshet_book)' },
  { value: 'yizkor', label: 'יזכור (yizkor)' },
  { value: 'torah', label: 'מאגר הידע / תורה (torah)' },
  { value: 'hatmaa', label: 'הדרכה והטמעה (hatmaa)' },
  { value: 'maarachot', label: 'מערכות (maarachot)' },
  { value: 'segal', label: 'סגל (segal)' },
  { value: 'tachkirim', label: 'תחקירים ולמידה (tachkirim)' },
  { value: 'tacharut', label: 'ליגת המשא״ן (tacharut)' },
  { value: 'contact', label: 'צור קשר (contact)' },
  { value: 'bikoret', label: 'ביקורת (bikoret)' },
  { value: 'gallery', label: 'גלריה (gallery)' },
  { value: 'asmachta', label: 'אסמכתאות (asmachta)' },
  { value: 'home', label: 'דף הבית (home)' },
];

const supported = new Set(VIEW_OPTIONS.map(option => option.value));
const ordered = (a, b) => Number(a.order_ ?? 99) - Number(b.order_ ?? 99)
  || String(a.uuid || '').localeCompare(String(b.uuid || ''));

export function buildNavigation(rows) {
  // Empty storage gets the built-in menu. An intentionally disabled menu stays empty.
  if (!rows?.length) return DEFAULT_NAV_ITEMS;
  const groups = new Map();
  for (const row of rows) {
    const name = row.tab_name?.trim();
    if (!name) continue;
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push(row);
  }
  const items = [];
  for (const [label, entries] of groups) {
    entries.sort(ordered);
    const main = entries.find(row => !row.sub_tab_name?.trim());
    if (main?.active === false) continue;
    const children = entries.filter(row => row.active !== false && row.sub_tab_name?.trim()
      && supported.has(row.view_key));
    const target = main && supported.has(main.view_key) ? main : children[0];
    if (!target) continue;
    items.push({
      id: target.uuid || label, label, view: target.view_key, order_: (main || target).order_,
      uuid: target.uuid, hasDropdown: children.length > 0,
      subItems: children.map(row => ({
        id: row.uuid, label: row.sub_tab_name.trim(), view: row.view_key,
      })),
    });
  }
  return items.sort(ordered);
}
