import type { Metadata } from "next";
import { PatternFinder } from "./PatternFinder";

export const metadata: Metadata = { title: "Pattern finder · LeetCode Patterns" };

export default function PatternsPage() {
  return <PatternFinder />;
}
