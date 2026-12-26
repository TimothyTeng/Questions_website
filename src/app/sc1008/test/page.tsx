import type { Metadata } from "next";
import { TestHub } from "./TestHub";

export const metadata: Metadata = { title: "Test · SC1008 Prep" };

export default function Sc1008TestPage() {
  return <TestHub />;
}
