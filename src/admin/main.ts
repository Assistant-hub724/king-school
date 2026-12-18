/* ================= KING School — Admin ilova ================= */
import "@fontsource-variable/inter";
import "../styles/base.css";
import "../styles/admin.css";
import {
  courseTeachers, isLead, loadDraft, loadLegacy, loadPublished, logoSrc, normalizeData, saveDraft, signature, toJson
} from "../shared/data.ts";
import { defaultData } from "../shared/defaults.ts";
import { initLang } from "../shared/i18n.ts";
import { icon } from "../shared/icons.ts";
import { closeModal, confirmBox, openModal } from "../shared/modal.ts";
import { createDock, createSideNav, setupSideToggle, type NavController, type NavItem } from "../shared/nav.ts";
import { reveal } from "../shared/reveal.ts";
import { ROLES, type Center, type Course, type CourseField, type Result, type SiteData, type Staff } from "../shared/types.ts";
import {
  $, copyText, debounce, downloadFile, esc, initials, qsa, registerSW, setupInstall, store, telHref, tgHref, toast, uid
} from "../shared/util.ts";

type View = "dashboard" | "center" | "courses" | "staff" | "results" | "data";
const PUB_KEY = "ks_admin_published";
const LEGACY_DONE = "ks_admin_legacy_done";

let D: SiteData;
let publishedSig = "";
let view: View = "dashboard";
let side: NavController, dock: NavController;
const f = { cq: "", ccat: "ALL", sq: "", srole: "ALL", sdir: "ALL" };

const NAV: NavItem[] = [
  { id: "dashboard", label: "Boshqaruv paneli", dockLabel: "Panel", icon: "dashboard" },
  { id: "center", label: "Markaz va logo", dockLabel: "Markaz", icon: "building" },
  { id: "courses", label: "Kurslar va narxlar", dockLabel: "Kurslar", icon: "book" },
  { id: "staff", label: "Xodimlar", icon: "users" },
  { id: "results", label: "O‘quvchilar natijalari", dockLabel: "Natija", icon: "award" },
  { id: "data", label: "Eksport / Import", dockLabel: "Ma’lumot", icon: "file" }
];

/* ================= Saqlash va holat ================= */
const isDirty = () => signature(D) !== publishedSig;

function commit(msg?: string): void {
  D.updatedAt = new Date().toISOString();
  const ok = saveDraft(D);
  renderStatus();
  if (!ok) toast("Brauzer xotirasiga yozib bo‘lmadi — o‘zgarishlarni eksport qilib qo‘ying", "error");
  else if (msg) toast(msg);
}
const commitSoon = debounce(() => { commit(); flashSaved(); }, 450);

function markPublished(): void {
  publishedSig = signature(D);
  store.set(PUB_KEY, publishedSig);
  renderStatus();
}

function flashSaved(): void {
  const el = document.getElementById("savedHint");
  if (!el) return;
  el.classList.remove("show"); void el.offsetWidth; el.classList.add("show");
}

function renderStatus(): void {
  const dirty = isDirty();
  const html = dirty
    ? `<span class="badge warn">${icon("alert")}Eksport qilinmagan o‘zgarishlar bor</span>`
    : `<span class="badge ok">${icon("check")}Saytdagi data.json bilan bir xil</span>`;
  const st = document.getElementById("pageStatus");
  if (st) st.innerHTML = html;
  $("sideStatus").innerHTML = `<b>${dirty ? "Eksport kutilmoqda" : "Hammasi joyida"}</b>${dirty
    ? "O‘zgarishlar shu qurilmada saqlandi. Saytda chiqishi uchun data.json ni yuklab, hostingga joylang."
    : "Barcha o‘zgarishlar eksport qilingan."}`;
  $("topStatus").textContent = dirty ? "Eksport kutilmoqda" : "Hammasi joyida";
  document.body.classList.toggle("is-dirty", dirty);
}

function exportJson(): void {
  downloadFile("data.json", toJson(D));
  markPublished();
  toast("data.json yuklab olindi — endi uni hostingdagi eski data.json o‘rniga joylang");
}

/* ================= Navigatsiya ================= */
function go(v: string): void {
  if (location.hash !== "#/" + v) location.hash = "#/" + v;
  else render();
}
function fromHash(): View {
  const v = location.hash.replace(/^#\/?/, "");
  return (NAV.some(n => n.id === v) ? v : "dashboard") as View;
}

const pageHead = (title: string, sub: string, actions = "") => `
  <div class="page-head" data-rv>
    <div><h1>${esc(title)}</h1><p>${esc(sub)}</p></div>
    <div class="page-actions"><span id="pageStatus"></span>${actions}</div>
  </div>`;

let shown: View | "" = "";
function render(): void {
  view = fromHash();
  const same = view === shown;
  shown = view;
  side.setActive(view);
  dock.setActive(view);
  const v = $("view"), y = scrollY;
  v.innerHTML = ({ dashboard, center: centerView, courses: coursesView, staff: staffView, results: resultsView, data: dataView })[view]();
  if (view === "courses") renderCourseRows();
  if (view === "staff") renderStaffRows();
  renderStatus();
  // bo‘lim almashganda — animatsiya va tepaga; shu bo‘limda qayta chizilganda — joyida, animatsiyasiz
  reveal(v, same);
  scrollTo({ top: same ? y : 0, behavior: "instant" });
  if (!same) v.focus({ preventScroll: true });
}

/* ================= Boshqaruv paneli ================= */
function dashboard(): string {
  const c = D.center;
  const teachers = D.staff.filter(s => s.role === "Ustoz").length;
  const noPrice = D.courses.filter(x => !x.price).length;
  const noTime = D.courses.filter(x => !x.schedule && !x.time).length;
  const noPhone = D.staff.filter(s => !telHref(s.phone)).length;
  const checks: [boolean, string, string, View][] = [
    [!!tgHref(c.telegram), "Markaz Telegrami kiritilgan — arizalar to‘g‘ridan-to‘g‘ri shu chatga keladi",
      "Markaz Telegrami kiritilmagan — o‘quvchi arizani o‘zi chat tanlab yuborishiga to‘g‘ri keladi", "center"],
    [!!telHref(c.phone), "Markaz telefoni kiritilgan", "Markaz telefoni kiritilmagan", "center"],
    [noPrice === 0, "Barcha kurslar narxi kiritilgan", `${noPrice} ta kursning narxi kiritilmagan`, "courses"],
    [noTime === 0, "Barcha kurslarda dars kunlari yoki vaqti bor", `${noTime} ta kursda dars kunlari va vaqti yo‘q`, "courses"],
    [noPhone === 0, "Barcha xodimlarning telefoni bor", `${noPhone} ta xodimning telefoni kiritilmagan`, "staff"],
    [D.results.length > 0, `Bosh sahifada ${D.results.length} ta o‘quvchi natijasi ko‘rsatilmoqda`, "O‘quvchilar natijalari qo‘shilmagan — bosh sahifadagi karta bo‘sh turibdi", "results"]
  ];
  const legacy = !store.get(LEGACY_DONE) ? loadLegacy() : null;
  const stat = (ic: string, n: string | number, l: string) =>
    `<div class="card stat" data-rv><span class="s-ic">${icon(ic)}</span><div><b>${esc(n)}</b><span>${esc(l)}</span></div></div>`;
  const when = new Date(D.updatedAt), p2 = (n: number) => String(n).padStart(2, "0");
  const whenText = isNaN(+when) ? "—" : `${p2(when.getDate())}.${p2(when.getMonth() + 1)}.${when.getFullYear()}`;
  return `
  ${pageHead("Boshqaruv paneli", "Markaz, kurslar va xodimlar ma’lumotlarini shu yerda boshqarasiz.")}
  ${legacy ? `<div class="card notice" data-rv>${icon("info")}<div><b>Eski saytda saqlangan ma’lumot topildi</b>
     <p>${legacy.courses.length} ta kurs va ${legacy.staff.length} ta xodim. Ularni admin ilovaga ko‘chirib olishingiz mumkin.</p></div>
     <div class="btn-row"><button class="btn btn-sm btn-ghost" data-act="legacy-skip">Kerak emas</button><button class="btn btn-sm btn-primary" data-act="legacy-import">Ko‘chirib olish</button></div></div>` : ""}
  <div class="stat-grid">
    ${stat("book", D.courses.length, "Kurs va daraja")}
    ${stat("users", D.staff.length, "Xodimlar")}
    ${stat("cap", teachers, "Ustozlar")}
    ${stat("clock", whenText, "Oxirgi o‘zgarish")}
  </div>
  <div class="dash-grid">
    <div class="card pad" data-rv>
      <h3>Tekshiruv</h3>
      <ul class="checks">${checks.map(([ok, good, bad, to]) => `<li class="${ok ? "ok" : "warn"}">
        <span class="ck">${icon(ok ? "check" : "alert")}</span><span>${esc(ok ? good : bad)}</span>
        ${ok ? "" : `<button class="btn btn-sm btn-ghost" data-go="${to}">Tuzatish</button>`}</li>`).join("")}</ul>
    </div>
    <div class="card pad publish" data-rv>
      <h3>O‘zgarishlar saytda qanday chiqadi?</h3>
      <ol class="steps-a">
        <li><b>1</b><span>Shu ilovada ma’lumotlarni o‘zgartiring — ular shu qurilmada avtomatik saqlanadi.</span></li>
        <li><b>2</b><span>«data.json yuklab olish» tugmasini bosing.</span></li>
        <li><b>3</b><span>GitHub’da repozitoriyning <code>public</code> papkasini oching → «Add file» → «Upload files» → yangi <code>data.json</code> ni tashlab, «Commit changes» ni bosing. 1–2 daqiqada sayt hamma uchun yangilanadi.</span></li>
      </ol>
      <div class="btn-row">
        <button class="btn btn-primary" data-act="export">${icon("download")}data.json yuklab olish</button>
        <button class="btn btn-ghost" data-act="preview">${icon("eye")}Saytda ko‘rish</button>
      </div>
    </div>
  </div>`;
}

/* ================= Markaz va logo ================= */
const CENTER_FIELDS: [keyof Center, string, "text" | "textarea", string?][] = [
  ["name", "Markaz nomi", "text"],
  ["slogan", "Shior", "text"],
  ["badge", "Bosh sahifadagi belgi", "text", "Masalan: 2024-yil 1-noyabrdan faoliyatda"],
  ["founded", "Tashkil topgan sana", "text"],
  ["director", "Direktor", "text"],
  ["manager", "Menejer", "text"],
  ["admin", "Admin", "text"],
  ["phone", "Markaz telefoni", "text", "+998 90 123 45 67"],
  ["telegram", "Markaz Telegrami — arizalar shu yerga keladi", "text", "@username yoki t.me/username"],
  ["instagram", "Instagram", "text", "@username"],
  ["site", "Sayt manzili", "text", "kingschool.uz"],
  ["graduates", "Bitiruvchilar soni", "text", "1000+"],
  ["certified", "Sertifikatli o‘quvchilar soni", "text", "250+"],
  ["address", "Manzil", "textarea"],
  ["desc", "Markaz haqida qisqacha", "textarea"]
];

function centerView(): string {
  return `
  ${pageHead("Markaz va logo", "O‘zgarishlar yozishingiz bilan avtomatik saqlanadi.", `<span class="saved" id="savedHint">${icon("check")}Saqlandi</span>`)}
  <div class="card pad logo-card" data-rv>
    <img src="${esc(logoSrc(D))}" alt="Logo" class="logo-prev" id="logoPrev">
    <div>
      <h3>Logotip</h3>
      <p class="muted">Sayt, ilova va QR ramkalarda ko‘rinadi. Kvadrat (1:1) rasm tavsiya etiladi, u 512 px gacha kichraytiriladi.</p>
      <div class="btn-row">
        <label class="btn btn-primary btn-sm">${icon("upload")}Yangi logo yuklash<input type="file" accept="image/png,image/jpeg,image/webp" id="logoFile" hidden></label>
        ${D.logo ? `<button class="btn btn-ghost btn-sm" data-act="logo-reset">${icon("reset")}Standart logoga qaytarish</button>` : ""}
      </div>
    </div>
  </div>
  <div class="card pad" data-rv>
    <div class="form-grid">
      ${CENTER_FIELDS.map(([k, l, t, ph]) => `<label class="field ${t === "textarea" ? "full" : ""}"><span>${esc(l)}</span>
        ${t === "textarea"
          ? `<textarea data-center="${k}" rows="3">${esc(D.center[k])}</textarea>`
          : `<input data-center="${k}" value="${esc(D.center[k])}"${ph ? ` placeholder="${esc(ph)}"` : ""}>`}
        ${k === "telegram" ? `<small id="tgHint">${tgHint(D.center.telegram)}</small>` : ""}</label>`).join("")}
    </div>
  </div>`;
}
const tgHint = (v: string) => !v.trim() ? "Kiritilmasa, o‘quvchi arizani o‘zi chat tanlab yuboradi."
  : tgHref(v) ? `To‘g‘ri: arizalar ${esc(tgHref(v))} ga boradi.` : "Diqqat: Telegram username noto‘g‘ri ko‘rinadi (kamida 3 ta harf, raqam yoki _).";

async function uploadLogo(file: File): Promise<void> {
  if (!file.type.startsWith("image/")) { toast("Faqat rasm faylini tanlang", "error"); return; }
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const s = Math.min(1, 512 / Math.max(img.naturalWidth, img.naturalHeight));
    const cv = document.createElement("canvas");
    cv.width = Math.round(img.naturalWidth * s); cv.height = Math.round(img.naturalHeight * s);
    const x = cv.getContext("2d")!;
    x.imageSmoothingQuality = "high";
    x.drawImage(img, 0, 0, cv.width, cv.height);
    let data = cv.toDataURL("image/webp", 0.9);
    if (!data.startsWith("data:image/webp")) data = cv.toDataURL("image/png");
    D.logo = data;
    commit("Logo yangilandi");
    refreshLogos();
    render();
  } catch { toast("Rasmni o‘qib bo‘lmadi", "error"); }
  finally { URL.revokeObjectURL(url); }
}
function refreshLogos(): void {
  ($("sideLogo") as HTMLImageElement).src = logoSrc(D);
  ($("topLogo") as HTMLImageElement).src = logoSrc(D);
}

/* ================= Kurslar ================= */
const COURSE_CELLS: [CourseField, string, string][] = [
  ["price", "Narxi", "300 000 so‘m / oy"],
  ["duration", "Davomiyligi", "3 oy"],
  ["schedule", "Dars kunlari", "Du, Cho, Ju"],
  ["time", "Dars vaqti", "14:00–15:30"]
];
const courseCats = () => [...new Set(D.courses.map(c => c.cat))];

function coursesView(): string {
  return `
  ${pageHead("Kurslar va narxlar", "Narx, davomiylik, dars kunlari va vaqtini to‘g‘ridan-to‘g‘ri jadvalda yozing — avtomatik saqlanadi.",
    `<span class="saved" id="savedHint">${icon("check")}Saqlandi</span><button class="btn btn-primary" data-act="course-add">${icon("plus")}Yangi kurs</button>`)}
  <div class="card toolbar-a" data-rv>
    <label class="field search"><span class="sr-only">Qidirish</span>${icon("search")}<input id="cq" type="search" placeholder="Kurs nomi bo‘yicha qidirish" value="${esc(f.cq)}" autocomplete="off"></label>
    <label class="field"><span class="sr-only">Yo‘nalish</span><select id="ccat">${[["ALL", "Barcha yo‘nalishlar"], ...courseCats().map(c => [c, c])]
      .map(([v, l]) => `<option value="${esc(v)}"${f.ccat === v ? " selected" : ""}>${esc(l)}</option>`).join("")}</select></label>
  </div>
  <div class="card table-card" data-rv>
    <table class="tbl">
      <thead><tr><th>Kurs</th>${COURSE_CELLS.map(([, l]) => `<th>${esc(l)}</th>`).join("")}<th class="t-act"><span class="sr-only">Amallar</span></th></tr></thead>
      <tbody id="courseRows"></tbody>
    </table>
  </div>`;
}

function renderCourseRows(): void {
  const q = f.cq.trim().toLowerCase();
  const list = D.courses.filter(c => (f.ccat === "ALL" || c.cat === f.ccat) && (!q || `${c.name} ${c.cat}`.toLowerCase().includes(q)));
  $("courseRows").innerHTML = list.map(c => {
    const i = D.courses.indexOf(c);
    return `<tr data-id="${esc(c.id)}">
      <td class="t-name"><b>${esc(c.name)}</b><small>${esc(c.cat)} · ${courseTeachers(D, c).length} ustoz</small></td>
      ${COURSE_CELLS.map(([k, l, ph]) => `<td data-label="${esc(l)}"><input class="cell" data-f="${k}" value="${esc(c[k] ?? "")}" placeholder="${esc(ph)}" aria-label="${esc(c.name)}: ${esc(l)}"></td>`).join("")}
      <td class="t-act"><div class="acts">
        <button class="icon-btn sm" data-act="c-up" aria-label="Yuqoriga" ${i === 0 ? "disabled" : ""}>${icon("chevUp")}</button>
        <button class="icon-btn sm" data-act="c-down" aria-label="Pastga" ${i === D.courses.length - 1 ? "disabled" : ""}>${icon("chevDown")}</button>
        <button class="icon-btn sm" data-act="c-edit" aria-label="Tahrirlash">${icon("edit")}</button>
        <button class="icon-btn sm danger" data-act="c-del" aria-label="O‘chirish">${icon("trash")}</button>
      </div></td></tr>`;
  }).join("") || `<tr><td colspan="6"><div class="empty">Kurs topilmadi</div></td></tr>`;
}

function courseModal(id?: string): void {
  const c: Course = id ? { ...D.courses.find(x => x.id === id)! } : { id: uid("c"), cat: f.ccat !== "ALL" ? f.ccat : "", name: "" };
  const field = (k: keyof Course, l: string, ph = "", full = false) =>
    `<label class="field${full ? " full" : ""}"><span>${esc(l)}</span><input data-k="${k}" value="${esc(c[k] ?? "")}" placeholder="${esc(ph)}"${k === "cat" ? ' list="catList"' : ""}></label>`;
  const m = openModal(id ? "Kursni tahrirlash" : "Yangi kurs", `
    <div class="form-grid">
      ${field("name", "Kurs nomi *", "Masalan: Matematika")}
      ${field("cat", "Yo‘nalish (bo‘lim)", "Masalan: Aniq fan")}
      <datalist id="catList">${courseCats().map(x => `<option value="${esc(x)}">`).join("")}</datalist>
      ${field("level", "Kimlar uchun", "Masalan: 5–9-sinf o‘quvchilari")}
      ${field("format", "Format", "Masalan: Guruh, 12 kishigacha")}
      ${field("price", "Narxi", "300 000 so‘m / oy")}
      ${field("duration", "Davomiyligi", "3 oy")}
      ${field("schedule", "Dars kunlari", "Du, Cho, Ju")}
      ${field("time", "Dars vaqti", "14:00–15:30")}
      <label class="field full"><span>Qisqacha tavsif</span><textarea data-k="desc" rows="3">${esc(c.desc ?? "")}</textarea></label>
    </div>`,
    `<button class="btn btn-ghost" data-close>Bekor qilish</button><button class="btn btn-primary" data-save>${icon("check")}Saqlash</button>`, { width: 640 });
  m.querySelector("[data-save]")!.addEventListener("click", () => {
    const next: Course = { id: c.id, cat: "", name: "" };
    qsa<HTMLInputElement | HTMLTextAreaElement>("[data-k]", m).forEach(el => {
      const v = el.value.trim();
      if (v) (next as unknown as Record<string, string>)[el.dataset.k!] = v;
    });
    if (!next.name) { toast("Kurs nomini kiriting", "error"); m.querySelector<HTMLElement>('[data-k="name"]')!.focus(); return; }
    next.cat ||= "Boshqa";
    if (D.courses.some(x => x.id !== c.id && x.name.toLowerCase() === next.name.toLowerCase())) {
      toast("Bunday nomli kurs allaqachon bor", "error"); return;
    }
    if (id) {
      const old = D.courses.find(x => x.id === id)!;
      if (old.name !== next.name) D.staff.forEach(s => { if (s.direction === old.name) s.direction = next.name; });
      D.courses[D.courses.indexOf(old)] = next;
    } else D.courses.push(next);
    closeModal();
    commit(id ? "Kurs saqlandi" : "Yangi kurs qo‘shildi");
    render();
  });
}

function moveCourse(id: string, dir: -1 | 1): void {
  const i = D.courses.findIndex(x => x.id === id), j = i + dir;
  if (i < 0 || j < 0 || j >= D.courses.length) return;
  [D.courses[i], D.courses[j]] = [D.courses[j]!, D.courses[i]!];
  commit();
  renderCourseRows();
  document.querySelector<HTMLElement>(`tr[data-id="${CSS.escape(id)}"] [data-act="${dir < 0 ? "c-up" : "c-down"}"]`)?.focus();
}

/* ================= Xodimlar ================= */
const staffDirs = () => [...new Set(D.staff.map(s => s.direction).filter(Boolean))].sort((a, b) => a.localeCompare(b, "uz"));

function staffView(): string {
  return `
  ${pageHead("Xodimlar", "Ustozlar va ma’muriyat. Har bir xodim uchun saytda QR ma’lumotnoma avtomatik yaratiladi.",
    `<button class="btn btn-primary" data-act="s-add">${icon("plus")}Yangi xodim</button>`)}
  <div class="card toolbar-a three" data-rv>
    <label class="field search"><span class="sr-only">Qidirish</span>${icon("search")}<input id="sq" type="search" placeholder="Ism, telefon yoki yo‘nalish" value="${esc(f.sq)}" autocomplete="off"></label>
    <label class="field"><span class="sr-only">Lavozim</span><select id="srole">${[["ALL", "Barcha lavozimlar"], ...ROLES.map(r => [r, r])]
      .map(([v, l]) => `<option value="${v}"${f.srole === v ? " selected" : ""}>${esc(l)}</option>`).join("")}</select></label>
    <label class="field"><span class="sr-only">Yo‘nalish</span><select id="sdir">${[["ALL", "Barcha yo‘nalishlar"], ...staffDirs().map(d => [d, d])]
      .map(([v, l]) => `<option value="${esc(v)}"${f.sdir === v ? " selected" : ""}>${esc(l)}</option>`).join("")}</select></label>
  </div>
  <p class="result-count" id="sCount"></p>
  <div class="card table-card" data-rv>
    <table class="tbl staff-tbl">
      <thead><tr><th>Xodim</th><th>Lavozim</th><th>Telefon</th><th>Telegram</th><th class="t-act"><span class="sr-only">Amallar</span></th></tr></thead>
      <tbody id="staffRows"></tbody>
    </table>
  </div>`;
}

function renderStaffRows(): void {
  const q = f.sq.trim().toLowerCase();
  const list = D.staff.filter(s => (f.srole === "ALL" || s.role === f.srole) && (f.sdir === "ALL" || s.direction === f.sdir) &&
    (!q || [s.name, s.phone, s.direction, s.role].some(v => v.toLowerCase().includes(q))));
  $("sCount").textContent = `${list.length} ta xodim (jami ${D.staff.length})`;
  $("staffRows").innerHTML = list.map(s => `<tr data-id="${esc(s.id)}">
    <td class="t-person"><span class="avatar sm ${isLead(s.role) ? "dark" : ""}">${esc(initials(s.name))}</span><span><b>${esc(s.name)}</b><small>${esc(s.direction || "—")}</small></span></td>
    <td data-label="Lavozim"><span class="badge ${isLead(s.role) ? "dark" : ""}">${esc(s.role)}</span></td>
    <td data-label="Telefon">${s.phone ? esc(s.phone) : `<span class="muted">—</span>`}</td>
    <td data-label="Telegram">${s.telegram ? esc(s.telegram) : `<span class="muted">—</span>`}</td>
    <td class="t-act"><div class="acts">
      <button class="icon-btn sm" data-act="s-edit" aria-label="Tahrirlash">${icon("edit")}</button>
      <button class="icon-btn sm danger" data-act="s-del" aria-label="O‘chirish">${icon("trash")}</button>
    </div></td></tr>`).join("") || `<tr><td colspan="5"><div class="empty">Xodim topilmadi</div></td></tr>`;
}

function staffModal(id?: string): void {
  const s: Staff = id ? { ...D.staff.find(x => x.id === id)! }
    : { id: uid("s"), name: "", role: "Ustoz", direction: "", experience: "", results: "", phone: "", telegram: "", instagram: "", extraContact: "" };
  const dirOptions = [...new Set([...D.courses.filter(c => c.cat !== "Ingliz tili").map(c => c.name), "Rahbariyat", "Boshqaruv", "Ma’muriyat", ...staffDirs()])];
  const field = (k: keyof Staff, l: string, ph = "", extra = "") =>
    `<label class="field"><span>${esc(l)}</span><input data-k="${k}" value="${esc(s[k])}" placeholder="${esc(ph)}"${extra}></label>`;
  const m = openModal(id ? "Xodimni tahrirlash" : "Yangi xodim", `
    <div class="form-grid">
      ${field("name", "Ism-familiya *", "Masalan: Aliyev Sardor")}
      <label class="field"><span>Lavozim</span><select data-k="role">${ROLES.map(r => `<option${r === s.role ? " selected" : ""}>${r}</option>`).join("")}</select></label>
      ${field("direction", "Yo‘nalish", "Masalan: Ingliz tili", ' list="dirList"')}
      <datalist id="dirList">${dirOptions.map(d => `<option value="${esc(d)}">`).join("")}</datalist>
      ${field("experience", "Tajriba", "Masalan: 5 yil")}
      <label class="field full"><span>Natijalar</span><textarea data-k="results" rows="2" placeholder="Masalan: IELTS 8.0, 120+ sertifikatli o‘quvchi">${esc(s.results)}</textarea></label>
      ${field("phone", "Telefon", "+998 90 123 45 67", ' type="tel" inputmode="tel"')}
      ${field("telegram", "Telegram", "@username")}
      ${field("instagram", "Instagram", "@username")}
      ${field("extraContact", "Boshqa aloqa", "Masalan: email")}
    </div>`,
    `<button class="btn btn-ghost" data-close>Bekor qilish</button><button class="btn btn-primary" data-save>${icon("check")}Saqlash</button>`, { width: 640 });
  m.querySelector("[data-save]")!.addEventListener("click", () => {
    const next = { ...s };
    qsa<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>("[data-k]", m).forEach(el => {
      (next as unknown as Record<string, string>)[el.dataset.k!] = el.value.trim();
    });
    if (next.name.length < 2) { toast("Ism-familiyani kiriting", "error"); m.querySelector<HTMLElement>('[data-k="name"]')!.focus(); return; }
    if (id) D.staff[D.staff.findIndex(x => x.id === id)] = next; else D.staff.push(next);
    closeModal();
    commit(id ? "Xodim ma’lumotlari saqlandi" : "Yangi xodim qo‘shildi");
    render();
  });
}

/* ================= Natijalar (bosh sahifadagi karta) ================= */
const EXAMS = ["IELTS", "CEFR", "SAT", "Milliy sertifikat", "Olimpiada", "DTM"];

function resultsView(): string {
  return `
  ${pageHead("O‘quvchilar natijalari", "Bosh sahifaning o‘ng tomonidagi kartada navbat bilan ko‘rsatiladi. Eng yaxshilarini yuqoriga qo‘ying.",
    `<span class="saved" id="savedHint">${icon("check")}Saqlandi</span><button class="btn btn-primary" data-act="r-add">${icon("plus")}Yangi natija</button>`)}
  <div class="card pad" data-rv>
    <div class="form-grid">
      <label class="field"><span>Bitiruvchilar soni (kartaning pastida)</span><input data-center="graduates" value="${esc(D.center.graduates)}" placeholder="1000+"></label>
      <label class="field"><span>Sertifikatli o‘quvchilar soni</span><input data-center="certified" value="${esc(D.center.certified)}" placeholder="Masalan: 250+"><small>Bo‘sh qolsa, ro‘yxatdagi natijalar soni ko‘rsatiladi.</small></label>
    </div>
  </div>
  <div class="card table-card" data-rv>
    <table class="tbl">
      <thead><tr><th>O‘quvchi</th><th>Imtihon</th><th>Natija</th><th>Ustoz</th><th>Yil</th><th class="t-act"><span class="sr-only">Amallar</span></th></tr></thead>
      <tbody>${D.results.map((r, i) => `<tr data-id="${esc(r.id)}">
        <td class="t-name"><b>${esc(r.student)}</b></td>
        <td data-label="Imtihon"><span class="badge">${esc(r.exam)}</span></td>
        <td data-label="Natija"><b>${esc(r.score)}</b></td>
        <td data-label="Ustoz">${r.teacher ? esc(r.teacher) : `<span class="muted">—</span>`}</td>
        <td data-label="Yil">${r.year ? esc(r.year) : `<span class="muted">—</span>`}</td>
        <td class="t-act"><div class="acts">
          <button class="icon-btn sm" data-act="r-up" aria-label="Yuqoriga" ${i === 0 ? "disabled" : ""}>${icon("chevUp")}</button>
          <button class="icon-btn sm" data-act="r-down" aria-label="Pastga" ${i === D.results.length - 1 ? "disabled" : ""}>${icon("chevDown")}</button>
          <button class="icon-btn sm" data-act="r-edit" aria-label="Tahrirlash">${icon("edit")}</button>
          <button class="icon-btn sm danger" data-act="r-del" aria-label="O‘chirish">${icon("trash")}</button>
        </div></td></tr>`).join("") || `<tr><td colspan="6"><div class="empty">Hali natija qo‘shilmagan. «Yangi natija» tugmasini bosing — masalan, IELTS 7.5 olgan o‘quvchingizni.</div></td></tr>`}</tbody>
    </table>
  </div>`;
}

function resultModal(id?: string): void {
  const r: Result = id ? { ...D.results.find(x => x.id === id)! } : { id: uid("r"), student: "", exam: "IELTS", score: "" };
  const teachers = D.staff.filter(s => s.role === "Ustoz").map(s => s.name);
  const field = (k: keyof Result, l: string, ph = "", extra = "") =>
    `<label class="field"><span>${esc(l)}</span><input data-k="${k}" value="${esc(r[k] ?? "")}" placeholder="${esc(ph)}"${extra}></label>`;
  const m = openModal(id ? "Natijani tahrirlash" : "Yangi natija", `
    <div class="form-grid">
      ${field("student", "O‘quvchi ism-familiyasi *", "Masalan: Aliyeva Madina")}
      ${field("exam", "Imtihon", "IELTS", ' list="examList"')}
      <datalist id="examList">${EXAMS.map(x => `<option value="${esc(x)}">`).join("")}</datalist>
      ${field("score", "Natija (ball yoki daraja) *", "Masalan: 7.5 yoki C1")}
      ${field("year", "Yil", String(new Date().getFullYear()), ' inputmode="numeric"')}
      <label class="field full"><span>Ustozi</span><input data-k="teacher" value="${esc(r.teacher ?? "")}" placeholder="Ixtiyoriy" list="teacherList"></label>
      <datalist id="teacherList">${teachers.map(x => `<option value="${esc(x)}">`).join("")}</datalist>
    </div>`,
    `<button class="btn btn-ghost" data-close>Bekor qilish</button><button class="btn btn-primary" data-save>${icon("check")}Saqlash</button>`, { width: 600 });
  m.querySelector("[data-save]")!.addEventListener("click", () => {
    const next: Result = { id: r.id, student: "", exam: "", score: "" };
    qsa<HTMLInputElement>("[data-k]", m).forEach(el => {
      const v = el.value.trim();
      if (v) (next as unknown as Record<string, string>)[el.dataset.k!] = v;
    });
    if (!next.student) { toast("O‘quvchi ismini kiriting", "error"); m.querySelector<HTMLElement>('[data-k="student"]')!.focus(); return; }
    if (!next.score) { toast("Natijani kiriting", "error"); m.querySelector<HTMLElement>('[data-k="score"]')!.focus(); return; }
    next.exam ||= "IELTS";
    if (id) D.results[D.results.findIndex(x => x.id === id)] = next; else D.results.push(next);
    closeModal();
    commit(id ? "Natija saqlandi" : "Natija qo‘shildi");
    render();
  });
}

function moveResult(id: string, dir: -1 | 1): void {
  const i = D.results.findIndex(x => x.id === id), j = i + dir;
  if (i < 0 || j < 0 || j >= D.results.length) return;
  [D.results[i], D.results[j]] = [D.results[j]!, D.results[i]!];
  commit();
  render();
  document.querySelector<HTMLElement>(`tr[data-id="${CSS.escape(id)}"] [data-act="${dir < 0 ? "r-up" : "r-down"}"]`)?.focus();
}

/* ================= Eksport / Import ================= */
function dataView(): string {
  const legacy = loadLegacy();
  return `
  ${pageHead("Eksport / Import", "Ma’lumotlarni fayl sifatida saqlang, boshqa qurilmaga o‘tkazing yoki saytga chiqaring.")}
  <div class="data-grid">
    <div class="card pad" data-rv>
      <span class="d-ic">${icon("download")}</span>
      <h3>Eksport</h3>
      <p class="muted">Barcha ma’lumotlar (markaz, kurslar, xodimlar, natijalar, logo) bitta <code>data.json</code> faylida. Saytda chiqishi uchun uni hostingga yuklang.</p>
      <div class="btn-row"><button class="btn btn-primary" data-act="export">${icon("download")}data.json yuklab olish</button>
        <button class="btn btn-ghost" data-act="copy-json">${icon("copy")}JSON nusxalash</button></div>
    </div>
    <div class="card pad" data-rv>
      <span class="d-ic">${icon("upload")}</span>
      <h3>Import</h3>
      <p class="muted">Avval eksport qilingan <code>data.json</code> yoki eski saytning zaxira nusxasini tanlang. Hozirgi ma’lumotlar almashtiriladi.</p>
      <label class="drop" id="drop">${icon("file")}<span><b>Faylni tanlang</b> yoki shu yerga tashlang</span>
        <input type="file" accept=".json,application/json" id="importFile" hidden></label>
    </div>
    <div class="card pad" data-rv>
      <span class="d-ic">${icon("globe")}</span>
      <h3>Saytdagi ma’lumotni olish</h3>
      <p class="muted">Hostingdagi joriy <code>data.json</code> ni yuklab, shu yerdagi qoralamani u bilan almashtiradi.</p>
      <button class="btn btn-outline" data-act="load-site">${icon("reset")}Saytdan yuklash</button>
    </div>
    ${legacy ? `<div class="card pad" data-rv>
      <span class="d-ic">${icon("layers")}</span>
      <h3>Eski sayt ma’lumotlari</h3>
      <p class="muted">Shu brauzerda eski sayt versiyasi saqlagan ma’lumot bor: ${legacy.courses.length} ta kurs, ${legacy.staff.length} ta xodim.</p>
      <button class="btn btn-outline" data-act="legacy-import">${icon("upload")}Ko‘chirib olish</button>
    </div>` : ""}
    <div class="card pad danger-zone" data-rv>
      <span class="d-ic">${icon("alert")}</span>
      <h3>Asl holatga qaytarish</h3>
      <p class="muted">Barcha o‘zgarishlar o‘chib, boshlang‘ich ma’lumotlar (37 xodim, 17 kurs) tiklanadi.</p>
      <button class="btn btn-danger" data-act="reset">${icon("trash")}Asl holatga qaytarish</button>
    </div>
  </div>`;
}

async function replaceWith(next: SiteData, what: string, published = false): Promise<void> {
  const ok = await confirmBox(`${what}: ${next.courses.length} ta kurs, ${next.staff.length} ta xodim. Hozirgi ma’lumotlar almashtiriladi. Davom etasizmi?`, "Almashtirish");
  if (!ok) return;
  D = next;
  commit("Ma’lumotlar yuklandi");
  if (published) markPublished();
  refreshLogos();
  render();
}

async function importFile(file: File): Promise<void> {
  if (file.size > 8_000_000) { toast("Fayl juda katta", "error"); return; }
  try {
    const d = normalizeData(JSON.parse(await file.text()));
    if (!d) { toast("Bu faylda KING School ma’lumotlari topilmadi", "error"); return; }
    await replaceWith(d, `«${file.name}» faylida`);
  } catch { toast("Faylni o‘qib bo‘lmadi — u JSON formatida emas", "error"); }
}

/* ================= Hodisalar ================= */
function bindEvents(): void {
  document.addEventListener("click", async e => {
    const t = e.target as HTMLElement;
    if (t.closest("#modalRoot")) return;
    const goTo = t.closest<HTMLElement>("[data-go]");
    if (goTo) { go(goTo.dataset.go!); return; }
    const a = t.closest<HTMLElement>("[data-act]");
    if (!a) return;
    const rowId = a.closest<HTMLElement>("tr[data-id]")?.dataset.id ?? "";
    switch (a.dataset.act) {
      case "export": exportJson(); break;
      case "preview": window.open("./index.html?preview=1", "_blank", "noopener"); break;
      case "copy-json": toast((await copyText(toJson(D))) ? "JSON nusxalandi" : "Nusxalab bo‘lmadi", "info"); break;
      case "load-site": {
        const p = await loadPublished();
        if (p.source !== "file") { toast("Saytda data.json topilmadi (fayl hostingda bo‘lishi kerak)", "error"); break; }
        await replaceWith(p.data, "Saytdagi data.json da", true);
        break;
      }
      case "legacy-import": { const l = loadLegacy(); if (l) { await replaceWith(l, "Eski saytda"); store.set(LEGACY_DONE, "1"); } break; }
      case "legacy-skip": store.set(LEGACY_DONE, "1"); render(); break;
      case "reset":
        if (await confirmBox("Barcha o‘zgarishlar o‘chadi va boshlang‘ich ma’lumotlar tiklanadi. Davom etasizmi?", "Ha, qaytarish", true)) {
          D = defaultData(); commit("Asl holat tiklandi"); refreshLogos(); render();
        }
        break;
      case "logo-reset": D.logo = ""; commit("Standart logo tiklandi"); refreshLogos(); render(); break;
      case "course-add": courseModal(); break;
      case "c-edit": courseModal(rowId); break;
      case "c-up": moveCourse(rowId, -1); break;
      case "c-down": moveCourse(rowId, 1); break;
      case "c-del": {
        const c = D.courses.find(x => x.id === rowId);
        if (c && await confirmBox(`«${c.name}» kursini o‘chirasizmi?`, "O‘chirish", true)) {
          D.courses = D.courses.filter(x => x.id !== rowId); commit("Kurs o‘chirildi"); renderCourseRows();
        }
        break;
      }
      case "r-add": resultModal(); break;
      case "r-edit": resultModal(rowId); break;
      case "r-up": moveResult(rowId, -1); break;
      case "r-down": moveResult(rowId, 1); break;
      case "r-del": {
        const r = D.results.find(x => x.id === rowId);
        if (r && await confirmBox(`${r.student} (${r.exam} ${r.score}) natijasi o‘chirilsinmi?`, "O‘chirish", true)) {
          D.results = D.results.filter(x => x.id !== rowId); commit("Natija o‘chirildi"); render();
        }
        break;
      }
      case "s-add": staffModal(); break;
      case "s-edit": staffModal(rowId); break;
      case "s-del": {
        const s = D.staff.find(x => x.id === rowId);
        if (s && await confirmBox(`${s.name} ro‘yxatdan o‘chirilsinmi?`, "O‘chirish", true)) {
          D.staff = D.staff.filter(x => x.id !== rowId); commit("Xodim o‘chirildi"); renderStaffRows();
        }
        break;
      }
    }
  });

  const rows = debounce((which: "c" | "s") => (which === "c" ? renderCourseRows() : renderStaffRows()), 150);
  document.addEventListener("input", e => {
    const t = e.target as HTMLInputElement;
    if (t.dataset.center) {
      D.center[t.dataset.center as keyof Center] = t.value;
      if (t.dataset.center === "telegram") $("tgHint").innerHTML = tgHint(t.value);
      commitSoon();
    } else if (t.classList.contains("cell")) {
      const c = D.courses.find(x => x.id === t.closest<HTMLElement>("tr")?.dataset.id);
      if (!c) return;
      const k = t.dataset.f as CourseField, v = t.value.trim();
      if (v) c[k] = v; else delete c[k];
      commitSoon();
    } else if (t.id === "cq") { f.cq = t.value; rows("c"); }
    else if (t.id === "sq") { f.sq = t.value; rows("s"); }
  });
  document.addEventListener("change", e => {
    const t = e.target as HTMLInputElement;
    if (t.id === "ccat") { f.ccat = t.value; renderCourseRows(); }
    if (t.id === "srole") { f.srole = t.value; renderStaffRows(); }
    if (t.id === "sdir") { f.sdir = t.value; renderStaffRows(); }
    if (t.id === "logoFile" && t.files?.[0]) void uploadLogo(t.files[0]);
    if (t.id === "importFile" && t.files?.[0]) { void importFile(t.files[0]); t.value = ""; }
    if (t.dataset.center) { t.value = t.value.trim(); D.center[t.dataset.center as keyof Center] = t.value; }
  });
  // Faylni sudrab tashlash
  document.addEventListener("dragover", e => {
    const d = (e.target as HTMLElement).closest("#drop");
    if (d) { e.preventDefault(); d.classList.add("over"); }
  });
  document.addEventListener("dragleave", e => (e.target as HTMLElement).closest("#drop")?.classList.remove("over"));
  document.addEventListener("drop", e => {
    const d = (e.target as HTMLElement).closest("#drop");
    if (!d) return;
    e.preventDefault(); d.classList.remove("over");
    const file = e.dataTransfer?.files?.[0];
    if (file) void importFile(file);
  });
  addEventListener("hashchange", render);
}

async function boot(): Promise<void> {
  initLang(false);   // admin ilova doim lotinda
  publishedSig = store.get(PUB_KEY) ?? "";
  const draft = loadDraft();
  if (draft) D = draft;
  else {
    D = (await loadPublished()).data;
    saveDraft(D);
    markPublished();
  }
  setupSideToggle($("sideToggle"));
  side = createSideNav($("sideNav"), NAV, go, "#/");
  dock = createDock($("dock"), NAV, go);
  setupInstall([$("installSide"), $("installTop")]);
  $("installSide").innerHTML = `${icon("install")}<span>O‘rnatish</span>`;
  $("installTop").innerHTML = icon("install");
  $("installTop").setAttribute("aria-label", "Ilovani o‘rnatish");
  $("openSite").innerHTML = `${icon("external")}<span>Saytni ochish</span>`;
  $("topPreview").innerHTML = icon("eye");
  $("topExport").innerHTML = icon("download");
  refreshLogos();
  bindEvents();
  render();
  registerSW();
}

void boot();
