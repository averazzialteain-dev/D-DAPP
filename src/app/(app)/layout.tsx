import { getSessionUser } from "@/lib/auth";
import { ensureSeed } from "@/lib/ensure-seed";
import { AppShell } from "@/components/shell";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await ensureSeed();
  const user = await getSessionUser();
  return <AppShell initialUser={user}>{children}</AppShell>;
}
