/* Lotin ↔ kirill: barcha matnlar lotinda yoziladi, kirill rejimida avtomatik o‘giriladi */
import { esc, store } from "./util.ts";

export type Lang = "lat" | "cyr";
const LANG_KEY = "ks_lang";
let lang: Lang = "lat";

export function initLang(readStored: boolean): Lang {
  lang = readStored && store.get(LANG_KEY) === "cyr" ? "cyr" : "lat";
  document.documentElement.lang = lang === "cyr" ? "uz-Cyrl" : "uz";
  return lang;
}
export const getLang = (): Lang => lang;
export function setLang(l: Lang): void {
  lang = l;
  store.set(LANG_KEY, l);
  document.documentElement.lang = l === "cyr" ? "uz-Cyrl" : "uz";
}

const LAT_TO_CYR: Record<string, string> = {
  "yo‘": "йў", "yo'": "йў", "yoʻ": "йў", "Yo‘": "Йў", "Yo'": "Йў", "Yoʻ": "Йў", "YO‘": "ЙЎ", "YO'": "ЙЎ",
  "o‘": "ў", "o'": "ў", "oʻ": "ў", "g‘": "ғ", "g'": "ғ", "gʻ": "ғ", "sh": "ш", "ch": "ч", "yo": "ё", "yu": "ю", "ya": "я", "ye": "е",
  "O‘": "Ў", "O'": "Ў", "Oʻ": "Ў", "G‘": "Ғ", "G'": "Ғ", "Gʻ": "Ғ", "Sh": "Ш", "Ch": "Ч", "Yo": "Ё", "Yu": "Ю", "Ya": "Я", "Ye": "Е",
  "SH": "Ш", "CH": "Ч", "YO": "Ё", "YU": "Ю", "YA": "Я", "YE": "Е",
  a: "а", b: "б", d: "д", e: "е", f: "ф", g: "г", h: "ҳ", i: "и", j: "ж", k: "к", l: "л", m: "м", n: "н", o: "о",
  p: "п", q: "қ", r: "р", s: "с", t: "т", u: "у", v: "в", x: "х", y: "й", z: "з", "’": "ъ", "'": "ъ", "ʼ": "ъ",
  A: "А", B: "Б", D: "Д", E: "Е", F: "Ф", G: "Г", H: "Ҳ", I: "И", J: "Ж", K: "К", L: "Л", M: "М", N: "Н", O: "О",
  P: "П", Q: "Қ", R: "Р", S: "С", T: "Т", U: "У", V: "В", X: "Х", Y: "Й", Z: "З"
};
const CYR_RE = new RegExp(
  Object.keys(LAT_TO_CYR).sort((a, b) => b.length - a.length)
    .map(k => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"), "g");

/** Brend nomlari, havolalar va xalqaro atamalar lotinda qoladi (split’ning toq bo‘laklari) */
const KEEP_LATIN = /(\bKING\s+S(?:CHOOL|chool)\b|\bKINGSCHOOL\b|\bAcademy\b|\bIELTS\b|\bCEFR\b|\bQR\b|\bPNG\b|\bJSON\b|\bIT\b|\bKS\b|\bUpper-Intermediate\b|\bPre-Intermediate\b|\bIntermediate\b|\bElementary\b|\bBeginner\b|\b[ABC][12]\b|Listening|Reading|Writing|Speaking|Telegram|Instagram|YouTube|https?:\/\/\S+|@\S+|t\.me\/\S+|\S+\.(?:com|uz|me|org|json)\S*)/;

export function tr(text: unknown): string {
  const s = String(text ?? "");
  if (lang !== "cyr" || !s) return s;
  return s.split(KEEP_LATIN).map((part, i) => i % 2 === 1 ? part : part
    .replace(/(^|[\s(«"\-–])e/g, "$1э").replace(/(^|[\s(«"\-–])E/g, "$1Э")
    .replace(CYR_RE, m => LAT_TO_CYR[m] ?? m)).join("");
}

/** O‘girilgan va HTML uchun xavfsiz matn */
export const h = (s: unknown): string => esc(tr(s));
