"use client";
import { useId, useRef, useState } from "react";
import Link from "next/link";
import { Button } from "../ui/button";
import { BottomSheet } from "../ui/drawer";
import { Input, Select, Checkbox } from "../ui/form-controls";
import { FormField } from "../ui/form-field";
type Choice = { id: string; name: string };
export type CatalogFilterOptions = {
  categories: readonly Choice[];
  authors: readonly Choice[];
  tags: readonly Choice[];
  formats: readonly string[];
  colors: readonly string[];
  sizes: readonly string[];
};
function FilterForm({
  pathname,
  query,
  options,
  fixedCategory = false,
  fixedType = false,
  curated = false,
  onSale = false,
}: {
  pathname: string;
  query: Readonly<Record<string, string>>;
  options: CatalogFilterOptions;
  fixedCategory?: boolean;
  fixedType?: boolean;
  curated?: boolean;
  onSale?: boolean;
}) {
  const prefix = useId();
  const group = (
    name: "categoryId" | "authorId" | "tagId",
    label: string,
    choices: readonly Choice[],
  ) => (
    <FormField id={prefix + name} label={label}>
      <Select id={prefix + name} name={name} defaultValue={query[name] ?? ""}>
        <option value="">All</option>
        {choices.map((item) => (
          <option value={item.id} key={item.id}>
            {item.name}
          </option>
        ))}
      </Select>
    </FormField>
  );
  const variant = (
    name: "format" | "color" | "size",
    label: string,
    values: readonly string[],
  ) =>
    values.length > 0 && (
      <FormField id={prefix + name} label={label}>
        <Select id={prefix + name} name={name} defaultValue={query[name] ?? ""}>
          <option value="">All</option>
          {values.map((value) => (
            <option value={value} key={value}>
              {value}
            </option>
          ))}
        </Select>
      </FormField>
    );
  return (
    <form method="get" action={pathname} className="form-stack">
      <FormField id={prefix + "-q"} label="Search within these products">
        <Input
          id={prefix + "-q"}
          type="search"
          name="q"
          maxLength={200}
          defaultValue={query.q ?? ""}
        />
      </FormField>
      {fixedType ? (
        <input type="hidden" name="type" value={query.type ?? ""} />
      ) : (
        <FormField id={prefix + "-type"} label="Product type">
          <Select
            id={prefix + "-type"}
            name="type"
            defaultValue={query.type ?? ""}
          >
            <option value="">Books and stationery</option>
            <option value="book">Books</option>
            <option value="stationery">Stationery</option>
          </Select>
        </FormField>
      )}
      {fixedCategory ? (
        <input type="hidden" name="categoryId" value={query.categoryId ?? ""} />
      ) : (
        group("categoryId", "Category", options.categories)
      )}
      {group("authorId", "Author", options.authors)}
      {group("tagId", "Tag", options.tags)}
      {variant("format", "Edition format", options.formats)}
      {variant("color", "Color", options.colors)}
      {variant("size", "Size", options.sizes)}
      <div className="editor-grid">
        <FormField id={prefix + "-min"} label="Minimum price (Tk)">
          <Input
            id={prefix + "-min"}
            name="minPrice"
            inputMode="decimal"
            maxLength={32}
            defaultValue={query.minPrice ?? ""}
          />
        </FormField>
        <FormField id={prefix + "-max"} label="Maximum price (Tk)">
          <Input
            id={prefix + "-max"}
            name="maxPrice"
            inputMode="decimal"
            maxLength={32}
            defaultValue={query.maxPrice ?? ""}
          />
        </FormField>
      </div>
      <p className="form-hint">
        {onSale
          ? "Price range uses the lowest matching published sale option."
          : "Price range uses the lowest published active option."}
      </p>
      <Checkbox
        label="In-stock options only"
        name="inStock"
        value="1"
        defaultChecked={query.inStock === "1"}
      />
      <FormField id={prefix + "-sort"} label="Sort products">
        <Select
          id={prefix + "-sort"}
          name="sort"
          defaultValue={query.sort ?? (curated ? "curated" : "newest")}
        >
          {curated && <option value="curated">Collection order</option>}
          <option value="newest">Recently published</option>
          <option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option>
        </Select>
      </FormField>
      <Button type="submit">Apply filters</Button>
      <Link prefetch={false} href={pathname}>
        Clear filters
      </Link>
    </form>
  );
}
type FilterProps = Parameters<typeof FilterForm>[0];
export function CatalogFilters(props: FilterProps) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <>
      <aside className="catalog-sidebar" aria-label="Catalog filters">
        <h2>Filters</h2>
        <FilterForm {...props} />
      </aside>
      <div className="catalog-mobile-filters">
        <Button variant="outline" ref={trigger} onClick={() => setOpen(true)}>
          Filter and sort
        </Button>
        <BottomSheet
          open={open}
          onOpenChange={setOpen}
          title="Filter catalog"
          returnFocusRef={trigger}
        >
          <FilterForm {...props} />
        </BottomSheet>
      </div>
    </>
  );
}
export function CatalogSort({
  pathname,
  query,
  curated,
}: {
  pathname: string;
  query: Readonly<Record<string, string>>;
  curated: boolean;
}) {
  const id = useId();
  return (
    <form action={pathname} method="get" className="catalog-sort">
      {Object.entries(query)
        .filter(([key]) => key !== "sort" && key !== "page")
        .map(([key, value]) => (
          <input key={key} type="hidden" name={key} value={value} />
        ))}
      <label className="sr-only" htmlFor={id}>
        Sort results
      </label>
      <Select
        id={id}
        name="sort"
        defaultValue={query.sort ?? (curated ? "curated" : "newest")}
      >
        {curated && <option value="curated">Collection order</option>}
        <option value="newest">Recently published</option>
        <option value="price-asc">Price: low to high</option>
        <option value="price-desc">Price: high to low</option>
      </Select>
      <Button type="submit" variant="outline">
        Sort
      </Button>
    </form>
  );
}
