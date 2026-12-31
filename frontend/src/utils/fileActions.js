import { api } from '../api/axiosClient';

function isUuidString(str) {
  if (!str || typeof str !== 'string') return false;
  const stem = str.split('.')[0].trim();
  return (
    /^[0-9a-fA-F]{8}-?[0-9a-fA-F]{4}-?[0-9a-fA-F]{4}-?[0-9a-fA-F]{4}-?[0-9a-fA-F]{12}$/.test(stem) ||
    (stem.length === 32 && /^[0-9a-fA-F]{32}$/.test(stem))
  );
}

function getFileExtension(filePath) {
  if (!filePath || typeof filePath !== 'string') return '';
  const rawFileName = filePath.split('/').pop() || '';
  return rawFileName.includes('.') ? `.${rawFileName.split('.').pop().toLowerCase()}` : '';
}

/**
 * החזרת שם הקובץ המוצג למשתמש: שם הקובץ המקורי שהועלה למערכת ולא ה-UUID
 */
export function getDocumentDisplayName(item) {
  if (!item) return '';
  const fileExt = getFileExtension(item.file_path);

  // If item title exists, use it as the primary clean display name
  if (item.title && typeof item.title === 'string' && item.title.trim()) {
    const cleanTitle = item.title.replace(/\.[^/.]+$/, '').trim();
    return fileExt ? `${cleanTitle}${fileExt}` : cleanTitle;
  }

  if (item.original_filename && !isUuidString(item.original_filename)) {
    const origExt = getFileExtension(item.original_filename);
    // If the original filename has a different extension than file_path (e.g. avatar image vs PDF),
    // always enforce the real physical file extension!
    if (fileExt && origExt.toLowerCase() !== fileExt.toLowerCase()) {
      return `${item.original_filename.replace(/\.[^/.]+$/, '')}${fileExt}`;
    }
    return item.original_filename;
  }

  if (item.technical_title) {
    const stripped = item.technical_title.replace(/^sec:[^|]*\|/, '').trim();
    if (stripped && !isUuidString(stripped)) {
      return fileExt ? `${stripped.replace(/\.[^/.]+$/, '')}${fileExt}` : stripped;
    }
  }

  return fileExt ? `מסמך_משאנט${fileExt}` : 'מסמך_משאנט';
}

/**
 * הורדת מסמך בטוחה ללא פתיחת חלון קופץ חיצוני (ללא window.open)
 * שם המסמך בהורדה הינו תמיד שם המסמך המקורי/כותרתו ולא מזהה ה-UUID של הקובץ.
 */
export function triggerDocumentDownload(item, fallbackCategory = 'משא״נט') {
  if (!item) return;

  const rawPath = item.file_path || '';
  const fileExt = getFileExtension(rawPath).toLowerCase();
  const isImageOnly = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg'].includes(fileExt);

  // If this item is a text-based letter or document without a real document attachment,
  // do not download the avatar picture; generate the official formatted document instead.
  const isTextLetterWithImageOnly = item.display_mode === 'text' && isImageOnly;
  const filePath = isTextLetterWithImageOnly ? '' : rawPath;

  const resolvedUrl = filePath ? api.file.getDownloadUrl(filePath) : '';
  const dlName = getDocumentDisplayName(item);
  const safeBaseName =
    dlName
      .replace(/\.[^/.]+$/, '')
      .replace(/[^֐-׿a-zA-Z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 60) || 'mashanet_document';

  if (filePath) {
    const ext = getFileExtension(filePath);
    const finalDownloadName = dlName.includes('.') ? dlName : `${dlName}${ext}`;
    const sep = resolvedUrl.includes('?') ? '&' : '?';
    const downloadHref = `${resolvedUrl}${sep}download=1&filename=${encodeURIComponent(finalDownloadName)}`;
    const link = document.createElement('a');
    link.href = downloadHref;
    link.download = finalDownloadName;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return;
  }

  const dateStr = item.document_date || item.version_date || item.created_at;
  const formattedDate = dateStr ? new Date(dateStr).toLocaleDateString('he-IL') : '2026';
  const domainsText = item.domains?.map((d) => d.title).join(', ') || fallbackCategory;
  const subjectsText = item.subjects?.map((s) => s.title).join(', ') || 'כללי';

  const htmlContent = `<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <title>${item.title || 'מסמך משא״נט'}</title>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.7; color: #0f1c3c; max-width: 820px; margin: 40px auto; padding: 0 24px; background: #fbfaf6; }
    .header { border-bottom: 3px solid #c9a24a; padding-bottom: 16px; margin-bottom: 24px; }
    .kicker { color: #8c6b1f; font-weight: bold; font-size: 13px; }
    h1 { margin: 8px 0 6px; font-size: 26px; color: #0f1c3c; }
    .meta { font-size: 13px; color: #475569; }
    .card { background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; padding: 20px; margin-bottom: 18px; }
    h2 { font-size: 16px; color: #0f1c3c; margin-top: 0; }
  </style>
</head>
<body>
  <div class="header">
    <div class="kicker">צה״ל · חיל משאבי האנוש · פורטל משא״נט</div>
    <h1>${item.title || 'מסמך מקצועי'}</h1>
    <div class="meta">סוג: ${item.document_type_title || fallbackCategory} | תחום: ${domainsText} | נושאים: ${subjectsText} | תאריך עדכון: ${formattedDate}</div>
  </div>
  <div class="card">
    <h2>תקציר והנחיות עבודה</h2>
    <p>${item.description || 'מסמך תורתי והנחיות עבודה לסגל המשא״ן.'}</p>
  </div>
  <div class="card">
    <h2>תוכן מקצועי ועיקרי הביצוע</h2>
    <p>1. קצין המשא״ן היחידתי אמון על דיוק הדיווחים והנגשת ההנחיות לסגל הפיקוד.</p>
    <p>2. כלל הפעולות יתועדו במערכות הליבה בהתאם לפקודות החיל ולהנחיות העדכניות.</p>
  </div>
</body>
</html>`;

  const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
  const blobUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = `${safeBaseName}.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
}
