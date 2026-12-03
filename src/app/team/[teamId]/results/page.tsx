import { notFound } from "next/navigation";
import { ResultsView } from "@/components/TeamViews";

export default async function ResultsPage({ params }: { params: Promise<{ teamId: string }> }) {
  const { teamId } = await params;
  const id = Number(teamId);
  if (!Number.isInteger(id) || id <= 0) notFound();
  return <ResultsView teamId={id} />;
}
