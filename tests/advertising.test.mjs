import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

const source = fs.readFileSync(new URL("../ads.js", import.meta.url), "utf8");
function run({ enabled = true, client = "ca-pub-1234567890123456", host = "aka-vijay.github.io", protocol = "https:", slot = "1234567890", twice = false, placement = "article" } = {}) {
  const head = [], observers = [], events = {};
  const container = { dataset: { adPlacement: placement }, hidden: true, children: [], appendChild(el) { this.children.push(el); } };
  const window = { SITE_CONFIG: { adsenseClient: client, adsEnabled: enabled, adSlots: { article: slot, top: "0987654321" } } };
  const document = {
    querySelectorAll: () => placement ? [container] : [],
    getElementById: id => head.find(el => el.id === id),
    createElement: tag => ({ tag, style: {}, dataset: {}, addEventListener(name, callback) { events[name] = callback; } }),
    head: { appendChild(el) { head.push(el); } }
  };
  const context = vm.createContext({ window, document, location: { hostname: host, protocol }, console,
    MutationObserver: class { constructor(callback) { observers.push(callback); } observe() {} } });
  vm.runInContext(source, context);
  if (twice) vm.runInContext(source, context);
  return { head, container, window, observers, events };
}
test("review mode and missing/invalid IDs generate no advertising requests", () => {
  for (const config of [{ enabled: false }, { client: "" }, { client: "ca-pub-example" }]) {
    const result = run(config);
    assert.equal(result.head.length, 0);
    assert.equal(result.container.hidden, true);
  }
});
test("local and insecure previews never request real ads", () => {
  for (const config of [{ host: "localhost" }, { host: "127.0.0.1" }, { host: "[::1]" }, { protocol: "http:" }, { protocol: "file:" }]) {
    assert.equal(run(config).head.length, 0);
  }
});
test("article page loads one script and enqueues one responsive unit, even if initialized twice", () => {
  const result = run({ twice: true });
  assert.equal(result.head.length, 1);
  assert.equal(result.container.children.length, 1);
  assert.equal(result.window.adsbygoogle.length, 1);
  assert.equal(result.container.hidden, false);
  assert.equal(result.container.children[0].dataset.adClient, "ca-pub-1234567890123456");
});
test("forks, pages without a placement and invalid slots send no requests", () => {
  for (const options of [{ host: "fork.github.io" }, { placement: "" }, { slot: "" }, { slot: "123" }]) {
    const result = run(options);
    assert.equal(result.container.hidden, true);
    assert.equal(result.head.length, 0);
  }
});
test("homepage uses its own responsive unit", () => {
  const result = run({ placement: "top" });
  assert.equal(result.container.children[0].dataset.adSlot, "0987654321");
  assert.equal(result.container.children[0].dataset.adFormat, "auto");
  assert.equal(result.container.children[0].dataset.fullWidthResponsive, "true");
  assert.equal(result.head[0].crossOrigin, "anonymous");
});
test("unfilled units and script failures hide placements", () => {
  const unfilled = run();
  unfilled.container.children[0].dataset.adStatus = "unfilled";
  unfilled.observers[0]();
  assert.equal(unfilled.container.hidden, true);
  const blocked = run();
  blocked.events.error();
  assert.equal(blocked.container.hidden, true);
});

test("AGENTS generator preserves actual multiline input and strips duplicate bullets", () => {
  const html = fs.readFileSync(new URL("../tools/agents-md-generator.html", import.meta.url), "utf8");
  const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)][0][1];
  const elements = new Map();
  for (const id of ["agentsForm", "agentsResult", "copyAgents", "projectName", "projectStructure", "projectCommands", "codingRules", "safetyRules"]) {
    elements.set(id, { value: "", textContent: "", addEventListener() {} });
  }
  elements.get("projectStructure").value = "- src/: 代码\r\n- tests/: 测试";
  vm.runInNewContext(inline, { document: { getElementById: id => elements.get(id) } });
  const output = elements.get("agentsResult").textContent;
  assert.ok(output.includes("- src/: 代码\n- tests/: 测试"));
  assert.ok(output.includes("- Install: npm install\n- Test: npm test"));
  assert.ok(!output.includes("\\n"));
});

test("publisher setup writes verifiable static metadata and keeps review mode disabled", () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "codex-ads-"));
  try {
    fs.mkdirSync(path.join(temp, "scripts"));
    fs.copyFileSync(new URL("../scripts/configure-ads.mjs", import.meta.url), path.join(temp, "scripts/configure-ads.mjs"));
    fs.copyFileSync(new URL("../config.js", import.meta.url), path.join(temp, "config.js"));
    fs.writeFileSync(path.join(temp, "index.html"), "<html><head><title>Test</title></head><body></body></html>");
    const args = [path.join(temp, "scripts/configure-ads.mjs"), "--client", "ca-pub-1234567890123456", "--mode", "review"];
    for (let i = 0; i < 2; i++) assert.equal(spawnSync(process.execPath, args).status, 0);
    const html = fs.readFileSync(path.join(temp, "index.html"), "utf8");
    assert.equal((html.match(/google-adsense-account/g) || []).length, 1);
    assert.ok(html.indexOf("google-adsense-account") < html.indexOf("</head>"));
    const context = { window: {} };
    vm.runInNewContext(fs.readFileSync(path.join(temp, "config.js"), "utf8"), context);
    assert.equal(context.window.SITE_CONFIG.adsEnabled, false);
    assert.equal(fs.readFileSync(path.join(temp, "ads.txt"), "utf8"), "google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0\n");
    const before = fs.readFileSync(path.join(temp, "config.js"), "utf8");
    assert.notEqual(spawnSync(process.execPath, [args[0], "--client", "example", "--mode", "review"]).status, 0);
    assert.equal(fs.readFileSync(path.join(temp, "config.js"), "utf8"), before);
  } finally {
    // Only the exact directory created by mkdtemp above is removed.
    assert.equal(path.dirname(path.resolve(temp)), path.resolve(os.tmpdir()));
    assert.ok(path.basename(temp).startsWith("codex-ads-"));
    fs.rmSync(temp, { recursive: true, force: true });
  }
});
