import type { Step, TestCase } from "@/lib/sc1005/verilog/testbench";

// Builders for testbench stimulus. Expected outputs always come from running the model answer.

/** Deterministic PRNG (mulberry32), so hidden tests are the same on every run. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return (n: number) => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (((t ^ (t >>> 14)) >>> 0) / 4294967296) * n;
  };
}

export type Vec = Record<string, number>;

/** Every combination of the inputs; the first input is the most significant. */
export function allVectors(widths: Record<string, number>): Vec[] {
  const names = Object.keys(widths);
  const total = names.reduce((s, n) => s + widths[n], 0);
  const out: Vec[] = [];
  for (let k = 0; k < 2 ** total; k++) {
    const v: Vec = {};
    let sh = total;
    for (const n of names) {
      sh -= widths[n];
      v[n] = Math.floor(k / 2 ** sh) % 2 ** widths[n];
    }
    out.push(v);
  }
  return out;
}

export function randomVectors(widths: Record<string, number>, count: number, seed: number): Vec[] {
  const r = rng(seed);
  return Array.from({ length: count }, () => Object.fromEntries(Object.entries(widths).map(([n, w]) => [n, Math.floor(r(2 ** w))])));
}

export const comb = (name: string, vectors: Vec[], sample = false): TestCase => ({ name, sample, steps: vectors.map((set) => ({ set })) });

/** One clock pulse after applying `set`. */
export const tick = (set?: Vec): Step => ({ set, tick: true });

/** `n` clock pulses, applying `set` before the first. */
export const ticks = (n: number, set?: Vec): Step[] => Array.from({ length: n }, (_, k) => tick(k === 0 ? set : undefined));

/** One clock pulse per entry, applying that entry's inputs. */
export const clocked = (sets: Vec[]): Step[] => sets.map((s) => tick(s));

/** Random clocked stimulus: each input drawn with the given width (or from a picker). */
export function randomClocked(n: number, seed: number, gen: Record<string, number | ((r: (n: number) => number) => number)>): Step[] {
  const r = rng(seed);
  return Array.from({ length: n }, () => tick(Object.fromEntries(Object.entries(gen).map(([k, g]) => [k, typeof g === "number" ? Math.floor(r(2 ** g)) : g(r)]))));
}

export const seq = (name: string, steps: Step[], sample = false): TestCase => ({ name, sample, steps });

// ---- modules given in the questions ----

export const MUX41 = `module mux41 (input [3:0] D, input [1:0] S, output W);
  assign W = D[S];
endmodule
`;

export const UMC4 = `module umc4 (input [3:0] A, B, output U);
  assign U = (A >= B);
endmodule
`;

export const ULT4 = `module ult4 (input [3:0] A, B, output L);
  assign L = (A < B);
endmodule
`;

export const DEC3TO8 = `module dec3to8 (input [2:0] i, input en, output [7:0] d);
  assign d = en ? (8'b1 << i) : 8'b0;
endmodule
`;

/** One clock pulse per value of input `name`; `first` is applied with the first value. */
export const series = (name: string, values: number[], first: Vec = {}): Step[] => clocked(values.map((v, k) => (k === 0 ? { ...first, [name]: v } : { [name]: v })));
