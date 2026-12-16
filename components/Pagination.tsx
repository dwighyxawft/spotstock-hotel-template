import Link from "next/link";

interface PaginationProps {
  page: number;
  hasMore: boolean;
  /** Builds a link for a target page while preserving other query params. */
  hrefFor: (page: number) => string;
}

export default function Pagination({ page, hasMore, hrefFor }: PaginationProps) {
  if (page === 1 && !hasMore) return null;

  return (
    <nav aria-label="Pagination" className="flex items-center justify-center gap-3 mt-12">
      {page > 1 ? (
        <Link
          href={hrefFor(page - 1)}
          className="px-5 py-2.5 rounded-md bg-charcoal-900 border border-charcoal-800 text-cream-100 hover:border-gold-500/50 hover:text-gold-400 transition-all text-sm font-medium"
        >
          Previous
        </Link>
      ) : (
        <span className="px-5 py-2.5 rounded-md bg-charcoal-900 border border-charcoal-800 text-cream-500 text-sm font-medium opacity-50 cursor-not-allowed">
          Previous
        </span>
      )}

      <span className="text-cream-400 text-sm tabular-nums">Page {page}</span>

      {hasMore ? (
        <Link
          href={hrefFor(page + 1)}
          className="px-5 py-2.5 rounded-md bg-charcoal-900 border border-charcoal-800 text-cream-100 hover:border-gold-500/50 hover:text-gold-400 transition-all text-sm font-medium"
        >
          Next
        </Link>
      ) : (
        <span className="px-5 py-2.5 rounded-md bg-charcoal-900 border border-charcoal-800 text-cream-500 text-sm font-medium opacity-50 cursor-not-allowed">
          Next
        </span>
      )}
    </nav>
  );
}
