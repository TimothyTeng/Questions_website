"use client";

// Part 1 visuals: binary search (bounds, on the answer, rotated) and the constraints → complexity budget.

import { useMemo, useState, type ComponentType } from "react";
import { ArrayRow, InputPicker, Label, PlainViz, StepViz, Svg, Var, parseNums, type Frame, type Tone } from "./kit";

// ───────────── Lower bound ─────────────

const LOWER_CODE = `def lower_bound(a, x):
    lo, hi = 0, len(a)       # answer lies in [lo, hi]
    while lo < hi:
        mid = (lo + hi) // 2
        if a[mid] < x:
            lo = mid + 1     # mid and everything left: too small
        else:
            hi = mid         # mid could be the answer
    return lo                # first index with a[i] >= x`;

interface BSFrame extends Frame {
  lo: number;
  hi: number;
  mid?: number;
}

function lowerFrames(a: number[], x: number): BSFrame[] {
  const f: BSFrame[] = [];
  let lo = 0;
  let hi = a.length;
  f.push({ lo, hi, line: 2, msg: `Find the **first index with a[i] ≥ ${x}**. Half-open range: \`hi = len(a)\` allows "none qualifies".` });
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    f.push({ lo, hi, mid, line: [3, 4], msg: `mid = (${lo} + ${hi}) // 2 = ${mid}, a[mid] = ${a[mid]}.` });
    if (a[mid] < x) {
      lo = mid + 1;
      f.push({ lo, hi, mid, line: [5, 6], msg: `${a[mid]} < ${x}: the answer is right of mid. lo = ${lo}.` });
    } else {
      hi = mid;
      f.push({ lo, hi, mid, line: [7, 8], msg: `${a[mid]} ≥ ${x}: mid qualifies, but something left of it might too. hi = ${mid} (mid stays a candidate).` });
    }
  }
  f.push({
    lo,
    hi,
    line: 9,
    msg: lo < a.length ? `lo == hi = **${lo}**: a[${lo}] = ${a[lo]} is the first element ≥ ${x}. $O(\\log n)$ probes.` : `lo = ${lo} = len(a): every element is < ${x} (insert position at the end).`,
  });
  return f;
}

export function LowerBoundViz() {
  const [input, setInput] = useState("1, 3, 3, 5, 5, 5, 8, 9, 12, 15 ; x = 5");
  const { a, x } = useMemo(() => {
    const [p, q] = input.split(";");
    const arr = parseNums(p, 13).sort((m, n) => m - n);
    const t = parseNums(q ?? "", 1)[0];
    return arr.length ? { a: arr, x: t ?? arr[0] } : { a: [1, 3, 5], x: 3 };
  }, [input]);
  const frames = useMemo(() => lowerFrames(a, x), [a, x]);
  const cw = Math.min(44, (530 - 4 * (a.length + 1)) / (a.length + 1));
  return (
    <StepViz
      title="Binary search: lower bound (first ≥ x)"
      frames={frames}
      code={LOWER_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "x = 5 (duplicates)", value: "1, 3, 3, 5, 5, 5, 8, 9, 12, 15 ; x = 5" },
            { label: "x = 6 (absent)", value: "1, 3, 3, 5, 5, 5, 8, 9, 12, 15 ; x = 6" },
            { label: "x = 99 (past end)", value: "1, 3, 3, 5, 5, 5, 8, 9, 12, 15 ; x = 99" },
          ]}
          placeholder="sorted nums ; x = …"
        />
      }
      draw={(f) => (
        <Svg w={560} h={130}>
          <ArrayRow
            values={[...a, "end"]}
            x={10}
            y={40}
            cw={cw}
            fontSize={cw < 38 ? 12 : 15}
            tone={(i) => (i === f.mid ? "cur" : f.lo === f.hi && i === f.lo ? "good" : i < f.lo || i >= f.hi ? "dim" : "win")}
            pointers={[{ i: f.lo, label: "lo", tone: "good" }, { i: f.hi, label: "hi", tone: "bad", above: true }, ...(f.mid !== undefined ? [{ i: f.mid, label: "mid" }] : [])]}
          />
        </Svg>
      )}
      readout={(f) => (
        <>
          <Var name="[lo, hi)" value={`[${f.lo}, ${f.hi})`} />
          <Var name="candidates" value={f.hi - f.lo} />
        </>
      )}
      tasks={[
        "Change one character of the code to get **upper bound** (first > x). Which line?",
        "Count of x = upper_bound − lower_bound. Check it on the duplicates preset.",
        "Why does `hi = mid` (not `mid − 1`) never loop forever here?",
      ]}
    />
  );
}

// ───────────── Binary search on the answer (Koko Eating Bananas) ─────────────

const KOKO_CODE = `def minEatingSpeed(piles, h):
    def hours(k):                       # monotone in k
        return sum((p + k - 1) // k for p in piles)
    lo, hi = 1, max(piles)
    while lo < hi:
        mid = (lo + hi) // 2
        if hours(mid) <= h:
            hi = mid        # speed mid works → try slower
        else:
            lo = mid + 1    # too slow
    return lo`;

interface KokoFrame extends Frame {
  lo: number;
  hi: number;
  mid?: number;
  probed: [number, number][];
}

function kokoFrames(piles: number[], h: number): KokoFrame[] {
  const hours = (k: number) => piles.reduce((s, p) => s + Math.ceil(p / k), 0);
  const f: KokoFrame[] = [];
  let lo = 1;
  let hi = Math.max(...piles);
  const probed: [number, number][] = [];
  f.push({ lo, hi, probed: [], line: 4, msg: `Answer space: speeds 1…${hi}. "Can she finish at speed k?" is **monotone** — false…false, true…true. Find the first true.` });
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    const hm = hours(mid);
    probed.push([mid, hm]);
    f.push({ lo, hi, mid, probed: [...probed], line: [5, 6, 7], msg: `Probe k = ${mid}: hours = ${hm} ${hm <= h ? "≤" : ">"} h = ${h}.` });
    if (hm <= h) {
      hi = mid;
      f.push({ lo, hi, mid, probed: [...probed], line: 8, msg: `Feasible, so every faster speed is too. Keep ${mid}, discard above: hi = ${mid}.` });
    } else {
      lo = mid + 1;
      f.push({ lo, hi, mid, probed: [...probed], line: 10, msg: `Infeasible, so every slower speed is too. lo = ${mid + 1}.` });
    }
  }
  f.push({ lo, hi, probed, line: 11, msg: `Minimum speed **${lo}**, found with ${probed.length} probes instead of ${Math.max(...piles)}. Total $O(n \\log M)$.` });
  return f;
}

export function KokoViz() {
  const [input, setInput] = useState("3, 6, 7, 11 ; h = 8");
  const { piles, h } = useMemo(() => {
    const [p, q] = input.split(";");
    const a = parseNums(p, 8).map((v) => Math.max(1, Math.min(v, 30)));
    const hh = parseNums(q ?? "", 1)[0];
    const pl = a.length ? a : [3, 6, 7, 11];
    return { piles: pl, h: Math.max(pl.length, hh ?? 8) };
  }, [input]);
  const frames = useMemo(() => kokoFrames(piles, h), [piles, h]);
  const M = Math.max(...piles);
  const cw = Math.min(36, (540 - 2 * M) / M);
  const hours = (k: number) => piles.reduce((s, p) => s + Math.ceil(p / k), 0);
  return (
    <StepViz
      title="Binary search on the answer: Koko Eating Bananas"
      frames={frames}
      code={KOKO_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "h = 8", value: "3, 6, 7, 11 ; h = 8" },
            { label: "h = 5 (tight)", value: "30, 11, 23, 4, 20 ; h = 5" },
            { label: "h = 6", value: "30, 11, 23, 4, 20 ; h = 6" },
          ]}
          placeholder="piles ; h = …"
        />
      }
      draw={(f) => {
        const known = new Map(f.probed);
        const tone = (i: number): Tone => {
          const k = i + 1;
          if (k === f.mid) return "cur";
          if (f.lo === f.hi && k === f.lo) return "done";
          if (k < f.lo) return "bad";
          if (k > f.hi) return "good";
          return "win";
        };
        return (
          <Svg w={560} h={160}>
            <Label x={10} y={16} bold>
              speed k →
            </Label>
            <ArrayRow values={Array.from({ length: M }, (_, i) => i + 1)} x={10} y={28} cw={cw} gap={2} ch={30} fontSize={M > 18 ? 9 : 12} tone={tone} showIndex={false} />
            {Array.from({ length: M }, (_, i) =>
              known.has(i + 1) ? (
                <Label key={i} x={10 + i * (cw + 2) + cw / 2} y={76} anchor="middle" size={10} color={known.get(i + 1)! <= h ? "var(--good)" : "var(--bad)"} bold>
                  {known.get(i + 1)}h
                </Label>
              ) : null,
            )}
            <Label x={10} y={108}>
              red = proven too slow · green = proven fast enough · blue = still possible
            </Label>
            <Label x={10} y={132}>
              {`hours(k), k = 1, 2, …: ${Array.from({ length: Math.min(M, 14) }, (_, i) => hours(i + 1)).join(", ")}${M > 14 ? ", …" : ""}  (never increases)`}
            </Label>
          </Svg>
        );
      }}
      readout={(f) => (
        <>
          <Var name="[lo, hi]" value={`[${f.lo}, ${f.hi}]`} />
          <Var name="probes" value={f.probed.length} />
        </>
      )}
      tasks={[
        "Spot the template: **“minimise the maximum” / “smallest X such that …”** with a cheap feasibility check → binary search on X.",
        "Apply it to Split Array Largest Sum: what are `lo`, `hi` and the check?",
        "Why `(p + k - 1) // k` instead of `p // k`?",
      ]}
    />
  );
}

// ───────────── Search in Rotated Sorted Array ─────────────

const ROTATED_CODE = `def search(a, x):
    lo, hi = 0, len(a) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if a[mid] == x:
            return mid
        if a[lo] <= a[mid]:              # left half sorted
            if a[lo] <= x < a[mid]:
                hi = mid - 1
            else:
                lo = mid + 1
        else:                            # right half sorted
            if a[mid] < x <= a[hi]:
                lo = mid + 1
            else:
                hi = mid - 1
    return -1`;

interface RotFrame extends Frame {
  lo: number;
  hi: number;
  mid?: number;
  sorted?: [number, number];
  found?: number;
}

function rotatedFrames(a: number[], x: number): RotFrame[] {
  const f: RotFrame[] = [];
  let lo = 0;
  let hi = a.length - 1;
  f.push({ lo, hi, line: 2, msg: "Rotated sorted array: at any `mid`, **at least one half is sorted**. Use the sorted half to decide where x can be." });
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (a[mid] === x) {
      f.push({ lo, hi, mid, found: mid, line: [4, 5, 6], msg: `a[${mid}] = ${x}. Found at index **${mid}**.` });
      return f;
    }
    if (a[lo] <= a[mid]) {
      const inside = a[lo] <= x && x < a[mid];
      f.push({ lo, hi, mid, sorted: [lo, mid], line: [4, 7, 8], msg: `a[lo]=${a[lo]} ≤ a[mid]=${a[mid]} → left half [${lo}..${mid}] is sorted. Is ${a[lo]} ≤ ${x} < ${a[mid]}? **${inside ? "Yes" : "No"}**.` });
      const plo = lo;
      if (inside) hi = mid - 1;
      else lo = mid + 1;
      f.push({ lo, hi, mid, sorted: [plo, mid], line: inside ? 9 : 11, msg: inside ? `x must be in the sorted left half: hi = ${hi}.` : `x can't be in the sorted left half, so go right: lo = ${lo}.` });
    } else {
      const inside = a[mid] < x && x <= a[hi];
      f.push({ lo, hi, mid, sorted: [mid, hi], line: [4, 12, 13], msg: `a[lo]=${a[lo]} > a[mid]=${a[mid]}: the drop is on the left, so right half [${mid}..${hi}] is sorted. Is ${a[mid]} < ${x} ≤ ${a[hi]}? **${inside ? "Yes" : "No"}**.` });
      const phi = hi;
      if (inside) lo = mid + 1;
      else hi = mid - 1;
      f.push({ lo, hi, mid, sorted: [mid, phi], line: inside ? 14 : 16, msg: inside ? `x must be in the sorted right half: lo = ${lo}.` : `Not in the sorted right half: hi = ${hi}.` });
    }
  }
  f.push({ lo, hi, line: 17, msg: "Range empty: x is not present → -1." });
  return f;
}

export function RotatedViz() {
  const [input, setInput] = useState("15, 18, 22, 27, 2, 5, 8, 11, 13 ; x = 5");
  const { a, x } = useMemo(() => {
    const [p, q] = input.split(";");
    const arr = [...new Set(parseNums(p, 13))];
    const t = parseNums(q ?? "", 1)[0];
    return arr.length ? { a: arr, x: t ?? arr[0] } : { a: [4, 5, 6, 7, 0, 1, 2], x: 0 };
  }, [input]);
  const frames = useMemo(() => rotatedFrames(a, x), [a, x]);
  const cw = Math.min(44, (540 - 4 * a.length) / a.length);
  const xOf = (i: number) => 10 + i * (cw + 4);
  const mx = Math.max(...a);
  const mn = Math.min(...a);
  const yOf = (v: number) => 180 - ((v - mn) / Math.max(1, mx - mn)) * 60;
  return (
    <StepViz
      title="Search in Rotated Sorted Array"
      frames={frames}
      code={ROTATED_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "x = 5", value: "15, 18, 22, 27, 2, 5, 8, 11, 13 ; x = 5" },
            { label: "x = 18", value: "15, 18, 22, 27, 2, 5, 8, 11, 13 ; x = 18" },
            { label: "x = 3 (absent)", value: "4, 5, 6, 7, 0, 1, 2 ; x = 3" },
          ]}
          placeholder="rotated nums ; x = …"
        />
      }
      draw={(f) => {
        const tone = (i: number): Tone => (i === f.found ? "done" : i === f.mid ? "cur" : i < f.lo || i > f.hi ? "dim" : "win");
        return (
          <Svg w={560} h={200}>
            <ArrayRow values={a} x={10} y={24} cw={cw} tone={tone} pointers={f.mid !== undefined ? [{ i: f.mid, label: "mid" }] : []} />
            {f.sorted && (
              <rect x={xOf(f.sorted[0]) - 3} y={19} width={xOf(f.sorted[1]) - xOf(f.sorted[0]) + cw + 6} height={50} rx={8} fill="none" stroke="var(--good)" strokeWidth={2} strokeDasharray="5 3" />
            )}
            <polyline points={a.map((v, i) => `${xOf(i) + cw / 2},${yOf(v)}`).join(" ")} fill="none" stroke="var(--muted)" strokeWidth={1.5} />
            {a.map((v, i) => (
              <circle key={i} cx={xOf(i) + cw / 2} cy={yOf(v)} r={4} fill={i === f.mid ? "var(--accent)" : i < f.lo || i > f.hi ? "var(--border)" : "var(--t-vec)"} />
            ))}
            <Label x={10} y={196} size={11}>
              value plot: two ascending runs · dashed box = the half proven sorted
            </Label>
          </Svg>
        );
      }}
      readout={(f) => (
        <>
          <Var name="[lo, hi]" value={`[${f.lo}, ${f.hi}]`} />
          {f.found !== undefined && <Var name="answer" value={f.found} tone="good" />}
        </>
      )}
      tasks={[
        "Find Minimum in Rotated Sorted Array: compare `a[mid]` with `a[hi]` instead. Which half do you keep?",
        "With duplicates (LC 81), `a[lo] == a[mid] == a[hi]` gives no information. What's the fix, and the worst case?",
      ]}
    />
  );
}

// ───────────── Constraints → complexity budget ─────────────

const GROWTH: { label: string; f: (n: number) => number; ex: string }[] = [
  { label: "O(log n)", f: (n) => Math.log2(Math.max(2, n)), ex: "binary search, fast power" },
  { label: "O(√n)", f: (n) => Math.sqrt(n), ex: "divisor / prime checks" },
  { label: "O(n)", f: (n) => n, ex: "one pass: hashing, two pointers, sliding window" },
  { label: "O(n log n)", f: (n) => n * Math.log2(Math.max(2, n)), ex: "sorting, heaps, binary search per element" },
  { label: "O(n²)", f: (n) => n * n, ex: "all pairs, 2-D DP over two strings" },
  { label: "O(n³)", f: (n) => n ** 3, ex: "interval DP, Floyd–Warshall" },
  { label: "O(2ⁿ·n)", f: (n) => (n > 1000 ? Infinity : 2 ** n * n), ex: "subsets, bitmask DP" },
  { label: "O(n!)", f: (n) => (n > 170 ? Infinity : Array.from({ length: n }, (_, i) => i + 1).reduce((p, q) => p * q, 1)), ex: "permutations, brute-force orderings" },
];

export function ComplexityBudgetViz() {
  const [exp, setExp] = useState(5);
  const [lang, setLang] = useState<"py" | "cpp">("py");
  const n = Math.round(10 ** exp);
  const budget = lang === "py" ? 1e7 : 3e8;
  const W = 560;
  const x0 = 100;
  const span = W - x0 - 80;
  const logMax = 18;
  const bx = (v: number) => x0 + (Math.min(logMax, Math.log10(Math.max(1, v))) / logMax) * span;
  const fmt = (v: number) =>
    !isFinite(v) || v > 1e18 ? "> 10¹⁸" : v >= 1e6 ? `${(v / 10 ** Math.floor(Math.log10(v))).toFixed(1)}e${Math.floor(Math.log10(v))}` : v >= 100 ? Math.round(v).toLocaleString() : v.toFixed(1);
  const fits = GROWTH.filter((g) => g.f(n) <= budget);
  return (
    <PlainViz
      title="Constraints → complexity budget"
      hint="Drag n or pick a typical constraint. Bars use a log scale; past the dashed line usually means Time Limit Exceeded."
      figure={
        <Svg w={W} h={GROWTH.length * 34 + 44}>
          <line x1={bx(budget)} x2={bx(budget)} y1={10} y2={GROWTH.length * 34 + 16} stroke="var(--bad)" strokeDasharray="5 4" strokeWidth={2} />
          <Label x={Math.min(bx(budget) - 4, W - 10)} y={GROWTH.length * 34 + 34} color="var(--bad)" bold anchor="end">
            ~1 s ({lang === "py" ? "Python ≈ 10⁷" : "C++/Java ≈ 3·10⁸"} simple ops)
          </Label>
          {GROWTH.map((g, i) => {
            const v = g.f(n);
            const ok = v <= budget;
            return (
              <g key={g.label}>
                <text x={x0 - 8} y={i * 34 + 31} textAnchor="end" fontSize={13} fontWeight={700} fill="var(--text)" className="lc-mono">
                  {g.label}
                </text>
                <rect x={x0} y={i * 34 + 14} width={Math.max(2, bx(v) - x0)} height={24} rx={4} fill={ok ? "var(--good-soft)" : "var(--bad-soft)"} stroke={ok ? "var(--good)" : "var(--bad)"} />
                <text x={bx(v) + 6} y={i * 34 + 31} fontSize={11} fill="var(--muted)" className="lc-mono">
                  {fmt(v)}
                </text>
              </g>
            );
          })}
        </Svg>
      }
      side={
        <>
          <div className="viz-controls">
            <label className="viz-slider">
              <span>
                n = <strong>{n.toLocaleString()}</strong>
              </span>
              <input type="range" min={1} max={9} step={0.01} value={exp} onChange={(e) => setExp(Number(e.target.value))} aria-label="n (log scale)" />
            </label>
            <div className="row" style={{ gap: 6 }}>
              {(
                [
                  [Math.log10(12), "n ≤ 12"],
                  [Math.log10(20), "n ≤ 20"],
                  [Math.log10(500), "n ≤ 500"],
                  [Math.log10(5000), "n ≤ 5000"],
                  [5, "n ≤ 10⁵"],
                  [9, "n ≤ 10⁹"],
                ] as [number, string][]
              ).map(([e, l]) => (
                <button key={l} className={`chip ${Math.abs(exp - e) < 0.005 ? "on" : ""}`} onClick={() => setExp(e)}>
                  {l}
                </button>
              ))}
            </div>
            <div className="row" style={{ gap: 6 }}>
              <button className={`chip ${lang === "py" ? "on" : ""}`} onClick={() => setLang("py")}>
                Python
              </button>
              <button className={`chip ${lang === "cpp" ? "on" : ""}`} onClick={() => setLang("cpp")}>
                C++ / Java
              </button>
            </div>
          </div>
          <div className="viz-readout">
            {fits.length ? (
              fits.slice(-2).map((g) => <Var key={g.label} name={g.label} value={g.ex} tone="good" />)
            ) : (
              <Var name="none" value="even O(log n) is fine; but n this large means you can't even read an array of size n" tone="warn" />
            )}
            <div className="small muted">The slowest complexities that still fit — the constraint is a strong hint at the intended solution.</div>
          </div>
        </>
      }
      tasks={["Set n ≤ 20: which exponential approaches survive? (That's why “n ≤ 20” screams bitmask.)", "At n = 10⁵, why is $O(n^2)$ hopeless even in C++?", "n ≤ 10⁹ with no array: the answer is $O(\\log n)$ or $O(\\sqrt n)$ maths/binary search."]}
    />
  );
}

export const VIZ: Record<string, ComponentType> = {
  "lower-bound": LowerBoundViz,
  "koko-answer": KokoViz,
  "rotated-search": RotatedViz,
  "complexity-budget": ComplexityBudgetViz,
};
