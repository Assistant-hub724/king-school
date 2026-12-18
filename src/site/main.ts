/* ================= KING School — ommaviy sayt ================= */
import "@fontsource-variable/inter";
import "../styles/base.css";
import "../styles/site.css";
import { EN_CAT } from "../shared/defaults.ts";
import { courseTeachers, isEnglish, isLead, loadDraft, loadPublished, logoSrc } from "../shared/data.ts";
import { getLang, h, initLang, setLang, tr } from "../shared/i18n.ts";
import { icon } from "../shared/icons.ts";
import { closeModal, openModal } from "../shared/modal.ts";
import { createDock, createSideNav, setupSideToggle, type NavController, type NavItem } from "../shared/nav.ts";
import { centerQrText, drawQr, framedPng, printQr, staffQrText } from "../shared/qr.ts";
import { reveal } from "../shared/reveal.ts";
import { ROLES, type Course, type SiteData, type Staff } from "../shared/types.ts";
import {
  $, copyText, debounce, downloadUrl, esc, handleOf, igHref, initials, mapHref, qsa, registerSW, setupInstall,
  telHref, tgHref, toast, webHref
} from "../shared/util.ts";

let D: SiteData;
const ui = { cat: "ALL", role: "ALL", dir: "ALL", q: "" };
let instant = false;            // til almashtirilganda — animatsiyasiz qayta chizish
let side: NavController, dock: NavController;
let paintToggle: () => void = () => { /* boot’da almashtiriladi */ };

const NAV: NavItem[] = [
  { id: "home", label: "Bosh sahifa", dockLabel: "Asosiy", icon: "home" },
  { id: "about", label: "Markaz haqida", icon: "building" },
  { id: "courses", label: "Kurslar", icon: "book" },
  { id: "staff", label: "Jamoa", icon: "users" },
  { id: "register", label: "Yozilish", icon: "edit" },
  { id: "contact", label: "Aloqa", icon: "phone" }
];
const DOCK = NAV.filter(n => n.id !== "about");
const dockId = (id: string) => (id === "about" ? "home" : id);

const REQ_TYPES: [string, string][] = [
  ["reg", "Kursga ro‘yxatdan o‘tish"],
  ["price", "Narx haqida so‘rov"],
  ["time", "Dars vaqti haqida so‘rov"],
  ["trial", "Bepul sinov darsi"],
  ["other", "Boshqa savol"]
];
const TIMES = ["Farqi yo‘q", "Ertalab (08:00–12:00)", "Tushdan keyin (13:00–16:00)", "Kechqurun (16:00–20:00)"];
// Ingliz tili uchun alohida darajalar, qolgan kurslar uchun umumiy darajalar
const EN_LEVELS = ["Bilmayman / aniqlash kerak", "Beginner (0 dan)", "Elementary", "Pre-Intermediate", "Intermediate", "Upper-Intermediate va yuqori"];
const GEN_LEVELS = ["Bilmayman / aniqlash kerak", "Boshlang‘ich", "O‘rta", "O‘rtadan yuqori"];
const LEVEL_STEP: Record<string, number> = { Beginner: 1, Elementary: 2, "Pre-Intermediate": 3, Intermediate: 4 };

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const head = (eyebrow: string, title: string, sub = "") =>
  `<div class="sec-head" data-rv><span class="eyebrow">${h(eyebrow)}</span><h2>${h(title)}</h2>${sub ? `<p>${h(sub)}</p>` : ""}</div>`;

/* ================= Navigatsiya ================= */
let spyLock = 0;
function go(id: string): void {
  const el = document.getElementById(id);
  if (!el) return;
  spyLock = Date.now() + 1400;
  side.setActive(id);
  dock.setActive(dockId(id));
  el.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "start" });
  history.replaceState(null, "", "#" + id);
}

function currentSection(): string {
  const line = innerHeight * 0.35;
  let cur = "home";
  for (const n of NAV) if ($(n.id).getBoundingClientRect().top <= line) cur = n.id;
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) cur = "contact";
  return cur;
}
function spy(): void {
  if (Date.now() < spyLock) return;
  const cur = currentSection();
  side.setActive(cur);
  dock.setActive(dockId(cur));
}

/* ================= Qobiq: sidebar, yuqori panel ================= */
function renderChrome(): void {
  const c = D.center, logo = logoSrc(D), tel = telHref(c.phone);
  document.title = `${c.name} — ${tr("o‘quv markazi")}`;
  ($("sideLogo") as HTMLImageElement).src = logo;
  ($("topLogo") as HTMLImageElement).src = logo;
  $("topName").innerHTML = `${h(c.name)}<small>${h(c.slogan)}</small>`;
  $("sideCard").innerHTML = `<span>${h("Markaz telefoni")}</span><b>${tel ? `<a href="${tel}" style="color:inherit">${esc(c.phone)}</a>` : h(c.phone)}</b>`;
  const langLabel = h(getLang() === "lat" ? "Kirill yozuviga o‘tish" : "Lotin yozuviga o‘tish");
  qsa(".lang-btn").forEach(b => { b.innerHTML = icon("lang"); b.setAttribute("aria-label", langLabel); b.title = langLabel; });
  $("installSide").innerHTML = `${icon("install")}<span>${h("Ilovani o‘rnatish")}</span>`;
  $("installTop").innerHTML = icon("install");
  $("installTop").setAttribute("aria-label", h("Ilovani o‘rnatish"));
  document.querySelector(".skip")!.textContent = tr("Asosiy qismga o‘tish");
  side.relabel();
  dock.relabel();
  paintToggle();
}

/* ================= Bosh qism ================= */
function renderHero(): void {
  const c = D.center, teachers = D.staff.filter(s => s.role === "Ustoz").length;
  const fact = (v: string, l: string) => `<div class="fact"><dt>${h(l)}</dt><dd>${h(v)}</dd></div>`;
  $("home").innerHTML = `
  <div class="hero-grid">
    <div class="hero-text">
      <span class="pill" data-rv>${icon("sparkles")}${h(c.badge)}</span>
      <h1 data-rv>${h(c.name)}</h1>
      <p class="hero-slogan" data-rv>${h(c.slogan)}</p>
      <p class="hero-desc" data-rv>${h(c.desc)}</p>
      <div class="hero-cta" data-rv>
        <button type="button" class="btn btn-primary btn-lg" data-act="register">${h("Kursga yozilish")}${icon("arrowRight")}</button>
        <button type="button" class="btn btn-outline btn-lg" data-nav="courses">${h("Kurslarni ko‘rish")}</button>
      </div>
      <dl class="facts" data-rv>
        ${fact(c.graduates || "—", "Bitiruvchilar")}${fact(String(D.courses.length), "Kurs va daraja")}${fact(String(teachers), "Malakali ustoz")}
      </dl>
    </div>
    <div class="hero-visual" data-rv>${resultsCard()}</div>
  </div>`;
  startResults();
}

/* ---------- Natijalar kartasi: navbat bilan almashib turadi ---------- */
let resIndex = 0, resTimer = 0;

function resultsCard(): string {
  const c = D.center, list = D.results;
  if (resIndex >= list.length) resIndex = 0;
  const slides = list.map((r, i) => `
    <div class="res-slide${i === resIndex ? " on" : ""}" data-i="${i}" aria-hidden="${i !== resIndex}">
      <span class="res-exam">${h(r.exam)}</span>
      <span class="res-score">${esc(r.score)}</span>
      <span class="res-name">${h(r.student)}</span>
      ${r.teacher || r.year ? `<span class="res-meta">${[r.teacher ? `${h("Ustoz")}: ${h(r.teacher)}` : "", r.year ? esc(r.year) : ""].filter(Boolean).join(" · ")}</span>` : ""}
    </div>`).join("");
  return `
  <section class="res-card" aria-roledescription="carousel" aria-label="${h("O‘quvchilarimiz natijalari")}">
    <span class="ring r1"></span><span class="ring r2"></span><span class="ring r3"></span>
    <div class="res-head">
      <span class="res-ic">${icon("award")}</span>
      <div><b>${h("O‘quvchilarimiz natijalari")}</b><small>IELTS · CEFR · ${h("fan olimpiadalari")}</small></div>
    </div>
    ${list.length ? `<div class="res-stage" aria-live="polite">${slides}</div>
      ${list.length > 1 ? `<div class="res-dots" role="group" aria-label="${h("Natijalar")}">${list.map((_, i) =>
        `<button type="button" class="res-dot${i === resIndex ? " on" : ""}" data-act="res-dot" data-v="${i}" aria-label="${i + 1}-${h("natija")}"${i === resIndex ? ' aria-current="true"' : ""}></button>`).join("")}</div>` : ""}`
    : `<div class="res-empty">${icon("sparkles", "i big")}<p>${h("Eng yaxshi natijalar tez orada shu yerda ko‘rinadi")}</p></div>`}
    <div class="res-foot">
      <div><b>${h(c.graduates || "—")}</b><span>${h("Bitiruvchi")}</span></div>
      <div><b>${h(c.certified || String(list.length || "—"))}</b><span>${h("Sertifikatli o‘quvchi")}</span></div>
    </div>
  </section>`;
}

function showResult(i: number): void {
  const n = D.results.length;
  if (!n) return;
  resIndex = (i + n) % n;
  qsa(".res-slide").forEach(s => { const on = Number(s.dataset.i) === resIndex; s.classList.toggle("on", on); s.setAttribute("aria-hidden", String(!on)); });
  qsa(".res-dot").forEach(d => { const on = Number(d.dataset.v) === resIndex; d.classList.toggle("on", on); if (on) d.setAttribute("aria-current", "true"); else d.removeAttribute("aria-current"); });
}

function startResults(): void {
  clearInterval(resTimer);
  if (D.results.length < 2 || reduced()) return;
  resTimer = window.setInterval(() => {
    const card = document.querySelector(".res-card");
    // sichqoncha ustida yoki ichida fokus bo‘lsa — to‘xtab turadi
    if (!card || card.matches(":hover, :focus-within") || document.hidden) return;
    showResult(resIndex + 1);
  }, 4200);
}

/* ================= Markaz haqida ================= */
function renderAbout(): void {
  const c = D.center, tel = telHref(c.phone);
  const rows: [string, string, string][] = [
    ["calendar", "Tashkil topgan", c.founded], ["award", "Direktor", c.director], ["users", "Menejer", c.manager],
    ["edit", "Admin", c.admin], ["pin", "Manzil", c.address], ["phone", "Telefon", c.phone]
  ];
  $("about").innerHTML = `
  ${head("Markaz haqida", "Markaz pasporti", "Asosiy ma’lumotlar va markazning QR ma’lumotnomasi")}
  <div class="about-grid">
    <div class="card passport" data-rv>
      ${rows.map(([ic, l, v]) => `<div class="p-row"><span class="p-ic">${icon(ic)}</span><div><small>${h(l)}</small>
        <b>${ic === "phone" && tel ? `<a href="${tel}">${esc(v)}</a>` : h(v || "—")}</b></div></div>`).join("")}
    </div>
    <div class="card qr-card" data-rv>
      <div class="qr-frame"><div id="centerQr" class="qr-slot"></div></div>
      <div class="qr-info">
        <h3>${h("Markaz QR kodi")}</h3>
        <p>${h("Telefon kamerasi bilan skanerlang — markaz haqidagi asosiy ma’lumotlar ochiladi.")}</p>
        <div class="btn-row">
          <button type="button" class="btn btn-primary btn-sm" data-act="center-png">${icon("download")}PNG</button>
          <button type="button" class="btn btn-ghost btn-sm" data-act="center-print">${icon("printer")}${h("Chop etish")}</button>
          <button type="button" class="btn btn-ghost btn-sm" data-act="center-copy">${icon("copy")}${h("Nusxalash")}</button>
        </div>
      </div>
    </div>
  </div>`;
  void drawQr($("centerQr"), centerQrText(c), 168);
}

/* ================= Kurslar ================= */
function iconFor(c: Course): string {
  if (c.cat === EN_CAT) return c.name === "IELTS" || c.name === "CEFR" ? "award" : "cap";
  const k = `${c.cat} ${c.name}`.toLowerCase();
  if (/\bit\b|dastur/.test(k)) return "code";
  if (/kompyuter|raqamli/.test(k)) return "monitor";
  if (/kimyo|biolog|tabiiy|fizika/.test(k)) return "flask";
  if (/tarix|ijtimoiy|huquq/.test(k)) return "landmark";
  if (/ona tili|adabiyot|gumanitar/.test(k)) return "feather";
  if (/til/.test(k)) return "globe";
  return "book";
}
const cats = () => [...new Set(D.courses.map(c => c.cat))];
const li = (ic: string, l: string, v: string) => `<li>${icon(ic)}<span><b>${h(l)}:</b> ${h(v)}</span></li>`;

function courseCard(c: Course): string {
  const t = courseTeachers(D, c).length, step = LEVEL_STEP[c.name];
  const meta: string[] = [];
  if (c.level) meta.push(li("users", "Kimlar uchun", c.level));
  if (c.price) meta.push(li("wallet", "Narxi", c.price));
  if (c.duration) meta.push(li("clock", "Davomiyligi", c.duration));
  if (c.schedule || c.time) meta.push(li("calendar", "Dars kunlari", [c.schedule, c.time].filter(Boolean).join(", ")));
  if (!c.price && !c.schedule && !c.time) meta.push(`<li class="muted">${icon("info")}<span>${h("Narxi va dars vaqti — so‘rov bo‘yicha")}</span></li>`);
  if (t) meta.push(li("cap", "Ustozlar", `${t} ta`));
  return `<article class="card course" data-rv>
    <div class="c-top"><span class="c-ic">${icon(iconFor(c))}</span>
      <div class="c-title"><span class="c-cat">${h(c.cat)}</span><h3>${h(c.name)}</h3></div></div>
    ${step ? `<div class="lvl" role="img" aria-label="${h("Daraja")} ${step}/4">${[1, 2, 3, 4].map(i => `<span class="${i <= step ? "on" : ""}"></span>`).join("")}<em>${step}/4</em></div>` : ""}
    ${c.desc ? `<p class="c-desc">${h(c.desc)}</p>` : ""}
    <ul class="c-meta">${meta.join("")}</ul>
    <div class="c-actions">
      <button type="button" class="btn btn-primary" data-act="course-reg" data-id="${esc(c.id)}">${h("Yozilish")}</button>
      <button type="button" class="btn btn-ghost" data-act="course-info" data-id="${esc(c.id)}">${h("Batafsil")}</button>
    </div>
  </article>`;
}

function renderCourses(): void {
  if (ui.cat !== "ALL" && !cats().includes(ui.cat)) ui.cat = "ALL";
  const chip = (v: string, l: string, n: number) =>
    `<button type="button" class="chip ${ui.cat === v ? "active" : ""}" data-act="cat" data-v="${esc(v)}" aria-pressed="${ui.cat === v}">${h(l)}<span class="count">${n}</span></button>`;
  $("courses").innerHTML = `
  ${head("Yo‘nalishlar", "Kurslar va darajalar", "Kursni tanlang — narxi, dars vaqti va ustozlari haqida batafsil ma’lumot oling")}
  <div class="chips filter-row" data-rv role="group" aria-label="${h("Yo‘nalish bo‘yicha saralash")}">
    ${chip("ALL", "Barchasi", D.courses.length)}${cats().map(c => chip(c, c, D.courses.filter(x => x.cat === c).length)).join("")}
  </div>
  <div class="course-grid" id="courseGrid"></div>`;
  renderCourseGrid();
}
function renderCourseGrid(): void {
  const list = ui.cat === "ALL" ? D.courses : D.courses.filter(c => c.cat === ui.cat);
  $("courseGrid").innerHTML = list.map(courseCard).join("") || `<div class="empty">${h("Kurslar topilmadi")}</div>`;
  reveal($("courseGrid"), instant);
}

function courseInfo(id: string): void {
  const c = D.courses.find(x => x.id === id);
  if (!c) return;
  const t = courseTeachers(D, c);
  const rows: [string, string | undefined][] = [
    ["Yo‘nalish", c.cat], ["Kimlar uchun", c.level], ["Narxi", c.price], ["Davomiyligi", c.duration],
    ["Dars kunlari", c.schedule], ["Dars vaqti", c.time], ["Format", c.format], ["Ustozlar", t.length ? `${t.length} ta` : ""]
  ];
  const m = openModal(tr(c.name), `
    ${c.desc ? `<p class="ci-desc">${h(c.desc)}</p>` : ""}
    <dl class="info-list">${rows.map(([l, v]) => `<div><dt>${h(l)}</dt><dd>${v ? h(v) : `<span class="muted">${h("So‘rov bo‘yicha")}</span>`}</dd></div>`).join("")}</dl>`,
    `${t.length ? `<button type="button" class="btn btn-ghost" data-x="staff">${icon("users")}${h("Ustozlar")}</button>` : ""}
     <button type="button" class="btn btn-outline" data-x="ask">${h("Narx va vaqtni so‘rash")}</button>
     <button type="button" class="btn btn-primary" data-x="reg">${h("Yozilish")}</button>`, { width: 520 });
  m.addEventListener("click", e => {
    const x = (e.target as HTMLElement).closest<HTMLElement>("[data-x]")?.dataset.x;
    if (!x) return;
    closeModal(true);
    if (x === "staff") showCourseStaff(c);
    else goRegister(c.name, x === "ask" ? "price" : "reg");
  });
}

function showCourseStaff(c: Course): void {
  ui.role = "ALL"; ui.q = "";
  ui.dir = c.cat === EN_CAT ? "Ingliz tili" : c.name;
  instant = true; renderStaff(); instant = false;
  go("staff");
}

/* ================= Jamoa ================= */
const directions = () => [...new Set(D.staff.map(s => s.direction).filter(Boolean))].sort((a, b) => a.localeCompare(b, "uz"));

function filteredStaff(): Staff[] {
  const q = ui.q.trim().toLowerCase();
  return D.staff.filter(s =>
    (ui.role === "ALL" || s.role === ui.role) &&
    (ui.dir === "ALL" || s.direction === ui.dir) &&
    (!q || [s.name, s.direction, s.experience, s.results, s.role, s.phone].some(v => v.toLowerCase().includes(q) || tr(v).toLowerCase().includes(q))));
}

function staffCard(p: Staff): string {
  const lead = isLead(p.role), tel = telHref(p.phone), tg = tgHref(p.telegram), ig = igHref(p.instagram);
  return `<article class="card staff ${lead ? "lead" : ""}" data-rv>
    <div class="st-top">
      <span class="avatar ${lead ? "dark" : ""}" aria-hidden="true">${esc(initials(tr(p.name)))}</span>
      <div class="st-id"><span class="badge ${lead ? "dark" : ""}">${h(p.role)}</span><h3>${h(p.name)}</h3><p>${h(p.direction || "—")}</p></div>
      <button type="button" class="qr-thumb" data-act="staff-qr" data-id="${esc(p.id)}" aria-label="${h("QR kodni ochish")}: ${h(p.name)}"><span class="qr-slot" data-qr="${esc(p.id)}"></span></button>
    </div>
    <dl class="st-info">
      <div><dt>${h("Tajriba")}</dt><dd>${h(p.experience || "—")}</dd></div>
      <div><dt>${h("Natijalar")}</dt><dd>${h(p.results || "—")}</dd></div>
    </dl>
    <div class="st-links">
      ${tel ? `<a class="link-chip" href="${tel}">${icon("phone")}${esc(p.phone)}</a>` : `<span class="link-chip muted">${icon("phone")}${h("Telefon kiritilmagan")}</span>`}
      ${tg ? `<a class="link-chip sq" href="${tg}" target="_blank" rel="noopener" aria-label="Telegram">${icon("send")}</a>` : ""}
      ${ig ? `<a class="link-chip sq" href="${ig}" target="_blank" rel="noopener" aria-label="Instagram">${icon("instagram")}</a>` : ""}
    </div>
  </article>`;
}

function renderStaff(): void {
  const dirs = directions();
  if (ui.dir !== "ALL" && !dirs.includes(ui.dir)) ui.dir = "ALL";
  const cnt = (r: string) => (r === "ALL" ? D.staff.length : D.staff.filter(s => s.role === r).length);
  const label = (r: string) => (r === "ALL" ? "Barchasi" : r === "Ustoz" ? "Ustozlar" : r);
  $("staff").innerHTML = `
  ${head("Jamoa", "Ustozlar va xodimlar", "Har bir xodimning QR ma’lumotnomasi bor — QR belgisini bosing")}
  <div class="card toolbar" data-rv>
    <div class="chips" role="group" aria-label="${h("Lavozim bo‘yicha saralash")}">
      ${["ALL", ...ROLES].map(r => `<button type="button" class="chip ${ui.role === r ? "active" : ""}" data-act="role" data-v="${r}" aria-pressed="${ui.role === r}">${h(label(r))}<span class="count">${cnt(r)}</span></button>`).join("")}
    </div>
    <div class="tool-row">
      <label class="field"><span class="sr-only">${h("Yo‘nalish")}</span>
        <select id="dirSel">${[["ALL", "Barcha yo‘nalishlar"], ...dirs.map(d => [d, d])].map(([v, l]) => `<option value="${esc(v)}"${ui.dir === v ? " selected" : ""}>${h(l)}</option>`).join("")}</select></label>
      <label class="field search"><span class="sr-only">${h("Qidirish")}</span>${icon("search")}
        <input id="staffQ" type="search" value="${esc(ui.q)}" placeholder="${h("Ism, yo‘nalish yoki natija bo‘yicha qidirish")}" autocomplete="off"></label>
    </div>
  </div>
  <p class="result-count" id="staffCount" aria-live="polite"></p>
  <div class="staff-grid" id="staffGrid"></div>`;
  renderStaffGrid();
}

function renderStaffGrid(): void {
  const list = filteredStaff();
  $("staffCount").textContent = tr(`${list.length} ta xodim ko‘rsatilmoqda`);
  $("staffGrid").innerHTML = list.map(staffCard).join("") || `<div class="empty">${h("Hech kim topilmadi. Filtrni o‘zgartirib ko‘ring.")}</div>`;
  reveal($("staffGrid"), instant);
  qsa("[data-qr]", $("staffGrid")).forEach(el => (qrIO ? qrIO.observe(el) : paintQr(el)));
}

const qrIO = "IntersectionObserver" in window
  ? new IntersectionObserver(es => es.forEach(en => {
      if (!en.isIntersecting) return;
      qrIO!.unobserve(en.target);
      paintQr(en.target as HTMLElement);
    }), { rootMargin: "300px" })
  : null;
function paintQr(el: HTMLElement): void {
  const p = D.staff.find(s => s.id === el.dataset.qr);
  if (p) void drawQr(el, staffQrText(D.center, p), 60);
}

function staffQr(id: string): void {
  const p = D.staff.find(s => s.id === id);
  if (!p) return;
  const text = staffQrText(D.center, p);
  const m = openModal(tr(p.name), `
    <div class="qr-modal">
      <div class="qr-frame"><div class="qr-slot" id="mq"></div></div>
      <p class="qr-cap">${h(p.role)}${p.direction ? " · " + h(p.direction) : ""}</p>
      <pre class="payload">${esc(text)}</pre>
    </div>`, qrButtons(), { width: 480 });
  void drawQr(m.querySelector<HTMLElement>("#mq")!, text, 220);
  m.addEventListener("click", e => {
    const x = (e.target as HTMLElement).closest<HTMLElement>("[data-x]")?.dataset.x;
    if (x) void qrAction(x, text, p.name, [p.role, p.direction].filter(Boolean).join(" · "), p.name);
  });
}
const qrButtons = () => `
  <button type="button" class="btn btn-ghost" data-x="copy">${icon("copy")}${h("Nusxalash")}</button>
  <button type="button" class="btn btn-ghost" data-x="print">${icon("printer")}${h("Chop etish")}</button>
  <button type="button" class="btn btn-primary" data-x="png">${icon("download")}PNG</button>`;

async function qrAction(x: string, text: string, title: string, sub: string, file: string): Promise<void> {
  if (x === "copy") {
    const ok = await copyText(text);
    toast(tr(ok ? "Matn nusxalandi" : "Nusxalab bo‘lmadi"), ok ? "ok" : "error");
    return;
  }
  const w = x === "print" ? window.open("", "_blank") : null;   // bosish paytida ochamiz
  const png = await framedPng(text, D.center, title, sub);
  if (x === "png") {
    downloadUrl(png, `${file.replace(/[^\wЀ-ӿ‘’'-]+/g, "_").slice(0, 60) || "qr"}-QR.png`);
    toast(tr("PNG yuklab olindi"));
  } else if (!printQr(w, png, title, text)) {
    toast(tr("Brauzer yangi oynani blokladi — PNG ni yuklab chop eting"), "error");
  }
}

/* ================= Ro‘yxatdan o‘tish (Telegram orqali) ================= */
interface FormState { type: string; name: string; phone: string; course: string; time: string; age: string; level: string; msg: string }
const val = (id: string) => (document.getElementById(id) as HTMLInputElement | null)?.value ?? "";

function readForm(): FormState | null {
  if (!document.getElementById("regForm")) return null;
  return {
    type: document.querySelector<HTMLInputElement>('input[name="r_type"]:checked')?.value ?? "reg",
    name: val("r_name"), phone: val("r_phone"), course: val("r_course"), time: val("r_time"),
    age: val("r_age"), level: val("r_level"), msg: val("r_msg")
  };
}
function setVal(id: string, v: string): void {
  const el = document.getElementById(id) as HTMLInputElement | HTMLSelectElement | null;
  if (!el) return;
  if (el instanceof HTMLSelectElement) { if ([...el.options].some(o => o.value === v)) el.value = v; }
  else el.value = v;
}
const options = (list: [string, string][]) => list.map(([v, l]) => `<option value="${esc(v)}">${h(l)}</option>`).join("");

function updateLevels(): void {
  const el = $("r_level") as HTMLSelectElement, prev = el.value;
  const list = isEnglish(D, val("r_course")) ? EN_LEVELS : GEN_LEVELS;
  el.innerHTML = options(list.map(x => [x, x]));
  if (list.includes(prev)) el.value = prev;
}

function renderRegister(): void {
  const keep = readForm();
  const c = D.center, tg = tgHref(c.telegram), tel = telHref(c.phone);
  $("register").innerHTML = `
  ${head("Ro‘yxatdan o‘tish", "Kursga yozilish va savol yuborish", "Ariza to‘g‘ridan-to‘g‘ri markaz menejeriga Telegram orqali boradi")}
  <div class="reg-grid">
    <aside class="reg-side" data-rv>
      <h3>${h("Qanday ishlaydi?")}</h3>
      <ol class="steps">
        <li><b>1</b><span>${h("Formani to‘ldiring: ism, telefon va qiziqqan kurs")}</span></li>
        <li><b>2</b><span>${h("Telegram ochiladi — xabar tayyor, faqat «Yuborish»ni bosing")}</span></li>
        <li><b>3</b><span>${h("Menejer siz bilan bog‘lanib, narx va dars vaqtini aytadi")}</span></li>
      </ol>
      <div class="reg-contacts">
        ${tg ? `<a class="rc" href="${tg}" target="_blank" rel="noopener">${icon("send")}<span><small>Telegram</small>${esc(c.telegram)}</span></a>` : ""}
        <div class="rc">${icon("phone")}<span><small>${h("Markaz telefoni")}</small>${tel ? `<a href="${tel}">${esc(c.phone)}</a>` : h(c.phone)}</span></div>
      </div>
    </aside>
    <form class="card reg-form" id="regForm" novalidate data-rv>
      <fieldset class="types"><legend class="field-label">${h("So‘rov turi")}</legend>
        <div class="chips">${REQ_TYPES.map(([k, l], i) => `<label class="chip"><input type="radio" name="r_type" value="${k}"${i === 0 ? " checked" : ""}>${h(l)}</label>`).join("")}</div>
      </fieldset>
      <div class="form-grid">
        <label class="field"><span>${h("Ism va familiya")} *</span><input id="r_name" autocomplete="name" placeholder="${h("Masalan: Aliyev Sardor")}" required></label>
        <label class="field"><span>${h("Telefon raqam")} *</span><input id="r_phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="+998 90 123 45 67" required></label>
        <label class="field"><span>${h("Kurs")}</span><select id="r_course">${options([["", "Kursni tanlang"], ...D.courses.map(x => [x.name, x.name] as [string, string]), ["Maslahat kerak", "Maslahat kerak"]])}</select></label>
        <label class="field"><span>${h("Qulay vaqt")}</span><select id="r_time">${options(TIMES.map(x => [x, x]))}</select></label>
        <label class="field"><span>${h("Yoshi yoki sinfi")}</span><input id="r_age" placeholder="${h("Masalan: 15 yosh / 9-sinf")}"></label>
        <label class="field"><span>${h("Darajasi")}</span><select id="r_level"></select></label>
        <label class="field full"><span>${h("Savol yoki izoh")}</span><textarea id="r_msg" rows="3" placeholder="${h("Masalan: narxi qancha, dars kunlari qachon?")}"></textarea></label>
      </div>
      <button class="btn btn-primary btn-lg btn-block" type="submit">${icon("send")}${h("Telegram orqali yuborish")}</button>
      <p class="form-note">${icon("info")}${h("Ma’lumotlaringiz faqat markaz menejeriga yuboriladi.")}</p>
    </form>
  </div>`;
  if (keep) {
    (["name", "phone", "course", "time", "age", "msg"] as const).forEach(k => setVal("r_" + k, keep[k]));
    const r = document.querySelector<HTMLInputElement>(`input[name="r_type"][value="${keep.type}"]`);
    if (r) r.checked = true;
  }
  updateLevels();
  if (keep) setVal("r_level", keep.level);
}

function goRegister(courseName: string, type: string): void {
  go("register");
  setTimeout(() => {
    if (courseName) { setVal("r_course", courseName); updateLevels(); }
    const r = document.querySelector<HTMLInputElement>(`input[name="r_type"][value="${type}"]`);
    if (r) r.checked = true;
    $("r_name").focus({ preventScroll: true });
  }, reduced() ? 0 : 450);
}

function buildRequest(f: FormState): string {
  const typeLabel = (REQ_TYPES.find(x => x[0] === f.type) ?? REQ_TYPES[0]!)[1];
  const d = new Date(), p = (n: number) => String(n).padStart(2, "0");
  return [
    `${D.center.name} — yangi ariza`,
    `So‘rov turi: ${typeLabel}`,
    `Ism: ${f.name.trim()}`,
    `Telefon: ${f.phone.trim()}`,
    `Kurs: ${f.course || "Tanlanmagan"}`,
    `Qulay vaqt: ${f.time}`,
    f.age.trim() ? `Yoshi / sinfi: ${f.age.trim()}` : "",
    `Darajasi: ${f.level}`,
    f.msg.trim() ? `Savol / izoh: ${f.msg.trim()}` : "",
    `Sana: ${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`
  ].filter(Boolean).join("\n");
}

function submitRegister(e: SubmitEvent): void {
  e.preventDefault();
  const f = readForm()!;
  if (f.name.trim().length < 2) { toast(tr("Ism va familiyangizni kiriting"), "error"); $("r_name").focus(); return; }
  if (f.phone.replace(/\D/g, "").length < 9) { toast(tr("Telefon raqamni to‘liq kiriting"), "error"); $("r_phone").focus(); return; }
  const text = buildRequest(f), c = D.center;
  const direct = tgHref(c.telegram) ? `https://t.me/${handleOf(c.telegram, "t\\.me")}?text=${encodeURIComponent(text)}` : "";
  const share = `https://t.me/share/url?url=${encodeURIComponent(c.site || c.name)}&text=${encodeURIComponent(text)}`;
  const url = direct || share;
  let opened: Window | null = null;
  try { opened = window.open(url, "_blank", "noopener"); } catch { /* bloklangan */ }
  void copyText(text);
  const tel = telHref(c.phone);
  const m = openModal(tr("Arizangiz tayyor"), `
    <p class="muted-p">${h(direct
      ? "Telegram ochildi. Xabar matni menejer chatida yozilgan — faqat «Yuborish» tugmasini bosing. Agar matn chiqmasa, u nusxalangan: chatga joylang."
      : "Telegram ochildi. Xabarni markaz menejeriga yuboring. Matn nusxalangan — kerak bo‘lsa chatga joylang.")}</p>
    <pre class="payload">${esc(text)}</pre>`,
    `<button type="button" class="btn btn-ghost" data-x="copy">${icon("copy")}${h("Nusxalash")}</button>
     ${tel ? `<a class="btn btn-ghost" href="${tel}">${icon("phone")}${h("Qo‘ng‘iroq")}</a>` : ""}
     <a class="btn btn-primary" href="${url}" target="_blank" rel="noopener">${icon("send")}${h(opened ? "Telegramni qayta ochish" : "Telegramni ochish")}</a>`, { width: 520 });
  m.querySelector("[data-x=copy]")!.addEventListener("click", async () => {
    toast(tr((await copyText(text)) ? "Matn nusxalandi" : "Nusxalab bo‘lmadi"));
  });
  ($("regForm") as HTMLFormElement).reset();
  updateLevels();
}

/* ================= Aloqa ================= */
function renderContact(): void {
  const c = D.center, tel = telHref(c.phone), tg = tgHref(c.telegram), ig = igHref(c.instagram), web = webHref(c.site);
  type Item = { ic: string; l: string; v: string; href?: string; ext?: boolean; raw?: boolean };
  const items: Item[] = [
    { ic: "phone", l: "Telefon", v: c.phone, href: tel || undefined, raw: !!tel },
    ...(tg ? [{ ic: "send", l: "Telegram", v: c.telegram, href: tg, ext: true, raw: true }] : []),
    ...(ig ? [{ ic: "instagram", l: "Instagram", v: c.instagram, href: ig, ext: true, raw: true }] : []),
    ...(web ? [{ ic: "globe", l: "Sayt", v: c.site, href: web, ext: true, raw: true }] : []),
    { ic: "pin", l: "Manzil", v: c.address, href: mapHref(c.address) || undefined, ext: true }
  ];
  $("contact").innerHTML = `
  ${head("Aloqa", "Biz bilan bog‘laning", "Savollaringiz bo‘lsa — qo‘ng‘iroq qiling yoki yozing")}
  <div class="contact-grid">${items.map(it => {
    const tag = it.href ? "a" : "div";
    const attrs = it.href ? ` href="${esc(it.href)}"${it.ext ? ' target="_blank" rel="noopener"' : ""}` : "";
    return `<${tag} class="card contact" data-rv${attrs}><span class="c-ic">${icon(it.ic)}</span>
      <span class="ct-text"><small>${h(it.l)}</small><b>${it.raw ? esc(it.v) : h(it.v || "—")}</b></span>${it.href ? icon("arrowRight", "i go") : ""}</${tag}>`;
  }).join("")}</div>
  <footer class="foot" data-rv>
    <img src="${esc(logoSrc(D))}" alt="" class="foot-logo">
    <div class="foot-text"><b>${h(c.name)}</b><span>${h(c.slogan)}</span></div>
    <small>© ${new Date().getFullYear()} ${h(c.name)}. ${h("Barcha huquqlar himoyalangan.")}</small>
  </footer>`;
}

/* ================= Umumiy ================= */
function renderAll(): void {
  renderChrome(); renderHero(); renderAbout(); renderCourses(); renderStaff(); renderRegister(); renderContact();
  reveal(document, instant);
}

function toggleLang(): void {
  const anchor = $(currentSection()), before = anchor.getBoundingClientRect().top;
  const focusedId = (document.activeElement as HTMLElement | null)?.id;
  setLang(getLang() === "lat" ? "cyr" : "lat");
  instant = true; renderAll(); instant = false;
  // sahifa joyidan siljimasin
  window.scrollBy({ top: anchor.getBoundingClientRect().top - before, behavior: "instant" });
  qsa(".lang-btn").forEach(b => b.classList.toggle("flip", getLang() === "cyr"));
  if (focusedId) document.getElementById(focusedId)?.focus({ preventScroll: true });
  else document.querySelector<HTMLElement>(".lang-btn:not([hidden])")?.focus({ preventScroll: true });
}

function logoModal(): void {
  openModal(D.center.name, `<img class="logo-big" src="${esc(logoSrc(D))}" alt="${h(D.center.name)}">`, "", { width: 560 });
}

function bindEvents(): void {
  document.addEventListener("click", e => {
    const t = e.target as HTMLElement;
    if (t.closest("#modalRoot")) return;
    const nav = t.closest<HTMLElement>("[data-nav]");
    if (nav) { e.preventDefault(); go(nav.dataset.nav!); return; }
    const a = t.closest<HTMLElement>("[data-act]");
    if (!a) return;
    const id = a.dataset.id ?? "", v = a.dataset.v ?? "";
    const c = D.center, cText = centerQrText(c);
    switch (a.dataset.act) {
      case "lang": toggleLang(); break;
      case "register": goRegister("", "reg"); break;
      case "logo": logoModal(); break;
      case "res-dot": showResult(Number(v)); startResults(); break;
      case "center-png": void qrAction("png", cText, c.name, c.slogan, c.name); break;
      case "center-print": void qrAction("print", cText, c.name, c.slogan, c.name); break;
      case "center-copy": void qrAction("copy", cText, c.name, c.slogan, c.name); break;
      case "cat":
        ui.cat = v;
        qsa(".chip[data-act=cat]").forEach(ch => { const on = ch.dataset.v === v; ch.classList.toggle("active", on); ch.setAttribute("aria-pressed", String(on)); });
        renderCourseGrid();
        break;
      case "role":
        ui.role = v;
        qsa(".chip[data-act=role]").forEach(ch => { const on = ch.dataset.v === v; ch.classList.toggle("active", on); ch.setAttribute("aria-pressed", String(on)); });
        renderStaffGrid();
        break;
      case "course-reg": { const co = D.courses.find(x => x.id === id); if (co) goRegister(co.name, "reg"); break; }
      case "course-info": courseInfo(id); break;
      case "staff-qr": staffQr(id); break;
    }
  });
  const search = debounce(() => renderStaffGrid(), 160);
  document.addEventListener("input", e => {
    const t = e.target as HTMLInputElement;
    if (t.id === "staffQ") { ui.q = t.value; search(); }
  });
  document.addEventListener("change", e => {
    const t = e.target as HTMLSelectElement;
    if (t.id === "dirSel") { ui.dir = t.value; renderStaffGrid(); }
    if (t.id === "r_course") updateLevels();
  });
  document.addEventListener("submit", e => {
    if ((e.target as HTMLElement).id === "regForm") submitRegister(e as SubmitEvent);
  });
  let raf = 0;
  addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; spy(); }); }, { passive: true });
  addEventListener("scrollend", () => { spyLock = 0; spy(); });
}

async function boot(): Promise<void> {
  initLang(true);
  const preview = new URLSearchParams(location.search).has("preview");
  const draft = preview ? loadDraft() : null;
  D = draft ?? (await loadPublished()).data;

  paintToggle = setupSideToggle($("sideToggle"));
  side = createSideNav($("sideNav"), NAV, go);
  dock = createDock($("dock"), DOCK, go);
  setupInstall([$("installSide"), $("installTop")]);
  bindEvents();
  renderAll();
  qsa(".lang-btn").forEach(b => b.classList.toggle("flip", getLang() === "cyr"));

  if (draft) {
    const bar = $("previewBar");
    bar.hidden = false;
    bar.innerHTML = `${icon("eye")}<span>${h("Oldindan ko‘rish: admin ilovadagi ma’lumotlar ko‘rsatilmoqda. Hammaga ko‘rinishi uchun data.json ni hostingga yuklang.")}</span>`;
  }
  const start = location.hash.slice(1);
  if (NAV.some(n => n.id === start)) requestAnimationFrame(() => $(start).scrollIntoView());
  requestAnimationFrame(spy);
  registerSW();
}

void boot();
