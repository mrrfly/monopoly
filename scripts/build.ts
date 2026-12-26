import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import tailwind from "bun-plugin-tailwind";

const outdir = "./dist";
rmSync(outdir, { recursive: true, force: true });
mkdirSync(outdir, { recursive: true });

const result = await Bun.build({
  entrypoints: ["./src/main.tsx"],
  outdir,
  target: "browser",
  minify: true,
  naming: {
    entry: "assets/[name]-[hash].[ext]",
    chunk: "assets/[name]-[hash].[ext]",
    asset: "assets/[name]-[hash].[ext]",
  },
  plugins: [tailwind],
});

if (!result.success) {
  for (const log of result.logs) {
    console.error(log);
  }
  process.exit(1);
}

const jsOutput = result.outputs.find((o) => o.kind === "entry-point" && o.path.endsWith(".js"));
const cssOutput = result.outputs.find((o) => o.path.endsWith(".css"));

if (!jsOutput) {
  console.error("Build error: JS entry output not found.");
  process.exit(1);
}

const toRel = (absPath: string) => {
  const idx = absPath.lastIndexOf("/dist/");
  return idx >= 0 ? `./${absPath.slice(idx + 6)}` : `./${absPath.split("/").pop()}`;
};

const jsHref = toRel(jsOutput.path);
const cssHref = cssOutput ? toRel(cssOutput.path) : null;

const html = `<!doctype html>
<html lang="id">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <title>Monopoli Dunia</title>
    <meta name="description" content="Permainan papan Monopoli aturan standar resmi dengan 3 peta dunia, dadu 3D, efek visual, musik latar, dan AI Bot." />
    <meta name="theme-color" content="#0e1512" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <meta name="apple-mobile-web-app-title" content="Monopoli" />
    <link rel="manifest" href="./manifest.webmanifest" />
    <link rel="icon" type="image/svg+xml" href="./icon.svg" />
    <link rel="apple-touch-icon" href="./icon.svg" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700;9..144,800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
    ${cssHref ? `<link rel="stylesheet" href="${cssHref}" />` : ""}
  </head>
  <body class="bg-[#0e1512] text-[#f3efe6] antialiased selection:bg-emerald-500/30">
    <div id="root"></div>
    <script type="module" src="${jsHref}"></script>
  </body>
</html>
`;

writeFileSync(`${outdir}/index.html`, html, "utf-8");
cpSync("./public", outdir, { recursive: true });

console.log(`Built dist/index.html (${jsHref}${cssHref ? `, ${cssHref}` : ""})`);
