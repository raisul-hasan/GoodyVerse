import type { ReactNode } from "react";

export function ContentSection({
  children,
  alternate = false,
  labelledBy,
}: {
  children: ReactNode;
  alternate?: boolean;
  labelledBy?: string;
}) {
  return (
    <section
      className="content-section"
      data-tone={alternate ? "alternate" : undefined}
      aria-labelledby={labelledBy}
    >
      <div className="container-shell stack">{children}</div>
    </section>
  );
}
