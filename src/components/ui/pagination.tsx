import Link from "next/link";
import { isSafeLink } from "@/lib/links";
export function Pagination({
  page,
  pages,
  pathname,
  query,
}: {
  page: number;
  pages: number;
  pathname: string;
  query: Readonly<Record<string, string>>;
}) {
  if (!isSafeLink(pathname) || !pathname.startsWith("/"))
    throw new Error("Pagination requires an internal route.");
  if (pages <= 1) return null;
  const href = (target: number) => {
    const params = new URLSearchParams(query);
    params.set("page", String(target));
    return pathname + "?" + params.toString();
  };
  const numbers = Array.from(new Set([1, pages, page - 1, page, page + 1]))
    .filter((n) => n >= 1 && n <= pages)
    .sort((a, b) => a - b);
  return (
    <nav aria-label="Catalog pages" className="catalog-pagination">
      {page > 1 ? (
        <Link
          prefetch={false}
          className="button"
          data-variant="outline"
          href={href(page - 1)}
        >
          Previous page
        </Link>
      ) : (
        <span className="muted" aria-disabled="true">
          Previous page
        </span>
      )}
      <p className="sr-only">
        Page {page} of {pages}
      </p>
      <ol className="pagination-numbers">
        {numbers.map((number, index) => (
          <li key={number}>
            {index > 0 && number > numbers[index - 1] + 1 && (
              <span aria-hidden="true">?</span>
            )}
            <Link
              prefetch={false}
              className="button"
              data-variant="ghost"
              href={href(number)}
              aria-label={`Page ${number}`}
              aria-current={number === page ? "page" : undefined}
            >
              {number}
            </Link>
          </li>
        ))}
      </ol>
      {page < pages ? (
        <Link
          prefetch={false}
          className="button"
          data-variant="outline"
          href={href(page + 1)}
        >
          Next page
        </Link>
      ) : (
        <span className="muted" aria-disabled="true">
          Next page
        </span>
      )}
    </nav>
  );
}
