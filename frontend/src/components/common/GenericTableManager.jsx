import { DeferredImage } from './DeferredImage';
import { useTablePage } from '../../api/useTablePage';
import { PageControls } from './PageControls';
import React, { useState, useMemo } from 'react';
import {
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  Loader2,
  Search,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Upload,
  FileText,
  Image as ImageIcon,
  Video,
  Music,
  FileSpreadsheet,
} from 'lucide-react';
import { api } from '../../api/axiosClient';

function toDateInputValue(val) {
  if (!val) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(val)) return val;
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function toDateTimeLocalValue(val) {
  if (!val) return '';
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(val)) return val;
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function formatDisplayDate(val) {
  if (!val) return '-';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return d.toLocaleDateString('he-IL');
}

function formatDisplayDateTime(val) {
  if (!val) return '-';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return d.toLocaleString('he-IL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function computeEndFromDuration(startVal, amount, unit) {
  const num = Number(amount);
  if (!Number.isFinite(num) || num <= 0) return '';
  const baseMs = startVal ? new Date(startVal).getTime() : Date.now();
  if (Number.isNaN(baseMs)) return '';
  const multiplier =
    unit === 'minutes' ? 60000 : unit === 'days' ? 86400000 : 3600000;
  return toDateTimeLocalValue(new Date(baseMs + num * multiplier).toISOString());
}

function buildInitialFormData(columns, sourceItem = null) {
  const data = {};
  columns.forEach((col) => {
    const rawVal = sourceItem ? sourceItem[col.key] : col.defaultValue;
    if (col.type === 'date') {
      data[col.key] = toDateInputValue(rawVal);
    } else if (col.type === 'datetime') {
      data[col.key] = toDateTimeLocalValue(rawVal);
    } else if (col.type === 'boolean') {
      data[col.key] = rawVal !== undefined ? Boolean(rawVal) : true;
    } else if (col.type === 'multiselect') {
      data[col.key] = Array.isArray(rawVal) ? [...rawVal] : [];
    } else if (col.type === 'number') {
      data[col.key] =
        rawVal !== undefined && rawVal !== null ? String(rawVal) : '';
    } else {
      data[col.key] = rawVal ?? '';
    }
  });
  return data;
}

function serializeFormData(columns, formData) {
  const payload = { ...formData };
  columns.forEach((col) => {
    if (col.type === 'date') {
      const val = payload[col.key];
      if (val && /^\d{4}-\d{2}-\d{2}$/.test(val)) {
        payload[col.key] = `${val}T08:00:00Z`;
      } else if (!val) {
        payload[col.key] = null;
      }
    } else if (col.type === 'datetime') {
      const val = payload[col.key];
      if (val) {
        const parsed = new Date(val);
        payload[col.key] = Number.isNaN(parsed.getTime())
          ? null
          : parsed.toISOString();
      } else {
        payload[col.key] = null;
      }
    } else if (col.type === 'number') {
      const val = payload[col.key];
      payload[col.key] =
        val === '' || val === null || val === undefined ? null : Number(val);
    } else if (col.type === 'file' || col.type === 'image') {
      const val = payload[col.key];
      payload[col.key] = val || null;
    }
  });

  // Preserve auxiliary fields like original_filename and auto-derived unit hierarchy
  for (const extraKey of ['original_filename', 'technical_title', 'unit', 'pkd', 'ugd', 'htv', 'unit_code']) {
    if (formData[extraKey] !== undefined && payload[extraKey] === undefined) {
      payload[extraKey] = formData[extraKey];
    }
  }

  return payload;
}

function escapeXml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function exportToExcel(entityTitle, columns, rows) {
  const visibleCols = columns.filter((c) => !c.hideInTable);

  let tableHtml = '<tr>';
  visibleCols.forEach((col) => {
    tableHtml += `<th style="background-color: #0F1C3C; color: #E2C27A; font-weight: bold; border: 1px solid #CAD5E8; padding: 10px 14px; text-align: right;" dir="rtl">${escapeXml(col.label)}</th>`;
  });
  tableHtml += '</tr>';

  rows.forEach((row, idx) => {
    const bg = idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC';
    tableHtml += `<tr style="background-color: ${bg};">`;

    visibleCols.forEach((col) => {
      const rawVal = row[col.key];
      let displayVal = '';

      if (rawVal === null || rawVal === undefined) {
        displayVal = '';
      } else if (col.type === 'boolean') {
        displayVal = rawVal ? 'פעיל' : 'מושבת';
      } else if (col.type === 'date') {
        displayVal = formatDisplayDate(rawVal);
      } else if (col.type === 'datetime') {
        displayVal = formatDisplayDateTime(rawVal);
      } else if (col.options) {
        if (Array.isArray(rawVal)) {
          displayVal = rawVal
            .map((v) => col.options.find((o) => o.value === v)?.label || v)
            .join(', ');
        } else {
          displayVal = col.options.find((o) => o.value === rawVal)?.label || String(rawVal);
        }
      } else if (typeof rawVal === 'object') {
        displayVal = rawVal.title || rawVal.unit || rawVal.name || rawVal.label || '';
      } else {
        displayVal = String(rawVal);
      }

      tableHtml += `<td style="border: 1px solid #CAD5E8; padding: 8px 12px; text-align: right;" dir="rtl">${escapeXml(displayVal)}</td>`;
    });

    tableHtml += '</tr>';
  });

  const sheetName = escapeXml((entityTitle || 'טבלה').slice(0, 31));
  const excelTemplate = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8" /><!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet><x:Name>${sheetName}</x:Name><x:WorksheetOptions><x:DisplayRightToLeft/></x:WorksheetOptions></x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]--><style>td, th { font-family: Arial, Tahoma, sans-serif; }</style></head><body dir="rtl"><table border="1">${tableHtml}</table></body></html>`;

  const blob = new Blob([excelTemplate], { type: 'application/vnd.ms-excel;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  const dateStamp = new Date().toLocaleDateString('he-IL').replace(/\./g, '-');
  const safeName = (entityTitle || 'טבלה')
    .replace(/[^֐-׿a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'mashanet_table';
  link.download = `${safeName}_${dateStamp}.xls`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1200);
}

async function compressImageIfNeeded(file) {
  if (!file || !file.type?.startsWith('image/') || file.type === 'image/svg+xml' || file.type === 'image/gif') {
    return file;
  }
  // Only compress images larger than 800KB
  if (file.size < 800 * 1024) return file;

  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const maxDim = 1920;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width > height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (blob && blob.size < file.size) {
            const cleanName = file.name.replace(/\.[^/.]+$/, '.jpg');
            const compressedFile = new File([blob], cleanName, {
              type: 'image/jpeg',
              lastModified: Date.now(),
            });
            resolve(compressedFile);
          } else {
            resolve(file);
          }
        },
        'image/jpeg',
        0.85
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });
}

export const GenericTableManager = ({
  entity,
  title,
  subtitle,
  icon,
  columns: definitions = [],
  canAdd = true,
  canEdit = true,
  canDelete = true,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const data = useTablePage(entity, searchTerm);
  const { items, loading, sortConfig, sortBy, reload } = data;
  const columns = useMemo(() => {
    const {
      role: roles, categories, subjects, domains, document_types: documentTypes,
      reference_types: referenceTypes, units, gallery_subjects: gallerySubjects,
      moreshet_periods: moreshetPeriods,
    } = data.lookups;
    const choices = {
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
      gallerySubjects: (gallerySubjects || []).map((s) => ({ value: s.uuid, label: s.title })),
      moreshetPeriods: (moreshetPeriods || []).map((p) => ({
        value: p.period_key || p.uuid,
        label: p.title,
      })),
    };
    return definitions.map(col => {
      // Some installations use active_until for the end of an update.
      if (entity === 'updates' && col.key === 'active_to' &&
          !data.sortable?.includes('active_to') && data.sortable?.includes('active_until')) {
        return { ...col, key: 'active_until' };
      }
      return col.lookup ? { ...col, options: choices[col.lookup] || [] } : col;
    });
  }, [definitions, data.lookups, entity, data.sortable]);
  const [isAdding, setIsAdding] = useState(false);
  const [newFormData, setNewFormData] = useState(() => buildInitialFormData(columns));
  const [editingUuid, setEditingUuid] = useState(null);
  const [editFormData, setEditFormData] = useState({});
  const [confirmDeleteUuid, setConfirmDeleteUuid] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [uploadingKeys, setUploadingKeys] = useState({});
  const [uploadedFileMetaByKey, setUploadedFileMetaByKey] = useState({});
  const [durationHelperState, setDurationHelperState] = useState({
    amount: '',
    unit: 'hours',
  });

  // העלאת תמונות במסה עבור גלריית תמונות
  const [isBatchAdding, setIsBatchAdding] = useState(false);
  const [batchFiles, setBatchFiles] = useState([]);
  const [batchDescription, setBatchDescription] = useState('');
  const [batchSubjectUuid, setBatchSubjectUuid] = useState('');
  const [batchImageDate, setBatchImageDate] = useState('');
  const [batchUploading, setBatchUploading] = useState(false);
  const [batchProgress, setBatchProgress] = useState({ current: 0, total: 0 });

  // ייבוא קובץ אקסל עבור ציוני ליגת המשא"ן
  const [isImportingExcel, setIsImportingExcel] = useState(false);
  const [excelImportResult, setExcelImportResult] = useState(null);

  // ייצוא נתוני הטבלה לקובץ אקסל
  const [isExportingExcel, setIsExportingExcel] = useState(false);

  const handleExportExcel = async () => {
    setIsExportingExcel(true);
    try {
      let allData = [];
      if (entity === 'navigation_tabs') {
        allData = data.items || [];
      } else {
        allData = await api.crud.list(entity);
      }
      if (!allData || allData.length === 0) {
        alert('אין נתונים לייצוא בטבלה זו');
        return;
      }
      exportToExcel(title, columns, allData);
    } catch (err) {
      console.error('Export failed:', err);
      alert('ייצוא הטבלה נכשל, נסו שנית.');
    } finally {
      setIsExportingExcel(false);
    }
  };

  function mutationMessage(error, fallback) {
    if (entity === 'navigation_tabs') {
      if (error.response?.status === 409) return 'טבלת הניווט אינה זמינה במסד הנתונים הפעיל. לא בוצע שינוי.';
      if (error.response?.status === 403) return 'למשתמש אין הרשאה לשנות את תפריט הניווט.';
      if (error.response?.status === 404) return 'בדקו שהשרת תומך בטבלת הניווט ושהרשומה קיימת.';
    }
    return error.message || fallback;
  }

  const visibleColumns = useMemo(
    () => columns.filter((c) => !c.hideInTable),
    [columns]
  );

  // יצירת רשומה חדשה
  const handleCreate = async (e) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      const payload = serializeFormData(columns, newFormData);
      const created = await api.crud.create(entity, payload);

      // קישור מטא-דאטה של קובץ שהועלה לפני היצירה ל-UUID החדש דרך CRUD_FILES
      const pendingMetaEntries = Object.values(uploadedFileMetaByKey);
      if (created?.uuid && pendingMetaEntries.length > 0) {
        await Promise.all(
          pendingMetaEntries.map((fileMeta) =>
            fileMeta?.uuid
              ? api.file.updateMetadata(fileMeta.uuid, {
                  entity,
                  entity_uuid: created.uuid,
                })
              : Promise.resolve()
          )
        );
      }

      setIsAdding(false);
      setUploadedFileMetaByKey({});
      setDurationHelperState({ amount: '', unit: 'hours' });
      setNewFormData(buildInitialFormData(columns));
      reload();
    } catch (err) {
      setErrorMsg(mutationMessage(err, 'שגיאה בשמירת הרשומה'));
    }
  };

  // עדכון רשומה קיימת
  const handleSaveEdit = async (e, uuid) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      const payload = serializeFormData(columns, editFormData);
      await api.crud.update(entity, uuid, payload);
      setEditingUuid(null);
      setUploadedFileMetaByKey({});
      setDurationHelperState({ amount: '', unit: 'hours' });
      reload();
    } catch (err) {
      setErrorMsg(mutationMessage(err, 'שגיאה בעדכון הרשומה'));
    }
  };

  // מחיקה לוגית מהשרת
  const handleConfirmDelete = async (uuid) => {
    setErrorMsg(null);
    try {
      await api.crud.delete(entity, uuid);
      setConfirmDeleteUuid(null);
      reload();
    } catch (err) {
      setErrorMsg(mutationMessage(err, 'שגיאה במחיקת הרשומה'));
    }
  };

  // העלאת תמונות מרובות במסה (Batch Upload) עבור גלריית תמונות
  const handleBatchUpload = async (e) => {
    e.preventDefault();
    if (batchFiles.length === 0) {
      setErrorMsg('יש לבחור לפחות קובץ תמונה אחד להעלאה');
      return;
    }
    if (!batchSubjectUuid) {
      setErrorMsg('יש לבחור נושא חובה לתמונות');
      return;
    }

    setBatchUploading(true);
    setErrorMsg(null);
    setBatchProgress({ current: 0, total: batchFiles.length });

    try {
      for (let i = 0; i < batchFiles.length; i++) {
        const rawFile = batchFiles[i];
        const file = await compressImageIfNeeded(rawFile);
        const uploaded = await api.file.upload(file, { entity });
        const cleanTitle = file.name.replace(/\.[^/.]+$/, '');
        await api.crud.create(entity, {
          title: cleanTitle,
          description: batchDescription.trim(),
          gallery_subject_uuid: batchSubjectUuid,
          file_path: uploaded.file_path,
          original_filename: file.name,
          image_date: batchImageDate ? `${batchImageDate}T08:00:00Z` : null,
          active: true,
          order_: i + 1,
        });
        setBatchProgress({ current: i + 1, total: batchFiles.length });
      }

      setIsBatchAdding(false);
      setBatchFiles([]);
      setBatchDescription('');
      setBatchSubjectUuid('');
      setBatchImageDate('');
      reload();
    } catch (err) {
      setErrorMsg(err?.message || 'שגיאה בהעלאת התמונות במסה');
    } finally {
      setBatchUploading(false);
    }
  };

  const handleFileUpload = async (col, rawFile, formState, setFormState, entityUuid) => {
    if (!rawFile) return;
    setUploadingKeys((prev) => ({ ...prev, [col.key]: true }));
    setErrorMsg(null);
    try {
      const file = await compressImageIfNeeded(rawFile);
      const uploaded = await api.file.upload(file, {
        entity,
        entity_uuid: col.key === 'file_path' ? (entityUuid || undefined) : undefined,
      });
      setUploadedFileMetaByKey((prev) => ({
        ...prev,
        [col.key]: { ...uploaded, original_filename: file.name },
      }));

      const nextState = {
        ...formState,
        [col.key]: uploaded.file_path,
      };

      // שיוך שם קובץ מקורי רק לקובץ המסמך הראשי (file_path) ולא לתמונות פרופיל/עיגול (image_path)
      if (col.key === 'file_path') {
        nextState.original_filename = file.name;
        nextState.technical_title = file.name;
      }

      // In gallery_images, default title to file name without extension
      if (entity === 'gallery_images' && !formState.title) {
        nextState.title = file.name.replace(/\.[^/.]+$/, '');
      }

      setFormState(nextState);
    } catch (err) {
      setErrorMsg(err?.message || 'שגיאה בהעלאת הקובץ');
    } finally {
      setUploadingKeys((prev) => ({ ...prev, [col.key]: false }));
    }
  };

  const handleExcelImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsImportingExcel(true);
    setErrorMsg(null);
    setExcelImportResult(null);
    try {
      const res = await api.crud.importLeagueScoresExcel(file);
      setExcelImportResult(res);
      reload();
    } catch (err) {
      setErrorMsg(err?.response?.data?.detail || err?.message || 'שגיאה בייבוא קובץ האקסל');
    } finally {
      setIsImportingExcel(false);
      e.target.value = '';
    }
  };

  const renderFormField = (col, formState, setFormState, entityUuid = null) => {
    const val = formState[col.key];

    if (col.type === 'textarea') {
      return (
        <textarea
          rows={2}
          required={col.required}
          placeholder={`הזן ${col.label}...`}
          value={val || ''}
          onChange={(e) => setFormState({ ...formState, [col.key]: e.target.value })}
          className="w-full bg-[#F8FAFC] border border-slate-300 rounded-lg p-2 outline-none focus:border-[#c9a24a] text-xs"
        />
      );
    }

    if (col.type === 'select') {
      const isLeagueUnitSelector = entity === 'league_scores' && col.key === 'unit_uuid';
      return (
        <div className="space-y-1.5">
          <select
            required={col.required}
            value={val || ''}
            onChange={(e) => {
              const selectedUuid = e.target.value;
              const nextForm = { ...formState, [col.key]: selectedUuid };
              if (isLeagueUnitSelector && col.options) {
                const matched = col.options.find((o) => o.value === selectedUuid);
                if (matched) {
                  nextForm.unit = matched.unit || '';
                  nextForm.pkd = matched.pkd || '';
                  nextForm.ugd = matched.ugd || '';
                  nextForm.htv = matched.htv || '';
                  nextForm.unit_code = matched.unit_code || '';
                }
              }
              setFormState(nextForm);
            }}
            className="w-full bg-[#F8FAFC] border border-slate-300 rounded-lg p-2 outline-none font-semibold text-xs"
          >
            <option value="">-- בחר {col.label} --</option>
            {col.options?.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          {isLeagueUnitSelector && formState.unit && (
            <div className="text-[11px] p-2 bg-slate-100 rounded-lg border border-slate-200 text-slate-700 space-y-0.5">
              <div>
                <b>יחידה:</b> {formState.unit}{' '}
                {formState.unit_code ? `[קוד: ${formState.unit_code}]` : ''}
              </div>
              <div>
                <b>שיוך היררכי:</b> {formState.pkd || 'ללא פיקוד'}{' '}
                {formState.ugd ? `> ${formState.ugd}` : ''}{' '}
                {formState.htv ? `> ${formState.htv}` : ''}
              </div>
            </div>
          )}
        </div>
      );
    }

    if (col.type === 'multiselect') {
      const selectedArr = Array.isArray(val) ? val : [];
      return (
        <div className="flex flex-wrap gap-1.5 p-2 bg-[#F8FAFC] border border-slate-300 rounded-lg min-h-[38px]">
          {col.options?.length ? (
            col.options.map((opt) => {
              const isSelected = selectedArr.includes(opt.value);
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    const next = isSelected
                      ? selectedArr.filter((v) => v !== opt.value)
                      : [...selectedArr, opt.value];
                    setFormState({ ...formState, [col.key]: next });
                  }}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer border ${
                    isSelected
                      ? 'bg-[#0f1c3c] text-[#e2c27a] border-[#c9a24a]'
                      : 'bg-white text-slate-600 border-slate-300 hover:border-[#c9a24a]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })
          ) : (
            <span className="text-[11px] text-slate-400">אין אפשרויות זמינות</span>
          )}
        </div>
      );
    }

    if (col.type === 'boolean') {
      return (
        <label className="inline-flex items-center gap-2 bg-[#F8FAFC] border border-slate-300 rounded-lg px-3 py-2 cursor-pointer w-full">
          <input
            type="checkbox"
            checked={Boolean(val)}
            onChange={(e) => setFormState({ ...formState, [col.key]: e.target.checked })}
            className="w-4 h-4 accent-[#0f1c3c] cursor-pointer"
          />
          <span className="text-xs font-bold text-[#0f1c3c]">
            {val ? 'פעיל ומוצג בפורטל' : 'מושבת / מוסתר'}
          </span>
        </label>
      );
    }

    if (col.type === 'file' || col.type === 'image') {
      const isImage = col.type === 'image';
      const isUploading = Boolean(uploadingKeys[col.key]);
      const previewUrl = val ? api.file.getPreviewUrl(val) : '';
      const fileName = val ? String(val).split('/').pop() : '';

      return (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EEF3FA] hover:bg-[#E2EAF6] text-[#0f1c3c] border border-[#CAD5E8] hover:border-[#c9a24a] text-xs font-bold cursor-pointer transition-colors">
              {isUploading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#c9a24a]" />
              ) : (
                <Upload className="w-3.5 h-3.5 text-[#8c6b1f]" />
              )}
              <span>{isUploading ? 'מעלה קובץ...' : val ? 'החלפת קובץ' : isImage ? 'העלאת תמונה' : 'העלאת קובץ'}</span>
              <input
                type="file"
                accept={isImage ? col.accept || 'image/*' : col.accept || '.pdf,.doc,.docx,.ppt,.pptx,.png,.jpg,.jpeg,.mp4,.webm,.mov,.avi,.mkv,.mp3,.wav,.ogg,.m4a,.aac,.wma,video/*,audio/*'}
                className="sr-only"
                onChange={(e) => {
                  const chosen = e.target.files?.[0];
                  if (chosen) {
                    handleFileUpload(col, chosen, formState, setFormState, entityUuid);
                  }
                  e.target.value = '';
                }}
              />
            </label>

            {val && (() => {
              const ext = (fileName.split('.').pop() || '').toLowerCase();
              const isVideo = ['mp4', 'webm', 'mov', 'avi', 'mkv'].includes(ext);
              const isAudio = ['mp3', 'wav', 'ogg', 'm4a', 'aac', 'wma'].includes(ext);

              return (
                <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-slate-100 border border-slate-200 max-w-[200px]">
                  {isImage && previewUrl ? (
                    <DeferredImage
                      src={previewUrl}
                      alt={col.label}
                      className="w-5 h-5 rounded object-cover shrink-0 border border-slate-300"
                    />
                  ) : isVideo ? (
                    <Video className="w-3.5 h-3.5 text-[#0f1c3c] shrink-0" />
                  ) : isAudio ? (
                    <Music className="w-3.5 h-3.5 text-[#0f1c3c] shrink-0" />
                  ) : (
                    <FileText className="w-3.5 h-3.5 text-[#0f1c3c] shrink-0" />
                  )}
                  <span className="text-[11px] font-mono text-slate-700 truncate" dir="ltr">
                    {fileName}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setFormState({ ...formState, [col.key]: '' });
                      setUploadedFileMetaByKey((prev) => {
                        const next = { ...prev };
                        delete next[col.key];
                        return next;
                      });
                    }}
                    className="text-slate-400 hover:text-red-600 cursor-pointer shrink-0"
                    title="הסר קובץ"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              );
            })()}
          </div>
        </div>
      );
    }

    if (col.type === 'datetime') {
      return (
        <div className="space-y-1.5">
          <input
            type="datetime-local"
            required={col.required}
            value={val ?? ''}
            onChange={(e) => {
              const nextStart = e.target.value;
              const nextState = { ...formState, [col.key]: nextStart };
              if (col.durationEndKey && durationHelperState.amount) {
                const computedEnd = computeEndFromDuration(
                  nextStart,
                  durationHelperState.amount,
                  durationHelperState.unit
                );
                if (computedEnd) nextState[col.durationEndKey] = computedEnd;
              }
              setFormState(nextState);
            }}
            className="w-full bg-[#F8FAFC] border border-slate-300 rounded-lg p-2 outline-none focus:border-[#c9a24a] text-xs"
          />

          {col.durationEndKey && (
            <div className="flex items-center gap-1.5 bg-[#fbfaf6] border border-[#e5dec9] rounded-lg px-2 py-1.5">
              <span className="text-[10.5px] font-bold text-[#0f1c3c] whitespace-nowrap">
                משך פעילות:
              </span>
              <input
                type="number"
                min="1"
                step="1"
                placeholder="כמות"
                value={durationHelperState.amount}
                onChange={(e) => {
                  const amt = e.target.value;
                  setDurationHelperState((prev) => ({ ...prev, amount: amt }));
                  const computedEnd = computeEndFromDuration(
                    formState[col.key],
                    amt,
                    durationHelperState.unit
                  );
                  if (computedEnd) {
                    setFormState({ ...formState, [col.durationEndKey]: computedEnd });
                  }
                }}
                className="w-16 bg-white border border-slate-300 rounded-md px-1.5 py-1 text-[11px] outline-none focus:border-[#c9a24a]"
              />
              <select
                value={durationHelperState.unit}
                onChange={(e) => {
                  const unit = e.target.value;
                  setDurationHelperState((prev) => ({ ...prev, unit }));
                  const computedEnd = computeEndFromDuration(
                    formState[col.key],
                    durationHelperState.amount,
                    unit
                  );
                  if (computedEnd) {
                    setFormState({ ...formState, [col.durationEndKey]: computedEnd });
                  }
                }}
                className="bg-white border border-slate-300 rounded-md px-1.5 py-1 text-[11px] font-bold text-[#0f1c3c] outline-none cursor-pointer"
              >
                <option value="minutes">דקות</option>
                <option value="hours">שעות</option>
                <option value="days">ימים</option>
              </select>
            </div>
          )}
        </div>
      );
    }

    return (
      <input
        type={col.type === 'url' ? 'url' : col.type === 'date' ? 'date' : col.type === 'number' ? 'number' : 'text'}
        step={col.type === 'number' ? col.step || '0.1' : undefined}
        min={col.type === 'number' ? col.min : undefined}
        max={col.type === 'number' ? col.max : undefined}
        required={col.required}
        placeholder={`הזן ${col.label}...`}
        value={val ?? ''}
        onChange={(e) => setFormState({ ...formState, [col.key]: e.target.value })}
        className="w-full bg-[#F8FAFC] border border-slate-300 rounded-lg p-2 outline-none focus:border-[#c9a24a] text-xs"
      />
    );
  };

  const renderCellValue = (col, item) => {
    const rawVal = item[col.key];

    if (col.type === 'select' && col.options) {
      const matched = col.options.find((o) => o.value === rawVal);
      const displayVal =
        matched?.label ||
        (typeof rawVal === 'object' && rawVal !== null
          ? rawVal.title || rawVal.unit || rawVal.label || ''
          : rawVal) ||
        '-';
      return <span className="font-semibold text-[#0f1c3c]">{displayVal}</span>;
    }

    if (col.type === 'multiselect' && col.options) {
      const selectedIds = Array.isArray(rawVal) ? rawVal : [];
      if (selectedIds.length === 0) return <span className="text-slate-400">-</span>;
      const labels = col.options
        .filter((o) => selectedIds.includes(o.value))
        .map((o) => o.label);
      return (
        <div className="flex flex-wrap gap-1 max-w-[210px]">
          {labels.map((lbl, idx) => (
            <span
              key={idx}
              className="inline-block px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[10.5px] font-bold text-slate-700"
            >
              {lbl}
            </span>
          ))}
        </div>
      );
    }

    if (col.type === 'boolean') {
      const active = rawVal !== false;
      return (
        <span
          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold border ${
            active
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-slate-100 text-slate-500 border-slate-300'
          }`}
        >
          {active ? 'פעיל' : 'מוסתר'}
        </span>
      );
    }

    if (col.type === 'date') {
      return <span className="whitespace-nowrap text-slate-600">{formatDisplayDate(rawVal)}</span>;
    }

    if (col.type === 'datetime') {
      return (
        <span className="whitespace-nowrap text-slate-600 font-mono tabular-nums text-[11px]">
          {formatDisplayDateTime(rawVal)}
        </span>
      );
    }

    if (col.type === 'image') {
      if (!rawVal) {
        return (
          <span className="inline-flex items-center gap-1 text-slate-400 text-[11px]">
            <ImageIcon className="w-3.5 h-3.5" />
            <span>ללא תמונה</span>
          </span>
        );
      }
      const previewUrl = api.file.getPreviewUrl(rawVal);
      const fileName = String(rawVal).split('/').pop();
      return (
        <div className="inline-flex items-center gap-2 max-w-[180px]">
          <DeferredImage
            src={previewUrl}
            alt={item.title || col.label}
            className="w-7 h-7 rounded-md object-cover border border-slate-200 bg-slate-100 shrink-0"
          />
          <span className="text-[11px] font-mono text-slate-600 truncate" dir="ltr">
            {fileName}
          </span>
        </div>
      );
    }

    if (col.type === 'file') {
      if (!rawVal) return <span className="text-slate-400">-</span>;
      const cleanFileName =
        item.original_filename ||
        (item.technical_title ? item.technical_title.replace(/^sec:[^|]*\|/, '').trim() : '') ||
        item.title ||
        String(rawVal).split('/').pop();
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[11px] font-mono text-slate-700 max-w-[180px] truncate" dir="ltr">
          <FileText className="w-3 h-3 shrink-0 text-[#0f1c3c]" />
          <span className="truncate">{cleanFileName}</span>
        </span>
      );
    }

    if (col.type === 'url' && rawVal) {
      return (
        <a
          href={rawVal}
          target="_blank"
          rel="noreferrer"
          className="text-[#0284c7] hover:underline truncate max-w-[220px] block"
          dir="ltr"
        >
          {rawVal}
        </a>
      );
    }

    let fallbackText = '-';
    if (rawVal !== null && rawVal !== undefined && rawVal !== '') {
      if (typeof rawVal === 'object') {
        fallbackText = rawVal.title || rawVal.unit || rawVal.name || rawVal.label || JSON.stringify(rawVal);
      } else {
        fallbackText = String(rawVal);
      }
    }

    return (
      <span className="line-clamp-2 max-w-[260px] text-slate-800">
        {fallbackText}
      </span>
    );
  };

  return (
    <div className="admin-table-manager bg-slate-50 border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col gap-3.5">
      {/* כותרת הקומפוננטה, חיפוש וכפתור הוספה */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-white border border-slate-200 flex items-center justify-center shadow-2xs">
            {icon}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-sm sm:text-base text-[#08223A]">{title}</h3>
              <span className="text-[11px] bg-[#0f1c3c] text-[#e2c27a] px-2.5 py-0.5 rounded-full font-bold">
                {data.total}
              </span>
            </div>
            {subtitle && (
              <p className="text-[11.5px] text-slate-500 mt-0.5">{subtitle}</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* חיפוש מהיר בטבלה */}
          <div className="relative flex items-center">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 pointer-events-none" />
            <input
              type="search" maxLength={200}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="חיפוש מהיר בטבלה..."
              style={{ paddingRight: '30px' }}
              className="w-44 sm:w-56 bg-white border border-slate-300 rounded-xl py-1.5 pl-3 text-xs outline-none focus:border-[#c9a24a]"
            />
          </div>

          {entity === 'gallery_images' && canAdd && !loading && !data.failure && (
            <button
              type="button"
              onClick={() => {
                setIsAdding(false);
                setIsBatchAdding(!isBatchAdding);
              }}
              className="text-xs font-bold text-[#0f1c3c] bg-[#e2c27a] hover:bg-[#c9a24a] border border-[#c9a24a] px-3.5 py-1.5 rounded-xl shadow-2xs flex items-center gap-1.5 cursor-pointer transition-all"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{isBatchAdding ? 'סגירת העלאה במסה' : 'העלאת תמונות במסה'}</span>
            </button>
          )}

          {entity === 'league_scores' && canAdd && (
            <label className="text-xs font-bold text-[#0f1c3c] bg-[#e2c27a] hover:bg-[#c9a24a] border border-[#c9a24a] px-3.5 py-1.5 rounded-xl shadow-2xs flex items-center gap-1.5 cursor-pointer transition-all">
              {isImportingExcel ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0f1c3c]" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              <span>{isImportingExcel ? 'מייבא מאקסל...' : 'ייבוא מאקסל'}</span>
              <input
                type="file"
                accept=".xlsx,.csv,.tsv"
                className="sr-only"
                disabled={isImportingExcel}
                onChange={handleExcelImport}
              />
            </label>
          )}

          {!loading && !data.failure && data.total > 0 && (
            <button
              type="button"
              onClick={handleExportExcel}
              disabled={isExportingExcel}
              className="text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 hover:border-emerald-500 px-3.5 py-1.5 rounded-xl shadow-2xs flex items-center gap-1.5 cursor-pointer transition-all"
              title="ייצוא כל רשומות הטבלה לקובץ אקסל"
            >
              {isExportingExcel ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-700" />
              ) : (
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
              )}
              <span>{isExportingExcel ? 'מייצא לאקסל...' : 'ייצוא לאקסל'}</span>
            </button>
          )}

          {canAdd && !loading && !data.failure && (
            <button
              type="button"
              onClick={() => {
                setEditingUuid(null);
                setConfirmDeleteUuid(null);
                setUploadedFileMetaByKey({});
                setDurationHelperState({ amount: '', unit: 'hours' });
                setNewFormData(buildInitialFormData(columns));
                setIsBatchAdding(false);
                setIsAdding(!isAdding);
              }}
              className="text-xs font-bold text-[#e2c27a] bg-[#0f1c3c] hover:bg-[#1b2557] border border-[#c9a24a]/60 px-3.5 py-1.5 rounded-xl shadow-2xs flex items-center gap-1.5 cursor-pointer transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isAdding ? 'סגירת טופס' : 'הוספה חדשה'}</span>
            </button>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="p-2.5 bg-red-50 text-red-700 text-xs rounded-xl border border-red-200 flex items-center justify-between">
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="text-red-500 hover:text-red-800 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {excelImportResult && (
        <div className="p-3 bg-emerald-50 text-emerald-800 text-xs rounded-xl border border-emerald-200 flex flex-col gap-1.5">
          <div className="flex items-center justify-between font-bold">
            <span>
              ✓ תהליך ייבוא האקסל הסתיים: {excelImportResult.inserted} ציונים הוזנו בהצלחה
              {excelImportResult.failed > 0 ? `, ${excelImportResult.failed} שורות נכשלו` : ''}.
            </span>
            <button
              type="button"
              onClick={() => setExcelImportResult(null)}
              className="text-emerald-700 hover:text-emerald-950 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          {excelImportResult.errors && excelImportResult.errors.length > 0 && (
            <div className="mt-1 p-2 bg-white/80 rounded-lg text-red-700 border border-red-200 text-[11px] max-h-28 overflow-y-auto space-y-0.5">
              {excelImportResult.errors.map((err, i) => (
                <div key={i}>• {err}</div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* טופס העלאת תמונות במסה (Batch Upload) לגלריה */}
      {isBatchAdding && (
        <form
          onSubmit={handleBatchUpload}
          className="p-4 bg-gradient-to-r from-amber-50/40 via-white to-white border-2 border-[#c9a24a] rounded-xl space-y-3.5 text-xs shadow-xs"
        >
          <div className="font-bold text-sm text-[#0f1c3c] border-b border-amber-200/80 pb-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Upload className="w-4 h-4 text-[#8c6b1f]" />
              <span>העלאת תמונות במסה לגלריה (Batch Upload)</span>
            </span>
            <span className="text-[11px] text-slate-500 font-normal">
              הזן נושא חובה ותיאור משותף שיוחלו על כל התמונות שייבחרו
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                נושא התמונות <span className="text-red-500">*</span>
              </label>
              <select
                required
                value={batchSubjectUuid}
                onChange={(e) => setBatchSubjectUuid(e.target.value)}
                className="w-full bg-[#F8FAFC] border border-slate-300 rounded-lg p-2 outline-none font-semibold text-xs focus:border-[#c9a24a]"
              >
                <option value="">-- בחר נושא חובה לתמונות --</option>
                {columns.find((c) => c.key === 'gallery_subject_uuid')?.options?.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                תאריך תמונות (לא חובה)
              </label>
              <input
                type="date"
                value={batchImageDate}
                onChange={(e) => setBatchImageDate(e.target.value)}
                className="w-full bg-[#F8FAFC] border border-slate-300 rounded-lg p-2 outline-none text-xs focus:border-[#c9a24a]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                תיאור משותף לכל התמונות (לא חובה)
              </label>
              <input
                type="text"
                placeholder="לדוגמה: יום כשירות חילי במתקן אדם 2026..."
                value={batchDescription}
                onChange={(e) => setBatchDescription(e.target.value)}
                className="w-full bg-[#F8FAFC] border border-slate-300 rounded-lg p-2 outline-none text-xs focus:border-[#c9a24a]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                בחירת תמונות להעלאה (ניתן לבחור מספר תמונות) <span className="text-red-500">*</span>
              </label>
              <input
                type="file"
                required
                multiple
                accept="image/*"
                onChange={(e) => setBatchFiles(Array.from(e.target.files || []))}
                className="w-full bg-[#F8FAFC] border border-slate-300 rounded-lg p-1.5 text-xs outline-none cursor-pointer"
              />
              {batchFiles.length > 0 && (
                <span className="text-[11px] font-bold text-emerald-700 mt-1 block">
                  ✓ נבחרו {batchFiles.length} תמונות להעלאה
                </span>
              )}
            </div>
          </div>

          {batchUploading && (
            <div className="flex items-center gap-2 text-xs font-bold text-[#0f1c3c] bg-amber-50 p-2.5 rounded-lg border border-amber-200">
              <Loader2 className="w-4 h-4 animate-spin text-[#c9a24a]" />
              <span>מעלה תמונה {batchProgress.current} מתוך {batchProgress.total}...</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              disabled={batchUploading}
              onClick={() => {
                setIsBatchAdding(false);
                setBatchFiles([]);
              }}
              className="px-3.5 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold cursor-pointer"
            >
              ביטול
            </button>
            <button
              type="submit"
              disabled={batchUploading || batchFiles.length === 0 || !batchSubjectUuid}
              className="px-4 py-1.5 rounded-xl bg-[#0f1c3c] hover:bg-[#1b2557] text-[#e2c27a] font-bold border border-[#c9a24a]/50 cursor-pointer disabled:opacity-50"
            >
              {batchUploading ? 'מעלה במסה...' : `העלה ${batchFiles.length} תמונות`}
            </button>
          </div>
        </form>
      )}

      {/* טופס הוספה */}
      {isAdding && (
        <form
          onSubmit={handleCreate}
          className="p-4 bg-white border border-[#c9a24a]/60 rounded-xl space-y-3 text-xs shadow-xs"
        >
          <div className="font-bold text-sm text-[#0f1c3c] border-b border-slate-100 pb-2">
            הוספת רשומה חדשה — {title}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {columns.map((col) => (
              <div
                key={col.key}
                className={col.type === 'textarea' || col.type === 'multiselect' ? 'sm:col-span-2 lg:col-span-3' : ''}
              >
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {col.label} {col.required && <span className="text-red-500">*</span>}
                </label>
                {renderFormField(col, newFormData, setNewFormData, null)}
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="px-3.5 py-1.5 text-slate-600 hover:text-[#0f1c3c] font-semibold bg-white border border-slate-300 hover:border-[#c9a24a] rounded-xl cursor-pointer transition-all shadow-2xs"
            >
              ביטול
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 bg-[#0f1c3c] hover:bg-[#1b2557] text-[#e2c27a] font-bold rounded-xl border border-[#c9a24a]/50 transition-all shadow-xs cursor-pointer"
            >
              שמור רשומה
            </button>
          </div>
        </form>
      )}

      <PageControls data={data} />
      {/* טבלת נתונים */}
      {loading ? (
        <div className="py-10 flex items-center justify-center text-slate-400 gap-2 text-xs">
          <Loader2 className="w-4 h-4 animate-spin text-[#c9a24a]" />
          <span>טוען נתונים...</span>
        </div>
      ) : (
        <div className="overflow-x-auto bg-white rounded-xl border border-slate-200">
          <table className="w-full text-xs text-right border-collapse">
            <thead>
              <tr className="bg-slate-100 text-[#0f1c3c]">
                {visibleColumns.map((col) => {
                  const isSorted = sortConfig?.key === col.key;
                  return (
                    <th key={col.key} className="font-bold whitespace-nowrap">
                      <button
                        type="button"
                        disabled={data.sortable && !data.sortable.includes(col.key)}
                        onClick={() => sortBy(col.key)}
                        className="inline-flex items-center gap-1.5 hover:text-[#8c6b1f] cursor-pointer transition-colors font-bold"
                        title={`מיון לפי ${col.label}`}
                      >
                        <span>{col.label}</span>
                        {isSorted ? (
                          sortConfig.direction === 'asc' ? (
                            <ArrowUp className="w-3.5 h-3.5 text-[#c9a24a]" />
                          ) : (
                            <ArrowDown className="w-3.5 h-3.5 text-[#c9a24a]" />
                          )
                        ) : (
                          <ArrowUpDown className="w-3 h-3 text-slate-400" />
                        )}
                      </button>
                    </th>
                  );
                })}
                {(canEdit || canDelete) && (
                  <th className="text-center font-bold w-28 whitespace-nowrap">פעולות</th>
                )}
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const isEditingThis = editingUuid === item.uuid;
                const isConfirmingDelete = confirmDeleteUuid === item.uuid;

                if (isEditingThis) {
                  return (
                    <tr key={item.uuid} className="bg-amber-50/40">
                      <td colSpan={visibleColumns.length + (canEdit || canDelete ? 1 : 0)}>
                        <form onSubmit={(e) => handleSaveEdit(e, item.uuid)} className="p-2 space-y-3">
                          <div className="flex items-center justify-between pb-1.5 border-b border-amber-200/70">
                            <span className="font-bold text-xs text-[#0f1c3c]">עריכת רשומה</span>
                            <button
                              type="button"
                              onClick={() => setEditingUuid(null)}
                              className="text-slate-400 hover:text-slate-700 cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                            {columns.map((col) => (
                              <div
                                key={col.key}
                                className={col.type === 'textarea' || col.type === 'multiselect' ? 'sm:col-span-2 lg:col-span-3' : ''}
                              >
                                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                  {col.label} {col.required && <span className="text-red-500">*</span>}
                                </label>
                                {renderFormField(col, editFormData, setEditFormData, item.uuid)}
                              </div>
                            ))}
                          </div>
                          <div className="flex justify-end gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => setEditingUuid(null)}
                              className="px-3 py-1 text-slate-600 bg-white border border-slate-300 rounded-lg font-semibold cursor-pointer"
                            >
                              ביטול
                            </button>
                            <button
                              type="submit"
                              className="px-3.5 py-1 bg-[#0f1c3c] text-[#e2c27a] border border-[#c9a24a] rounded-lg font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>שמור שינויים</span>
                            </button>
                          </div>
                        </form>
                      </td>
                    </tr>
                  );
                }

                return (
                  <tr key={item.uuid} className="transition-colors">
                    {visibleColumns.map((col) => (
                      <td key={col.key} className="font-medium text-slate-800">
                        {renderCellValue(col, item)}
                      </td>
                    ))}

                    {(canEdit || canDelete) && (
                      <td className="text-center whitespace-nowrap">
                        {isConfirmingDelete ? (
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleConfirmDelete(item.uuid)}
                              className="px-2 py-1 bg-red-600 hover:bg-red-700 text-white rounded-md text-[11px] font-bold cursor-pointer"
                            >
                              אישור מחיקה
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteUuid(null)}
                              className="px-2 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-md text-[11px] font-bold cursor-pointer"
                            >
                              ביטול
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-center gap-1">
                            {canEdit && (
                              <button
                                type="button"
                                onClick={() => {
                                  setIsAdding(false);
                                  setConfirmDeleteUuid(null);
                                  setUploadedFileMetaByKey({});
                                  setDurationHelperState({ amount: '', unit: 'hours' });
                                  setEditingUuid(item.uuid);
                                  setEditFormData(buildInitialFormData(columns, item));
                                }}
                                className="p-1.5 text-slate-500 hover:text-[#0f1c3c] hover:bg-slate-100 rounded-lg cursor-pointer transition-colors"
                                title="עריכה"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteUuid(item.uuid)}
                                className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg cursor-pointer transition-colors"
                                title="מחיקה"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}

              {!data.failure && items.length === 0 && (
                <tr>
                  <td
                    colSpan={visibleColumns.length + (canEdit || canDelete ? 1 : 0)}
                    className="p-8 text-center text-slate-400 text-xs"
                  >
                    {searchTerm.trim()
                      ? 'לא נמצאו רשומות התואמות לחיפוש.'
                      : 'אין נתונים בטבלה זו.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
