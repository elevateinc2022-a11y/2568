import { useEffect, useState } from 'react';
import { ResearchPaper } from '../types';

// Each deploy copies every PDF onto oerc.ca and writes /pdf-links.json
// (see scripts/prerender.mjs). Use that copy when it exists and still matches the
// paper's current PDF; otherwise (dev server, paper added or PDF replaced since the
// last deploy) fall back to the Supabase link.

type PdfLinks = Record<string, { src: string; url: string }>;

let linksPromise: Promise<PdfLinks> | null = null;
const loadLinks = () =>
  (linksPromise ??= fetch('/pdf-links.json')
    .then(res => (res.ok ? res.json() : {}))
    .catch(() => ({})));

const pick = (paper: ResearchPaper, links: PdfLinks) => {
  const hosted = links[paper.id];
  return hosted && hosted.src === paper.pdfUrl ? hosted.url : paper.pdfUrl;
};

export const useHostedPdf = (paper: ResearchPaper | null | undefined): string | undefined => {
  const [links, setLinks] = useState<PdfLinks | null>(null);
  useEffect(() => {
    let active = true;
    loadLinks().then(l => active && setLinks(l));
    return () => {
      active = false;
    };
  }, []);
  if (!paper) return undefined;
  return links ? pick(paper, links) : paper.pdfUrl;
};
