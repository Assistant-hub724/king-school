/* Ma’lumotlarni yuklash, tekshirish va saqlash */
import { DATA_VERSION, EN_CAT, defaultData } from "./defaults.ts";
import type { Center, Course, Result, SiteData, Staff } from "./types.ts";
import { store, uid } from "./util.ts";

export const DRAFT_KEY = "ks_admin_draft";
export const LOGO_FALLBACK = "logo.png";

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => !!v && typeof v === "object" && !Array.isArray(v);
const str = (v: unknown, max = 3000): string =>
  typeof v === "string" ? v.trim().slice(0, max) : typeof v === "number" && isFinite(v) ? String(v) : "";

function normCourse(raw: unknown): Course | null {
  if (!isObj(raw)) return null;
  const name = str(raw.name, 120);
  if (!name) return null;
  const c: Course = { id: str(raw.id, 60) || uid("c"), cat: str(raw.cat, 80) || "Boshqa", name };
  for (const k of ["desc", "price", "duration", "schedule", "time", "level", "format"] as const) {
    const v = str(raw[k], k === "desc" ? 1200 : 200);
    if (v) c[k] = v;
  }
  return c;
}

function normStaff(raw: unknown): Staff | null {
  if (!isObj(raw)) return null;
  const name = str(raw.name, 120);
  if (!name) return null;
  return {
    id: str(raw.id, 60) || uid("s"),
    name,
    role: str(raw.role, 40) || "Ustoz",
    direction: str(raw.direction, 120),
    experience: str(raw.experience, 400),
    results: str(raw.results, 600),
    phone: str(raw.phone, 60),
    telegram: str(raw.telegram, 120),
    instagram: str(raw.instagram, 120),
    extraContact: str(raw.extraContact, 200)
  };
}

function normResult(raw: unknown): Result | null {
  if (!isObj(raw)) return null;
  const student = str(raw.student, 120), score = str(raw.score, 40);
  if (!student || !score) return null;
  const r: Result = { id: str(raw.id, 60) || uid("r"), student, exam: str(raw.exam, 60) || "IELTS", score };
  const teacher = str(raw.teacher, 120), year = str(raw.year, 20);
  if (teacher) r.teacher = teacher;
  if (year) r.year = year;
  return r;
}

function uniqueIds<T extends { id: string }>(list: T[], prefix: string): T[] {
  const seen = new Set<string>();
  return list.map(x => {
    if (seen.has(x.id)) x = { ...x, id: uid(prefix) };
    seen.add(x.id);
    return x;
  });
}

const okLogo = (v: unknown): string => {
  const s = typeof v === "string" ? v.trim() : "";
  if (/^data:image\/(png|jpe?g|webp|gif|svg\+xml);base64,/i.test(s) && s.length < 3_000_000) return s;
  if (/^[\w./-]+\.(png|jpe?g|webp|svg)$/i.test(s) && !s.includes("..")) return s;
  return "";
};

/** Har qanday JSON’ni (data.json, eski zaxira nusxa) xavfsiz SiteData ko‘rinishiga keltiradi */
export function normalizeData(raw: unknown): SiteData | null {
  if (!isObj(raw)) return null;
  const hasAny = isObj(raw.center) || Array.isArray(raw.courses) || Array.isArray(raw.staff);
  if (!hasAny) return null;
  const def = defaultData();

  const center: Center = { ...def.center };
  if (isObj(raw.center)) {
    for (const k of Object.keys(center) as (keyof Center)[]) {
      if (k in raw.center) center[k] = str(raw.center[k], k === "desc" ? 1500 : 300);
    }
  }
  const courses = Array.isArray(raw.courses)
    ? uniqueIds(raw.courses.map(normCourse).filter((c): c is Course => !!c), "c") : def.courses;
  const staff = Array.isArray(raw.staff)
    ? uniqueIds(raw.staff.map(normStaff).filter((s): s is Staff => !!s), "s") : def.staff;
  const results = Array.isArray(raw.results)
    ? uniqueIds(raw.results.map(normResult).filter((r): r is Result => !!r), "r").slice(0, 50) : def.results;

  return {
    app: "king-school",
    version: DATA_VERSION,
    updatedAt: str(raw.updatedAt, 40) || new Date().toISOString(),
    center, courses, staff, results,
    logo: okLogo(raw.logo)
  };
}

/** Saytdagi data.json — topilmasa standart ma’lumotlar */
export async function loadPublished(): Promise<{ data: SiteData; source: "file" | "default" }> {
  try {
    const res = await fetch("./data.json", { cache: "no-cache" });
    if (res.ok) {
      const d = normalizeData(await res.json());
      if (d) return { data: d, source: "file" };
    }
  } catch { /* file:// yoki internet yo‘q */ }
  return { data: defaultData(), source: "default" };
}

export function loadDraft(): SiteData | null {
  const raw = store.get(DRAFT_KEY);
  if (!raw) return null;
  try { return normalizeData(JSON.parse(raw)); } catch { return null; }
}
export const saveDraft = (d: SiteData): boolean => store.set(DRAFT_KEY, JSON.stringify(d));

/** Eski sayt versiyasi brauzerda saqlagan ma’lumotlar (ks3_*) */
export function loadLegacy(): SiteData | null {
  const parse = (k: string): unknown => { try { return JSON.parse(store.get(k) ?? "null"); } catch { return null; } };
  const center = parse("ks3_center"), courses = parse("ks3_courses"), staff = parse("ks3_staff");
  if (!center && !courses && !staff) return null;
  return normalizeData({ center: center ?? undefined, courses: courses ?? undefined, staff: staff ?? undefined, logo: store.get("ks3_logo") ?? "" });
}

export const toJson = (d: SiteData): string => JSON.stringify(d, null, 2) + "\n";

/** Mazmun imzosi (updatedAt hisobga olinmaydi) — eksport qilinmagan o‘zgarishlarni aniqlash uchun */
export function signature(d: SiteData): string {
  const s = JSON.stringify({ ...d, updatedAt: "" });
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36) + ":" + s.length;
}

export const logoSrc = (d: SiteData): string => d.logo || LOGO_FALLBACK;

export const isEnglish = (d: SiteData, name: string): boolean =>
  name === "Ingliz tili" || d.courses.some(c => c.name === name && c.cat === EN_CAT);

export const courseTeachers = (d: SiteData, c: Course): Staff[] =>
  d.staff.filter(s => s.direction === c.name || (c.cat === EN_CAT && s.direction === "Ingliz tili"));

export const isLead = (role: string): boolean => role !== "Ustoz";
