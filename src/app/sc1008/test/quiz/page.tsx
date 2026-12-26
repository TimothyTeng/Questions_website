import type { Metadata } from "next";
import { Suspense } from "react";
import { QuizEntry } from "./Quiz";

export const metadata: Metadata = { title: "Concept quiz · SC1008 Prep" };

export default function Sc1008QuizPage() {
  return (
    <Suspense fallback={<div className="page narrow muted">Loading questions…</div>}>
      <QuizEntry />
    </Suspense>
  );
}
