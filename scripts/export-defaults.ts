// public/data.json ni standart ma’lumotlardan qayta yaratadi: npm run data:defaults
import { writeFileSync } from "node:fs";
import { defaultData } from "../src/shared/defaults.ts";

const out = new URL("../public/data.json", import.meta.url);
writeFileSync(out, JSON.stringify(defaultData(), null, 2) + "\n", "utf8");
console.log("public/data.json yozildi");
