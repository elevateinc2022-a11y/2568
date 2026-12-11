// Runs after `vite build`. GitHub Pages only serves real files, so for every page
// and every research paper this writes dist/<path>/index.html containing that
// page's title, description, link-preview tags and (for papers) Google Scholar
// tags, plus a readable copy of the paper for crawlers that don't run JavaScript.
// It also writes dist/sitemap.xml and dist/404.html (so new/unknown URLs still
// load the app). If Supabase can't be reached it still builds the fixed pages.
//
// Keep SITE_URL / names in sync with utils/seo.ts.

import fs from 'node:fs';
import path from 'node:path';

const SITE_URL = 'https://oerc.ca';
const SITE_NAME = 'Ontario Educational Research Consortium (OERC)';
const SHORT_NAME = 'OERC';
const DEFAULT_IMAGE = `${SITE_URL}/images/logo-new.png`;

const root = process.cwd();
const dist = path.join(root, 'dist');

// --- env (same files Vite reads; real environment variables win) ---
for (const file of ['.env', '.env.local', '.env.production', '.env.production.local']) {
  const p = path.join(root, file);
  if (!fs.existsSync(p)) continue;
  for (const line of fs.readFileSync(p, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
}

// --- helpers ---
const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// GitHub Pages redirects /research to /research/, so the slash version is the real address.
const pageUrl = (p) => `${SITE_URL}${p.endsWith('/') ? p : p + '/'}`;
const fullTitle = (t) => (t === SITE_NAME ? t : `${t} | ${SHORT_NAME}`);
const truncate = (text, max = 160) => {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  return clean.length <= max ? clean : clean.slice(0, max - 1).replace(/\s+\S*$/, '') + '…';
};
const splitAuthors = (author) => {
  const a = String(author || '').trim();
  if (!a) return [];
  if (/;|&|\band\b/i.test(a)) return a.split(/;|&|\band\b/i).map((s) => s.trim().replace(/^,|,$/g, '').trim()).filter(Boolean);
  const parts = a.split(',').map((s) => s.trim()).filter(Boolean);
  return parts.length > 1 && parts.every((p) => p.includes(' ')) ? parts : [a];
};

const template = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const SEO_BLOCK = /<!-- seo:start[\s\S]*?<!-- seo:end -->/;
if (!SEO_BLOCK.test(template)) {
  console.error('prerender: seo markers not found in dist/index.html — skipping.');
  process.exit(1);
}

const renderPage = ({ title, description, urlPath, image, type = 'website', extraHead = '', body = '' }) => {
  const t = esc(fullTitle(title));
  const d = esc(description);
  const url = esc(pageUrl(urlPath));
  const img = esc(image || DEFAULT_IMAGE);
  const head = `<!-- seo:start -->
    <title>${t}</title>
    <meta name="description" content="${d}" />
    <link rel="canonical" href="${url}" />
    <meta property="og:site_name" content="${esc(SITE_NAME)}" />
    <meta property="og:type" content="${type}" />
    <meta property="og:title" content="${t}" />
    <meta property="og:description" content="${d}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:image" content="${img}" />
    <meta property="og:locale" content="en_CA" />
    <meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}" />
    <meta name="twitter:title" content="${t}" />
    <meta name="twitter:description" content="${d}" />
    <meta name="twitter:image" content="${img}" />${extraHead}
    <!-- seo:end -->`;
  return template.replace(SEO_BLOCK, head).replace('<div id="root"></div>', `<div id="root">${body}</div>`);
};

const writePage = (urlPath, html) => {
  const dir = path.join(dist, urlPath);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), html);
};

// --- fixed pages ---
const pages = JSON.parse(fs.readFileSync(path.join(root, 'seoPages.json'), 'utf8'));
const sitemap = [];
for (const [urlPath, meta] of Object.entries(pages)) {
  const html = renderPage({ ...meta, urlPath: urlPath === '/' ? '/' : urlPath });
  if (urlPath === '/') fs.writeFileSync(path.join(dist, 'index.html'), html);
  else writePage(urlPath, html);
  sitemap.push({ loc: pageUrl(urlPath) });
}

// The page behind the unsubscribe link in newsletter emails. Not in the sitemap.
writePage('/unsubscribe', renderPage({
  title: 'Unsubscribe',
  description: 'Unsubscribe from the OERC newsletter.',
  urlPath: '/unsubscribe',
  extraHead: '\n    <meta name="robots" content="noindex" />',
}));

// Unknown URLs (e.g. a paper added after the last build) still load the app.
fs.writeFileSync(path.join(dist, '404.html'), template);

// --- self-hosted PDFs ---
// Google Scholar prefers the PDF on the same site as the paper page, so each PDF is
// copied from Supabase into dist/research/<id>/<title>.pdf. Downloads are cached in
// node_modules/.cache so later builds only fetch new files. On any failure the
// paper simply keeps its Supabase link.
const PDF_CACHE = path.join(root, 'node_modules', '.cache', 'oerc-pdfs');
const MAX_PDF_BYTES = 95 * 1024 * 1024; // GitHub rejects files over 100 MB
const slugify = (t) => {
  let s = String(t || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  if (s.length > 60) s = s.slice(0, 61).replace(/-[^-]*$/, '') || s.slice(0, 60); // cut at a whole word
  return s || 'paper';
};
let pdfCount = 0;
// id -> { src, url }: lets the app's "Read Full Text" button use the oerc.ca copy
// (utils/hostedPdf.ts). src is checked so a replaced PDF falls back to Supabase.
const pdfLinks = {};
const hostPdf = async (p, urlPath) => {
  if (!p.pdf_url) return null;
  try {
    const source = new URL(p.pdf_url);
    const cacheFile = path.join(PDF_CACHE, encodeURIComponent(source.hostname + source.pathname));
    if (!fs.existsSync(cacheFile)) {
      const res = await fetch(source);
      if (!res.ok) throw new Error(`${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length > MAX_PDF_BYTES) throw new Error('file too large for GitHub Pages');
      if (buf.subarray(0, 5).toString() !== '%PDF-') throw new Error('not a PDF');
      fs.mkdirSync(PDF_CACHE, { recursive: true });
      fs.writeFileSync(cacheFile, buf);
    }
    const fileName = `${slugify(p.title)}.pdf`;
    fs.mkdirSync(path.join(dist, urlPath), { recursive: true });
    fs.copyFileSync(cacheFile, path.join(dist, urlPath, fileName));
    pdfCount++;
    pdfLinks[p.id] = { src: p.pdf_url, url: `${urlPath}/${fileName}` };
    return `${SITE_URL}${urlPath}/${fileName}`;
  } catch (err) {
    console.warn(`prerender: could not copy PDF for "${p.title}", keeping the Supabase link.`, err.message || err);
    return null;
  }
};

// --- research papers ---
let papers = [];
const url = process.env.VITE_SUPABASE_URL;
const key = process.env.VITE_SUPABASE_ANON_KEY;
if (url && key) {
  try {
    const headers = { apikey: key };
    if (key.startsWith('eyJ')) headers.Authorization = `Bearer ${key}`;
    const res = await fetch(`${url}/rest/v1/research_papers?select=*&order=date.desc`, { headers });
    if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
    papers = await res.json();
  } catch (err) {
    console.warn('prerender: could not load papers from Supabase, building fixed pages only.', err.message || err);
  }
} else {
  console.warn('prerender: VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY not set, building fixed pages only.');
}

for (const p of papers) {
  if (!p.id) continue;
  const urlPath = `/research/${p.id}`;
  const authors = splitAuthors(p.author);
  const pdfUrl = (await hostPdf(p, urlPath)) || p.pdf_url;
  const doi = String(p.source_url || '').match(/^https?:\/\/(?:dx\.)?doi\.org\/(10\.\S+)$/i)?.[1];
  const citation = [
    `<meta name="citation_title" content="${esc(p.title)}" />`,
    ...authors.map((a) => `<meta name="citation_author" content="${esc(a)}" />`),
    p.date ? `<meta name="citation_publication_date" content="${esc(String(p.date).replace(/-/g, '/'))}" />` : '',
    `<meta name="citation_abstract_html_url" content="${esc(pageUrl(urlPath))}" />`,
    pdfUrl ? `<meta name="citation_pdf_url" content="${esc(pdfUrl)}" />` : '',
    doi ? `<meta name="citation_doi" content="${esc(decodeURIComponent(doi))}" />` : '',
  ].filter(Boolean).map((t) => `\n    ${t}`).join('');

  // Plain readable version for crawlers; React replaces it as soon as the app loads.
  const body = `<main style="max-width:48rem;margin:2rem auto;padding:0 1rem;font-family:sans-serif">
      <article>
        <h1>${esc(p.title)}</h1>
        <p>${esc(p.author)}${p.date ? ` · ${esc(p.date)}` : ''}</p>
${p.source_journal ? `<p>Reprint. Originally published in ${esc(p.source_journal)}</p>` : ''}
        <h2>Abstract</h2>
        <p>${esc(p.abstract)}</p>
        ${pdfUrl ? `<p><a href="${esc(pdfUrl)}">Read the full text (PDF)</a></p>` : ''}
        ${p.source_url ? `<p>Original source: <a href="${esc(p.source_url)}">${esc(p.source_url)}</a></p>` : ''}
        ${p.license ? `<p>License: ${esc(p.license)}</p>` : ''}
        <p><a href="/research">Browse the OERC Research Library</a></p>
      </article>
    </main>`;

  writePage(urlPath, renderPage({
    title: p.title,
    description: truncate(p.abstract),
    urlPath,
    image: /^https?:\/\/([a-z0-9-]+\.)?picsum\.photos\//i.test(p.image_url || '') ? undefined : p.image_url || undefined,
    type: 'article',
    extraHead: citation,
    body,
  }));
  sitemap.push({ loc: pageUrl(urlPath), lastmod: String(p.created_at || p.date || '').slice(0, 10) });
}

// --- sitemap ---
const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemap.map((u) => `  <url><loc>${esc(u.loc)}</loc>${u.lastmod ? `<lastmod>${esc(u.lastmod)}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`;
fs.writeFileSync(path.join(dist, 'sitemap.xml'), xml);
fs.writeFileSync(path.join(dist, 'pdf-links.json'), JSON.stringify(pdfLinks));

console.log(`prerender: ${Object.keys(pages).length} pages + ${papers.length} papers (${pdfCount} PDFs self-hosted), sitemap.xml with ${sitemap.length} URLs.`);
