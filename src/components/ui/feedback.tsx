import type { ReactNode } from "react";

export function Skeleton({ label = "Loading" }: { label?: string }) {
  return (
    <div role="status" aria-label={label}>
      <div className="skeleton" aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </div>
  );
}
export function Spinner({ label = "Saving" }: { label?: string }) {
  return (
    <span role="status" aria-label={label}>
      <span className="spinner" aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </span>
  );
}
export function EmptyState({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="feedback">
      <h2>{title}</h2>
      {children && <p className="muted">{children}</p>}
    </div>
  );
}
export function ErrorState({
  title = "Something went wrong",
  children,
}: {
  title?: string;
  children?: ReactNode;
}) {
  return (
    <div className="feedback" data-tone="error" role="alert">
      <h2>{title}</h2>
      {children}
    </div>
  );
}
