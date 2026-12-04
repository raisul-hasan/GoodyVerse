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
      <p>
        Page {page} of {pages}
      </p>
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
