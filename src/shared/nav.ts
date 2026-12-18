/* Navigatsiya: chap sidebar (kompyuter) va suzuvchi shisha panel (telefon, iOS uslubida) */
import { h } from "./i18n.ts";
import { icon } from "./icons.ts";
import { store } from "./util.ts";

/* ---------------- Sidebar’ni ikonkalargacha kichraytirish (tanlov eslab qolinadi) ---------------- */
const SIDE_KEY = "ks_side";
export function setupSideToggle(btn: HTMLElement): () => void {
  const root = document.documentElement;
  const paint = () => {
    const mini = root.classList.contains("side-mini");
    btn.innerHTML = icon(mini ? "sideOpen" : "sideClose");
    const label = h(mini ? "Sidebarni kengaytirish" : "Sidebarni kichraytirish");
    btn.setAttribute("aria-label", label);
    btn.setAttribute("aria-expanded", String(!mini));
    btn.title = label;
  };
  root.classList.toggle("side-mini", store.get(SIDE_KEY) === "mini");
  btn.addEventListener("click", () => {
    const mini = !root.classList.contains("side-mini");
    root.classList.toggle("side-mini", mini);
    store.set(SIDE_KEY, mini ? "mini" : "full");
    paint();
    // faol belgi va panel joylashuvi yangi o‘lchamga moslashsin
    setTimeout(() => dispatchEvent(new Event("resize")), 380);
  });
  paint();
  return paint;
}

export interface NavItem { id: string; label: string; icon: string; dockLabel?: string }

export interface NavController {
  setActive(id: string, animate?: boolean): void;
  relabel(): void;
}

/* ---------------- Sidebar: siljib yuruvchi faol belgi bilan ---------------- */
export function createSideNav(el: HTMLElement, items: NavItem[], onSelect: (id: string) => void, hrefPrefix = "#"): NavController {
  let active = "";
  const render = () => {
    el.innerHTML = `<span class="side-ind" aria-hidden="true"></span>` + items.map(it =>
      `<a class="side-link" href="${hrefPrefix}${it.id}" data-id="${it.id}" title="${h(it.label)}">${icon(it.icon)}<span>${h(it.label)}</span></a>`).join("");
    const prev = active;
    active = "";
    if (prev) setActive(prev, false);
  };
  const setActive = (id: string, animate = true) => {
    const link = el.querySelector<HTMLElement>(`.side-link[data-id="${id}"]`);
    if (!link || id === active) return;
    active = id;
    el.querySelectorAll(".side-link").forEach(a => {
      a.classList.toggle("active", a === link);
      if (a === link) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    const ind = el.querySelector<HTMLElement>(".side-ind")!;
    ind.classList.toggle("no-anim", !animate);
    ind.style.height = link.offsetHeight + "px";
    ind.style.transform = `translateY(${link.offsetTop}px)`;
    ind.classList.add("on");
  };
  el.addEventListener("click", e => {
    const a = (e.target as HTMLElement).closest<HTMLElement>(".side-link");
    if (!a) return;
    e.preventDefault();
    setActive(a.dataset.id!);
    onSelect(a.dataset.id!);
  });
  // Sidebar yashirin holatda (telefon) o‘lchamlar 0 bo‘ladi — kengayganda qayta joylaymiz
  addEventListener("resize", () => { const id = active; active = ""; if (id) setActive(id, false); });
  render();
  return { setActive, relabel: render };
}

/* ---------------- Suzuvchi shisha panel: ushlab surish mumkin ---------------- */
export function createDock(el: HTMLElement, items: NavItem[], onSelect: (id: string) => void): NavController {
  let active = 0, dragging = false, moved = false, pid = -1, startX = 0, under = -1;
  let lens!: HTMLElement, btns: HTMLElement[] = [];

  const render = () => {
    el.innerHTML = `<span class="dock-lens" aria-hidden="true"></span>` + items.map((it, i) =>
      `<button type="button" class="dock-item" data-i="${i}" aria-label="${h(it.label)}">${icon(it.icon)}<span class="dock-lb">${h(it.dockLabel ?? it.label)}</span></button>`).join("");
    lens = el.querySelector(".dock-lens")!;
    btns = Array.from(el.querySelectorAll<HTMLElement>(".dock-item"));
    paint(false);
  };

  const place = (i: number) => {
    const b = btns[i];
    if (!b) return;
    lens.style.width = b.offsetWidth + "px";
    lens.style.transform = `translateX(${b.offsetLeft}px)`;
  };

  const paint = (animate: boolean) => {
    btns.forEach((b, j) => {
      b.classList.toggle("active", j === active);
      if (j === active) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    });
    lens.classList.toggle("no-anim", !animate);
    place(active);
    if (!animate) requestAnimationFrame(() => lens.classList.remove("no-anim"));
  };

  const nearest = (clientX: number): number => {
    const x = clientX - el.getBoundingClientRect().left;
    let best = 0, bd = Infinity;
    btns.forEach((b, j) => {
      const d = Math.abs(b.offsetLeft + b.offsetWidth / 2 - x);
      if (d < bd) { bd = d; best = j; }
    });
    return best;
  };

  /** Linza barmoq ortidan yuradi; chetlarda «rezina» kabi qarshilik */
  const follow = (clientX: number) => {
    const first = btns[0]!, last = btns[btns.length - 1]!;
    const w = lens.offsetWidth || first.offsetWidth;
    const min = first.offsetLeft, max = last.offsetLeft + last.offsetWidth - w;
    let x = clientX - el.getBoundingClientRect().left - w / 2;
    if (x < min) x = min - (min - x) * 0.22;
    if (x > max) x = max + (x - max) * 0.22;
    lens.style.transform = `translateX(${x}px)`;
    const u = nearest(clientX);
    if (u !== under) {
      if (under !== -1) navigator.vibrate?.(5);
      under = u;
      btns.forEach((b, j) => b.classList.toggle("under", j === u));
    }
  };

  el.addEventListener("pointerdown", e => {
    if (e.button !== 0 || dragging) return;
    dragging = true; moved = false; under = -1; pid = e.pointerId; startX = e.clientX;
    try { el.setPointerCapture(pid); } catch { /* yo‘q */ }
    // bosilganda linza barmoq tagiga yumshoq sirg‘anadi, keyin barmoqqa «yopishadi»
    el.classList.add("pressing", "grab");
    setTimeout(() => el.classList.remove("grab"), 180);
    follow(e.clientX);
  });
  el.addEventListener("pointermove", e => {
    if (!dragging || e.pointerId !== pid) return;
    if (Math.abs(e.clientX - startX) > 4) moved = true;
    follow(e.clientX);
  });
  const end = (e: PointerEvent, cancel: boolean) => {
    if (!dragging || e.pointerId !== pid) return;
    dragging = false;
    el.classList.remove("pressing");
    btns.forEach(b => b.classList.remove("under"));
    try { el.releasePointerCapture(pid); } catch { /* yo‘q */ }
    const i = cancel ? active : nearest(e.clientX);
    const changed = i !== active || !moved;
    active = i;
    paint(true);
    if (!cancel && changed) onSelect(items[i]!.id);
  };
  el.addEventListener("pointerup", e => end(e, false));
  el.addEventListener("pointercancel", e => end(e, true));
  // Klaviatura (Enter/Space) — sichqoncha/barmoq bosishi pointerup’da hal qilinadi
  el.addEventListener("click", e => {
    if (e.detail !== 0) return;
    const b = (e.target as HTMLElement).closest<HTMLElement>(".dock-item");
    if (!b) return;
    active = Number(b.dataset.i);
    paint(true);
    onSelect(items[active]!.id);
  });
  addEventListener("resize", () => paint(false));

  render();
  return {
    setActive(id, animate = true) {
      const i = items.findIndex(it => it.id === id);
      if (i < 0 || dragging || i === active) return;
      active = i;
      paint(animate);
    },
    relabel: render
  };
}
