// Builds src/portfolio.js from the English portfolio pages:
//   PROFILE: the core facts (intro, at-a-glance card, experience, contact), sent with every question.
//   CHUNKS:  every other section, with an embedding each, so the Worker can send only
//            the few sections closest to a question instead of the whole site.
// Run after editing the site: `npm run build-context` (dev and deploy run it too).
// Embedding uses Cloudflare Workers AI through Wrangler, so you must be logged in (`npx wrangler login`).

import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { getPlatformProxy } from "wrangler";

const EMBED_MODEL = "@cf/baai/bge-m3"; // multilingual: Korean questions match English text

const here = dirname(fileURLToPath(import.meta.url));
const site = join(here, "..", "..");
const read = (path) => readFileSync(join(site, path), "utf8");

// Sections of the home page that make up the always-sent profile: intro, every project and
// library in one line or two (so the model knows what exists), experience and contact.
const PROFILE_SECTIONS = ["hero", "projects", "open-source", "timeline", "contact"];
// Home page sections that hold no portfolio facts (the phone mock-up).
const SKIP_SECTIONS = ["playroom"];

const MIN_CHUNK = 350; // characters; smaller pieces merge into the next one under the same section
const MAX_CHUNK = 1500;

const entities = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", "#39": "'", mdash: "—", ndash: "–", rarr: "→", larr: "←", copy: "©", middot: "·" };

// HTML to lines of text; headings become "§H2 Title" lines so sections can be found.
function toLines(html) {
  return html
    // Drop the parts a visitor never reads as content.
    .replace(/<(script|style|svg|noscript|template)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<head\b[\s\S]*?<\/head>/i, " ")
    .replace(/<nav\b[\s\S]*?<\/nav>/gi, " ")
    .replace(/<form\b[\s\S]*?<\/form>/gi, " ")
    .replace(/<a\b[^>]*class="skip-link"[^>]*>[\s\S]*?<\/a>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    // Image descriptions carry real information (screens, diagrams), so keep them.
    .replace(/<img\b[^>]*\balt="([^"]+)"[^>]*>/gi, " [Image: $1] ")
    .replace(/<h([1-4])\b[^>]*>([\s\S]*?)<\/h\1>/gi, (_, level, inner) => `\n§H${level} ${inner.replace(/<[^>]+>/g, " ")}\n`)
    .replace(/<\/(p|li|div|section|header|footer|figcaption|dt|dd|tr|article|aside)>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&(#?\w+);/g, (m, e) => entities[e] ?? (e.startsWith("#") ? String.fromCodePoint(Number(e.slice(1))) : m))
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

const plain = (lines) => lines.map((l) => (l.startsWith("§H") ? l.slice(4) : l)).join("\n");

// Groups lines into chunks under their headings, each labelled "Page › Section › Subsection".
function chunk(lines, pageTitle) {
  const chunks = [];
  const path = [];
  let body = [];
  let carry = ""; // a label-only scrap (like "§01 Work") that leads into the next piece
  const section = (label) => label.split(" › ").slice(0, 2).join(" › ");
  const flush = () => {
    if (!body.length) return;
    const label = [pageTitle, ...path.filter(Boolean)].join(" › ");
    const text = (carry ? `${carry}\n` : "") + body.join("\n");
    body = [];
    carry = "";
    if (text.length < 60) {
      carry = text;
      return;
    }
    const prev = chunks[chunks.length - 1];
    // Fold a short piece into the one before it when both sit in the same section.
    if (prev && prev.text.length < MIN_CHUNK && section(prev.label) === section(label) && prev.text.length + text.length <= MAX_CHUNK) {
      prev.text += `\n${label === prev.label ? "" : `${label.split(" › ").pop()}\n`}${text}`;
    } else {
      chunks.push({ label, text });
    }
  };
  for (const line of lines) {
    const heading = line.match(/^§H([1-4]) (.*)$/);
    if (heading) {
      const level = Number(heading[1]);
      if (level === 1) continue; // the page title is already in every label
      flush();
      path.length = level - 2;
      path[level - 2] = heading[2];
      continue;
    }
    if (body.join("\n").length + line.length > MAX_CHUNK) flush();
    body.push(line);
  }
  flush();
  return chunks;
}

// Home page: split into its <section>s.
const home = read("index.html");
const sections = {};
for (const m of home.matchAll(/<section id="([\w-]+)"[\s\S]*?<\/section>/g)) sections[m[1]] = m[0];
for (const id of [...PROFILE_SECTIONS, ...SKIP_SECTIONS]) {
  if (!sections[id]) throw new Error(`index.html has no <section id="${id}">`);
}

const profile = PROFILE_SECTIONS.map((id) => plain(toLines(sections[id]))).join("\n\n");
const chunks = [];
for (const [id, html] of Object.entries(sections)) {
  if (PROFILE_SECTIONS.includes(id) || SKIP_SECTIONS.includes(id)) continue;
  chunks.push(...chunk(toLines(html), "Home page"));
}

// Case studies: one page each, titled by their <h1>.
const projectPages = readdirSync(join(site, "projects")).filter((f) => f.endsWith(".html") && !f.endsWith(".ko.html")).sort();
for (const file of projectPages) {
  const lines = toLines(read(join("projects", file)));
  const title = (lines.find((l) => l.startsWith("§H1 ")) ?? `§H1 ${file}`).slice(4);
  chunks.push(...chunk(lines, `Case study: ${title}`));
}

// Embed every chunk with its label, so the heading counts toward the match.
const { env, dispose } = await getPlatformProxy({ configPath: join(here, "..", "wrangler.toml") });
const vectors = [];
try {
  for (let i = 0; i < chunks.length; i += 50) {
    const batch = chunks.slice(i, i + 50).map((c) => `${c.label}\n${c.text}`);
    const { data } = await env.AI.run(EMBED_MODEL, { text: batch, truncate_inputs: true });
    vectors.push(...data);
  }
} finally {
  await dispose();
}

// Unit-length float32 vectors, base64-encoded, so the Worker only needs a dot product.
const encode = (v) => {
  const norm = Math.hypot(...v);
  return Buffer.from(new Float32Array(v.map((x) => x / norm)).buffer).toString("base64");
};
const out = chunks.map((c, i) => ({ label: c.label, text: c.text, vector: encode(vectors[i]) }));

writeFileSync(
  join(here, "..", "src", "portfolio.js"),
  `// Generated by scripts/build-context.mjs from the English portfolio pages. Do not edit by hand.\n` +
    `export const EMBED_MODEL = ${JSON.stringify(EMBED_MODEL)};\n` +
    `export const PROFILE = ${JSON.stringify(profile)};\n` +
    `export const CHUNKS = ${JSON.stringify(out)};\n`,
);

const sizes = chunks.map((c) => c.text.length);
console.log(
  `Wrote src/portfolio.js: profile ${profile.length.toLocaleString()} chars (~${Math.round(profile.length / 4)} tokens), ` +
    `${chunks.length} sections of ${Math.min(...sizes)}–${Math.max(...sizes)} chars, ${vectors[0].length}-dimension embeddings.`,
);
