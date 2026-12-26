import type { Metadata } from "next";
import { LearnIndex } from "./LearnIndex";

export const metadata: Metadata = { title: "Learn · SC1008 Prep" };

export default function Sc1008LearnPage() {
  return <LearnIndex />;
}
