/* Umumiy yordamchi funksiyalar (sayt va admin ilova uchun) */

export const $ = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;

export function qsa<T extends Element = HTMLElement>(sel: string, root: ParentNode = document): T[] {
  return Array.from(root.querySelectorAll<T>(sel));
}

const ESC: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const esc = (s: unknown): string => String(s ?? "").replace(/[&<>"']/g, c => ESC[c] ?? c);

/** localStorage — ba’zi brauzerlarda (maxfiy rejim) ishlamasligi mumkin, shuning uchun xavfsiz o‘ram */
export const store = {
  get(key: string): string | null {
    try { return localStorage.getItem(key); } catch { return null; }
  },
  set(key: string, value: string): boolean {
    try { localStorage.setItem(key, value); return true; } catch { return false; }
  },
  remove(key: string): void {
    try { localStorage.removeItem(key); } catch { /* yo‘q */ }
  }
};

export const telHref = (p: string): string => {
  const d = String(p || "").replace(/[^\d+]/g, "");
  return d.replace(/\D/g, "").length >= 7 ? "tel:" + d : "";
};
export const handleOf = (s: string, host: string): string =>
  String(s || "").trim().replace(/^@/, "")
    .replace(new RegExp("^(https?:\\/\\/)?(www\\.)?" + host + "\\/", "i"), "")
    .replace(/[/?#].*$/, "");
export const tgHref = (s: string): string => {
  const u = handleOf(s, "t\\.me");
  return u && /^\w{3,}$/.test(u) ? "https://t.me/" + u : "";
};
export const igHref = (s: string): string => {
  const u = handleOf(s, "instagram\\.com");
  return u && /^[\w.]{2,}$/.test(u) ? "https://instagram.com/" + u : "";
};
export const webHref = (s: string): string => {
  const v = String(s || "").trim();
  if (!v) return "";
  try {
    const u = new URL(/^https?:\/\//i.test(v) ? v : "https://" + v);
    return /^https?:$/.test(u.protocol) && u.hostname.includes(".") ? u.href : "";
  } catch { return ""; }
};
export const mapHref = (address: string): string =>
  address.trim() ? "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(address) : "";

export const initials = (name: string): string =>
  String(name || "").trim().split(/\s+/).slice(0, 2).map(w => w.charAt(0).toUpperCase()).join("") || "KS";

export const uid = (prefix: string): string =>
  `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export function debounce<A extends unknown[]>(fn: (...a: A) => void, ms: number): (...a: A) => void {
  let t = 0;
  return (...a: A) => { clearTimeout(t); t = window.setTimeout(() => fn(...a), ms); };
}

/* ---------- Bildirishnomalar ---------- */
export function toast(msg: string, kind: "ok" | "error" | "info" = "ok"): void {
  let wrap = document.getElementById("toasts");
  if (!wrap) {
    wrap = document.createElement("div");
    wrap.id = "toasts";
    wrap.className = "toasts";
    wrap.setAttribute("aria-live", "polite");
    document.body.appendChild(wrap);
  }
  const el = document.createElement("div");
  el.className = `toast toast-${kind}`;
  el.setAttribute("role", kind === "error" ? "alert" : "status");
  el.textContent = msg;
  wrap.appendChild(el);
  setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 260); }, kind === "error" ? 4200 : 2800);
}

export async function copyText(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* zaxira usul */ }
  try {
    const ta = document.createElement("textarea");
    ta.value = text; ta.setAttribute("readonly", "");
    ta.style.cssText = "position:fixed;opacity:0;left:-9999px";
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  } catch { return false; }
}

export function downloadUrl(url: string, name: string): void {
  const a = document.createElement("a");
  a.href = url; a.download = name; a.rel = "noopener";
  document.body.appendChild(a); a.click(); a.remove();
}

export function downloadFile(name: string, content: string, type = "application/json"): void {
  const url = URL.createObjectURL(new Blob([content], { type: type + ";charset=utf-8" }));
  downloadUrl(url, name);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/** Faqat haqiqiy hostingda (http/https) va yig‘ilgan versiyada ishlaydi */
export function registerSW(): void {
  if (!__PROD__ ||!/^https?:$/.test(location.protocol) || !("serviceWorker" in navigator)) return;
  addEventListener("load", () => { navigator.serviceWorker.register("./sw.js").catch(() => { /* e’tiborsiz */ }); });
}

/** Ilovani o‘rnatish tugmasi (Android/Chrome/Edge) */
interface InstallEvent extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> }
export function setupInstall(buttons: HTMLElement[]): void {
  let ev: InstallEvent | null = null;
  const show = (v: boolean) => buttons.forEach(b => b.hidden = !v);
  show(false);
  addEventListener("beforeinstallprompt", e => { e.preventDefault(); ev = e as InstallEvent; show(true); });
  addEventListener("appinstalled", () => { ev = null; show(false); });
  buttons.forEach(b => b.addEventListener("click", async () => {
    if (!ev) return;
    await ev.prompt();
    await ev.userChoice.catch(() => null);
    ev = null; show(false);
  }));
}
