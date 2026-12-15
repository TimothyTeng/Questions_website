import type { VerilogProblem } from "@/lib/sc1005/types";
import { COMB_PROBLEMS } from "./comb";
import { SEQ_PROBLEMS } from "./seq";

export const VERILOG_PROBLEMS: VerilogProblem[] = [...COMB_PROBLEMS, ...SEQ_PROBLEMS];

export const problemBySlug = (slug: string) => VERILOG_PROBLEMS.find((p) => p.slug === slug);
