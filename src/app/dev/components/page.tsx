import { notFound } from "next/navigation";
import { ComponentsShowcase } from "@/components/dev/components-showcase";
import { getEnvironment } from "@/server/config/env";

export const dynamic = "force-dynamic";
export default function ComponentsPage() {
  if (
    process.env.NODE_ENV !== "development" ||
    getEnvironment().APP_ENV !== "local"
  )
    notFound();
  return <ComponentsShowcase />;
}
