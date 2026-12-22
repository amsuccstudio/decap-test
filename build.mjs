// Runs on Netlify at every deploy: copies the site and turns blog posts into pages.
import { cpSync, mkdirSync, readFileSync, readdirSync, writeFileSync, rmSync } from "node:fs";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function inline(text) {
  return esc(text)
    .replace(/!\[([^\]]*)\]\((https?:\/\/[^\s)]+|\/[^\s)]*)\)/g, '<img src="$2" alt="$1">')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]*)\)/g, '<a href="$2">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>");
}

function markdown(src) {
  return src.trim().split(/\n\s*\n/).map((block) => {
    const lines = block.split("\n");
    const heading = block.match(/^(#{1,3})\s+(.*)$/);
    if (heading) return `<h${heading[1].length + 1}>${inline(heading[2])}</h${heading[1].length + 1}>`;
    if (lines.every((l) => /^[-*]\s+/.test(l)))
      return "<ul>" + lines.map((l) => `<li>${inline(l.replace(/^[-*]\s+/, ""))}</li>`).join("") + "</ul>";
    return `<p>${lines.map(inline).join("<br>")}</p>`;
  }).join("\n");
}

function parsePost(file) {
  const raw = readFileSync(`content/posts/${file}`, "utf8").replace(/\r/g, "");
  const match = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) return null;
  const meta = {};
  for (const line of match[1].split("\n")) {
    const kv = line.match(/^(\w+):\s*(.*)$/);
    if (kv) meta[kv[1]] = kv[2].trim().replace(/^(["'])([\s\S]*)\1$/, "$2").replace(/\\"/g, '"');
  }
  return { slug: file.replace(/\.md$/, ""), ...meta, body: match[2] };
}

const page = (title, description, body) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(description)}">
<link rel="stylesheet" href="/styles.css"></head>
<body><header class="nav"><a class="brand" href="/">Home</a><nav><a href="/blog/">Blog</a></nav></header>
<main><section>${body}</section></main></body></html>`;

rmSync("dist", { recursive: true, force: true });
cpSync("public", "dist", { recursive: true });
cpSync("content/site.json", "dist/site.json");

const posts = readdirSync("content/posts")
  .filter((f) => f.endsWith(".md"))
  .map(parsePost)
  .filter((p) => p && p.draft !== "true")
  .sort((a, b) => new Date(b.date) - new Date(a.date));

const day = (d) => (isNaN(new Date(d)) ? "" : new Date(d).toLocaleDateString("en-GB", { dateStyle: "long" }));

for (const p of posts) {
  mkdirSync(`dist/blog/${p.slug}`, { recursive: true });
  const cover = p.image ? `<img class="cover" src="${esc(p.image)}" alt="">` : "";
  writeFileSync(`dist/blog/${p.slug}/index.html`, page(p.title, p.description || "",
    `<p><a href="/blog/">← All posts</a></p><h1>${esc(p.title)}</h1><p class="date">${day(p.date)}</p>${cover}${markdown(p.body)}`));
}

mkdirSync("dist/blog", { recursive: true });
writeFileSync("dist/blog/index.html", page("Blog", "Latest posts",
  `<h1>Blog</h1>` + (posts.map((p) =>
    `<article class="post"><h2><a href="/blog/${p.slug}/">${esc(p.title)}</a></h2><p class="date">${day(p.date)}</p><p>${esc(p.description || "")}</p></article>`
  ).join("") || "<p>No posts yet.</p>")));

console.log(`Built ${posts.length} blog post(s).`);
