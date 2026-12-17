/** Xodim lavozimlari (filtrlar shu tartibda chiqadi) */
export const ROLES = ["Direktor", "Menejer", "Admin", "Kassir", "Ustoz"] as const;
export type Role = (typeof ROLES)[number];

export interface Center {
  name: string;
  slogan: string;
  badge: string;
  founded: string;
  director: string;
  manager: string;
  admin: string;
  phone: string;
  address: string;
  /** Arizalar shu Telegram foydalanuvchiga yuboriladi */
  telegram: string;
  instagram: string;
  site: string;
  graduates: string;
  desc: string;
}

export interface Course {
  id: string;
  cat: string;
  name: string;
  desc?: string;
  price?: string;
  duration?: string;
  schedule?: string;
  time?: string;
  level?: string;
  format?: string;
}

export interface Staff {
  id: string;
  name: string;
  role: Role | string;
  direction: string;
  experience: string;
  results: string;
  phone: string;
  telegram: string;
  instagram: string;
  extraContact: string;
}

/** data.json fayl tuzilishi — sayt va admin ilova shu formatda ishlaydi */
export interface SiteData {
  app: "king-school";
  version: number;
  updatedAt: string;
  center: Center;
  courses: Course[];
  staff: Staff[];
  /** Bo‘sh bo‘lsa — standart logo.png; aks holda data: URL */
  logo: string;
}

export type CourseField = "price" | "duration" | "schedule" | "time" | "level" | "format" | "desc";
