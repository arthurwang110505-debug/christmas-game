import { notFound } from "next/navigation";
import { TeamHub } from "@/components/TeamViews";

export default async function TeamPage({ params }: { params: Promise<{ teamId: string }> }) {
  const { teamId } = await params;
  const id = Number(teamId);
  if (!Number.isInteger(id) || id <= 0) notFound();
  return <TeamHub teamId={id} />;
}
