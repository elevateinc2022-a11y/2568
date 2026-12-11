import { ResearchPaper } from '../types';

// Papers uploaded without a cover image used to be given a random stock photo from
// picsum.photos, and that link was saved in the database. Those links are treated
// as "no image", so such papers show the OERC cover instead.

export const DEFAULT_COVER = import.meta.env.BASE_URL + 'images/paper-cover.svg';

// The paper's own uploaded image, or undefined if it has none.
export const ownImage = (url?: string | null): string | undefined =>
  !url || /^https?:\/\/([a-z0-9-]+\.)?picsum\.photos\//i.test(url) ? undefined : url;

// What to show as the paper's cover.
export const paperImage = (paper: ResearchPaper): string => ownImage(paper.imageUrl) || DEFAULT_COVER;
