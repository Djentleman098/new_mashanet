// Call directly from a user gesture. On an HTTP intranet the Clipboard API may be absent.
function copySelection(url) {
  const oldFocus = document.activeElement;
  const input = document.createElement('textarea');
  input.readOnly = true;
  input.dir = 'ltr';
  input.value = url;
  input.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0';
  document.body.appendChild(input);
  try {
    input.focus({ preventScroll: true });
    input.select();
    input.setSelectionRange(0, url.length);
    return document.execCommand('copy') === true;
  } catch {
    return false;
  } finally {
    input.remove();
    oldFocus?.focus?.({ preventScroll: true });
  }
}

function offerManualCopy(url) {
  const box = document.createElement('dialog');
  const help = 'הדפדפן חסם העתקה אוטומטית. להעתקה לחצו Ctrl+C או בחרו ״העתק״.';
  if (!box.showModal) {
    window.prompt(help, url);
    return;
  }
  box.dir = 'rtl';
  box.setAttribute('aria-label', 'העתקת קישור');
  box.style.cssText = 'margin:auto;padding:24px;max-width:min(92vw,560px);background:white;color:#10254b;border-radius:14px';
  const label = document.createElement('label');
  label.textContent = help;
  const field = document.createElement('input');
  field.readOnly = true;
  field.value = url;
  field.dir = 'ltr';
  field.style.cssText = 'display:block;width:100%;margin:16px 0;padding:10px;border:1px solid #8da0c0';
  field.onfocus = field.onclick = () => field.select();
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = 'סגירה';
  close.style.cssText = 'padding:6px 20px;border-radius:8px;background:#10254b;color:white;cursor:pointer';
  close.onclick = () => box.close();
  box.onclose = () => box.remove();
  label.append(field);
  box.append(label, close);
  document.body.append(box);
  box.showModal();
  field.focus();
  field.select();
}

export async function copyLink(url) {
  if (!url) return false;
  try {
    if (window.isSecureContext && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url);
      return true;
    }
  } catch {
    // Clipboard permission denied. A user-initiated selection may still work.
  }
  if (copySelection(url)) return true;
  offerManualCopy(url);
  return false;
}
