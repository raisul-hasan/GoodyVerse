import { requireAdminPage } from "@/server/auth/admin-session";
import { readRecentActivity } from "@/server/audit/service";
import { formatDhakaDateTime } from "@/lib/dates";

const labels: Record<string, string> = {
  "auth.bootstrap": "Administrator created",
  "auth.password.accepted": "Password accepted",
  "auth.enrollment.started": "Authenticator setup started",
  "auth.factor.verified": "Authenticator verified",
  "auth.recovery.used": "Recovery code used",
  "auth.logout": "Signed out",
};
export const metadata = { title: "Admin activity — Goody Verse" };
export default async function ActivityPage() {
  const actor = await requireAdminPage("audit.read");
  const entries = await readRecentActivity(actor.session.id);
  return (
    <section>
      <h1>Recent activity</h1>
      <p>Security and shop changes recorded by the server.</p>
      {entries.length === 0 ? (
        <p>No activity has been recorded yet.</p>
      ) : (
        <ul className="activity-list">
          {entries.map((entry) => (
            <li key={entry.id}>
              <strong>
                {labels[entry.action] ?? entry.action.replaceAll(".", " ")}
              </strong>
              <span>{entry.entity.replaceAll("_", " ")}</span>
              <time dateTime={entry.createdAt.toISOString()}>
                {formatDhakaDateTime(entry.createdAt)}
              </time>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
