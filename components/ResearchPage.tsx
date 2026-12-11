import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, User, Calendar, Search, Loader2, SlidersHorizontal, X, ChevronDown, ChevronUp, ExternalLink, Scale } from 'lucide-react';
import ResearchCard from './ResearchCard';
import { ResearchPaper } from '../types';
import { usePageMeta, splitAuthors, truncate, SITE_URL, doiFromUrl } from '../utils/seo';
import { useHostedPdf } from '../utils/hostedPdf';
import { getLicense } from '../utils/licenses';
import { ownImage, paperImage } from '../utils/paperImage';

import { formatDate } from '../utils/formatDate';
interface ResearchPageProps {
  initialPapers: ResearchPaper[];
  loading: boolean;
}

type SortOption = 'relevance' | 'newest' | 'oldest' | 'title';

const PAGE_SIZE = 12;
const TOP_TAG_COUNT = 8;

// Read the year straight from the "YYYY-MM-DD" string. Using new Date() would
// parse it as UTC and could shift Jan 1 into the previous year in Canadian time zones.
const getYear = (p: ResearchPaper) => (p.date || '').slice(0, 4);

const getSearchTerms = (search: string) => search.toLowerCase().trim().split(/\s+/).filter(Boolean);

const matchesSearch = (p: ResearchPaper, terms: string[]) =>
  terms.every(term =>
    p.title.toLowerCase().includes(term) ||
    p.author.toLowerCase().includes(term) ||
    p.abstract.toLowerCase().includes(term) ||
    p.tags?.some(tag => tag.toLowerCase().includes(term))
  );

// Higher score = better match. Title hits count most, abstract hits least.
const relevanceScore = (p: ResearchPaper, terms: string[]) => {
  let score = 0;
  const title = p.title.toLowerCase();
  const author = p.author.toLowerCase();
  const abstract = p.abstract.toLowerCase();
  const tags = (p.tags || []).map(t => t.toLowerCase());
  for (const term of terms) {
    if (title.includes(term)) score += title.startsWith(term) ? 6 : 5;
    if (tags.includes(term)) score += 4;
    else if (tags.some(t => t.includes(term))) score += 3;
    if (author.includes(term)) score += 3;
    if (abstract.includes(term)) score += 1;
  }
  return score;
};

const ResearchPage: React.FC<ResearchPageProps> = ({ initialPapers, loading }) => {
  const { paperId: selectedPaperId } = useParams<{ paperId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  // Papers opened from the library are marked so "Back to Research Library" can
  // return to that list with the visitor's filters. From anywhere else (home page,
  // shared link, Google) the button opens the library itself.
  const onSelectPaper = (id: string) => navigate(`/research/${id}`, { state: { fromLibrary: true } });
  const cameFromLibrary = (location.state as { fromLibrary?: boolean } | null)?.fromLibrary === true;
  const onClearSelectedPaper = () => (cameFromLibrary ? navigate(-1) : navigate('/research'));
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [selectedYear, setSelectedYear] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [sortTouched, setSortTouched] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [showAllTags, setShowAllTags] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const selectedPaper = selectedPaperId ? initialPapers.find(p => p.id === selectedPaperId) : null;

  // The oerc.ca copy of the PDF when this deploy has one, else the Supabase link.
  const pdfLink = useHostedPdf(selectedPaper);

  // Paper pages get their own title, link preview and Google Scholar tags.
  usePageMeta(
    selectedPaper
      ? {
          title: selectedPaper.title,
          description: truncate(selectedPaper.abstract),
          path: `/research/${selectedPaper.id}`,
          image: ownImage(selectedPaper.imageUrl),
          type: 'article',
          citation: {
            title: selectedPaper.title,
            authors: splitAuthors(selectedPaper.author),
            date: selectedPaper.date,
            pdfUrl: pdfLink?.startsWith('/') ? `${SITE_URL}${pdfLink}` : pdfLink,
            doi: doiFromUrl(selectedPaper.sourceUrl),
          },
        }
      : null
  );

  useEffect(() => {
    if (selectedPaperId) window.scrollTo(0, 0);
  }, [selectedPaperId]);

  const terms = useMemo(() => getSearchTerms(searchTerm), [searchTerm]);
  const isSearching = terms.length > 0;

  // While searching, default to "Best match" unless the visitor picked a sort themselves.
  const effectiveSort: SortOption =
    isSearching && !sortTouched ? 'relevance' : (!isSearching && sortBy === 'relevance' ? 'newest' : sortBy);

  const hasTags = (p: ResearchPaper, tags: string[]) => tags.every(tag => p.tags?.includes(tag));

  // All tags, most used first (alphabetical on ties).
  const allTags = useMemo(() => {
    const counts = new Map<string, number>();
    initialPapers.forEach(p => (p.tags || []).forEach(t => counts.set(t, (counts.get(t) || 0) + 1)));
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([tag]) => tag);
  }, [initialPapers]);

  // Papers matching everything except the year (used for year counts).
  const matchingIgnoringYear = useMemo(
    () => initialPapers.filter(p => hasTags(p, selectedTags) && (!isSearching || matchesSearch(p, terms))),
    [initialPapers, selectedTags, terms, isSearching]
  );

  // Final filtered list.
  const filteredPapers = useMemo(
    () => matchingIgnoringYear.filter(p => !selectedYear || getYear(p) === selectedYear),
    [matchingIgnoringYear, selectedYear]
  );

  const sortedPapers = useMemo(() => {
    const list = [...filteredPapers];
    switch (effectiveSort) {
      case 'relevance': {
        const scores = new Map(list.map(p => [p.id, relevanceScore(p, terms)]));
        return list.sort((a, b) => (scores.get(b.id)! - scores.get(a.id)!) || b.date.localeCompare(a.date));
      }
      case 'oldest':
        return list.sort((a, b) => a.date.localeCompare(b.date));
      case 'title':
        return list.sort((a, b) => a.title.localeCompare(b.title));
      case 'newest':
      default:
        return list.sort((a, b) => b.date.localeCompare(a.date));
    }
  }, [filteredPapers, effectiveSort, terms]);

  // How many results each topic would leave if added to the current filters.
  const tagCounts = useMemo(() => {
    const counts = new Map<string, number>();
    filteredPapers.forEach(p => (p.tags || []).forEach(t => counts.set(t, (counts.get(t) || 0) + 1)));
    return counts;
  }, [filteredPapers]);

  const yearOptions = useMemo(() => {
    const counts = new Map<string, number>();
    initialPapers.forEach(p => { const y = getYear(p); if (y) counts.set(y, 0); });
    matchingIgnoringYear.forEach(p => { const y = getYear(p); if (y) counts.set(y, (counts.get(y) || 0) + 1); });
    return Array.from(counts.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [initialPapers, matchingIgnoringYear]);

  // Top topics, plus any selected topic so it never disappears behind "Show all".
  const visibleTags = showAllTags
    ? allTags
    : Array.from(new Set([...allTags.slice(0, TOP_TAG_COUNT), ...selectedTags]));

  // Start back at the first page whenever the filters or sort change.
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [searchTerm, selectedTags, selectedYear, effectiveSort]);

  const activeFilterCount = selectedTags.length + (selectedYear ? 1 : 0);
  const hasAnyFilter = activeFilterCount > 0 || isSearching;

  const handleTagToggle = (tag: string) => {
    setSelectedTags(prev => (prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]));
  };

  const clearAll = () => {
    setSearchTerm('');
    setSelectedTags([]);
    setSelectedYear('');
  };

  const handleSortChange = (value: SortOption) => {
    setSortBy(value);
    setSortTouched(true);
  };

  if (selectedPaperId && !selectedPaper) {
    return (
      <div className="py-12 bg-slate-50 min-h-screen">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20">
              <Loader2 className="h-12 w-12 text-brand-600 animate-spin mb-4" />
              <p className="text-slate-600">Loading paper...</p>
            </div>
          ) : (
            <div className="py-20 bg-white rounded-2xl border border-slate-100">
              <h1 className="text-2xl font-serif font-bold text-slate-900 mb-3">Paper not found</h1>
              <p className="text-slate-600 mb-6">This paper may have been removed, or the link may be incorrect.</p>
              <button onClick={() => navigate('/research')} className="text-brand-600 font-medium hover:underline">
                Browse the Research Library
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (selectedPaper) {
    const license = getLicense(selectedPaper.license);
    return (
      <div className="py-12 bg-slate-50 min-h-screen">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <button
            onClick={onClearSelectedPaper}
            className="flex items-center text-brand-600 font-medium hover:underline mb-8"
          >
            <ArrowLeft className="h-4 w-4 mr-2" /> Back to Research Library
          </button>

          <div className="bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden">
            <div className="h-64 md:h-80 overflow-hidden relative">
              <img
                src={paperImage(selectedPaper)}
                alt=""
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent"></div>
              <div className="absolute bottom-6 left-6 md:left-10 text-white">
                 <div className="flex gap-2 mb-3">
                   {selectedPaper.tags?.map(tag => (
                      <span key={tag} className="px-2 py-1 bg-brand-600/90 backdrop-blur-sm text-xs font-bold rounded uppercase tracking-wide">
                        {tag}
                      </span>
                   ))}
                 </div>
                 <h1 className="text-3xl md:text-4xl font-serif font-bold leading-tight">{selectedPaper.title}</h1>
              </div>
            </div>

            <div className="p-8 md:p-12 grid grid-cols-1 lg:grid-cols-3 gap-12">
               <div className="lg:col-span-2 space-y-8">
                  <div className="flex items-center text-slate-500 text-sm border-b border-slate-100 pb-6">
                      <User className="h-4 w-4 mr-2" />
                      <span className="mr-6 font-medium text-slate-900">{selectedPaper.author}</span>
                      <Calendar className="h-4 w-4 mr-2" />
                      <span>{formatDate(selectedPaper.date)}</span>
                  </div>

                  {selectedPaper.sourceJournal && (
                    <div className="bg-brand-50 border border-brand-100 rounded-lg p-4 text-sm text-slate-700 leading-relaxed">
                      <span className="font-bold text-slate-900">Reprint. </span>
                      Originally published in {selectedPaper.sourceJournal.replace(/\.\s*$/, '')}.
                      {selectedPaper.sourceUrl && (
                        <> <a href={selectedPaper.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-brand-600 hover:underline break-all">{selectedPaper.sourceUrl}</a>.</>
                      )}
                      {license && <> Reproduced here under {license.label}; no changes were made.</>}
                    </div>
                  )}

                  <div>
                     <h3 className="text-xl font-bold text-slate-900 mb-4">Abstract</h3>
                     <p className="text-slate-600 leading-relaxed text-lg">
                       {selectedPaper.abstract}
                     </p>
                  </div>
               </div>

               <div className="space-y-6">
                  <div className="bg-slate-50 p-6 rounded-xl border border-slate-200">
                     <h3 className="font-bold text-slate-900 mb-4">Actions</h3>
                     <a
                       href={pdfLink || "#"}
                       target="_blank"
                       rel="noopener noreferrer"
                       className="w-full flex items-center justify-center bg-brand-600 text-white px-6 py-3 rounded-lg font-bold hover:bg-brand-700 transition-colors shadow-sm mb-3"
                     >
                       Read Full Text Here
                     </a>
                  </div>

                  {(selectedPaper.sourceUrl || license) && (
                    <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-4 text-sm">
                      {selectedPaper.sourceUrl && (
                        <div>
                          <h3 className="font-bold text-slate-900 mb-1">Original source</h3>
                          <a
                            href={selectedPaper.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center text-brand-600 hover:underline break-all"
                          >
                            {(() => { try { return new URL(selectedPaper.sourceUrl).hostname.replace(/^www\./, ''); } catch { return selectedPaper.sourceUrl; } })()}
                            <ExternalLink className="h-3.5 w-3.5 ml-1 shrink-0" />
                          </a>
                        </div>
                      )}
                      {license && (
                        <div>
                          <h3 className="font-bold text-slate-900 mb-1 flex items-center"><Scale className="h-4 w-4 mr-1.5" /> License</h3>
                          {license.url ? (
                            <a href={license.url} target="_blank" rel="noopener noreferrer license" className="text-brand-600 hover:underline">
                              {license.label}
                            </a>
                          ) : (
                            <span className="text-slate-700">{license.label}</span>
                          )}
                          <p className="text-slate-500 mt-2 leading-relaxed">
                            “{selectedPaper.title}” by {selectedPaper.author}
                            {selectedPaper.sourceUrl ? ', originally published at the source above' : ''}. {license.url ? `Shared under ${license.label}.` : `${license.label}.`}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
               </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const shownPapers = sortedPapers.slice(0, visibleCount);
  const remaining = sortedPapers.length - shownPapers.length;

  return (
    <div className="py-12 bg-slate-50 min-h-screen">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h1 className="text-4xl font-serif font-bold text-slate-900 mb-6">Research Library</h1>

            {/* Search + sort toolbar */}
            <div className="flex flex-col sm:flex-row gap-3 mb-4">
                <form onSubmit={(e) => e.preventDefault()} className="relative flex-1" role="search">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                    <input
                        type="search"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="Search titles, authors, abstracts, topics..."
                        aria-label="Search research papers"
                        className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-brand-500 focus:outline-none"
                    />
                </form>
                <div className="flex gap-3">
                    <button
                        type="button"
                        onClick={() => setFiltersOpen(o => !o)}
                        aria-expanded={filtersOpen}
                        className="lg:hidden flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-white border border-slate-200 rounded-lg text-slate-700 hover:border-brand-500"
                    >
                        <SlidersHorizontal className="h-4 w-4" />
                        Filters{activeFilterCount > 0 && ` (${activeFilterCount})`}
                    </button>
                    <label className="flex items-center gap-2 text-sm text-slate-600">
                        <span className="hidden sm:inline whitespace-nowrap">Sort by</span>
                        <select
                            value={effectiveSort}
                            onChange={(e) => handleSortChange(e.target.value as SortOption)}
                            aria-label="Sort papers"
                            className="py-2.5 pl-3 pr-8 text-sm bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-brand-500 focus:outline-none"
                        >
                            {isSearching && <option value="relevance">Best match</option>}
                            <option value="newest">Newest first</option>
                            <option value="oldest">Oldest first</option>
                            <option value="title">Title A–Z</option>
                        </select>
                    </label>
                </div>
            </div>

            <div className="flex flex-col lg:flex-row gap-8">
                <aside className={`${filtersOpen ? 'block' : 'hidden'} lg:block w-full lg:w-64 shrink-0 space-y-6`}>
                    {yearOptions.length > 1 && (
                        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
                            <h3 className="font-bold text-slate-900 mb-3">Year</h3>
                            <select
                                value={selectedYear}
                                onChange={(e) => setSelectedYear(e.target.value)}
                                aria-label="Filter by year"
                                className="w-full py-2 pl-3 pr-8 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-brand-500 focus:outline-none"
                            >
                                <option value="">All years</option>
                                {yearOptions.map(([year, count]) => (
                                    <option key={year} value={year} disabled={count === 0 && year !== selectedYear}>
                                        {year} ({count})
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}

                    {allTags.length > 0 && (
                        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="font-bold text-slate-900">Topics</h3>
                                {selectedTags.length > 0 && (
                                    <button onClick={() => setSelectedTags([])} className="text-xs text-brand-600 hover:underline">Clear</button>
                                )}
                            </div>
                            <div className="space-y-3">
                                {visibleTags.map(tag => {
                                    const checked = selectedTags.includes(tag);
                                    const count = tagCounts.get(tag) || 0;
                                    const disabled = !checked && count === 0;
                                    return (
                                        <label
                                            key={tag}
                                            className={`flex items-start space-x-3 group ${disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
                                        >
                                            <div className="relative flex items-center h-5">
                                                <input
                                                    type="checkbox"
                                                    checked={checked}
                                                    disabled={disabled}
                                                    onChange={() => handleTagToggle(tag)}
                                                    className="peer h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500 focus:ring-2 focus:ring-offset-0 transition-all cursor-pointer disabled:cursor-not-allowed"
                                                />
                                            </div>
                                            <span className={`flex-1 text-sm leading-tight transition-colors ${!disabled ? 'group-hover:text-brand-700' : ''} ${checked ? 'text-slate-900 font-medium' : 'text-slate-600'}`}>
                                                {tag}
                                            </span>
                                            <span className="text-xs text-slate-400 tabular-nums">{count}</span>
                                        </label>
                                    );
                                })}
                            </div>
                            {allTags.length > TOP_TAG_COUNT && (
                                <button
                                    onClick={() => setShowAllTags(s => !s)}
                                    className="mt-4 flex items-center text-sm text-brand-600 font-medium hover:underline"
                                >
                                    {showAllTags ? (
                                        <>Show fewer <ChevronUp className="h-4 w-4 ml-1" /></>
                                    ) : (
                                        <>Show all {allTags.length} topics <ChevronDown className="h-4 w-4 ml-1" /></>
                                    )}
                                </button>
                            )}
                        </div>
                    )}
                </aside>

                <div className="flex-1 min-w-0">
                    {loading ? (
                        <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl shadow-sm border border-slate-100">
                            <Loader2 className="h-12 w-12 text-brand-600 animate-spin mb-4" />
                            <p className="text-slate-600">Curating research papers...</p>
                        </div>
                    ) : (
                        <>
                            {/* Active filters */}
                            {hasAnyFilter && (
                                <div className="flex flex-wrap items-center gap-2 mb-4">
                                    {isSearching && (
                                        <FilterChip label={`"${searchTerm.trim()}"`} onRemove={() => setSearchTerm('')} />
                                    )}
                                    {selectedYear && (
                                        <FilterChip label={selectedYear} onRemove={() => setSelectedYear('')} />
                                    )}
                                    {selectedTags.map(tag => (
                                        <FilterChip key={tag} label={tag} onRemove={() => handleTagToggle(tag)} />
                                    ))}
                                    <button onClick={clearAll} className="text-sm text-brand-600 font-medium hover:underline ml-1">
                                        Clear all
                                    </button>
                                </div>
                            )}

                            <div className="mb-4 text-sm text-slate-500" aria-live="polite">
                                {sortedPapers.length === 0
                                    ? 'No papers found'
                                    : `Showing ${shownPapers.length} of ${sortedPapers.length} ${sortedPapers.length === 1 ? 'paper' : 'papers'}`}
                                {selectedTags.length > 1 && <span> tagged with <strong>all {selectedTags.length}</strong> selected topics</span>}
                            </div>

                            {sortedPapers.length > 0 ? (
                                <>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                                        {shownPapers.map((paper, idx) => (
                                            <ResearchCard
                                              key={paper.id || idx}
                                              paper={paper}
                                              onClick={(p) => onSelectPaper(p.id)}
                                            />
                                        ))}
                                    </div>
                                    {remaining > 0 && (
                                        <div className="mt-8 text-center">
                                            <button
                                                onClick={() => setVisibleCount(c => c + PAGE_SIZE)}
                                                className="px-6 py-3 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:border-brand-500 hover:text-brand-700 shadow-sm transition-colors"
                                            >
                                                Load more ({remaining} remaining)
                                            </button>
                                        </div>
                                    )}
                                </>
                            ) : (
                                <div className="text-center py-20 bg-white rounded-2xl border border-slate-100 border-dashed">
                                    <p className="text-slate-500">No papers match your search and filters.</p>
                                    {hasAnyFilter && (
                                        <button onClick={clearAll} className="mt-4 text-brand-600 font-medium hover:underline">
                                            Clear all filters
                                        </button>
                                    )}
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>
        </div>
    </div>
  );
};

const FilterChip: React.FC<{ label: string; onRemove: () => void }> = ({ label, onRemove }) => (
  <span className="inline-flex items-center gap-1 pl-3 pr-1.5 py-1 bg-brand-50 text-brand-700 text-sm rounded-full border border-brand-100">
    <span className="max-w-[16rem] truncate">{label}</span>
    <button
      onClick={onRemove}
      aria-label={`Remove filter ${label}`}
      className="p-0.5 rounded-full hover:bg-brand-100"
    >
      <X className="h-3.5 w-3.5" />
    </button>
  </span>
);

export default ResearchPage;
