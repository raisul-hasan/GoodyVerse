import { z } from "zod";
export const authMailSchema = z.strictObject({
  id: z.uuid(),
  createdAt: z.iso.datetime(),
  to: z.email().max(254),
  purpose: z.enum(["verify", "reset"]),
  link: z.url().max(1000),
});
export type AuthMail = z.infer<typeof authMailSchema>;
export interface EmailProvider {
  send(message: AuthMail): Promise<void>;
}
