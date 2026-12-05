import { notFound } from "next/navigation";
import { customerAccountsEnabled } from "@/server/config/env";
import { requireAdminPage } from "@/server/auth/admin-session";
import { getPrivatePreviewMail } from "@/server/customer-auth/preview-mail";
export const metadata = {
  title: "Private email preview — Goody Verse",
  robots: { index: false, follow: false },
};
export default async function AuthMailPreview() {
  if (!customerAccountsEnabled()) notFound();
  const actor = await requireAdminPage("auth.preview-mail.read");
  const messages = await getPrivatePreviewMail(actor.session.id);
  return (
    <section className="form-stack">
      <h1>Local email preview</h1>
      <p>
        Private development messages. No email was sent to a real recipient. Do
        not share these links or capture this inbox.
      </p>
      {messages.length ? (
        messages.map((message) => (
          <article className="panel form-stack" key={message.id}>
            <h2>
              {message.purpose === "verify" ? "Verify email" : "Reset password"}
            </h2>
            <p>To: {message.to}</p>
            <time dateTime={message.createdAt}>
              {new Date(message.createdAt).toLocaleString("en-GB", {
                timeZone: "Asia/Dhaka",
              })}
            </time>
            <a href={message.link} target="_blank" rel="noopener noreferrer">
              {message.purpose === "verify"
                ? "Open verification message"
                : "Open reset message"}
            </a>
          </article>
        ))
      ) : (
        <p role="status">No preview messages yet.</p>
      )}
    </section>
  );
}
