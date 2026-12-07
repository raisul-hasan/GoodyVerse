import Link from "next/link";
import { AdminPageHeader } from "./admin-page-header";
const tasks = [
  {
    href: "/admin/products/new",
    title: "Add a product",
    text: "Enter a book or stationery item, add photos and save a private draft.",
  },
  {
    href: "/admin/media",
    title: "Manage images",
    text: "Upload covers and website photos, then add their descriptions.",
  },
  {
    href: "/admin/content/homepage",
    title: "Edit the homepage",
    text: "Choose featured products and update sections, images and announcements.",
  },
  {
    href: "/admin/content/pages",
    title: "Manage pages",
    text: "Write and publish your About page, FAQ and shop policies.",
  },
] as const;
export function AdminOverview({
  products,
  drafts,
  media,
}: {
  products: number;
  drafts: number;
  media: number;
}) {
  return (
    <section className="form-stack admin-overview">
      <AdminPageHeader
        eyebrow="Your workspace"
        title="Shop administration"
        description="Everything you need to keep your catalog and website up to date."
        actions={
          <Link prefetch={false} className="button" href="/admin/products/new">
            Add product
          </Link>
        }
      />
      <dl className="admin-statistics">
        {[
          {
            label: "Products",
            count: products,
            note: "All saved product records",
          },
          {
            label: "Draft products",
            count: drafts,
            note: "Private, unpublished products",
          },
          {
            label: "Ready images",
            count: media,
            note: "Available in your image library",
          },
        ].map((item) => (
          <div key={item.label}>
            <dt>{item.label}</dt>
            <dd>{item.count}</dd>
            <p>{item.note}</p>
          </div>
        ))}
      </dl>
      <section className="form-stack">
        <div className="admin-section-heading">
          <div>
            <p className="eyebrow">Start here</p>
            <h2>What would you like to work on?</h2>
          </div>
        </div>
        <div className="admin-task-grid">
          {tasks.map((task, index) => (
            <Link
              prefetch={false}
              className="admin-task-card"
              href={task.href}
              key={task.href}
            >
              <span className="admin-task-number">0{index + 1}</span>
              <h3>{task.title}</h3>
              <p>{task.text}</p>
              <span className="admin-task-action">
                Open{" "}
                {index === 0
                  ? "product editor"
                  : index === 1
                    ? "image library"
                    : index === 2
                      ? "homepage editor"
                      : "pages"}
              </span>
            </Link>
          ))}
        </div>
      </section>
      <section className="admin-workflow">
        <div>
          <p className="eyebrow">From draft to storefront</p>
          <h2>Your publishing workflow</h2>
          <p>
            {products === 0
              ? "Your catalog is empty. Start with one product and publish it when it is ready."
              : "Saved edits stay private until you deliberately publish them."}
          </p>
        </div>
        <ol>
          <li>
            <strong>Enter the details</strong>
            <span>
              Add the product information, images, variants and stock.
            </span>
          </li>
          <li>
            <strong>Save and preview</strong>
            <span>Check your saved draft before it goes public.</span>
          </li>
          <li>
            <strong>Publish</strong>
            <span>
              Your published product appears on the website without a new
              deployment.
            </span>
          </li>
        </ol>
      </section>
    </section>
  );
}
