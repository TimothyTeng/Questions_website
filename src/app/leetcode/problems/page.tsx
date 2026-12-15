import type { Metadata } from "next";
import { ProblemList } from "./ProblemList";

export const metadata: Metadata = { title: "Problem list · LeetCode Patterns" };

export default function ProblemsPage() {
  return <ProblemList />;
}
