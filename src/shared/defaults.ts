import type { Center, Course, SiteData, Staff } from "./types.ts";

/** Standart ma’lumotlar: data.json topilmasa yoki «asl holat» tanlansa ishlatiladi */
export const EN_CAT = "Ingliz tili";

export const DEFAULT_CENTER: Center = {
  name: "KING SCHOOL",
  slogan: "KINGSCHOOL LIDER LARTANLOVI",
  badge: "2024-yil 1-noyabrdan faoliyatda",
  founded: "2024-yil 1-noyabr",
  director: "Mansurbek Mamirov",
  manager: "Nurullo O‘ktamov",
  admin: "Mohina Alijonova",
  phone: "Asoschi qo‘shadi",
  address: "Shahrixon tumani markazi, Imkon kredit do‘koni oldida",
  telegram: "",
  instagram: "",
  site: "",
  graduates: "1000+",
  certified: "",
  desc: "Zamonaviy bilim, xorijiy va aniq fanlar hamda IT yo‘nalishlarida yetuk kadrlarni tayyorlaydigan o‘quv markazi. Tashkil topgan kundan buyon minglab o‘quvchilar muvaffaqiyatli bitiruvchilarga aylandi."
};

export const DEFAULT_COURSES: Course[] = [
  { id: "c-en", cat: "Xorijiy til", name: "Ingliz tili" },
  { id: "c-en-beg", cat: EN_CAT, name: "Beginner", level: "0 dan boshlovchilar", desc: "Ingliz tilini noldan boshlovchilar uchun: alifbo, talaffuz, eng kerakli so‘zlar va oddiy gaplar." },
  { id: "c-en-ele", cat: EN_CAT, name: "Elementary", level: "Beginner tugatganlar", desc: "Asosiy grammatika, kundalik mavzularda oddiy suhbat va o‘qish." },
  { id: "c-en-pre", cat: EN_CAT, name: "Pre-Intermediate", level: "Elementary tugatganlar", desc: "Grammatikani mustahkamlash, so‘z boyligini oshirish, erkin gapirishga tayyorgarlik." },
  { id: "c-en-int", cat: EN_CAT, name: "Intermediate", level: "Pre-Intermediate tugatganlar", desc: "Murakkab grammatika, erkin suhbat, IELTS va CEFR ga tayyorgarlik poydevori." },
  { id: "c-en-ielts", cat: EN_CAT, name: "IELTS", level: "Intermediate va undan yuqori", desc: "Listening, Reading, Writing, Speaking bo‘limlari bo‘yicha xalqaro IELTS imtihoniga tayyorlov, mock testlar." },
  { id: "c-en-cefr", cat: EN_CAT, name: "CEFR", level: "Pre-Intermediate va undan yuqori", desc: "Milliy sertifikat (CEFR B1, B2, C1) imtihoniga tayyorlov va namunaviy testlar." },
  { id: "c-ru", cat: "Xorijiy til", name: "Rus tili" },
  { id: "c-ar", cat: "Xorijiy til", name: "Arab tili" },
  { id: "c-ko", cat: "Xorijiy til", name: "Koreys tili" },
  { id: "c-de", cat: "Xorijiy til", name: "Nemis tili" },
  { id: "c-ona", cat: "Gumanitar fan", name: "Ona tili va adabiyot" },
  { id: "c-tarix", cat: "Ijtimoiy fan", name: "Tarix" },
  { id: "c-kimyo", cat: "Tabiiy fan", name: "Kimyo" },
  { id: "c-bio", cat: "Tabiiy fan", name: "Biologiya" },
  { id: "c-komp", cat: "Raqamli savodxonlik", name: "Kompyuter savodxonligi" },
  { id: "c-it", cat: "Texnologiya", name: "IT dasturlash" }
];

const lead = (id: string, name: string, role: string, direction: string, phone = ""): Staff => ({
  id, name, role, direction, experience: "Tajriba kiritiladi", results: "Natijalar kiritiladi", phone, telegram: "", instagram: "", extraContact: ""
});
const T = (id: string, name: string, phone: string): Staff => lead(id, name, "Ustoz", "Ingliz tili", phone);

export const DEFAULT_STAFF: Staff[] = [
  lead("dir-1", "Mansurbek Mamirov", "Direktor", "Rahbariyat"),
  lead("mgr-1", "Nurullo O‘ktamov", "Menejer", "Boshqaruv", "+(998) 88-180-10-40"),
  lead("adm-1", "Mohina Alijonova", "Admin", "Ma’muriyat"),
  T("t-1", "Abdushukurov Ahadjon", "+(998) 90-380-82-72"),
  T("t-2", "Adxamova Mohinur", "+(998) 93-110-07-88"),
  T("t-3", "Axmadaliyev Abdujalil", "+(998) 94-091-12-13"),
  T("t-4", "Bekmirzayev Abdulhamid", "+(998) 97-861-66-44"),
  T("t-5", "Botiraliyev Hojimurod", "+(998) 93-151-90-71"),
  T("t-6", "Dadaxonova Gulzoda", "+(998) 91-066-02-26"),
  T("t-7", "Ergashev Ravshan", "+(998) 94-005-18-86"),
  T("t-8", "Ergashev Umidjon", "+(998) 90-760-05-73"),
  T("t-9", "Ergasheva Madina", "+(998) 88-588-05-06"),
  T("t-10", "Habibullayev Abdulhamit", "+(998) 97-988-64-44"),
  T("t-11", "Homidov Mustafo", "+(998) 95-944-89-49"),
  T("t-12", "Kamoldinova Mubina", "+(998) 90-757-01-12"),
  T("t-13", "Karimov Shaxriyor Asliddin o'g'li", "+(998) 95-191-33-10"),
  T("t-14", "Madaminov Shoxid", "+(998) 99-882-10-27"),
  T("t-15", "Mahammatjanov Abdulaziz", "+(998) 93-152-01-13"),
  T("t-16", "Malikov Sherzodbek", "+(998) 99-939-12-29"),
  T("t-17", "Mamatyoqubova Irodaxon", "+(998) 99-326-94-07"),
  T("t-18", "Maripova Rayhona", "+(998) 88-062-40-09"),
  T("t-19", "Mavlanov Hayotbek", "+(998) 88-998-12-52"),
  T("t-20", "Muhtorov Behruzbek", "+(998) 93-052-10-41"),
  T("t-21", "Nematov Abduqodir", "+(998) 93-090-49-00"),
  T("t-22", "Nishonova Faridaxon", "+(998) 93-789-15-31"),
  T("t-23", "Nomonjonov Kamoldin", "+(998) 90-210-18-89"),
  T("t-24", "Nomonov Nasibillo", "+(998) 88-884-10-79"),
  T("t-25", "O'ktamov Nurulloh", "+(998) 88-180-10-40"),
  T("t-26", "Qobulov Mashxurbek", "+(998) 50-706-35-11"),
  T("t-27", "Qodirov Abrorbek", "+(998) 94-206-04-21"),
  T("t-28", "Rashidov Islombek", "+(998) 91-878-03-02"),
  T("t-29", "Sharofiddinov Davlatbek", "+(998) 94-103-24-30"),
  T("t-30", "Sheraliyev Ziyodullo", "+(998) 90-547-20-29"),
  T("t-31", "Soliyeva Durdona", "+(998) 95-116-18-86"),
  T("t-32", "Vahobov Boburbek", "+(998) 33-731-17-21"),
  T("t-33", "Xakimov Zuhriddin", "+(998) 77-233-22-88"),
  T("t-34", "Yunusova Umida", "+(998) 91-475-09-92")
];

export const DATA_VERSION = 5;

export function defaultData(): SiteData {
  return JSON.parse(JSON.stringify({
    app: "king-school",
    version: DATA_VERSION,
    updatedAt: "2026-12-17T00:00:00.000Z",
    center: DEFAULT_CENTER,
    courses: DEFAULT_COURSES,
    staff: DEFAULT_STAFF,
    results: [],
    logo: ""
  })) as SiteData;
}
