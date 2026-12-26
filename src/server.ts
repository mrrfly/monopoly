import index from "./index.html";

const port = Number(process.env.PORT ?? 3000);
const hostname = process.env.HOST ?? "0.0.0.0";
const enableHmr = process.env.BUN_HMR === "1";

const publicFile = (name: string) =>
  Bun.file(new URL(`../public/${name}`, import.meta.url));

const server = Bun.serve({
  port,
  hostname,
  routes: {
    "/manifest.webmanifest": () =>
      new Response(publicFile("manifest.webmanifest"), {
        headers: {
          "Content-Type": "application/manifest+json; charset=utf-8",
          "Cache-Control": "public, max-age=3600",
        },
      }),
    "/sw.js": () =>
      new Response(publicFile("sw.js"), {
        headers: {
          "Content-Type": "application/javascript; charset=utf-8",
          "Service-Worker-Allowed": "/",
          "Cache-Control": "no-cache",
        },
      }),
    "/icon.svg": () =>
      new Response(publicFile("icon.svg"), {
        headers: {
          "Content-Type": "image/svg+xml",
          "Cache-Control": "public, max-age=86400",
        },
      }),
    "/*": index,
  },
  development: enableHmr
    ? {
        hmr: true,
        console: true,
      }
    : false,
});

console.log(`Monopoli Dunia berjalan di ${server.url}`);
