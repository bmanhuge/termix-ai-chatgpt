// Disposable custom-registry fixture. The upstream checkout is read-only here.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { generateKeyPairSync } from "node:crypto";
import assert from "node:assert/strict";
import {
  rawPublicKey,
  sha256,
  signArtifact,
  verifyArtifact,
} from "../node_modules/@termix-ssh/plugin-sdk/cli/lib/signing.mjs";
const root = path.dirname(fileURLToPath(import.meta.url)) + "/..";
const src = path.resolve(root);
const out = path.join(src, "staging");
const base = new URL(process.argv[2]);
assert(
  base.protocol === "https:" &&
    !base.username &&
    !base.password &&
    !base.search &&
    !base.hash &&
    base.pathname.endsWith("/"),
);
assert(
  !fs.existsSync(out),
  "Move the existing staging directory before signing with a new key",
);
const id = "planops";
const build = fs.mkdtempSync(path.join(root, "fixture-"));
const file = (name) => path.join(build, name);
const read = (name) => fs.readFileSync(file(name), "utf8");
const write = (name, body) => fs.writeFileSync(file(name), body);
function transform(folder, pattern, fn) {
  for (const item of fs.readdirSync(file(folder), { recursive: true })) {
    if (!pattern.test(item)) continue;
    const rel = path.join(folder, item);
    write(rel, fn(read(rel), rel));
  }
}
try {
  for (const name of [
    "manifest.json",
    "README.md",
    "LICENSE",
    "CHANGELOG.md",
    "package.json",
    "src",
    "scripts",
    "docs",
    "tsconfig.json",
    "locales",
    "migrations",
    "presets",
    "vitest.config.ts",
  ])
    fs.cpSync(path.join(src, name), file(name), { recursive: true });
  fs.symlinkSync(path.join(src, "node_modules"), file("node_modules"), "dir");
  const rename = (text) =>
    text
      .replaceAll("/plugin-api/ai/", "/plugin-api/planops/")
      .replaceAll("ai.hostImportNormalizer", "planops.hostImportNormalizer")
      .replaceAll("ai.tasks", "planops.tasks")
      .replaceAll("ai.manage_providers", "planops.manage_providers")
      .replaceAll("ai.ops.use", "planops.ops.use")
      .replaceAll("ai.services.use", "planops.services.use")
      .replaceAll('ai.secrets.share"', 'planops.secrets.share"')
      .replaceAll("ai.openWithContext", "planops.openWithContext")
      .replaceAll("ai.toggleAssistant", "planops.toggleAssistant")
      .replaceAll("ai.togglePanel", "planops.togglePanel")
      .replaceAll('"ai-usage"', '"planops-usage"')
      .replaceAll('"ai-agents"', '"planops-agents"')
      .replaceAll('plugin:ai"', 'plugin:planops"')
      .replaceAll("termix-ai:", "termix-planops:")
      .replaceAll("aiProviders", "planopsProviders")
      .replaceAll('tab: "ai"', 'tab: "planops"')
      .replaceAll('AI_TAB_ID = "ai"', 'AI_TAB_ID = "planops"')
      .replaceAll(
        'SIDE_PANEL_ID = "ai.assistant"',
        'SIDE_PANEL_ID = "planops.assistant"',
      )
      .replaceAll(
        'COMPANION_ID = "assistant"',
        'COMPANION_ID = "planops-assistant"',
      )
      .replaceAll('id: "assistant",', 'id: "planops-assistant",')
      .replaceAll('"ai_tasks_widget"', '"planops_tasks_widget"')
      .replaceAll("?.ai?.", "?.planops?.")
      .replaceAll("ai?: { enableAiAssistant", "planops?: { enableAiAssistant")
      .replaceAll("ai?: { showPanel", "planops?: { showPanel")
      .replaceAll("idx_ai_", "idx_planops_");
  const manifest = JSON.parse(rename(read("manifest.json")));
  manifest.id = id;
  manifest.capabilities.push("operations:provide");
  manifest.contributes.operations.actions = [
    {
      id: id + ".investigate",
      titleKey: "plan.investigate",
      scope: "host",
      hostAccess: "connect",
      risk: "change",
      permission: "ops.use",
      dryRun: "native",
      timeoutMs: 3600000,
      surfaces: {
        automations: true,
        assistant: false,
        cli: false,
        palette: false,
        mcp: false,
        mobile: false,
      },
      inputs: [
        "runbook",
        "title",
        "autonomy",
        "presetId",
        "automationId",
        "runId",
        "triggerKind",
        "seconds",
      ].map((key) => ({
        key,
        labelKey: "plan." + key,
        type: key === "runbook" ? "textarea" : "string",
        required: key === "runbook",
      })),
    },
  ];
  manifest.name = "ChatGPT Plan Ops (staging)";
  manifest.repository = "https://github.com/bmanhuge/termix-ai-chatgpt";
  manifest.author = { name: "Termix contributors (unofficial build)" };
  for (const perm of manifest.contributes.permissions)
    perm.defaultRoles = ["admin"];
  for (const option of manifest.contributes.settings.admin) {
    if (
      ["assetsDailyCollect", "assetsAnnotateAfterCollect"].includes(option.key)
    )
      option.default = false;
    if (option.key === "autoOpsPaused") option.default = false;
  }
  manifest.contributes.tabs[0].id = id;
  manifest.engine.termix = ">=26.12.0";
  write("manifest.json", JSON.stringify(manifest, null, 2));
  transform("src", /\.tsx?$/, rename);
  // Keep the bundled assistant's shortcut and give this tab its own label.
  const hotkey = "src/frontend/assistant/hotkey.ts";
  write(
    hotkey,
    read(hotkey)
      .replaceAll("+J", "+Alt+J")
      .replace("alt: false", "alt: true")
      .replace("|| event.altKey", "|| !event.altKey"),
  );
  transform("locales", /\.json$/, (body) => {
    const data = JSON.parse(body);
    if (data.nav?.ai) data.nav.ai = "ChatGPT Plan Ops";
    if (data.plugin?.name) data.plugin.name = manifest.name;
    return JSON.stringify(data, null, 2);
  });
  write("scripts/chatgpt-login.mjs", rename(read("scripts/chatgpt-login.mjs")));
  // No adoption of core tables or shared index names. Preserve foreign keys.
  const tables = "src/backend/tables.ts";
  write(
    tables,
    read(tables)
      .replace("  adoptLegacyTable,", "")
      .replace(
        /adoptLegacyTable\(\s*"ai_\w+",\s*(defineTable\([\s\S]*?\n  \)),\n\);/g,
        "$1;",
      ),
  );
  assert(!read(tables).includes("adoptLegacyTable"));
  transform("migrations", /\.sql$/, (sql) =>
    sql
      .replace(/^(?:ALTER TABLE .* RENAME TO .*|RENAME TABLE .*);$/gm, "")
      .replaceAll("p_ai_", "p_planops_")
      .replaceAll("idx_ai_", "idx_planops_")
      .replace(
        /(["`])ai_(providers|conversations|messages|proposals)(["`])/g,
        "$1p_planops_$2$3",
      ),
  );
  write(
    "migrations/snapshot.json",
    JSON.stringify(
      JSON.parse(rename(read("migrations/snapshot.json"))),
      (key, value) => (key === "adopts" ? undefined : value),
      2,
    ),
  );
  const run = (cmd, args) =>
    execFileSync(cmd, args, { cwd: build, stdio: "inherit" });
  run("npm", ["run", "build"]);
  // Exercise fresh schema, session and helper against the renamed routes.
  fs.mkdirSync(file("tests/backend"), { recursive: true });
  for (const name of ["helpers.ts", "chatgpt.test.ts"]) {
    const rel = "tests/backend/" + name;
    write(
      rel,
      rename(fs.readFileSync(path.join(src, rel), "utf8"))
        .replaceAll('"ai.agents"', '"planops.agents"')
        .replaceAll('"ai.use"', '"planops.use"')
        .replaceAll('"ai.apply_proposals"', '"planops.apply_proposals"'),
    );
  }
  run("npm", ["test", "--", "tests/backend/chatgpt.test.ts"]);
  run(file("node_modules/.bin/termix-plugin"), ["pack", "--out", build]);
  const name = id + "-" + manifest.version + ".tmxplug";
  const bytes = fs.readFileSync(file(name));
  const pair = generateKeyPairSync("ed25519");
  const publicKey = rawPublicKey(pair.publicKey);
  const signature = signArtifact(bytes, pair.privateKey);
  const fingerprint = verifyArtifact(bytes, signature, [publicKey]);
  assert(fingerprint);
  assert.equal(
    verifyArtifact(Buffer.concat([bytes, Buffer.from([1])]), signature, [
      publicKey,
    ]),
    null,
  );
  const release = {
    version: manifest.version,
    api: manifest.engine.api,
    engine: manifest.engine,
    capabilities: manifest.capabilities,
    size: bytes.length,
    url: new URL(name, base).href,
    sha256: sha256(bytes).toString("hex"),
    signature,
  };
  const index = {
    registry: "planops",
    name: "ChatGPT plan staging",
    publicKey,
    plugins: [
      {
        id,
        name: manifest.name,
        author: manifest.author.name,
        description: manifest.description,
        versions: [release],
      },
    ],
  };
  fs.mkdirSync(out);
  const save = (dest, data) =>
    fs.writeFileSync(path.join(out, dest), data, { flag: "wx" });
  save(name, bytes);
  save(name + ".sig", signature);
  save("index.json", JSON.stringify(index, null, 2));
  save("chatgpt-login.mjs", read("scripts/chatgpt-login.mjs"));
  console.log("Disposable registry key ID", fingerprint);
} finally {
  fs.rmSync(build, { recursive: true, force: true });
}
