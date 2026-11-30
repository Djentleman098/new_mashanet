import { api } from '../api/axiosClient';

/**
 * הורדת מסמך בטוחה ללא פתיחת חלון קופץ חיצוני (ללא window.open)
 * אם קיים קובץ שהועלה ל-fileService (blob URL) או קישור HTTP חיצוני אמיתי נוריד דרכו,
 * ואחרת ניצור קובץ HTML מסודר להורדה ישירה מהמאגר.
 */
export function triggerDocumentDownload(item, fallbackCategory = 'משא״נט') {
  if (!item) return;

  const filePath = item.file_path || '';
  const resolvedUrl = filePath ? api.file.getDownloadUrl(filePath) : '';
  const safeBaseName = (item.technical_title || item.title || 'document')
    .replace(/[^\u0590-\u05FFa-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 60) || 'mashanet_document';

  if (filePath) {
    const rawFileName = filePath.split('/').pop();
    const ext = rawFileName.includes('.') ? `.${rawFileName.split('.').pop()}` : '';
    const dlName = item.technical_title || (item.title ? `${safeBaseName}${ext}` : rawFileName);
    const downloadHref = resolvedUrl.includes('?') ? `${resolvedUrl}&download=1` : `${resolvedUrl}?download=1`;
    const link = document.createElement('a');
    link.href = downloadHref;
    link.download = dlName;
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
