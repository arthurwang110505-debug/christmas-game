import { notFound } from "next/navigation";
import { StageClient } from "@/components/TeamViews";
import { STAGE_NUMBERS, type StageNumber } from "@/lib/types";

export default async function StagePage({
  params,
}: {
  params: Promise<{ teamId: string; stage: string }>;
}) {
  const { teamId, stage } = await params;
  const id = Number(teamId);
  const number = Number(stage) as StageNumber;
  if (!Number.isInteger(id) || id <= 0 || !STAGE_NUMBERS.includes(number)) notFound();
  return <StageClient teamId={id} stage={number} />;
}
