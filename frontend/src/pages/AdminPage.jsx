import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Shield,
  Link2,
  Database,
  FolderTree,
  Bell,
  MessageSquareQuote,
  FileText,
  AlertTriangle,
  Cpu,
  ClipboardCheck,
  BarChart3,
  Layers,
  Tag,
  Bookmark,
  Building2,
  Images,
  Phone,
  LayoutDashboard,
  BookOpen,
  Activity,
} from 'lucide-react';
import { GenericTableManager } from '../components/common/GenericTableManager';
import { api } from '../api/axiosClient';

const SECTION_OPTIONS = [
  { value: 'commander', label: 'דבר המפקד' },
  { value: 'moreshet', label: 'מורשת' },
  { value: 'torah', label: 'תורה' },
  { value: 'hadracha', label: 'הדרכה' },
  { value: 'maarachot', label: 'מערכות' },
  { value: 'segal', label: 'סגל' },
  { value: 'tachkirim', label: 'תחקירים ולמידה' },
  { value: 'tacharut', label: 'ליגת המשא״ן' },
  { value: 'contact', label: 'צור קשר' },
];

export const AdminPage = () => {
  const [activeTab, setActiveTab] = useState('management'); // 'management' | 'lookups'
  const [selectedManagementEntity, setSelectedManagementEntity] = useState('updates');
  const [selectedLookupEntity, setSelectedLookupEntity] = useState('categories');
  const [currentUser, setCurrentUser] = useState(null);

  const [lookups, setLookups] = useState({
    roles: [],
    categories: [],
    subjects: [],
    domains: [],
    documentTypes: [],
    referenceTypes: [],
    unitNames: [],
    unitOptions: [],
    unitsList: [],
    documents: [],
    gallerySubjects: [],
    moreshetPeriods: [],
  });

  const [counts, setCounts] = useState({});

  useEffect(() => {
    (async () => {
      try {
        const me = await (api.auth.getFullInfo ? api.auth.getFullInfo() : api.auth.getMe());
        setCurrentUser(me);
      } catch (e) {
        try {
          const simpleMe = await api.auth.getMe();
          setCurrentUser(simpleMe);
        } catch (err) {}
      }
    })();
  }, []);

  const loadAllLookupsAndCounts = useCallback(async () => {
    try {
      const [
        roles,
        categories,
        subjects,
        domains,
        documentTypes,
        referenceTypes,
        units,
        documents,
        auth,
        links,
        updates,
        commanderMessage,
        references,
        systemVersions,
        assessments,
        leagueScores,
        segalDashboards,
        galleryImages,
        gallerySubjects,
        moreshetArticles,
        moreshetPeriods,
        moreshetMilestones,
        contacts,
        docsTorah,
        docsHadracha,
        docsSegal,
        docsTachkirim,
        usageLogs,
      ] = await Promise.all([
        api.crud.list('role').catch(() => []),
        api.crud.list('categories').catch(() => []),
        api.crud.list('subjects').catch(() => []),
        api.crud.list('domains').catch(() => []),
        api.crud.list('document_types').catch(() => []),
        api.crud.list('reference_types').catch(() => []),
        api.crud.list('units').catch(() => []),
        api.crud.list('documents').catch(() => []),
        api.crud.list('auth').catch(() => []),
        api.crud.list('links').catch(() => []),
        api.crud.list('updates').catch(() => []),
        api.crud.list('commander_message').catch(() => []),
        api.crud.list('references').catch(() => []),
        api.crud.list('system_versions').catch(() => []),
        api.crud.list('assessments').catch(() => []),
        api.crud.list('league_scores').catch(() => []),
        api.crud.list('segal_dashboards').catch(() => []),
        api.crud.list('gallery_images').catch(() => []),
        api.crud.list('gallery_subjects').catch(() => []),
        api.crud.list('moreshet_articles').catch(() => []),
        api.crud.list('moreshet_periods').catch(() => []),
        api.crud.list('moreshet_milestones').catch(() => []),
        api.crud.list('contact').catch(() => []),
        api.crud.list('documents_torah').catch(() => []),
        api.crud.list('documents_hadracha').catch(() => []),
        api.crud.list('documents_segal').catch(() => []),
        api.crud.list('documents_tachkirim').catch(() => []),
        api.crud.list('usage_logs').catch(() => []),
      ]);

      setLookups({
        roles: (roles || []).map((r) => ({ value: r.uuid, label: r.role })),
        categories: (categories || []).map((c) => ({ value: c.uuid, label: c.title })),
        subjects: (subjects || []).map((s) => ({ value: s.uuid, label: s.title })),
        domains: (domains || []).map((d) => ({ value: d.uuid, label: d.title })),
        documentTypes: (documentTypes || []).map((dt) => ({ value: dt.uuid, label: dt.title })),
        referenceTypes: (referenceTypes || []).map((rt) => ({ value: rt.uuid, label: rt.title })),
        unitNames: (units || []).map((u) => ({
          value: u.uuid,
          label: `${u.unit_code ? `[${u.unit_code}] ` : ''}${u.unit}`,
        })),
        unitOptions: (units || []).map((u) => ({
          value: u.uuid,
          label: `${u.unit_code ? `[${u.unit_code}] ` : ''}${u.unit}${u.pkd ? ` (${u.pkd}${u.ugd ? ` / ${u.ugd}` : ''}${u.htv ? ` / ${u.htv}` : ''})` : ''}`,
          unit: u.unit,
          pkd: u.pkd,
          ugd: u.ugd,
          htv: u.htv,
          unit_code: u.unit_code,
        })),
        unitsList: units || [],
        documents: (documents || []).map((d) => ({ value: d.uuid, label: d.title })),
        gallerySubjects: (gallerySubjects || []).map((s) => ({ value: s.uuid, label: s.title })),
        moreshetPeriods: (moreshetPeriods || []).map((p) => ({
          value: p.period_key || p.uuid,
          label: p.title,
        })),
      });

      setCounts({
        auth: (auth || []).length,
        links: (links || []).length,
        updates: (updates || []).length,
        commander_message: (commanderMessage || []).length,
        documents: (documents || []).length,
        documents_torah: (docsTorah || []).length,
        documents_hadracha: (docsHadracha || []).length,
        documents_segal: (docsSegal || []).length,
        documents_tachkirim: (docsTachkirim || []).length,
        references: (references || []).length,
        system_versions: (systemVersions || []).length,
        assessments: (assessments || []).length,
        league_scores: (leagueScores || []).length,
        segal_dashboards: (segalDashboards || []).length,
        gallery_images: (galleryImages || []).length,
        moreshet_articles: (moreshetArticles || []).length,
        moreshet_periods: (moreshetPeriods || []).length,
        moreshet_milestones: (moreshetMilestones || []).length,
        contact: (contacts || []).length,
        usage_logs: (usageLogs || []).length,
        categories: (categories || []).length,
        subjects: (subjects || []).length,
        domains: (domains || []).length,
        document_types: (documentTypes || []).length,
        reference_types: (referenceTypes || []).length,
        units: (units || []).length,
        gallery_subjects: (gallerySubjects || []).length,
      });
    } catch (e) {
      console.error('Failed loading admin lookups', e);
    }
  }, []);

  useEffect(() => {
    loadAllLookupsAndCounts();
  }, [loadAllLookupsAndCounts]);

  const managementConfigs = useMemo(
    () => [
      {
        entity: 'updates',
        label: 'עדכונים והתראות',
        title: 'ניהול עדכונים והתראות',
        subtitle: 'פרסום עדכונים שיוצגו בלוח ההתראות לפי ההקשר וטווח הזמן',
        icon: <Bell className="w-4 h-4 text-[#0f1c3c]" />,
        columns: [
          { key: 'title', label: 'כותרת העדכון', required: true },
          {
            key: 'section_key',
            label: 'שיוך למסך / מדור',
            type: 'select',
            options: SECTION_OPTIONS,
            defaultValue: 'commander',
            required: true,
          },
          { key: 'active_from', label: 'תאריך התחלה', type: 'date', required: true },
          { key: 'active_to', label: 'תאריך סיום', type: 'date' },
          { key: 'description', label: 'תוכן העדכון המלא', type: 'textarea', required: true, hideInTable: true },
        ],
      },
      {
        entity: 'commander_message',
        label: 'דבר המפקד',
        title: 'ניהול איגרות מפקד',
        subtitle: 'פרסום איגרות פיקודיות רשמיות עם בחירה בין טקסט חופשי למסמך PDF',
        icon: <MessageSquareQuote className="w-4 h-4 text-[#0f1c3c]" />,
        columns: [
          { key: 'title', label: 'כותרת האיגרת', required: true },
          { key: 'author', label: 'מחבר / דרגה', required: true },
          {
            key: 'display_mode',
            label: 'אופן תצוגה',
            type: 'select',
            options: [
              { value: 'text', label: 'טקסט חופשי' },
              { value: 'pdf', label: 'מסמך PDF' },
            ],
            defaultValue: 'text',
            required: true,
          },
          { key: 'letter_date', label: 'תאריך איגרת', type: 'date', required: true },
          { key: 'file_path', label: 'קובץ PDF / תמונה', type: 'file' },
          { key: 'description', label: 'תוכן האיגרת (טקסט)', type: 'textarea', hideInTable: true },
        ],
      },
      {
        entity: 'documents_torah',
        label: 'מסמכי תורה',
        title: 'ניהול מסמכי תורה ומקצוע',
        subtitle: 'מסמכי תורה, נהלים ומדריכים מסווגים לפי עולמות תוכן ותחומים',
        icon: <FileText className="w-4 h-4 text-[#0f1c3c]" />,
        columns: [
          { key: 'title', label: 'כותרת המסמך', required: true },
          {
            key: 'document_type_uuid',
            label: 'סוג מסמך',
            type: 'select',
            options: lookups.documentTypes,
            required: true,
          },
          {
            key: 'domain_uuids',
            label: 'עולמות תוכן',
            type: 'multiselect',
            options: lookups.domains,
          },
          {
            key: 'subject_uuids',
            label: 'תחומים מקצועיים',
            type: 'multiselect',
            options: lookups.subjects,
          },
          { key: 'author', label: 'מחבר / ענף' },
          { key: 'document_date', label: 'תאריך מסמך', type: 'date', required: true },
          { key: 'file_path', label: 'קובץ מצורף', type: 'file' },
          { key: 'description', label: 'תקציר ותיאור', type: 'textarea', hideInTable: true },
        ],
      },
      {
        entity: 'documents_hadracha',
        label: 'מסמכי הדרכה',
        title: 'ניהול ערכות הדרכה והטמעה',
        subtitle: 'מצגות, מערכי שיעור, לומדות וחוברות תרגול',
        icon: <FileText className="w-4 h-4 text-[#0f1c3c]" />,
        columns: [
          { key: 'title', label: 'שם ערכת ההדרכה', required: true },
          {
            key: 'document_type_uuid',
            label: 'סוג חומר הדרכה',
            type: 'select',
            options: lookups.documentTypes,
            required: true,
          },
          {
            key: 'domain_uuids',
            label: 'עולמות תוכן',
            type: 'multiselect',
            options: lookups.domains,
          },
          {
            key: 'subject_uuids',
            label: 'תחומים מקצועיים',
            type: 'multiselect',
            options: lookups.subjects,
          },
          { key: 'document_date', label: 'תאריך הפקה', type: 'date', required: true },
          { key: 'file_path', label: 'קובץ הדרכה', type: 'file' },
          { key: 'description', label: 'פירוט המערך', type: 'textarea', hideInTable: true },
        ],
      },
      {
        entity: 'documents_segal',
        label: 'פקודות סגל',
        title: 'ניהול פקודות והנחיות סגל',
        subtitle: 'פקודות קבע חייליות, אגרות סגל ונהלי כוח אדם מרכזיים',
        icon: <FileText className="w-4 h-4 text-[#0f1c3c]" />,
        columns: [
          { key: 'title', label: 'שם הפקודה', required: true },
          {
            key: 'document_type_uuid',
            label: 'סוג פקודה / נוהל',
            type: 'select',
            options: lookups.documentTypes,
            required: true,
          },
          {
            key: 'domain_uuids',
            label: 'עולמות תוכן',
            type: 'multiselect',
            options: lookups.domains,
          },
          {
            key: 'subject_uuids',
            label: 'תחומים',
            type: 'multiselect',
            options: lookups.subjects,
          },
          { key: 'document_date', label: 'תאריך עדכון', type: 'date', required: true },
          { key: 'file_path', label: 'קובץ פקודה', type: 'file' },
          { key: 'description', label: 'פירוט ותחולה', type: 'textarea', hideInTable: true },
        ],
      },
      {
        entity: 'documents_tachkirim',
        label: 'ניהול תחקירים ולמידה',
        title: 'ניהול תחקירים ולמידה',
        subtitle: 'דוחות תחקיר מבצעי, תחקירים מערכתיים והפקת לקחים רוחבית',
        icon: <FileText className="w-4 h-4 text-[#0f1c3c]" />,
        columns: [
          { key: 'title', label: 'נושא התחקיר', required: true },
          {
            key: 'unit_uuid',
            label: 'יחידה',
            type: 'select',
            options: lookups.unitNames,
          },
          {
            key: 'domain_uuids',
            label: 'עולמות תוכן',
            type: 'multiselect',
            options: lookups.domains,
          },
          {
            key: 'subject_uuids',
            label: 'תחומים מקצועיים',
            type: 'multiselect',
            options: lookups.subjects,
          },
          { key: 'author', label: 'שם בעל התפקיד' },
          { key: 'document_date', label: 'תאריך תחקיר', type: 'date', required: true },
          { key: 'file_path', label: 'קובץ תחקיר', type: 'file' },
          { key: 'description', label: 'עיקרי הלקחים והממצאים', type: 'textarea', hideInTable: true },
        ],
      },
      {
        entity: 'references',
        label: 'אסמכתאות והודעות',
        title: 'ניהול אסמכתאות, תקלות והשבתות מערכת',
        subtitle: 'ניהול מלא כולל סוג אסמכתא, מועד התחלה וסיום פעילות',
        icon: <AlertTriangle className="w-4 h-4 text-[#0f1c3c]" />,
        columns: [
          { key: 'title', label: 'כותרת האסמכתא / תקלה', required: true },
          {
            key: 'reference_type_uuid',
            label: 'סוג אסמכתא',
            type: 'select',
            options: lookups.referenceTypes,
            required: true,
          },
          {
            key: 'domain_uuids',
            label: 'עולמות תוכן',
            type: 'multiselect',
            options: lookups.domains,
          },
          {
            key: 'subject_uuids',
            label: 'תחומים מקצועיים',
            type: 'multiselect',
            options: lookups.subjects,
          },
          {
            key: 'start_date',
            label: 'מועד התחלה',
            type: 'datetime',
            durationEndKey: 'end_date',
            required: true,
          },
          {
            key: 'end_date',
            label: 'מועד סיום',
            type: 'datetime',
          },
          {
            key: 'file_path',
            label: 'קובץ אסמכתא מצורף',
            type: 'file',
          },
          {
            key: 'is_active',
            label: 'תקלה פעילה',
            type: 'boolean',
            defaultValue: true,
          },
          {
            key: 'description',
            label: 'פירוט מלא של התקלה / ההנחיה',
            type: 'textarea',
            hideInTable: true,
          },
        ],
      },
      {
        entity: 'system_versions',
        label: 'גרסאות מערכת',
        title: 'ניהול גרסאות מערכת',
        subtitle: 'תיעוד שחרורי גרסאות, תכולות, קבצי גרסה, עולמות תוכן ותחומים משויכים',
        icon: <Cpu className="w-4 h-4 text-[#0f1c3c]" />,
        columns: [
          { key: 'title', label: 'שם המערכת והגרסה', required: true },
          {
            key: 'domain_uuids',
            label: 'עולמות תוכן',
            type: 'multiselect',
            options: lookups.domains,
          },
          {
            key: 'subject_uuids',
            label: 'תחומים משויכים',
            type: 'multiselect',
            options: lookups.subjects,
          },
          { key: 'version_date', label: 'תאריך גרסה', type: 'date', required: true },
          { key: 'file_path', label: 'קובץ מצורף', type: 'file' },
          { key: 'description', label: 'תכולות הגרסה', type: 'textarea', required: true, hideInTable: true },
        ],
      },
      {
        entity: 'links',
        label: 'לינקים למערכות',
        title: 'ניהול לינקים לפלטפורמות ומערכות',
        subtitle: 'ניהול הקישורים המהירים המוצגים במסך הראשי ובסנני המערכות',
        icon: <Link2 className="w-4 h-4 text-[#0f1c3c]" />,
        columns: [
          { key: 'title', label: 'שם המערכת', required: true },
          {
            key: 'file_path',
            label: 'תמונת מערכת',
            type: 'image',
            accept: 'image/*',
          },
          {
            key: 'order_',
            label: 'מיקום',
            type: 'number',
            min: 1,
            step: '1',
            defaultValue: 1,
            required: true,
          },
          { key: 'link', label: 'כתובת קישור (URL)', type: 'url', required: true },
          { key: 'description', label: 'תיאור קצר', hideInTable: true },
          { key: 'active', label: 'סטטוס', type: 'boolean', defaultValue: true },
        ],
      },
      {
        entity: 'assessments',
        label: 'ביקורות',
        title: 'ניהול ביקורות כשירות (ביקורת אכ״א)',
        subtitle: 'ריכוז ביקורות יחידה, תוצאות סיווג, ציון וממצאים',
        icon: <ClipboardCheck className="w-4 h-4 text-[#0f1c3c]" />,
        columns: [
          { key: 'title', label: 'כותרת הביקורת', required: true },
          {
            key: 'unit_uuid',
            label: 'יחידה',
            type: 'select',
            options: lookups.unitNames,
            required: true,
          },
          {
            key: 'status',
            label: 'תוצאת ביקורת',
            type: 'select',
            options: [
              { value: 'ביקורת לחיוב', label: 'ביקורת לחיוב' },
              { value: 'ביקורת תקינה', label: 'ביקורת תקינה' },
              { value: 'ביקורת לשלילה', label: 'ביקורת לשלילה' },
            ],
            required: true,
          },
          { key: 'assessment_date', label: 'תאריך ביקורת', type: 'date', required: true },
          { key: 'score', label: 'ציון ביקורת', type: 'number', min: 0, max: 100, step: '0.1' },
          { key: 'file_path', label: 'קובץ ביקורת', type: 'file' },
          { key: 'description', label: 'ממצאים עיקריים', type: 'textarea', hideInTable: true },
        ],
      },
      {
        entity: 'league_scores',
        label: 'ציוני מדדי משא״ן',
        title: 'ניהול ציוני מדדי משא״ן (ליגת המשא״ן)',
        subtitle: 'ניהול והזנת ציוני יחידות המסונכרנים אוטומטית עם גרף העמודות בליגת המשא״ן',
        icon: <BarChart3 className="w-4 h-4 text-[#0f1c3c]" />,
        columns: [
          {
            key: 'unit_uuid',
            label: 'בחירת יחידה',
            type: 'select',
            options: lookups.unitOptions,
            required: true,
            hideInTable: true,
          },
          { key: 'unit_code', label: 'קוד יחידה', hideInForm: true },
          { key: 'pkd', label: 'פיקוד', hideInForm: true },
          { key: 'ugd', label: 'אוגדה', hideInForm: true },
          { key: 'htv', label: 'חטיבה', hideInForm: true },
          { key: 'unit', label: 'יחידה', hideInForm: true },
          { key: 'score_date', label: 'תאריך', type: 'date', required: true },
          { key: 'score', label: 'ציון', type: 'number', min: 0, max: 100, step: '0.1', required: true },
        ],
      },
      {
        entity: 'segal_dashboards',
        label: 'דש״בים סגל',
        title: 'ניהול דש״בים וגאנטים לסגל',
        subtitle: 'העלאה וניהול של גאנטים ותמונות דש״ב לפורטל הסגל החילי',
        icon: <LayoutDashboard className="w-4 h-4 text-[#0f1c3c]" />,
        columns: [
          { key: 'title', label: 'כותרת הדש״ב', required: true },
          { key: 'description', label: 'תיאור קצר' },
          {
            key: 'file_path',
            label: 'תמונת גאנט / מסמך',
            type: 'image',
            accept: 'image/*,.pdf',
            required: true,
          },
          { key: 'dashboard_date', label: 'תאריך העלאה', type: 'date', required: true },
          { key: 'active', label: 'סטטוס', type: 'boolean', defaultValue: true },
        ],
      },
      {
        entity: 'contact',
        label: 'ערוצי קשר (360)',
        title: 'ניהול ערוצי צור קשר',
        subtitle: 'הגדרת פריטי הקשר, לחיצות, פתיחת מייל ופרטי התקשרות',
        icon: <Phone className="w-4 h-4 text-[#0f1c3c]" />,
        columns: [
          { key: 'title', label: 'כותרת', required: true },
          { key: 'subtitle', label: 'תת-כותרת / מספר / פירוט' },
          { key: 'category', label: 'מזהה ייחודי (whatsapp / monitor / email / וכו׳)', required: true },
          { key: 'email', label: 'כתובת דוא״ל' },
          { key: 'phone_number', label: 'מספר טלפון' },
          { key: 'clickable', label: 'לחיץ למשתמש', type: 'boolean', defaultValue: false },
          { key: 'link_url', label: 'קישור ייעודי (URL או mailto:)' },
          { key: 'active', label: 'פעיל', type: 'boolean', defaultValue: true },
        ],
      },
      {
        entity: 'gallery_images',
        label: 'תמונות גלריה',
        title: 'ניהול גלריית תמונות החיל',
        subtitle: 'העלאת תמונות הווי ואירועים עם שיוך לנושא חובה ותיאור',
        icon: <Images className="w-4 h-4 text-[#0f1c3c]" />,
        columns: [
          { key: 'title', label: 'כותרת התמונה' },
          { key: 'description', label: 'תיאור התמונה' },
          {
            key: 'gallery_subject_uuid',
            label: 'נושא התמונה (חובה)',
            type: 'select',
            options: lookups.gallerySubjects,
            required: true,
          },
          {
            key: 'file_path',
            label: 'קובץ תמונה',
            type: 'image',
            accept: 'image/*',
            required: true,
          },
          { key: 'image_date', label: 'תאריך תמונה', type: 'date' },
          { key: 'order_', label: 'סדר הצגה', type: 'number', min: 1, defaultValue: 1 },
          { key: 'active', label: 'פעיל', type: 'boolean', defaultValue: true },
        ],
      },
      {
        entity: 'moreshet_articles',
        label: 'כתבות ומבזקים',
        title: 'ניהול עיתון, כתבות ומבזקי מורשת',
        subtitle: 'הזנת כתבות עיתון, כתבות שער, מבזקי צד, תמונות ארכיון וטקסט מלא',
        icon: <BookOpen className="w-4 h-4 text-[#0f1c3c]" />,
        columns: [
          { key: 'title', label: 'כותרת ראשית', required: true },
          {
            key: 'article_type',
            label: 'סוג פרסום בעיתון',
            type: 'select',
            options: [
              { value: 'main', label: 'כתבת שער ראשית' },
              { value: 'secondary', label: 'כתבה משנית' },
              { value: 'dispatch', label: 'מבזק ארכיון (בעמודת צד)' },
            ],
            defaultValue: 'main',
            required: true,
          },
          {
            key: 'period',
            label: 'שיוך לגיליון / מהדורה',
            type: 'select',
            options: lookups.moreshetPeriods,
            required: true,
          },
          { key: 'kicker', label: 'כותרת עליונה (Kicker)' },
          { key: 'date', label: 'תאריך / שנה' },
          { key: 'deck', label: 'כותרת משנה (Deck)' },
          { key: 'description', label: 'תקציר קצר', type: 'textarea' },
          { key: 'full_content', label: 'תוכן מלא של הכתבה', type: 'textarea' },
          {
            key: 'file_path',
            label: 'תמונת ארכיון',
            type: 'image',
            accept: 'image/*',
          },
          { key: 'image_caption', label: 'כיתוב תמונה' },
          { key: 'author', label: 'שם הכותב / ענף' },
          { key: 'read_time', label: 'זמן קריאה' },
          { key: 'active', label: 'פעיל', type: 'boolean', defaultValue: true },
        ],
      },
      {
        entity: 'moreshet_periods',
        label: 'גליונות מורשת',
        title: 'ניהול גליונות ומהדורות מורשת',
        subtitle: 'ניהול הטאבים העליונים בעיתון מורשת החיל, שמות הגליונות וסדר הופעתם',
        icon: <BookOpen className="w-4 h-4 text-[#0f1c3c]" />,
        columns: [
          { key: 'title', label: 'שם הגיליון / מהדורה', required: true },
          { key: 'period_key', label: 'מזהה טכני (באנגלית, למשל: iron_swords)', required: true },
          { key: 'order_', label: 'סדר הצגה', type: 'number', min: 1, defaultValue: 1 },
          { key: 'active', label: 'סטטוס', type: 'boolean', defaultValue: true },
        ],
      },
      {
        entity: 'moreshet_milestones',
        label: 'כרוניקה וציוני דרך',
        title: 'ניהול כרוניקה וציוני דרך בתולדות החיל',
        subtitle: 'ניהול ציר הזמן והאירועים ההיסטוריים המוצגים בעמודה הצדדית של עיתון המורשת',
        icon: <Bookmark className="w-4 h-4 text-[#0f1c3c]" />,
        columns: [
          { key: 'year', label: 'שנה / תקופה', required: true },
          { key: 'event', label: 'תיאור ציון הדרך / אירוע', required: true },
          { key: 'order_', label: 'סדר הצגה', type: 'number', min: 1, defaultValue: 1 },
          { key: 'active', label: 'סטטוס', type: 'boolean', defaultValue: true },
        ],
      },
    ],
    [lookups]
  );

  const lookupConfigs = useMemo(
    () => [
      {
        entity: 'auth',
        label: 'הרשאות משתמשים',
        title: 'ניהול הרשאות משתמשים (מנהלן)',
        subtitle: 'שיוך משתמשים (לדוגמה s8638260) לתפקידי המערכת וענפי החיל המורשים',
        icon: <Shield className="w-4 h-4 text-[#c9a24a]" />,
        columns: [
          { key: 'username', label: 'שם משתמש (לדוגמה s8638260)', required: true },
          {
            key: 'role_uuid',
            label: 'תפקיד משויך',
            type: 'select',
            options: lookups.roles,
            required: true,
          },
        ],
      },
      {
        entity: 'usage_logs',
        label: 'ניטור שימושיות',
        title: 'יומן ניטור שימושיות ופעילות (מנהלן)',
        subtitle: 'לוג כניסות לאתר וכניסות לכל אחד מעמודי האתר עם חותמת זמן מלאה (תאריך ושעה) ושם משתמש',
        icon: <Activity className="w-4 h-4 text-[#c9a24a]" />,
        columns: [
          { key: 'username', label: 'שם משתמש', required: true },
          { key: 'action_type', label: 'סוג פעולה (session_start / page_view)', required: true },
          { key: 'page_name', label: 'עמוד / מסך' },
          { key: 'created_at', label: 'תאריך ושעה', type: 'datetime' },
          { key: 'details', label: 'פירוט' },
        ],
      },
      {
        entity: 'domains',
        label: 'עולמות תוכן',
        title: 'ניהול עולמות תוכן',
        subtitle: 'עולמות התוכן הראשיים בפורטל (סדיר, מילואים, ת״ש, נפגעים, משמעת)',
        icon: <Layers className="w-4 h-4 text-[#0f1c3c]" />,
        columns: [{ key: 'title', label: 'שם עולם התוכן', required: true }],
      },
      {
        entity: 'categories',
        label: 'קטגוריות',
        title: 'ניהול קטגוריות ראשיות',
        subtitle: 'קטגוריות תוכן לסיווג מסמכים, עדכונים וסוגי מסמכים',
        icon: <Database className="w-4 h-4 text-[#0f1c3c]" />,
        columns: [
          { key: 'title', label: 'שם הקטגוריה', required: true },
          { key: 'group_title', label: 'קבוצה ראשית', required: true },
        ],
      },
      {
        entity: 'subjects',
        label: 'תחומים',
        title: 'ניהול תחומים ותתי-נושאים',
        subtitle: 'תחומים מקצועיים לסינון מסמכים, אסמכתאות וגרסאות מערכת',
        icon: <FolderTree className="w-4 h-4 text-[#0f1c3c]" />,
        columns: [
          { key: 'title', label: 'שם התחום', required: true },
          { key: 'group_title', label: 'קבוצת שיוך', required: true },
        ],
      },
      {
        entity: 'document_types',
        label: 'סוגי מסמכים',
        title: 'ניהול סוגי מסמכים',
        subtitle: 'סוגי המסמכים המשויכים לקטגוריות השונות',
        icon: <Tag className="w-4 h-4 text-[#0f1c3c]" />,
        columns: [
          { key: 'title', label: 'שם סוג המסמך', required: true },
          {
            key: 'category_uuid',
            label: 'קטגוריה משויכת',
            type: 'select',
            options: lookups.categories,
            required: true,
          },
        ],
      },
      {
        entity: 'reference_types',
        label: 'סוגי אסמכתאות',
        title: 'ניהול סוגי אסמכתאות',
        subtitle: 'סיווג סוגי תקלות, השבתות והנחיות דחופות',
        icon: <Bookmark className="w-4 h-4 text-[#0f1c3c]" />,
        columns: [{ key: 'title', label: 'שם סוג האסמכתא', required: true }],
      },
      {
        entity: 'units',
        label: 'שיוך ארגוני',
        title: 'ניהול שיוך ארגוני ויחידות',
        subtitle: 'עץ היחידות ההיררכי: קוד יחידה, פיקוד, אוגדה, חטיבה ויחידה',
        icon: <Building2 className="w-4 h-4 text-[#0f1c3c]" />,
        columns: [
          { key: 'unit_code', label: 'קוד יחידה', required: true },
          { key: 'pkd', label: 'פיקוד', required: true },
          { key: 'ugd', label: 'אוגדה' },
          { key: 'htv', label: 'חטיבה' },
          { key: 'unit', label: 'יחידה', required: true },
        ],
      },
      {
        entity: 'gallery_subjects',
        label: 'נושאי גלריה',
        title: 'ניהול נושאי תמונות בגלריה',
        subtitle: 'קטגוריות ונושאים חובה לשיוך תמונות בגלריית ההווי',
        icon: <Tag className="w-4 h-4 text-[#0f1c3c]" />,
        columns: [
          { key: 'title', label: 'שם הנושא', required: true },
          { key: 'group_title', label: 'קבוצה ראשית' },
        ],
      },
    ],
    [lookups]
  );

  const isAdmin = useMemo(() => {
    return Boolean(
      currentUser?.is_admin ||
      currentUser?.roles?.includes('מנהלן')
    );
  }, [currentUser]);

  const allowedEntities = useMemo(() => {
    if (isAdmin) return ['*'];
    return currentUser?.allowed_entities || [];
  }, [isAdmin, currentUser]);

  const visibleManagementConfigs = useMemo(() => {
    if (isAdmin || allowedEntities.includes('*')) {
      return managementConfigs;
    }
    return managementConfigs.filter((c) => allowedEntities.includes(c.entity));
  }, [isAdmin, allowedEntities, managementConfigs]);

  // If user is not admin, ensure they cannot stay on lookups tab
  useEffect(() => {
    if (currentUser && !isAdmin && activeTab === 'lookups') {
      setActiveTab('management');
    }
  }, [currentUser, isAdmin, activeTab]);

  // Ensure selectedManagementEntity is among the user's visible entities
  useEffect(() => {
    if (
      visibleManagementConfigs.length > 0 &&
      !visibleManagementConfigs.some((c) => c.entity === selectedManagementEntity)
    ) {
      setSelectedManagementEntity(visibleManagementConfigs[0].entity);
    }
  }, [visibleManagementConfigs, selectedManagementEntity]);

  // Auto-redirect unauthorized users completely out of admin screen
  useEffect(() => {
    if (currentUser && !isAdmin && visibleManagementConfigs.length === 0) {
      const timer = setTimeout(() => {
        window.location.href = window.location.pathname;
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [currentUser, isAdmin, visibleManagementConfigs]);

  const activeConfig =
    activeTab === 'management'
      ? visibleManagementConfigs.find((c) => c.entity === selectedManagementEntity) || visibleManagementConfigs[0]
      : lookupConfigs.find((c) => c.entity === selectedLookupEntity) || lookupConfigs[0];

  const currentSelectorList = activeTab === 'management' ? visibleManagementConfigs : lookupConfigs;
  const activeEntityKey =
    activeTab === 'management' ? selectedManagementEntity : selectedLookupEntity;
  const setActiveEntityKey =
    activeTab === 'management' ? setSelectedManagementEntity : setSelectedLookupEntity;

  if (currentUser && !isAdmin && visibleManagementConfigs.length === 0) {
    return (
      <section className="view-screen active w-full min-h-[50vh] bg-white rounded-2xl shadow-sm border border-red-200 p-8 flex flex-col items-center justify-center text-center gap-4 my-6">
        <div className="w-14 h-14 rounded-full bg-red-50 text-red-600 flex items-center justify-center border border-red-200 shadow-xs">
          <Shield className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-bold text-[#0f1c3c]">גישה נדחתה: אין לך הרשאות ניהול</h2>
        <p className="text-xs text-slate-500 max-w-md leading-relaxed">
          הנך מחובר כמשתמש <b>{currentUser.username}</b>. משתמש זה אינו מורשה לניהול במערכת משא״נט. מנתב בחזרה לעמוד הבית...
        </p>
        <button
          type="button"
          onClick={() => {
            window.location.href = window.location.pathname;
          }}
          className="px-4 py-2 bg-[#0f1c3c] text-[#e2c27a] rounded-xl text-xs font-bold cursor-pointer"
        >
          מעבר מיידי לעמוד הבית
        </button>
      </section>
    );
  }

  return (
    <section className="view-screen active w-full min-h-[65vh] bg-white rounded-2xl shadow-sm border border-slate-200/80 p-5 sm:p-7 flex flex-col gap-5">
      {/* כותרת עמוד מנהלן + מעבר בין שני הטאבים הראשיים */}
      <div className="inner-page-header flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#0f1c3c] flex items-center gap-2.5">
            <Shield className="w-6 h-6 text-[#c9a24a]" />
            <span>ניהול ומנהלן</span>
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            ניהול תוכן, הודעות, מסמכים וטבלאות בהתאם להרשאות התפקיד שלך במערכת
          </p>
        </div>

        {/* טאבים ראשיים: ניהול | טבלאות ערכים */}
        <div className="flex items-center gap-2 bg-[#f4f7fb] border border-[#cad5e8] p-1.5 rounded-xl text-xs font-bold shadow-2xs">
          <button
            type="button"
            onClick={() => setActiveTab('management')}
            className={`px-4 py-2 rounded-lg transition-all cursor-pointer font-bold ${
              activeTab === 'management'
                ? 'bg-[#0f1c3c] text-[#e2c27a] border-2 border-[#c9a24a] shadow-xs'
                : 'bg-white hover:bg-[#EEF3FA] text-[#0f1c3c] border border-[#cad5e8] hover:border-[#c9a24a]'
            }`}
          >
            ניהול ({visibleManagementConfigs.length} טבלאות מורשות)
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => setActiveTab('lookups')}
              className={`px-4 py-2 rounded-lg transition-all cursor-pointer font-bold ${
                activeTab === 'lookups'
                  ? 'bg-[#0f1c3c] text-[#e2c27a] border-2 border-[#c9a24a] shadow-xs'
                  : 'bg-white hover:bg-[#EEF3FA] text-[#0f1c3c] border border-[#cad5e8] hover:border-[#c9a24a]'
              }`}
            >
              הגדרות מנהלן וערכים ({lookupConfigs.length} טבלאות)
            </button>
          )}
        </div>
      </div>

      {activeTab === 'management' && visibleManagementConfigs.length === 0 ? (
        <div className="bg-[#fbfaf6] border border-[#e5dec9] rounded-2xl p-8 text-center text-slate-600 space-y-2">
          <Shield className="w-10 h-10 text-[#c9a24a] mx-auto opacity-70" />
          <h3 className="font-bold text-base text-[#0f1c3c]">אין הרשאות עריכה משויכות</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
            הנך מחובר כמשתמש <b>{currentUser?.username || 'אורח'}</b>, אך טרם הוגדרו עבורך הרשאות עריכה לטבלאות במערכת משא״נט.
            לקבלת הרשאה עבור ענפך, יש לפנות למנהלן המערכת.
          </p>
        </div>
      ) : (
        <>
          {/* סרגל בחירת טבלה בתוך הטאב הפעיל */}
          <div className="flex flex-wrap gap-2 bg-[#fbfaf6] border border-[#e5dec9] rounded-2xl p-3">
            {currentSelectorList.map((cfg) => {
              const isSelected = cfg.entity === activeEntityKey;
              const count = counts[cfg.entity] ?? 0;
              return (
                <button
                  key={cfg.entity}
                  type="button"
                  onClick={() => setActiveEntityKey(cfg.entity)}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                    isSelected
                      ? 'bg-[#0f1c3c] text-[#e2c27a] border-[#c9a24a] shadow-xs'
                      : 'bg-white text-[#0f1c3c] border-slate-200 hover:border-[#c9a24a] hover:bg-slate-50'
                  }`}
                >
                  <span className={isSelected ? 'text-[#e2c27a]' : 'text-[#0f1c3c]'}>
                    {React.cloneElement(cfg.icon, {
                      className: `w-3.5 h-3.5 ${isSelected ? 'text-[#e2c27a]' : 'text-[#c9a24a]'}`,
                    })}
                  </span>
                  <span>{cfg.label}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-semibold tabular-nums ${
                      isSelected
                        ? 'bg-[#c9a24a]/25 text-[#e2c27a]'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    <bdi dir="ltr">{count}</bdi>
                  </span>
                </button>
              );
            })}
          </div>

          {/* קומפוננטת הטבלה הגנרית עבור הטבלה שנבחרה */}
          {activeConfig && (
            <GenericTableManager
              entity={activeConfig.entity}
              title={activeConfig.title}
              subtitle={activeConfig.subtitle}
              icon={activeConfig.icon}
              columns={activeConfig.columns}
              onItemChanged={loadAllLookupsAndCounts}
            />
          )}
        </>
      )}
    </section>
  );
};
