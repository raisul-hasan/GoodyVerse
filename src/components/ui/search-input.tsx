import { Button } from "./button";
import { Input } from "./form-controls";
export function SearchInput({
  id,
  defaultValue = "",
  label = "Search catalog",
}: {
  id: string;
  defaultValue?: string;
  label?: string;
}) {
  return (
    <form
      role="search"
      aria-label={label}
      method="get"
      action="/search"
      className="search-form"
    >
      <label className="sr-only" htmlFor={id}>
        {label}
      </label>
      <Input
        id={id}
        name="q"
        type="search"
        maxLength={200}
        defaultValue={defaultValue}
        placeholder="Title, author or ISBN"
      />
      <Button type="submit">Search</Button>
    </form>
  );
}
