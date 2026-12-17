// Yig‘ish: TypeScript → dist/ (esbuild-wasm — Windows siyosatlari bloklamaydi)
//   node scripts/build.mjs          — bir marta yig‘ish
//   node scripts/build.mjs --watch  — o‘zgarishlarni kuzatib qayta yig‘ish
import * as esbuild from "esbuild-wasm";
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const dist = path.join(root, "dist");
const watch = process.argv.includes("--watch");

const PAGES = [
  { html: "index.html", entry: "src/site/main.ts", name: "site" },
  { html: "admin.html", entry: "src/admin/main.ts", name: "admin" }
];

const rel = p => path.relative(root, p).split(path.sep).join("/");

async function writePages(meta) {
  for (const page of PAGES) {
    const out = Object.entries(meta.outputs).find(([, o]) => o.entryPoint === page.entry);
    if (!out) throw new Error("Chiqish topilmadi: " + page.entry);
    const [jsFile, info] = out;
    const js = rel(path.join(root, jsFile)).replace(/^dist\//, "");
    const css = info.cssBundle ? rel(path.join(root, info.cssBundle)).replace(/^dist\//, "") : "";
    let html = await readFile(path.join(root, page.html), "utf8");
    const tag = `<script type="module" src="/${page.entry}"></script>`;
    if (!html.includes(tag)) throw new Error(`${page.html}: ${tag} topilmadi`);
    html = html.replace(tag, `${css ? `<link rel="stylesheet" href="${css}">\n  ` : ""}<script type="module" src="${js}"></script>`);
    await writeFile(path.join(dist, page.html), html, "utf8");
  }
}

const options = {
  absWorkingDir: root,
  entryPoints: Object.fromEntries(PAGES.map(p => [p.name, p.entry])),
  bundle: true,
  splitting: true,
  format: "esm",
  platform: "browser",
  target: ["es2020", "chrome90", "safari15", "firefox90"],
  outdir: "dist/assets",
  entryNames: "[name]-[hash]",
  chunkNames: "chunk-[hash]",
  assetNames: "[name]-[hash]",
  loader: { ".woff2": "file", ".woff": "file", ".png": "file", ".svg": "file" },
  minify: !watch,
  sourcemap: watch ? "linked" : false,
  metafile: true,
  legalComments: "none",
  define: { __PROD__: watch ? "false" : "true" },
  logLevel: "warning",
  plugins: [{
    name: "pages",
    setup(build) {
      build.onEnd(async result => {
        if (result.errors.length || !result.metafile) return;
        await writePages(result.metafile);
        const size = Object.values(result.metafile.outputs).reduce((s, o) => s + o.bytes, 0);
        console.log(`✓ yig‘ildi: ${Object.keys(result.metafile.outputs).length} fayl, ${(size / 1024).toFixed(0)} KB — ${new Date().toLocaleTimeString()}`);
      });
    }
  }]
};

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
await cp(path.join(root, "public"), dist, { recursive: true });

if (watch) {
  const ctx = await esbuild.context(options);
  await ctx.watch();
  console.log("Kuzatilmoqda… (to‘xtatish: Ctrl+C)");
} else {
  await esbuild.build(options);
  await esbuild.stop?.();
}
