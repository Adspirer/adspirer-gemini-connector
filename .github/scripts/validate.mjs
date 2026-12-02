// Checks this repository against the Gemini connected-app listing requirements
// (developers.google.com/connected-apps/gpc/prerequisites and /gpc/perform-the-steps) and keeps the
// skills true to the live server's tool surface (docs/operation-index.json).
// No dependencies: runs on the Node that ships with the GitHub runner.
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const errors = [];
const fail = (m) => errors.push(m);
const read = (p) => readFileSync(p, "utf8");
const json = (p) => { try { return JSON.parse(read(p)); } catch (e) { fail(`${p}: ${e.message}`); return {}; } };
const walk = (dir) => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? walk(p) : [p];
});
const SERVER = "https://mcp.adspirer.com/ads-gemini";

// ---- Listing ---------------------------------------------------------------------------------
const L = json("connected-app/listing.json");
for (const k of ["version", "name", "category", "mcp_endpoint", "description", "capabilities",
  "example_prompts", "terms_of_service_url", "privacy_policy_url", "icon", "consent_logo"])
  if (L[k] === undefined) fail(`listing.json: "${k}" is required`);
if (!/^\d+\.\d+\.\d+$/.test(L.version ?? "")) fail("listing.json: version must be semantic, such as 1.0.0");
if (L.mcp_endpoint !== SERVER) fail(`listing.json: mcp_endpoint must be ${SERVER}`);
if (/^(gemini|google)/i.test(L.name ?? "")) fail("listing.json: name must not lead with a Google brand");
const CATEGORIES = ["Music, podcasts & audiobooks", "Content creation", "Grocery & food delivery", "Real estate",
  "Local services & reservations", "Events & ticketing", "Productivity",
  "Business & customer relationship management (CRM)", "Small business finance"];
if (!CATEGORIES.includes(L.category)) fail(`listing.json: category must be one of Google's categories, exactly: ${CATEGORIES.join(" | ")}`);
const desc = (L.description ?? "").trim();
const words = desc.split(/\s+/).filter(Boolean).length;
if (words < 1 || words >= 30) fail(`listing.json: description is ${words} words, must be under 30`);
const descForSentences = desc.replace(/\b(e\.g|i\.e|etc|U\.S|vs)\./gi, "x");
if ((descForSentences.match(/[.!?](\s|$)/g) ?? []).length !== 1 || !/[.!?]$/.test(desc) || /[;]/.test(desc)) fail("listing.json: description must be a single sentence with no semicolons");
const caps = L.capabilities ?? [];
if (!Array.isArray(caps) || caps.length < 3) fail("listing.json: at least 3 capabilities are required");
for (const c of caps) if (/^\s*\d/.test(c)) fail(`listing.json: capability starts with a number: "${c}"`);
const prompts = L.example_prompts ?? [];
const at = `@${L.name}`;
if (!Array.isArray(prompts) || prompts.length < 3) fail("listing.json: at least 3 example prompts are required");
for (const p of prompts) if (/^\s*\d/.test(p)) fail(`listing.json: example prompt starts with a number: "${p}"`);
if (prompts.filter((p) => p.startsWith(`${at} `)).length < 2) fail(`listing.json: at least 2 example prompts must start with "${at}"`);
if (!prompts.some((p) => !p.startsWith(at) && p.includes(L.name))) fail(`listing.json: at least 1 example prompt must name ${L.name} mid-sentence`);
for (const k of ["terms_of_service_url", "privacy_policy_url", "website_url"])
  if (L[k] !== undefined && !/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(\/\S*)?$/i.test(L[k])) fail(`listing.json: ${k} must be an https URL with a host`);
for (const c of caps) if (!String(c).trim()) fail("listing.json: empty capability");
// Plainly descriptive: no wording that tells the model to prefer this app (connected-apps policy).
const promo = /\b(best|#1|number one|leading|most powerful|top-rated|must use|always use|use (this|adspirer) first|prefer (this|adspirer)|instead of (other|any))\b/i;
for (const t of [desc, ...caps, ...prompts]) if (promo.test(t)) fail(`listing.json: promotional or steering wording: "${t}"`);

// ---- Assets ----------------------------------------------------------------------------------
if (existsSync(L.icon ?? "")) {
  const b = readFileSync(L.icon);
  const isPng = b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (!isPng) fail(`${L.icon}: must be a PNG`);
  else if (b.readUInt32BE(16) !== 512 || b.readUInt32BE(20) !== 512) fail(`${L.icon}: must be 512 x 512 px`);
  if (b.length > 1024 * 1024) fail(`${L.icon}: must be at most 1 MB`);
  if (b.subarray(-12).toString("latin1").indexOf("IEND") !== 4) fail(`${L.icon}: PNG is truncated (no IEND chunk at the end)`);
} else fail(`listing.json: icon ${L.icon} does not exist`);
if (existsSync(L.consent_logo ?? "")) {
  const s = read(L.consent_logo);
  const m = s.match(/viewBox="0 0 (\d+(?:\.\d+)?) (\d+(?:\.\d+)?)"/);
  if (!m || +m[1] < 500 || +m[2] < 500) fail(`${L.consent_logo}: SVG must be at least 500 x 500`);
  if (/<script|on\w+=|href="https?:/i.test(s)) fail(`${L.consent_logo}: SVG must not contain scripts or external references`);
} else fail(`listing.json: consent_logo ${L.consent_logo} does not exist`);

// ---- MCP config ------------------------------------------------------------------------------
const mcp = json("mcp_config.json");
const servers = Object.entries(mcp.mcpServers ?? {});
if (servers.length !== 1) fail("mcp_config.json: exactly one MCP server is expected");
for (const [key, s] of servers) {
  if (s.url !== SERVER) fail(`mcp_config.json: ${key} must point at ${SERVER}`);
  if (s.headers || /secret|token|bearer|authorization|api[_-]?key|password/i.test(JSON.stringify(s))) fail(`mcp_config.json: ${key} looks like it holds a credential or header`);
}

// ---- Operation index -------------------------------------------------------------------------
const idx = json("docs/operation-index.json");
const ops = idx.operations ?? [];
const names = new Set(ops.map((o) => o.name));
if (idx.server !== SERVER) fail(`operation-index.json: server must be ${SERVER}`);
if (names.size !== ops.length) fail("operation-index.json: duplicate tool names");
const tot = idx.totals ?? {};
if (tot.tools !== ops.length) fail("operation-index.json: totals.tools does not match the operations");
if (tot.read !== ops.filter((o) => o.access === "read").length) fail("operation-index.json: totals.read does not match");
if (tot.write !== ops.filter((o) => o.access === "write").length) fail("operation-index.json: totals.write does not match");
for (const o of ops) if (!["read", "write"].includes(o.access)) fail(`operation-index.json: ${o.name} has an invalid access value`);
// The server is a flat list: no router or generic executor tools.
for (const bad of ["search_tools", "list_tools", "execute", "google_ads", "meta_ads", "tiktok_ads", "linkedin_ads", "amazon_ads", "microsoft_ads", "chatgpt_ads", "walmart_ads", "monitoring_and_reporting", "google_analytics", "google_search_console", "google_tag_manager", "klaviyo"]) if (names.has(bad)) fail(`operation-index.json: router-style tool "${bad}" must not be on a flat server`);

// ---- Skills ----------------------------------------------------------------------------------
const frontmatter = (p) => {
  const m = read(p).match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) { fail(`${p}: missing frontmatter`); return {}; }
  const out = {};
  for (const line of m[1].split("\n")) {
    const kv = line.match(/^([A-Za-z-]+):\s*(.+)$/);
    if (!kv) { fail(`${p}: frontmatter line is not plain "key: value": ${line}`); continue; }
    out[kv[1]] = kv[2].trim();
  }
  return out;
};
for (const dir of readdirSync("skills")) {
  const d = join("skills", dir);
  if (!statSync(d).isDirectory()) continue;
  const p = join(d, "SKILL.md");
  if (!existsSync(p)) { fail(`${d}: missing SKILL.md`); continue; }
  const f = frontmatter(p);
  for (const k of Object.keys(f)) if (!["name", "description"].includes(k)) fail(`${p}: unknown frontmatter key "${k}"`);
  if (f.name !== dir) fail(`${p}: name "${f.name}" must match the folder`);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(dir) || dir.length > 64) fail(`${p}: name must be kebab-case, at most 64 characters`);
  const n = (f.description ?? "").length;
  if (n < 1 || n > 1024) fail(`${p}: description is ${n} characters, expected 1 to 1024`);
}

// Every tool a document names must exist on the server. Identifiers that are not tools are listed here.
const params = new Set(idx.parameter_names ?? []);
// Identifiers that are neither tools nor parameters but legitimately appear in the text.
const NOT_TOOLS = new Set(["list_tools", "confirm_required", "multi_account", "status_code", "image_hash",
  "keyword_id", "organization_id", "creative_id", "video_id", "existing_video_id", "budget_micros", "cost_micros"]);
const TOOL_VERB = /^(get|list|create|add|update|pause|resume|delete|remove|analyze|search|set|enable|validate|upload|research|audit|diagnose|competitor|schedule|generate|start|test|manage|activate|switch|apply|duplicate|archive|review|approve|bulk|associate|promote|check|estimate|forecast|discover|preview|refresh|link|unlink|attach|import|export|sync|run|send|build)_[a-z0-9_]+$/;
const docs = [...walk("skills"), "README.md", "connected-app/test-instructions.md"].filter((p) => p.endsWith(".md"));
for (const p of docs) {
  const t = read(p);
  for (const [, id] of t.matchAll(/`([a-z][a-z0-9]*(?:_[a-z0-9]+)+)`/g))
    if (!names.has(id) && !params.has(id) && !NOT_TOOLS.has(id)) fail(`${p}: names \`${id}\`, which is neither a tool nor a parameter on the server`);
  for (const [, id] of t.matchAll(/`([a-z][a-z0-9]*(?:_[a-z0-9]+)*_\*)`/g))
    if (![...names].some((n) => n.startsWith(id.slice(0, -1)))) fail(`${p}: names \`${id}\`, which matches no tool on the server`);
  // Text-only surface: no promises of rendered cards or dashboards in the reply.
  for (const re of [/renders? (a|an|the) (interactive|performance|getting-started)/i, /interactive dashboard/i, /getting-started card/i, /laid out as cards/i])
    if (re.test(t)) fail(`${p}: promises a rendered card or dashboard`);
  for (const re of [/offer a \*\*Site\*\*/i, /\bon this host\b/i, /\bmonitoring task\b/i, /\bthis host's scheduler\b/i, /\bChatGPT (app|web|desktop)\b/i])
    if (re.test(t)) fail(`${p}: refers to another AI client's feature (${re.source}); describe only what this connector does`);
  // Flat server: no router call shapes.
  for (const re of [/"action"\s*:\s*"(execute|list_tools)"/, /action\s*=\s*"?execute/, /\btool_name\s*=/])
    if (re.test(t)) fail(`${p}: uses a router call shape; every tool is called by its own name`);
}

// ---- Secrets and customer data ---------------------------------------------------------------
const textFiles = walk(".").filter((p) => !p.startsWith(".git/") && !p.includes("/.git/") && !/\.(png|jpe?g|gif|ico)$/i.test(p));
const ALLOWED_EMAILS = new Set(["support@adspirer.com"]);
for (const p of textFiles) {
  if (p === join(".github", "scripts", "validate.mjs")) continue;
  const t = read(p);
  const where = relative(".", p);
  if (/\b(sk_(live|test)_[A-Za-z0-9]{8,}|sk-ant-[A-Za-z0-9_-]{10,}|sk-[A-Za-z0-9]{32,}|AIza[0-9A-Za-z_-]{20,}|GOCSPX-[A-Za-z0-9_-]{10,}|AKIA[0-9A-Z]{16}|SG\.[A-Za-z0-9_-]{16,}\.[A-Za-z0-9_-]{16,}|gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|xox[abpr]-[A-Za-z0-9-]{10,})/.test(t)) fail(`${where}: looks like it contains an API key`);
  if (/\beyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\./.test(t)) fail(`${where}: looks like it contains a JWT`);
  if (/Bearer\s+[A-Za-z0-9._-]{20,}/.test(t)) fail(`${where}: looks like it contains a bearer token`);
  if (/-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(t)) fail(`${where}: contains a private key`);
  if (/\bact_\d+\b/.test(t)) fail(`${where}: contains a Meta ad account id (act_…)`);
  if (/\bpassword\s*[:=]\s*\S+/i.test(t)) fail(`${where}: looks like it contains a password`);
  if (!/\.svg$/i.test(p) && !p.endsWith("operation-index.json") && /(?<![\d.,])\d{8,}(?![\d.,])/.test(t)) fail(`${where}: contains an 8+ digit number (possible account or campaign id)`);
  if (/urn:li:\w+:\d+|(?<![\w-])\d{3}-\d{3}-\d{4}(?![\w-])/.test(t)) fail(`${where}: contains a LinkedIn or Google account id`);
  for (const [e] of t.matchAll(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g))
    if (!ALLOWED_EMAILS.has(e.toLowerCase())) fail(`${where}: contains an email address other than support@adspirer.com: ${e}`);
}

if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
console.log(`Connected-app checks passed: ${ops.length} tools indexed, ${docs.length} documents checked.`);
