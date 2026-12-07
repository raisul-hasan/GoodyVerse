import { Badge } from "../ui/badge";
export function AdminStatus({ status }: { status: string }) {
  return (
    <span className="admin-status">
      <Badge
        tone={
          status === "published" || status === "ready"
            ? "success"
            : status === "failed"
              ? "danger"
              : "neutral"
        }
      >
        {status}
      </Badge>
    </span>
  );
}
