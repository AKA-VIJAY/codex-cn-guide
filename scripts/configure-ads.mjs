import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const options = {};
for (let i = 0; i < args.length; i += 2) {
  if (!["--client", "--mode", "--top-slot", "--article-slot"].includes(args[i]) || !args[i + 1]) {
    throw new Error("Usage: node scripts/configure-ads.mjs --client ca-pub-<16 digits> --mode review|live [--top-slot <10 digits>] [--article-slot <10 digits>]");
  }
  options[args[i].slice(2)] = args[i + 1];
}
if (!/^ca-pub-\d{16}$/.test(options.client || "")) throw new Error("A real AdSense publisher ID is required.");
if (!["review", "live"].includes(options.mode)) throw new Error("Choose review (no requests) or live (production requests with Google consent messages).");
for (const key of ["top-slot", "article-slot"]) {
  if (options[key] && !/^\d{10}$/.test(options[key])) throw new Error(`Invalid ${key}`);
}
const context = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, "config.js"), "utf8"), context);
const config = context.window.SITE_CONFIG;
if (config.adsenseClient !== options.client) config.adSlots = { top: "", article: "" };
config.adsenseClient = options.client;
config.adsEnabled = options.mode === "live";
config.adSlots.top = options["top-slot"] || config.adSlots.top;
config.adSlots.article = options["article-slot"] || config.adSlots.article;
if (config.adsEnabled && !Object.values(config.adSlots).some(slot => /^\d{10}$/.test(slot))) {
  throw new Error("Configure a manual slot for the current publisher before enabling live ads.");
}
fs.writeFileSync(path.join(root, "config.js"), `// Production requests are ${config.adsEnabled ? "enabled" : "disabled"}. AdSense controls approval and actual delivery.\nwindow.SITE_CONFIG = ${JSON.stringify(config, null, 2)};\n`);
function htmlFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    if (entry.name.startsWith(".")) return [];
    const name = path.join(dir, entry.name);
    return entry.isDirectory() ? htmlFiles(name) : name.endsWith(".html") ? [name] : [];
  });
}
for (const file of htmlFiles(root)) {
  let html = fs.readFileSync(file, "utf8");
  if (!html.includes("</head>") || /<meta name="robots" content="noindex/.test(html)) continue;
  html = html.replace(/[ \t]*<meta name="google-adsense-account"[^>]*>[ \t]*(?:\r?\n)?/g, "");
  html = html.replace("</head>", `  <meta name="google-adsense-account" content="${options.client}">\n</head>`);
  fs.writeFileSync(file, html);
}
fs.writeFileSync(path.join(root, "ads.txt"), `google.com, ${options.client.slice(3)}, DIRECT, f08c47fec0942fa0\n`);
console.log(`Configured ${options.mode}. Publish and verify the actual HTML before requesting review.`);
console.log("IMPORTANT: this repository is hosted under /codex-cn-guide/. Its ads.txt must ALSO be served at https://aka-vijay.github.io/ads.txt (host root). A file only at /codex-cn-guide/ads.txt is insufficient.");
