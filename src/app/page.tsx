import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { ensureSeed } from "@/lib/ensure-seed";

export default async function Home() {
  await ensureSeed();
  const user = await getSessionUser();
  redirect(user ? "/dashboard" : "/login");
}
