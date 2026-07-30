import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { adventures } from "@/db/schema";
import { getEffectiveUser } from "@/lib/auth";
import { AdventurePlayer } from "@/components/adventure-player";
import Link from "next/link";
import { IconArrowRight } from "@/components/icons";

type Params = { params: Promise<{ id: string }> };

export default async function AdventurePlayPage({ params }: Params) {
  const user = await getEffectiveUser();
  if (!user) redirect("/");

  const { id } = await params;
  const advId = Number(id);
  if (!Number.isFinite(advId)) redirect("/adventure");

  const rows = await db
    .select()
    .from(adventures)
    .where(and(eq(adventures.id, advId), eq(adventures.userId, user.id)))
    .limit(1);
  const adventure = rows[0];

  if (!adventure) redirect("/adventure");

  return (
    <div>
      <div className="anim-fade-up mb-4 flex items-center justify-between">
        <Link
          href="/adventure"
          className="flex items-center gap-1.5 text-sm font-semibold text-gold-500 hover:text-gold-300 transition-colors"
        >
          <IconArrowRight size={14} className="rotate-180" />
          Torna alle avventure
        </Link>
      </div>
      <AdventurePlayer adventure={adventure} />
    </div>
  );
}
