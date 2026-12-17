/* Modal oynalar: fokus ichida qoladi, Esc bilan yopiladi */
import { h, tr } from "./i18n.ts";
import { icon } from "./icons.ts";
import { esc } from "./util.ts";

let lastFocus: HTMLElement | null = null;
let onClose: (() => void) | null = null;
let root: HTMLElement;

function ensureRoot(): HTMLElement {
  if (!root) {
    root = document.getElementById("modalRoot") ?? document.body.appendChild(Object.assign(document.createElement("div"), { id: "modalRoot" }));
    document.addEventListener("keydown", onKey);
  }
  return root;
}

function onKey(e: KeyboardEvent): void {
  const m = root?.querySelector<HTMLElement>(".modal");
  if (!m) return;
  if (e.key === "Escape") { e.preventDefault(); closeModal(); return; }
  if (e.key !== "Tab") return;
  const f = Array.from(m.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])'))
    .filter(el => el.offsetParent !== null);
  if (!f.length) return;
  const first = f[0]!, last = f[f.length - 1]!;
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

export interface ModalOptions { width?: number; className?: string; onClose?: () => void }

/** title — oddiy matn (o‘zi esc qilinadi), body/foot — tayyor HTML */
export function openModal(title: string, body: string, foot = "", opts: ModalOptions = {}): HTMLElement {
  const r = ensureRoot();
  if (r.firstElementChild) closeModal(true);
  lastFocus = document.activeElement as HTMLElement | null;
  onClose = opts.onClose ?? null;
  r.innerHTML = `<div class="modal-backdrop" data-backdrop>
    <div class="modal ${opts.className ?? ""}" role="dialog" aria-modal="true" aria-labelledby="modalTitle"${opts.width ? ` style="max-width:${opts.width}px"` : ""}>
      <div class="modal-head"><h3 id="modalTitle">${esc(title)}</h3>
        <button type="button" class="icon-btn" data-close aria-label="${h("Yopish")}">${icon("x")}</button></div>
      <div class="modal-body">${body}</div>
      ${foot ? `<div class="modal-foot">${foot}</div>` : ""}
    </div></div>`;
  const back = r.firstElementChild as HTMLElement;
  back.addEventListener("pointerdown", e => { if (e.target === back) closeModal(); });
  back.addEventListener("click", e => { if ((e.target as HTMLElement).closest("[data-close]")) closeModal(); });
  document.body.classList.add("modal-open");
  const m = back.querySelector<HTMLElement>(".modal")!;
  const first = m.querySelector<HTMLElement>(".modal-body input:not([type=radio]):not([type=hidden]), .modal-body select, .modal-body textarea") ?? m.querySelector<HTMLElement>("[data-close]");
  requestAnimationFrame(() => first?.focus({ preventScroll: true }));
  return m;
}

export function closeModal(instant = false): void {
  const r = ensureRoot();
  const back = r.firstElementChild as HTMLElement | null;
  if (!back) return;
  const cb = onClose; onClose = null;
  const done = () => {
    r.innerHTML = "";
    document.body.classList.remove("modal-open");
    lastFocus?.focus?.({ preventScroll: true });
    cb?.();
  };
  if (instant || matchMedia("(prefers-reduced-motion: reduce)").matches) { done(); return; }
  back.classList.add("closing");
  setTimeout(done, 170);
}

export function confirmBox(text: string, okLabel = "Tasdiqlash", danger = false): Promise<boolean> {
  return new Promise(resolve => {
    let answered = false;
    const m = openModal(tr("Tasdiqlang"), `<p class="confirm-text">${h(text)}</p>`,
      `<button type="button" class="btn btn-ghost" data-close>${h("Bekor qilish")}</button>
       <button type="button" class="btn ${danger ? "btn-danger" : "btn-primary"}" data-ok>${h(okLabel)}</button>`,
      { width: 440, onClose: () => { if (!answered) resolve(false); } });
    m.querySelector<HTMLElement>("[data-ok]")!.addEventListener("click", () => { answered = true; resolve(true); closeModal(); });
  });
}
