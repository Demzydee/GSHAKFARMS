/**
 * Copies text to the clipboard. Falls back to the older copy command where the Clipboard API is missing or
 * blocked (plain http, some in-app browsers), and reports whether it worked instead of throwing.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
    document.body.append(area);
    area.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { /* not supported */ }
    area.remove();
    return ok;
  }
}
