import type { Metadata } from "next";
import { Suspense } from "react";
import { ProblemList } from "./ProblemList";

export const metadata: Metadata = { title: "Coding questions · SC1008 Prep" };

export default function Sc1008CodePage() {
  return (
    <Suspense fallback={<div className="page muted">Loading questions…</div>}>
      <ProblemList />
    </Suspense>
  );
}
