"use client";

import { SURVEY_EVIDENCE, type SurveyEvidenceItem } from "@/lib/surveyEvidence";

interface EvidenceChipProps {
  id: SurveyEvidenceItem["id"];
}

export function EvidenceChip({ id }: EvidenceChipProps) {
  const item = SURVEY_EVIDENCE[id];
  return (
    <span className="inline-block rounded-full bg-orange-50 border border-orange-200 px-2.5 py-0.5 text-xs font-medium text-[#9A3412]">
      {item.count} of {item.total} · {item.finding} · pilot survey n={item.total}
    </span>
  );
}
