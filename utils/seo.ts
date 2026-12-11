import { useEffect } from 'react';

// Keep these in sync with scripts/prerender.mjs.
export const SITE_URL = 'https://oerc.ca';
export const SITE_NAME = 'Ontario Educational Research Consortium (OERC)';
export const SHORT_NAME = 'OERC';
export const DEFAULT_IMAGE = `${SITE_URL}/images/logo-new.png`;

export interface PageMeta {
  title: string;
  description: string;
  path: string;
  image?: string;
  type?: 'website' | 'article';
  // Google Scholar tags (https://scholar.google.com/intl/en/scholar/inclusion.html#indexing)
  citation?: {
    title: string;
    authors: string[];
    date: string; // YYYY-MM-DD
    pdfUrl?: string;
    doi?: string; // set for reprints so Google Scholar links this copy to the original
  };
}

// "https://doi.org/10.1111/bjet.12608" -> "10.1111/bjet.12608"
export const doiFromUrl = (url?: string) => {
  const m = (url || '').match(/^https?:\/\/(?:dx\.)?doi\.org\/(10\.\S+)$/i);
  return m ? decodeURIComponent(m[1]) : undefined;
};

export const fullTitle = (title: string) => (title === SITE_NAME ? title : `${title} | ${SHORT_NAME}`);

export const truncate = (text: string, max = 160) => {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  return clean.length <= max ? clean : clean.slice(0, max - 1).replace(/\s+\S*$/, '') + '…';
};

// "Jane Doe; John Smith", "Jane Doe and John Smith", or "Jane Doe, John Smith" -> list.
// "Doe, Jane" (one person, last-name first) stays as one author.
export const splitAuthors = (author: string): string[] => {
  const a = (author || '').trim();
  if (!a) return [];
  if (/;|&|\band\b/i.test(a)) return a.split(/;|&|\band\b/i).map(s => s.trim().replace(/^,|,$/g, '').trim()).filter(Boolean);
  const parts = a.split(',').map(s => s.trim()).filter(Boolean);
  return parts.length > 1 && parts.every(p => p.includes(' ')) ? parts : [a];
};

const setMeta = (attr: 'name' | 'property', key: string, content: string) => {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
};

const removeCitationTags = () =>
  document.head.querySelectorAll('meta[name^="citation_"]').forEach(el => el.remove());

/** Sets the page title, description, link-preview and (optionally) Google Scholar tags. Pass null to do nothing. */
export const usePageMeta = (meta: PageMeta | null) => {
  const key = meta ? JSON.stringify(meta) : '';
  useEffect(() => {
    if (!meta) return;
    const title = fullTitle(meta.title);
    // GitHub Pages serves every page at its address with a trailing slash.
    const url = `${SITE_URL}${meta.path.endsWith('/') ? meta.path : meta.path + '/'}`;
    const image = meta.image || DEFAULT_IMAGE;

    document.title = title;
    setMeta('name', 'description', meta.description);
    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', meta.description);
    setMeta('property', 'og:url', url);
    setMeta('property', 'og:image', image);
    setMeta('property', 'og:type', meta.type || 'website');
    setMeta('name', 'twitter:title', title);
    setMeta('name', 'twitter:description', meta.description);
    setMeta('name', 'twitter:image', image);

    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = url;

    // The build copies each PDF onto oerc.ca (see scripts/prerender.mjs). Keep that
    // address when it belongs to this paper instead of switching back to Supabase.
    const builtPdf = document.head.querySelector<HTMLMetaElement>('meta[name="citation_pdf_url"]')?.content;
    const pdfUrl = builtPdf?.startsWith(url) ? builtPdf : meta.citation?.pdfUrl;

    removeCitationTags();
    if (meta.citation) {
      const add = (name: string, content: string) => {
        const el = document.createElement('meta');
        el.name = name;
        el.content = content;
        document.head.appendChild(el);
      };
      add('citation_title', meta.citation.title);
      meta.citation.authors.forEach(a => add('citation_author', a));
      add('citation_publication_date', meta.citation.date.replace(/-/g, '/'));
      add('citation_abstract_html_url', url);
      if (pdfUrl) add('citation_pdf_url', pdfUrl);
      if (meta.citation.doi) add('citation_doi', meta.citation.doi);
    }
    return removeCitationTags;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
};
