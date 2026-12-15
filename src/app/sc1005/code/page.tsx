import type { Metadata } from "next";
import { ProblemList } from "./ProblemList";

export const metadata: Metadata = { title: "Verilog coding · SC1005 Prep" };

export default function VerilogCodePage() {
  return <ProblemList />;
}
