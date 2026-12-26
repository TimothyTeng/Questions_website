import type { Metadata } from "next";
import { Suspense } from "react";
import { TestHub } from "./TestHub";

export const metadata: Metadata = { title: "Test · SC1002 Prep" };

export default function Sc1002TestPage() {
  return (
    <Suspense fallback={<div className="page narrow muted">Loading…</div>}>
      <TestHub />
    </Suspense>
  );
}
