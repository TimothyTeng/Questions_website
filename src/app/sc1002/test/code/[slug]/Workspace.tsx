"use client";

import { CodingWorkspace } from "@/components/sc1001/CodingWorkspace";
import { coding } from "@/lib/sc1002/store";
import type { AiProblem } from "@/lib/sc1002/types";

export function Workspace({ problem }: { problem: AiProblem }) {
  return <CodingWorkspace course="sc1002" problem={problem} onSubmitted={(passed, total) => coding.recordAnswers([{ id: problem.slug, correct: passed === total }])} />;
}
