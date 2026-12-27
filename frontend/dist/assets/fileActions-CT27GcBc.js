import{l as e}from"./index-BuaI8Cg6.js";function t(e){if(!e||typeof e!=`string`)return!1;let t=e.split(`.`)[0].trim();return/^[0-9a-fA-F]{8}-?[0-9a-fA-F]{4}-?[0-9a-fA-F]{4}-?[0-9a-fA-F]{4}-?[0-9a-fA-F]{12}$/.test(t)||t.length===32&&/^[0-9a-fA-F]{32}$/.test(t)}function n(e){if(!e||typeof e!=`string`)return``;let t=e.split(`/`).pop()||``;return t.includes(`.`)?`.${t.split(`.`).pop().toLowerCase()}`:``}function r(e){if(!e)return``;if(e.original_filename&&!t(e.original_filename))return e.original_filename;if(e.technical_title){let n=e.technical_title.replace(/^sec:[^|]*\|/,``).trim();if(n&&!t(n))return n}let r=n(e.file_path);return e.title?r&&!e.title.toLowerCase().endsWith(r.toLowerCase())?`${e.title}${r}`:e.title:r?`מסמך_משאנט${r}`:`מסמך_משאנט`}function i(t,i=`משא״נט`){if(!t)return;let a=t.file_path||``,o=a?e.file.getDownloadUrl(a):``,s=r(t),c=s.replace(/\.[^/.]+$/,``).replace(/[^֐-׿a-zA-Z0-9_-]+/g,`_`).replace(/^_+|_+$/g,``).slice(0,60)||`mashanet_document`;if(a){let e=n(a),t=s.includes(`.`)?s:`${s}${e}`,r=`${o}${o.includes(`?`)?`&`:`?`}download=1&filename=${encodeURIComponent(t)}`,i=document.createElement(`a`);i.href=r,i.download=t,i.target=`_blank`,i.rel=`noopener noreferrer`,document.body.appendChild(i),i.click(),document.body.removeChild(i);return}let l=t.document_date||t.version_date||t.created_at,u=l?new Date(l).toLocaleDateString(`he-IL`):`2026`,d=t.domains?.map(e=>e.title).join(`, `)||i,f=t.subjects?.map(e=>e.title).join(`, `)||`כללי`,p=`<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <title>${t.title||`מסמך משא״נט`}</title>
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
    <h1>${t.title||`מסמך מקצועי`}</h1>
    <div class="meta">סוג: ${t.document_type_title||i} | תחום: ${d} | נושאים: ${f} | תאריך עדכון: ${u}</div>
  </div>
  <div class="card">
    <h2>תקציר והנחיות עבודה</h2>
    <p>${t.description||`מסמך תורתי והנחיות עבודה לסגל המשא״ן.`}</p>
  </div>
  <div class="card">
    <h2>תוכן מקצועי ועיקרי הביצוע</h2>
    <p>1. קצין המשא״ן היחידתי אמון על דיוק הדיווחים והנגשת ההנחיות לסגל הפיקוד.</p>
    <p>2. כלל הפעולות יתועדו במערכות הליבה בהתאם לפקודות החיל ולהנחיות העדכניות.</p>
  </div>
</body>
</html>`,m=new Blob([p],{type:`text/html;charset=utf-8`}),h=URL.createObjectURL(m),g=document.createElement(`a`);g.href=h,g.download=`${c}.html`,document.body.appendChild(g),g.click(),document.body.removeChild(g),setTimeout(()=>URL.revokeObjectURL(h),1500)}export{i as n,r as t};