// Runs a coding problem's test cases: the student's design and the model answer get the same
// input sequence, and every output is compared after every step (black-box, so any state encoding
// or internal structure that behaves the same passes).

import type { VerilogProblem } from "../types";
import { compileDesign, SimError, type CompileResult, type Design, type Diag } from "./sim";

export interface Step {
  /** Input values to apply (decimal numbers), held until changed. */
  set?: Record<string, number>;
  /** After applying `set`, pulse the clock (outputs are checked just after the rising edge). */
  tick?: boolean;
  /** false: apply the step but don't compare outputs (e.g. before an asynchronous reset). */
  check?: boolean;
}

export interface TestCase {
  name: string;
  steps: Step[];
  /** Shown to the student and run by "Run samples". */
  sample?: boolean;
  /** Override the top module's parameters for this test (e.g. { W: 16 }). */
  params?: Record<string, number>;
}

export interface Requires {
  /** Exactly this many instances of each module in the top module. */
  instances?: Record<string, number>;
  /** Parameters the top module must declare. */
  params?: string[];
  /** Only continuous assignments (no always blocks, gates or instances). */
  assignOnly?: boolean;
  /** Only gate primitives (no assign, always blocks or instances). */
  gatesOnly?: boolean;
}

export interface Row {
  tick: boolean;
  /** Outputs weren't compared on this step. */
  skip?: boolean;
  inputs: Record<string, bigint>;
  exp: Record<string, bigint>;
  got: Record<string, bigint>;
  bad: string[];
}

export interface TestResult {
  name: string;
  sample: boolean;
  pass: boolean;
  rows: Row[];
  /** Index of the first row with a wrong output, or -1. */
  firstBad: number;
  error?: string;
}

export interface StructureCheck {
  label: string;
  ok: boolean;
  detail?: string;
}

export interface Judgement {
  diags: Diag[];
  /** Compiled and the ports match: tests were run. */
  ok: boolean;
  results: TestResult[];
  structure: StructureCheck[];
}

const key = (p?: Record<string, number>) => JSON.stringify(p ?? {});

function portErrors(mine: Design, ref: Design, top: string, src: string): Diag[] {
  const line = Math.max(1, src.split("\n").findIndex((l) => new RegExp(`\\bmodule\\s+${top}\\b`).test(l)) + 1);
  const at = { line, col: 1, end: 200 };
  const out: Diag[] = [];
  for (const rp of ref.ports) {
    const p = mine.ports.find((x) => x.name === rp.name);
    if (!p) out.push({ severity: "error", message: `Port \`${rp.name}\` (${rp.dir}${rp.width > 1 ? ` [${rp.width - 1}:0]` : ""}) is missing from module ${top}; port names must match the question`, ...at });
    else if (p.dir !== rp.dir) out.push({ severity: "error", message: `Port \`${rp.name}\` should be an ${rp.dir}`, ...at });
    else if (p.width !== rp.width) out.push({ severity: "error", message: `Port \`${rp.name}\` should be ${rp.width} bit${rp.width === 1 ? "" : "s"} wide (yours is ${p.width})`, ...at });
  }
  for (const p of mine.ports) if (!ref.ports.some((r) => r.name === p.name)) out.push({ severity: "error", message: `Port \`${p.name}\` isn't one of the ports in the question (${ref.ports.map((r) => r.name).join(", ")})`, ...at });
  return out;
}

/** How many design-requirement checks a problem has (1 mark each). */
export function requirementCount(p: VerilogProblem): number {
  const r = p.requires;
  if (!r) return 0;
  return Object.keys(r.instances ?? {}).length + (r.params?.length ?? 0) + (r.assignOnly ? 1 : 0) + (r.gatesOnly ? 1 : 0);
}

export function structureChecks(p: VerilogProblem, d: Design): StructureCheck[] {
  const r = p.requires;
  if (!r) return [];
  const out: StructureCheck[] = [];
  for (const [m, n] of Object.entries(r.instances ?? {})) {
    const got = d.instCounts[m] ?? 0;
    out.push({ label: `Uses exactly ${n === 1 ? "one" : n} \`${m}\` instance${n === 1 ? "" : "s"}`, ok: got === n, detail: got === n ? undefined : `found ${got}` });
  }
  for (const name of r.params ?? []) out.push({ label: `Declares a parameter \`${name}\``, ok: d.params.includes(name), detail: d.params.includes(name) ? undefined : "not found in the module" });
  if (r.assignOnly) {
    const other = d.alwaysCount + d.gateCount + Object.values(d.instCounts).reduce((s, x) => s + x, 0);
    out.push({ label: "Uses only continuous assignments (assign)", ok: other === 0 && d.assignCount > 0, detail: other ? "found always blocks, gates or instances" : undefined });
  }
  if (r.gatesOnly) {
    const other = d.alwaysCount + d.assignCount + Object.values(d.instCounts).reduce((s, x) => s + x, 0);
    out.push({ label: "Uses only gate primitives (and, or, not, …)", ok: other === 0 && d.gateCount > 0, detail: other ? "found assign statements, always blocks or instances" : undefined });
  }
  return out;
}

function runOne(tc: TestCase, mine: Design, ref: Design, clock?: string): TestResult {
  const rows: Row[] = [];
  const outs = ref.ports.filter((p) => p.dir === "output");
  const ins = ref.ports.filter((p) => p.dir === "input" && p.name !== clock);
  const res: TestResult = { name: tc.name, sample: !!tc.sample, pass: true, rows, firstBad: -1 };
  mine.sim.reset();
  ref.sim.reset();
  const both = (f: (d: Design) => void) => {
    f(ref);
    try {
      f(mine);
    } catch (e) {
      if (e instanceof SimError) throw Object.assign(e, { mine: true });
      throw e;
    }
  };
  try {
    for (const st of tc.steps) {
      for (const [n, v] of Object.entries(st.set ?? {})) both((d) => d.setInput(n, BigInt(v)));
      both((d) => d.sim.settle());
      if (st.tick && clock) {
        both((d) => {
          d.setInput(clock, 1n);
          d.sim.settle();
        });
      }
      const row: Row = { tick: !!st.tick, skip: st.check === false, inputs: {}, exp: {}, got: {}, bad: [] };
      for (const p of ins) row.inputs[p.name] = ref.get(p.name);
      for (const p of outs) {
        row.exp[p.name] = ref.get(p.name);
        row.got[p.name] = mine.get(p.name);
        if (!row.skip && row.exp[p.name] !== row.got[p.name]) row.bad.push(p.name);
      }
      rows.push(row);
      if (row.bad.length && res.firstBad < 0) res.firstBad = rows.length - 1;
      if (st.tick && clock)
        both((d) => {
          d.setInput(clock, 0n);
          d.sim.settle();
        });
    }
  } catch (e) {
    if (e instanceof SimError && (e as SimError & { mine?: boolean }).mine) {
      res.error = e.message;
    } else throw e;
  }
  res.pass = res.firstBad < 0 && !res.error;
  return res;
}

/** Compile the student's code and (optionally only the sample) tests against the model answer. */
export function judge(p: VerilogProblem, src: string, which: "samples" | "all"): Judgement {
  const cache = new Map<string, { mine: CompileResult; ref: CompileResult }>();
  const get = (params?: Record<string, number>) => {
    const k = key(params);
    let c = cache.get(k);
    if (!c) {
      const ref = compileDesign(p.reference, p.top, p.provided, params);
      if (!ref.design) throw new Error(`Model answer for ${p.slug} doesn't compile: ${ref.diags.map((d) => `${d.line}: ${d.message}`).join("; ")}`);
      c = { mine: compileDesign(src, p.top, p.provided, params), ref };
      cache.set(k, c);
    }
    return c;
  };
  const base = get();
  const diags = [...base.mine.diags];
  if (!base.mine.design) return { diags, ok: false, results: [], structure: [] };
  const pe = portErrors(base.mine.design, base.ref.design!, p.top, src);
  if (pe.length) return { diags: [...diags, ...pe], ok: false, results: [], structure: [] };
  const cases = which === "samples" ? p.tests.filter((t) => t.sample) : p.tests;
  const results: TestResult[] = [];
  for (const tc of cases) {
    const c = get(tc.params);
    if (!c.mine.design) {
      results.push({ name: tc.name, sample: !!tc.sample, pass: false, rows: [], firstBad: -1, error: c.mine.diags.find((d) => d.severity === "error")?.message ?? "Doesn't compile with these parameters" });
      continue;
    }
    results.push(runOne(tc, c.mine.design, c.ref.design!, p.clock));
  }
  return { diags, ok: true, results, structure: structureChecks(p, base.mine.design) };
}

/** Run the model answer alone (to show expected outputs for the sample tests). */
export function expectedRows(p: VerilogProblem, tc: TestCase): Row[] {
  const ref = compileDesign(p.reference, p.top, p.provided, tc.params).design;
  if (!ref) return [];
  return runOne(tc, ref, compileDesign(p.reference, p.top, p.provided, tc.params).design!, p.clock).rows;
}

export function fmtValue(v: bigint, width: number, radix?: "b" | "d" | "h"): string {
  const r = radix ?? (width === 1 ? "b" : width <= 6 ? "b" : "d");
  if (width === 1) return v.toString();
  if (r === "b") return v.toString(2).padStart(width, "0");
  if (r === "h") return v.toString(16).toUpperCase().padStart(Math.ceil(width / 4), "0");
  return v.toString();
}
