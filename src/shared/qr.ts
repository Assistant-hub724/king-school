/* QR kodlar: kutubxona loyiha ichida — internet bo‘lmasa ham ishlaydi */
import QRCode from "qrcode";
import type { Center, Staff } from "./types.ts";
import { esc } from "./util.ts";

const NAVY = "#0b1d6b";

export async function drawQr(target: HTMLElement, text: string, size: number): Promise<HTMLCanvasElement | null> {
  const cv = document.createElement("canvas");
  const px = Math.round(size * Math.min(3, Math.max(2, devicePixelRatio || 1)));
  for (const level of ["M", "L"] as const) {
    try {
      await QRCode.toCanvas(cv, text, { width: px, margin: 1, errorCorrectionLevel: level, color: { dark: NAVY, light: "#ffffff" } });
      cv.style.width = cv.style.height = size + "px";
      cv.setAttribute("role", "img");
      target.replaceChildren(cv);
      return cv;
    } catch { /* keyingi daraja */ }
  }
  target.textContent = "QR —";
  return null;
}

export function staffQrText(c: Center, p: Staff): string {
  return [
    `Markaz: ${c.name}`,
    `Ism-familiya: ${p.name}`,
    `Lavozim: ${p.role}`,
    `Yo‘nalish: ${p.direction || ""}`,
    `Tajriba: ${p.experience || ""}`,
    `Natijalar: ${p.results || ""}`,
    `Telefon: ${p.phone || "Kiritilmagan"}`,
    `Telegram: ${p.telegram || "Kiritilmagan"}`,
    `Instagram: ${p.instagram || "Kiritilmagan"}`,
    p.extraContact ? `Boshqa aloqa: ${p.extraContact}` : "",
    c.site ? `Sayt: ${c.site}` : ""
  ].filter(Boolean).join("\n");
}

export function centerQrText(c: Center): string {
  return [
    `${c.name} — ${c.slogan}`,
    `Tashkil topgan: ${c.founded}`,
    `Manzil: ${c.address}`,
    `Telefon: ${c.phone}`,
    `Direktor: ${c.director}`,
    `Menejer: ${c.manager}`,
    `Admin: ${c.admin}`,
    c.telegram ? `Telegram: ${c.telegram}` : "",
    c.instagram ? `Instagram: ${c.instagram}` : "",
    c.site ? `Sayt: ${c.site}` : ""
  ].filter(Boolean).join("\n");
}

/** Chop etish va yuklab olish uchun ramkali PNG (markaz nomi, QR, egasi) */
export async function framedPng(text: string, center: Center, title: string, sub: string): Promise<string> {
  const qr = document.createElement("canvas");
  await QRCode.toCanvas(qr, text, { width: 460, margin: 1, errorCorrectionLevel: "M", color: { dark: NAVY, light: "#ffffff" } })
    .catch(() => QRCode.toCanvas(qr, text, { width: 460, margin: 1, errorCorrectionLevel: "L", color: { dark: NAVY, light: "#ffffff" } }));
  const W = 640, H = 820, cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const x = cv.getContext("2d")!;
  const font = (w: number, s: number) => `${w} ${s}px "Inter Variable", Inter, "Segoe UI", sans-serif`;
  x.fillStyle = "#ffffff"; x.fillRect(0, 0, W, H);
  x.fillStyle = NAVY; x.fillRect(0, 0, W, 110);
  x.fillStyle = "#ffffff"; x.textAlign = "center";
  x.font = font(800, 38); x.fillText(center.name.slice(0, 26), W / 2, 56);
  x.font = font(600, 16); x.fillText(center.slogan.slice(0, 50), W / 2, 86);
  x.imageSmoothingEnabled = false;
  x.drawImage(qr, 90, 140, 460, 460);
  x.fillStyle = "#0b1437"; x.font = font(800, 30); x.fillText(title.slice(0, 34), W / 2, 660);
  x.fillStyle = "#4b5675"; x.font = font(600, 20); x.fillText(sub.slice(0, 48), W / 2, 698);
  x.fillStyle = "#8a93ad"; x.font = font(500, 17); x.fillText("Telefon kamerasi bilan skanerlang", W / 2, 752);
  x.fillStyle = NAVY; x.fillRect(0, H - 12, W, 12);
  return cv.toDataURL("image/png");
}

/** Oyna bosish paytida (sinxron) ochilishi kerak, aks holda brauzer bloklaydi — shuning uchun w tashqaridan beriladi */
export function printQr(w: Window | null, png: string, title: string, text: string): boolean {
  if (!w) return false;
  w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(title)}</title></head>
<body style="font-family:Segoe UI,sans-serif;text-align:center;padding:30px;color:#0b1437">
<img src="${png}" style="width:360px"><pre style="text-align:left;display:inline-block;font-size:14px;font-family:inherit">${esc(text)}</pre>
<script>onload=()=>print()<\/script></body></html>`);
  w.document.close();
  return true;
}
