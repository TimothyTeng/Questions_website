"use client";

// Part 5 visuals: bit tricks, string algorithms (KMP, rolling hash, palindromes), Fenwick / segment / sparse
// tables, quickselect / merge counting / cyclic sort, and number theory (sieve, fast power, reservoir).

import { useMemo, useState, type ComponentType, type ReactNode } from "react";
import { ArrayRow, Cell, GridView, InputPicker, Label, PlainViz, StepViz, Svg, TreeView, Var, parseNums, repr, type Frame, type Tone } from "./kit";

// ───────────────────────── local helpers ─────────────────────────

const bitsOf = (x: number, n: number) => Array.from({ length: n }, (_, i) => (x >> (n - 1 - i)) & 1);
const bin = (x: number, n: number) => bitsOf(x, n).join("");
const popcount = (x: number) => bitsOf(x, 31).reduce((a, b) => a + b, 0);

/** One row of bits, MSB on the left. tone gets (bit position k with 0 = LSB, bit value). */
function BitRow({
  x,
  y,
  value,
  nb,
  label,
  tone,
  cw = 34,
  right,
  onBit,
}: {
  x: number;
  y: number;
  value: number;
  nb: number;
  label: string;
  tone?: (k: number, b: number) => Tone;
  cw?: number;
  right?: ReactNode;
  onBit?: (k: number) => void;
}) {
  const bits = bitsOf(value, nb);
  return (
    <g>
      <Label x={x - 10} y={y + cw / 2 + 4} anchor="end" size={12} bold color="var(--text)">
        {label}
      </Label>
      {bits.map((b, i) => {
        const k = nb - 1 - i;
        return (
          <g key={i} onClick={onBit ? () => onBit(k) : undefined} style={onBit ? { cursor: "pointer" } : undefined}>
            <Cell x={x + i * (cw + 4)} y={y} w={cw} h={cw} text={b} tone={tone ? tone(k, b) : b ? "win" : "none"} />
          </g>
        );
      })}
      {right !== undefined && (
        <Label x={x + nb * (cw + 4) + 8} y={y + cw / 2 + 4} size={13} color="var(--text)">
          {right}
        </Label>
      )}
    </g>
  );
}

/** Bit positions header (7 6 … 0) above a BitRow. */
function BitHeader({ x, y, nb, cw = 34 }: { x: number; y: number; nb: number; cw?: number }) {
  return (
    <g>
      {Array.from({ length: nb }, (_, i) => (
        <Label key={i} x={x + i * (cw + 4) + cw / 2} y={y} anchor="middle" size={10}>
          {`2^${nb - 1 - i}`}
        </Label>
      ))}
    </g>
  );
}

/** Deterministic PRNG so "random" visuals replay identically. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const lowerOnly = (s: string, max: number) => s.toLowerCase().replace(/[^a-z]/g, "").slice(0, max);

// ═════════════════════════ BIT MANIPULATION ═════════════════════════

export function BitPlaygroundViz() {
  const [x, setX] = useState(44);
  const M = 255;
  const low = x & -x;
  const lowK = low ? Math.round(Math.log2(low)) : -1;
  const rows: { label: string; v: number; kind: "x" | "res" | "aux" }[] = [
    { label: "x", v: x, kind: "x" },
    { label: "x - 1", v: (x - 1) & M, kind: "aux" },
    { label: "x & (x-1)", v: x & (x - 1), kind: "res" },
    { label: "-x", v: -x & M, kind: "aux" },
    { label: "x & -x", v: x & -x, kind: "res" },
    { label: "~x", v: ~x & M, kind: "aux" },
    { label: "x << 1", v: (x << 1) & M, kind: "aux" },
    { label: "x >> 1", v: x >> 1, kind: "aux" },
  ];
  const X0 = 120;
  return (
    <PlainViz
      title="Bit playground (8-bit)"
      hint="Click any bit of x (top row) to flip it. Each row below is recomputed live; the lowest set bit of x is highlighted."
      figure={
        <Svg w={560} h={30 + rows.length * 44}>
          <BitHeader x={X0} y={16} nb={8} />
          {rows.map((r, idx) => (
            <BitRow
              key={r.label}
              x={X0}
              y={24 + idx * 44}
              value={r.v}
              nb={8}
              label={r.label}
              right={r.v}
              onBit={r.kind === "x" ? (k) => setX(x ^ (1 << k)) : undefined}
              tone={(k, b) =>
                r.kind === "x" ? (k === lowK ? "cur" : b ? "win" : "none") : r.kind === "res" ? (b ? "good" : k === lowK ? "warn" : "none") : b ? "win" : "dim"
              }
            />
          ))}
        </Svg>
      }
      side={
        <>
          <div className="row" style={{ gap: 6 }}>
            <button className="btn small" onClick={() => setX((x - 1) & M)}>
              x − 1
            </button>
            <button className="btn small" onClick={() => setX((x + 1) & M)}>
              x + 1
            </button>
            {[12, 40, 64, 96, 255, 0].map((v) => (
              <button key={v} className={`chip ${v === x ? "on" : ""}`} onClick={() => setX(v)}>
                {v}
              </button>
            ))}
          </div>
          <div className="viz-readout">
            <Var name="x" value={`${x} = 0b${bin(x, 8)} = 0x${x.toString(16).toUpperCase()}`} />
            <Var name="popcount" value={popcount(x)} />
            <Var name="power of two?" value={x > 0 && (x & (x - 1)) === 0 ? "True  (x & (x-1) == 0)" : "False"} tone={x > 0 && (x & (x - 1)) === 0 ? "good" : undefined} />
            <Var name="lowest set bit" value={low ? `2^${lowK} = ${low}` : "none (x = 0)"} />
            <Var name="bit 3 set?" value={`(x >> 3) & 1 = ${(x >> 3) & 1}`} />
            <div className="small muted">
              In Python, <code>~x == -x - 1</code> and integers never overflow, so mask with <code>&amp; 0xFF</code> (or <code>&amp; ((1 &lt;&lt; n) - 1)</code>) to see a fixed width.
            </div>
          </div>
        </>
      }
      tasks={[
        "Predict `x & -x` for x = 40 before clicking 40. Why does `-x` (= `~x + 1`) agree with x only at the lowest set bit?",
        "Make x a power of two. What happens to `x & (x-1)`? That's the one-line power-of-two test.",
        "Start at 255 and keep applying `x & (x-1)` by hand: the number of steps to reach 0 is the popcount (Kernighan's trick).",
      ]}
    />
  );
}

// ───────────── XOR accumulation (Single Number) ─────────────

const XOR_CODE = `def singleNumber(nums):
    acc = 0
    for x in nums:
        acc ^= x        # pairs cancel: a ^ a == 0
    return acc`;

interface XorFrame extends Frame {
  i: number;
  before: number;
  x: number;
  after: number;
}

function xorFrames(nums: number[]): XorFrame[] {
  const f: XorFrame[] = [];
  let acc = 0;
  f.push({ i: -1, before: 0, x: 0, after: 0, line: 2, msg: "`acc = 0` — XOR's identity: `a ^ 0 == a`." });
  nums.forEach((x, i) => {
    const before = acc;
    acc ^= x;
    f.push({
      i,
      before,
      x,
      after: acc,
      line: [3, 4],
      msg: `acc ^= ${x}: flip exactly the bits where ${x} has a 1 → acc = **${acc}** (0b${bin(acc, 5)}).${nums.slice(0, i).includes(x) ? ` ${x} was seen before, so its bits cancel out again.` : ""}`,
    });
  });
  f.push({ i: nums.length, before: acc, x: 0, after: acc, line: 5, msg: `Every paired value cancelled (XOR is commutative and associative), leaving the single one: **${acc}**. $O(n)$ time, $O(1)$ space.` });
  return f;
}

export function XorSingleViz() {
  const [input, setInput] = useState("4, 1, 2, 1, 2");
  const nums = useMemo(() => {
    const a = parseNums(input, 11).map((v) => Math.max(0, Math.min(31, v)));
    return a.length ? a : [4, 1, 2, 1, 2];
  }, [input]);
  const frames = useMemo(() => xorFrames(nums), [nums]);
  const X0 = 150;
  return (
    <StepViz
      title="Single Number: XOR everything"
      frames={frames}
      code={XOR_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "classic", value: "4, 1, 2, 1, 2" },
            { label: "mixed", value: "7, 3, 5, 3, 7" },
            { label: "longer", value: "9, 12, 9, 6, 17, 6, 12" },
          ]}
          placeholder="values 0–31"
        />
      }
      draw={(f) => {
        const showRows = f.i >= 0 && f.i < nums.length;
        return (
          <Svg w={560} h={260}>
            <ArrayRow values={nums} x={10} y={28} cw={44} tone={(k) => (k === f.i ? "cur" : k < f.i ? "dim" : "none")} />
            <BitHeader x={X0} y={110} nb={5} />
            <BitRow x={X0} y={118} value={f.before} nb={5} label="acc" right={f.before} tone={(_, b) => (b ? "win" : "none")} />
            {showRows && <BitRow x={X0} y={160} value={f.x} nb={5} label="^ x" right={f.x} tone={(_, b) => (b ? "warn" : "dim")} />}
            <BitRow
              x={X0}
              y={showRows ? 202 : 160}
              value={f.after}
              nb={5}
              label={showRows ? "= acc" : "result"}
              right={f.after}
              tone={(k, b) => (showRows && (f.x >> k) & 1 ? (b ? "good" : "bad") : b ? "win" : "none")}
            />
          </Svg>
        );
      }}
      readout={(f) => (
        <>
          <Var name="acc" value={`${f.after} = 0b${bin(f.after, 5)}`} tone={f.i === nums.length ? "good" : undefined} />
          <div className="small muted">Columns where x has a 1 flip (green = became 1, red = became 0).</div>
        </>
      )}
      tasks={[
        "Predict the final `acc` for **mixed** before pressing Play.",
        "Reorder the input (e.g. `1, 1, 2, 4, 2`). Why can't the order change the answer?",
        "Single Number III has **two** unpaired values. After XOR-ing everything you get `a ^ b`; how does `(a ^ b) & -(a ^ b)` split the numbers into two groups?",
      ]}
    />
  );
}

// ───────────── Submask enumeration ─────────────

const SUBMASK_CODE = `def submasks(m):
    s = m
    while s > 0:
        yield s
        s = (s - 1) & m     # next smaller submask
    yield 0                 # the empty set`;

interface SubFrame extends Frame {
  s: number;
  sm1?: number;
  out: number[];
}

function submaskFrames(m: number): SubFrame[] {
  const f: SubFrame[] = [];
  const out: number[] = [];
  let s = m;
  f.push({ s, out: [], line: 2, msg: `Start from the full mask m = 0b${bin(m, 6)} — the largest submask.` });
  while (s > 0) {
    out.push(s);
    f.push({ s, out: [...out], line: [3, 4], msg: `Yield **0b${bin(s, 6)}** (${s}).` });
    const sm1 = s - 1;
    const next = (s - 1) & m;
    f.push({
      s: next,
      sm1,
      out: [...out],
      line: 5,
      msg: `\`s - 1\` turns the lowest 1 into 0 and every bit below it into 1; \`& m\` keeps only bits allowed by m → 0b${bin(next, 6)}. This is "subtract 1" counting **inside** m's bits.`,
    });
    s = next;
  }
  out.push(0);
  f.push({ s: 0, out: [...out], line: 6, msg: `Finally the empty set. ${out.length} = $2^{${popcount(m)}}$ submasks, each visited once, in decreasing order.` });
  return f;
}

export function SubmaskViz() {
  const [input, setInput] = useState("13");
  const m = useMemo(() => {
    let v = Math.max(1, Math.min(63, parseNums(input, 1)[0] ?? 13));
    while (popcount(v) > 4) v &= v - 1; // keep the list short
    return v;
  }, [input]);
  const frames = useMemo(() => submaskFrames(m), [m]);
  const X0 = 150;
  return (
    <StepViz
      title="Enumerate all submasks of m"
      frames={frames}
      code={SUBMASK_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "13 = 001101", value: "13" },
            { label: "42 = 101010", value: "42" },
            { label: "7 = 000111", value: "7" },
          ]}
          placeholder="mask 1–63"
        />
      }
      draw={(f) => (
        <Svg w={560} h={320}>
          <BitHeader x={X0} y={14} nb={6} />
          <BitRow x={X0} y={22} value={m} nb={6} label="m" right={m} tone={(_, b) => (b ? "alt" : "dim")} />
          {f.sm1 !== undefined && <BitRow x={X0} y={66} value={f.sm1} nb={6} label="s_old - 1" right={f.sm1} tone={(k, b) => (b ? ((m >> k) & 1 ? "win" : "bad") : "none")} />}
          <BitRow x={X0} y={f.sm1 !== undefined ? 110 : 66} value={f.s} nb={6} label={f.sm1 !== undefined ? "s = (…) & m" : "s"} right={f.s} tone={(_, b) => (b ? "cur" : "none")} />
          <Label x={10} y={176} bold>
            yielded so far
          </Label>
          {f.out.map((v, k) => (
            <Cell key={k} x={10 + (k % 8) * 68} y={186 + Math.floor(k / 8) * 40} w={62} h={32} text={bin(v, 6)} tone={k === f.out.length - 1 ? "good" : "win"} fontSize={12} r={4} />
          ))}
        </Svg>
      )}
      readout={(f) => (
        <>
          <Var name="m" value={`0b${bin(m, 6)} (${popcount(m)} bits set)`} />
          <Var name="s" value={`0b${bin(f.s, 6)}`} />
          <Var name="count" value={`${f.out.length} / ${1 << popcount(m)}`} />
          <div className="small muted">Red bits in s − 1 fall outside m and are wiped by the AND.</div>
        </>
      )}
      tasks={[
        "Predict how many submasks 42 (`101010`) has before running it.",
        "Over all masks m of n bits, iterating every submask costs $\\sum 2^{|m|} = 3^n$ total. Why 3? (Each bit is: not in m / in m but not in s / in both.)",
        "Bitmask DP like Parallel Courses II uses exactly this loop to try every subset of currently-available courses.",
      ]}
    />
  );
}

// ═════════════════════════ STRING ALGORITHMS ═════════════════════════

const KMP_CODE = `def kmp_search(text, pat):
    lps = [0] * len(pat)
    k = 0                       # length of current border
    for i in range(1, len(pat)):
        while k > 0 and pat[i] != pat[k]:
            k = lps[k - 1]      # fall back to a shorter border
        if pat[i] == pat[k]:
            k += 1
        lps[i] = k
    j = 0                       # chars of pat matched so far
    for i, c in enumerate(text):
        while j > 0 and c != pat[j]:
            j = lps[j - 1]      # slide pat; never re-read text
        if c == pat[j]:
            j += 1
        if j == len(pat):
            return i - j + 1
    return -1`;

interface KmpFrame extends Frame {
  phase: "lps" | "match";
  i: number;
  /** k during lps; j (index in pat under text[i]) during match. */
  k: number;
  /** lps phase: index in pat compared with pat[i]. */
  kc?: number;
  lps: (number | null)[];
  ok?: boolean;
  found?: number;
}

function kmpFrames(text: string, pat: string): KmpFrame[] {
  const m = pat.length;
  const f: KmpFrame[] = [];
  const lps: (number | null)[] = Array(m).fill(null);
  lps[0] = 0;
  let k = 0;
  f.push({ phase: "lps", i: 0, k: 0, lps: [...lps], line: [2, 3], msg: "Phase 1: build `lps[i]` = length of the longest proper prefix of `pat[:i+1]` that is also its suffix (a **border**). `lps[0] = 0`." });
  for (let i = 1; i < m; i++) {
    while (k > 0 && pat[i] !== pat[k]) {
      const nk = lps[k - 1]!;
      f.push({ phase: "lps", i, k, kc: k, lps: [...lps], ok: false, line: [5, 6], msg: `pat[${i}]='${pat[i]}' ≠ pat[${k}]='${pat[k]}': the border of length ${k} can't extend. Try the next-longest border, k = lps[${k - 1}] = ${nk}.` });
      k = nk;
    }
    if (pat[i] === pat[k]) {
      k++;
      lps[i] = k;
      f.push({ phase: "lps", i, k, kc: k - 1, lps: [...lps], ok: true, line: [7, 8, 9], msg: `pat[${i}] = pat[${k - 1}] = '${pat[i]}': the border grows to ${k}. lps[${i}] = **${k}**.` });
    } else {
      lps[i] = k;
      f.push({ phase: "lps", i, k, kc: k, lps: [...lps], ok: false, line: 9, msg: `No border survives: lps[${i}] = **0**.` });
    }
  }
  let j = 0;
  f.push({ phase: "match", i: 0, k: 0, lps: [...lps], line: 10, msg: `Phase 2: scan the text once. lps = ${repr(lps)}.` });
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    while (j > 0 && c !== pat[j]) {
      const nj = lps[j - 1]!;
      f.push({ phase: "match", i, k: j, lps: [...lps], ok: false, line: [12, 13], msg: `text[${i}]='${c}' ≠ pat[${j}]='${pat[j]}'. The last ${j} chars matched pat[:${j}], whose longest border is ${nj}: slide the pattern so that border lines up, j = ${nj}. Text pointer stays put.` });
      j = nj;
    }
    if (c === pat[j]) {
      f.push({ phase: "match", i, k: j, lps: [...lps], ok: true, line: [14, 15], msg: `text[${i}] = pat[${j}] = '${c}': j → ${j + 1}.` });
      j++;
      if (j === m) {
        f.push({ phase: "match", i, k: j - 1, lps: [...lps], ok: true, found: i - j + 1, line: [16, 17], msg: `All ${m} characters matched: pattern found at index **${i - j + 1}**. Total work $O(n + m)$.` });
        return f;
      }
    } else {
      f.push({ phase: "match", i, k: j, lps: [...lps], ok: false, line: 14, msg: `'${c}' ≠ pat[0]='${pat[0]}': nothing matched, move on.` });
    }
  }
  f.push({ phase: "match", i: text.length, k: j, lps: [...lps], line: 18, msg: "Text exhausted without a full match: return **-1**." });
  return f;
}

export function KmpViz() {
  const [input, setInput] = useState("aabaaabaaac | aabaaac");
  const [text, pat] = useMemo(() => {
    const [a, b] = input.split("|");
    const t = lowerOnly(a ?? "", 14);
    const p = lowerOnly(b ?? "", 8);
    return t && p ? [t, p] : ["aabaaabaaac", "aabaaac"];
  }, [input]);
  const frames = useMemo(() => kmpFrames(text, pat), [text, pat]);
  const cw = 30;
  const step = cw + 3;
  const X0 = 50;
  const W = Math.max(560, X0 + (text.length + pat.length) * step + 10);
  return (
    <StepViz
      title="KMP: prefix function, then a single pass"
      frames={frames}
      code={KMP_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "fallbacks", value: "aabaaabaaac | aabaaac" },
            { label: "classic", value: "abxabcabcaby | abcaby" },
            { label: "no match", value: "aaaaaaab | aac" },
          ]}
          placeholder="text | pattern"
        />
      }
      draw={(f) => {
        if (f.phase === "lps") {
          const kc = f.kc ?? -1;
          // The border being extended: pat[:kc] matches pat[i-kc:i].
          const border = (p: number) => kc > 0 && (p < kc || (p >= f.i - kc && p < f.i));
          return (
            <Svg w={W} h={200}>
              <Label x={X0 - 8} y={65} anchor="end" bold>
                pat
              </Label>
              <ArrayRow
                values={pat.split("")}
                x={X0}
                y={44}
                cw={cw}
                ch={cw}
                gap={3}
                tone={(p) => (p === f.i && kc >= 0 ? (f.ok ? "good" : "bad") : p === kc ? (f.ok ? "good" : "alt") : border(p) ? "win" : "none")}
                pointers={kc >= 0 ? [{ i: f.i, label: "i" }, { i: kc, label: "k", tone: "alt", above: true }] : []}
              />
              <Label x={X0 - 8} y={152} anchor="end" bold>
                lps
              </Label>
              <ArrayRow values={f.lps.map((v) => (v === null ? "" : v))} x={X0} y={132} cw={cw} ch={cw} gap={3} showIndex={false} tone={(p) => (p === f.i ? "good" : f.lps[p] === null ? "dim" : "none")} />
            </Svg>
          );
        }
        const off = f.i - f.k;
        const done = f.found !== undefined;
        return (
          <Svg w={W} h={230}>
            <Label x={X0 - 8} y={57} anchor="end" bold>
              text
            </Label>
            <ArrayRow
              values={text.split("")}
              x={X0}
              y={36}
              cw={cw}
              ch={cw}
              gap={3}
              tone={(p) => (done && p >= f.found! && p < f.found! + pat.length ? "done" : p === f.i ? (f.ok ? "good" : f.ok === false ? "bad" : "cur") : p >= off && p < f.i ? "good" : p < off ? "dim" : "none")}
              pointers={f.i < text.length ? [{ i: f.i, label: "i" }] : []}
            />
            {f.i < text.length && (
              <>
                <Label x={X0 - 8} y={147} anchor="end" bold>
                  pat
                </Label>
                <ArrayRow
                  values={pat.split("")}
                  x={X0 + off * step}
                  y={126}
                  cw={cw}
                  ch={cw}
                  gap={3}
                  showIndex={false}
                  tone={(p) => (done ? "done" : p < f.k ? "good" : p === f.k ? (f.ok ? "good" : f.ok === false ? "bad" : "cur") : "none")}
                  pointers={[{ i: f.k, label: "j", tone: "alt" }]}
                />
                <Label x={X0 - 8} y={214} anchor="end" size={11}>
                  lps
                </Label>
                {f.lps.map((v, p) => (
                  <Label key={p} x={X0 + (off + p) * step + cw / 2} y={214} anchor="middle" size={11}>
                    {v ?? ""}
                  </Label>
                ))}
              </>
            )}
          </Svg>
        );
      }}
      readout={(f) => (
        <>
          <Var name="phase" value={f.phase === "lps" ? "build lps" : "search"} />
          <Var name={f.phase === "lps" ? "i, k" : "i, j"} value={`${f.i}, ${f.k}`} />
          <Var name="lps" value={repr(f.lps.map((v) => v ?? "·"))} />
          {f.found !== undefined && <Var name="found at" value={f.found} tone="good" />}
        </>
      )}
      tasks={[
        "On **fallbacks**, watch the first mismatch in phase 2: the text pointer `i` never moves backwards. Why does that make the search $O(n)$?",
        "Predict `lps` for `abab` and `aaaa` before running them as patterns.",
        "Shortest Palindrome: build `lps` of `s + '#' + reverse(s)`. What does its last value tell you?",
      ]}
    />
  );
}

// ───────────── Rolling hash (Rabin–Karp) ─────────────

const RK_CODE = `def rabin_karp(text, pat, B=26, M=101):
    m, res = len(pat), []
    hp = hw = 0
    for i in range(m):
        hp = (hp * B + ord(pat[i]) - 97) % M
        hw = (hw * B + ord(text[i]) - 97) % M
    top = pow(B, m - 1, M)          # weight of the char leaving
    for i in range(len(text) - m + 1):
        if hw == hp and text[i:i + m] == pat:
            res.append(i)           # verify: hashes can collide
        if i + m < len(text):
            hw = (hw - (ord(text[i]) - 97) * top) % M
            hw = (hw * B + ord(text[i + m]) - 97) % M
    return res`;

interface RkFrame extends Frame {
  i: number;
  hw: number;
  hp: number;
  top?: number;
  res: number[];
  verdict?: "match" | "collision" | "differ";
}

const B = 26;
const MOD = 101;
const dig = (c: string) => c.charCodeAt(0) - 97;
const pmod = (x: number) => ((x % MOD) + MOD) % MOD;

function rkFrames(text: string, pat: string): RkFrame[] {
  const f: RkFrame[] = [];
  const m = pat.length;
  const res: number[] = [];
  let hp = 0;
  let hw = 0;
  for (let i = 0; i < m; i++) {
    hp = pmod(hp * B + dig(pat[i]));
    hw = pmod(hw * B + dig(text[i]));
  }
  f.push({ i: 0, hw, hp, res: [], line: [2, 3, 4, 5, 6], msg: `Read pat and the first window as base-${B} numbers (a=0 … z=25), mod ${MOD}: hash('${pat}') = ${hp}, hash('${text.slice(0, m)}') = ${hw}.` });
  let top = 1;
  for (let k = 0; k < m - 1; k++) top = pmod(top * B);
  f.push({ i: 0, hw, hp, top, res: [], line: 7, msg: `top = ${B}^${m - 1} mod ${MOD} = ${top}: the place value of the leftmost character, needed to remove it.` });
  for (let i = 0; i + m <= text.length; i++) {
    const w = text.slice(i, i + m);
    if (hw === hp) {
      if (w === pat) {
        res.push(i);
        f.push({ i, hw, hp, top, res: [...res], verdict: "match", line: [9, 10], msg: `Hashes equal (${hw}) and '${w}' == '${pat}' → match at **${i}**.` });
      } else f.push({ i, hw, hp, top, res: [...res], verdict: "collision", line: 9, msg: `Hashes equal (${hw}) but '${w}' ≠ '${pat}': a **collision**. Always verify (or use a huge modulus / double hashing).` });
    } else f.push({ i, hw, hp, top, res: [...res], verdict: "differ", line: 9, msg: `hash('${w}') = ${hw} ≠ ${hp}: rejected in $O(1)$ without comparing characters.` });
    if (i + m < text.length) {
      const out = text[i];
      const inc = text[i + m];
      hw = pmod(pmod(hw - dig(out) * top) * B + dig(inc));
      f.push({ i: i + 1, hw, hp, top, res: [...res], line: [11, 12, 13], msg: `Roll: subtract '${out}'×top, multiply by ${B}, add '${inc}' → hash('${text.slice(i + 1, i + 1 + m)}') = ${hw}. Constant work per shift.` });
    }
  }
  f.push({ i: -1, hw, hp, top, res: [...res], line: 14, msg: `Done: matches at ${repr(res)}. Expected $O(n + m)$ with a good modulus.` });
  return f;
}

export function RollingHashViz() {
  const [input, setInput] = useState("abracadabra | abra");
  const [text, pat] = useMemo(() => {
    const [a, b] = input.split("|");
    const t = lowerOnly(a ?? "", 13);
    const p = lowerOnly(b ?? "", 5);
    return t && p && p.length <= t.length ? [t, p] : ["abracadabra", "abra"];
  }, [input]);
  const frames = useMemo(() => rkFrames(text, pat), [text, pat]);
  const cw = 36;
  const step = cw + 4;
  return (
    <StepViz
      title="Rabin–Karp rolling hash"
      frames={frames}
      code={RK_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "abracadabra", value: "abracadabra | abra" },
            { label: "collision", value: "cdyabdy | ab" },
            { label: "overlaps", value: "aaaaaa | aaa" },
          ]}
          placeholder="text | pattern"
        />
      }
      draw={(f) => (
        <Svg w={560} h={190}>
          <ArrayRow
            values={text.split("")}
            x={10}
            y={30}
            cw={cw}
            gap={4}
            tone={(p) =>
              f.i >= 0 && p >= f.i && p < f.i + pat.length ? (f.verdict === "match" ? "good" : f.verdict === "collision" ? "bad" : "win") : f.res.some((r) => p >= r && p < r + pat.length) ? "done" : "none"
            }
          />
          {text.split("").map((c, p) => (
            <Label key={p} x={10 + p * step + cw / 2} y={86} anchor="middle" size={10}>
              {dig(c)}
            </Label>
          ))}
          <Label x={10} y={126} bold>
            pat
          </Label>
          <ArrayRow values={pat.split("")} x={46} y={108} cw={cw} gap={4} showIndex={false} tone={() => "alt"} />
          <Label x={10} y={176} size={13} color="var(--text)">
            {`hash(pat) = ${f.hp}    hash(window) = ${f.i >= 0 ? f.hw : "—"}`}
          </Label>
        </Svg>
      )}
      readout={(f) => (
        <>
          <Var name="hp" value={f.hp} />
          <Var name="hw" value={f.hw} tone={f.verdict === "match" ? "good" : f.verdict === "collision" ? "bad" : undefined} />
          {f.top !== undefined && <Var name="top" value={f.top} />}
          <Var name="res" value={repr(f.res)} tone="good" />
        </>
      )}
      tasks={[
        "Run **collision**: the window 'dy' has the same hash as 'ab' mod 101. Why does the code still return the right answer?",
        "Longest Duplicate Substring: if a duplicate of length $L$ exists, one of length $L-1$ does too. Combine binary search on $L$ with this rolling hash.",
        "Why does a bigger modulus (e.g. $2^{61}-1$) make collisions negligible but never impossible?",
      ]}
    />
  );
}

// ───────────── Expand around centre ─────────────

const PAL_CODE = `def longestPalindrome(s):
    best = (0, 0)                     # [lo, hi) of best so far
    for c in range(2 * len(s) - 1):
        lo, hi = c // 2, (c + 1) // 2  # odd centre or even gap
        while lo >= 0 and hi < len(s) and s[lo] == s[hi]:
            lo -= 1; hi += 1
        if hi - lo - 1 > best[1] - best[0]:
            best = (lo + 1, hi)
    return s[best[0]:best[1]]`;

interface PalFrame extends Frame {
  lo: number;
  hi: number;
  best: [number, number];
  eq?: boolean;
}

function palFrames(s: string): PalFrame[] {
  const f: PalFrame[] = [];
  const n = s.length;
  let best: [number, number] = [0, 0];
  f.push({ lo: -1, hi: n, best, line: 2, msg: `There are 2n − 1 = ${2 * n - 1} centres: each character (odd length) and each gap between neighbours (even length).` });
  for (let c = 0; c < 2 * n - 1; c++) {
    let lo = Math.floor(c / 2);
    let hi = Math.floor((c + 1) / 2);
    const where = lo === hi ? `on s[${lo}]='${s[lo]}'` : `in the gap between s[${lo}] and s[${hi}]`;
    let first = true;
    while (lo >= 0 && hi < n && s[lo] === s[hi]) {
      f.push({ lo, hi, best, eq: true, line: first ? [4, 5, 6] : [5, 6], msg: `${first ? `Centre ${where}. ` : ""}s[${lo}] = s[${hi}] = '${s[lo]}' → expand.` });
      first = false;
      lo--;
      hi++;
    }
    const why = lo < 0 || hi >= n ? "hit the end of the string" : `s[${lo}]='${s[lo]}' ≠ s[${hi}]='${s[hi]}'`;
    f.push({ lo, hi, best, eq: false, line: first ? [4, 5] : 5, msg: `${first ? `Centre ${where}. ` : ""}Stop: ${why}. Palindrome here: '${s.slice(lo + 1, hi)}' (length ${hi - lo - 1}).` });
    if (hi - lo - 1 > best[1] - best[0]) {
      best = [lo + 1, hi];
      f.push({ lo, hi, best, line: [7, 8], msg: `New best: **'${s.slice(best[0], best[1])}'**.` });
    }
  }
  f.push({ lo: -1, hi: n, best, line: 9, msg: `Answer **'${s.slice(best[0], best[1])}'**. $O(n^2)$ time, $O(1)$ space; Manacher reuses mirrored radii to get $O(n)$.` });
  return f;
}

export function ExpandCenterViz() {
  const [input, setInput] = useState("babad");
  const s = useMemo(() => lowerOnly(input, 13) || "babad", [input]);
  const frames = useMemo(() => palFrames(s), [s]);
  const cw = 38;
  const step = cw + 4;
  return (
    <StepViz
      title="Longest palindrome: expand around every centre"
      frames={frames}
      code={PAL_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "babad", value: "babad" },
            { label: "even", value: "cbbd" },
            { label: "long", value: "abacdfgdcaba" },
            { label: "racecar", value: "xracecarzz" },
          ]}
          placeholder="lowercase string"
        />
      }
      draw={(f) => {
        const [b0, b1] = f.best;
        return (
          <Svg w={560} h={140}>
            {b1 > b0 && (
              <g>
                <path d={`M ${10 + b0 * step} 26 v -8 h ${(b1 - b0) * step - 4} v 8`} fill="none" stroke="var(--t-cx)" strokeWidth={2} />
                <Label x={10 + b0 * step} y={12} size={11} color="var(--t-cx)" bold>
                  best
                </Label>
              </g>
            )}
            <ArrayRow
              values={s.split("")}
              x={10}
              y={34}
              cw={cw}
              gap={4}
              showIndex={false}
              tone={(p) => (p === f.lo || p === f.hi ? (f.eq ? "good" : f.eq === false ? "bad" : "none") : p > f.lo && p < f.hi && f.lo >= -1 && f.eq !== undefined ? "win" : "none")}
              pointers={f.eq !== undefined ? [...(f.lo >= 0 ? [{ i: f.lo, label: "lo" }] : []), ...(f.hi < s.length ? [{ i: f.hi, label: "hi" }] : [])] : []}
            />
          </Svg>
        );
      }}
      readout={(f) => (
        <>
          <Var name="lo, hi" value={`${f.lo}, ${f.hi}`} />
          <Var name="best" value={`'${s.slice(f.best[0], f.best[1])}'`} tone="good" />
        </>
      )}
      tasks={[
        "Run **even** (`cbbd`): which kind of centre finds `bb`? What would you miss with only character centres?",
        "Palindromic Substrings asks for the **count**: each successful expansion is one palindrome. Change one line to count them.",
        "Why is the worst case $O(n^2)$? Try `aaaaaaaa`.",
      ]}
    />
  );
}

// ═════════════════════════ RANGE QUERIES ═════════════════════════

const BIT_CODE = `class BIT:
    def __init__(self, n):
        self.t = [0] * (n + 1)      # 1-indexed
    def update(self, i, delta):     # a[i] += delta
        while i < len(self.t):
            self.t[i] += delta
            i += i & -i             # next node whose range covers i
    def query(self, i):             # a[1] + ... + a[i]
        s = 0
        while i > 0:
            s += self.t[i]
            i -= i & -i             # drop the lowest set bit
        return s`;

interface BitFrame extends Frame {
  t: number[];
  a: number[];
  cur: number;
  visited: number[];
  op: "build" | "query" | "update";
  s?: number;
}

const lowbit = (i: number) => i & -i;

function fenwickFrames(a0: number[]): BitFrame[] {
  const n = a0.length;
  const a = [0, ...a0];
  const t = Array(n + 1).fill(0);
  for (let i = 1; i <= n; i++) for (let j = i; j <= n; j += lowbit(j)) t[j] += a[i];
  const f: BitFrame[] = [];
  f.push({ t: [...t], a: [...a], cur: 0, visited: [], op: "build", line: [2, 3], msg: "Node `t[i]` stores the sum of `a` over $(i - \\text{lowbit}(i),\\ i]$: a block whose length is the lowest set bit of i (1, 2, 4, 8…)." });
  const q = Math.max(1, Math.min(n, 7));
  const u = Math.min(3, n);
  const delta = 4;
  const query = (label: string) => {
    let s = 0;
    let i = q;
    const vis: number[] = [];
    f.push({ t: [...t], a: [...a], cur: 0, visited: [], op: "query", s: 0, line: [8, 9], msg: `${label}prefix sum a[1..${q}].` });
    while (i > 0) {
      s += t[i];
      vis.push(i);
      const nxt = i - lowbit(i);
      f.push({ t: [...t], a: [...a], cur: i, visited: [...vis], op: "query", s, line: [10, 11, 12], msg: `i = ${i} = 0b${i.toString(2)}: add t[${i}] = ${t[i]} (covers a[${nxt + 1}..${i}]) → s = ${s}. Drop lowest bit: i = ${nxt}.` });
      i = nxt;
    }
    const truth = a.slice(1, q + 1).reduce((x, y) => x + y, 0);
    f.push({ t: [...t], a: [...a], cur: 0, visited: vis, op: "query", s, line: 13, msg: `Sum = **${s}** (check: ${truth}) using ${vis.length} nodes — one per set bit of ${q}, so $O(\\log n)$.` });
  };
  query("Query: ");
  let i = u;
  const vis: number[] = [];
  f.push({ t: [...t], a: [...a], cur: 0, visited: [], op: "update", line: 4, msg: `Update: a[${u}] += ${delta}. Every node whose block contains index ${u} must change.` });
  a[u] += delta;
  while (i <= n) {
    t[i] += delta;
    vis.push(i);
    const nxt = i + lowbit(i);
    f.push({ t: [...t], a: [...a], cur: i, visited: [...vis], op: "update", line: [5, 6, 7], msg: `t[${i}] += ${delta} → ${t[i]}. Next: i + lowbit(i) = ${i} + ${lowbit(i)} = ${nxt}${nxt > n ? " (past the end, stop)" : ""}.` });
    i = nxt;
  }
  query("Query again after the update: ");
  return f;
}

export function FenwickViz() {
  const [input, setInput] = useState("3, 2, -1, 6, 5, 4, -3, 3");
  const a = useMemo(() => {
    const x = parseNums(input, 12).map((v) => Math.max(-99, Math.min(99, v)));
    return x.length >= 2 ? x : [3, 2, -1, 6, 5, 4, -3, 3];
  }, [input]);
  const frames = useMemo(() => fenwickFrames(a), [a]);
  const n = a.length;
  const cw = 40;
  const step = 44;
  const X = (i: number) => 14 + (i - 1) * step;
  return (
    <StepViz
      title="Fenwick tree (binary indexed tree)"
      frames={frames}
      code={BIT_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "8 values", value: "3, 2, -1, 6, 5, 4, -3, 3" },
            { label: "12 ones", value: "1,1,1,1,1,1,1,1,1,1,1,1" },
          ]}
          placeholder="values (≤ 12)"
        />
      }
      draw={(f) => {
        const lo = f.cur ? f.cur - lowbit(f.cur) + 1 : 0;
        return (
          <Svg w={560} h={270}>
            <Label x={14} y={14} size={11} bold>
              a[1..n]
            </Label>
            {Array.from({ length: n }, (_, k) => k + 1).map((i) => (
              <g key={i}>
                <Label x={X(i) + cw / 2} y={30} anchor="middle" size={10}>
                  {i}
                </Label>
                <Cell x={X(i)} y={36} w={cw} h={34} text={f.a[i]} tone={f.cur && i >= lo && i <= f.cur ? "win" : "none"} />
              </g>
            ))}
            <Label x={14} y={92} size={11} bold>
              tree nodes t[i] (bar = range it sums)
            </Label>
            {Array.from({ length: n }, (_, k) => k + 1).map((i) => {
              const lb = lowbit(i);
              const lvl = Math.round(Math.log2(lb));
              const x0 = X(i - lb + 1);
              const tone: Tone = i === f.cur ? "cur" : f.visited.includes(i) ? (f.op === "update" ? "warn" : "good") : "none";
              return <Cell key={i} x={x0} y={102 + lvl * 38} w={X(i) + cw - x0} h={30} text={`t${i}=${f.t[i]}`} tone={tone} fontSize={11} r={4} />;
            })}
          </Svg>
        );
      }}
      readout={(f) => (
        <>
          <Var name="operation" value={f.op} />
          {f.cur > 0 && <Var name="i" value={`${f.cur} = 0b${f.cur.toString(2)}, lowbit = ${lowbit(f.cur)}`} />}
          {f.s !== undefined && <Var name="s" value={f.s} tone="good" />}
          <Var name="t" value={repr(f.t.slice(1))} />
        </>
      )}
      tasks={[
        "Predict which nodes `query(7)` touches (7 = 0b111) and which `update(3)` touches (3 → 4 → 8). Then play it.",
        "With **12 ones**, `t[i]` equals lowbit(i). Why?",
        "Count of Smaller Numbers After Self: walk right-to-left, `query(rank-1)` then `update(rank, 1)` over compressed ranks.",
      ]}
    />
  );
}

// ───────────── Segment tree range query ─────────────

const SEG_CODE = `def query(node, l, r, ql, qr):
    if qr < l or r < ql:
        return 0                    # no overlap
    if ql <= l and r <= qr:
        return tree[node]           # full overlap: use as is
    m = (l + r) // 2                # partial overlap: split
    return (query(2 * node + 1, l, m, ql, qr) +
            query(2 * node + 2, m + 1, r, ql, qr))`;

type SegStatus = "visit" | "full" | "none" | "partial";

interface SegFrame extends Frame {
  status: (SegStatus | null)[];
  cur: number;
  total: number;
}

function segFrames(a: number[], ql: number, qr: number) {
  const size = 15;
  const tree = Array(size).fill(0);
  const range: [number, number][] = Array(size).fill([0, 0]);
  const build = (node: number, l: number, r: number): number => {
    range[node] = [l, r];
    if (l === r) return (tree[node] = a[l]);
    const m = (l + r) >> 1;
    return (tree[node] = build(2 * node + 1, l, m) + build(2 * node + 2, m + 1, r));
  };
  build(0, 0, 7);
  const f: SegFrame[] = [];
  const status: (SegStatus | null)[] = Array(size).fill(null);
  let total = 0;
  f.push({ status: [...status], cur: -1, total, line: 1, msg: `Each node stores the sum of its range; the root covers [0, 7]. Query sum of a[${ql}..${qr}].` });
  const rec = (node: number, l: number, r: number): number => {
    if (qr < l || r < ql) {
      status[node] = "none";
      f.push({ status: [...status], cur: node, total, line: [2, 3], msg: `[${l}, ${r}] misses [${ql}, ${qr}] entirely → contribute 0, don't descend.` });
      return 0;
    }
    if (ql <= l && r <= qr) {
      status[node] = "full";
      total += tree[node];
      f.push({ status: [...status], cur: node, total, line: [4, 5], msg: `[${l}, ${r}] lies inside [${ql}, ${qr}] → take the stored sum ${tree[node]} without looking below. Running total ${total}.` });
      return tree[node];
    }
    status[node] = "partial";
    const m = (l + r) >> 1;
    f.push({ status: [...status], cur: node, total, line: 6, msg: `[${l}, ${r}] partially overlaps → split at m = ${m} into [${l}, ${m}] and [${m + 1}, ${r}].` });
    const s = rec(2 * node + 1, l, m) + rec(2 * node + 2, m + 1, r);
    f.push({ status: [...status], cur: node, total, line: [7, 8], msg: `Back at [${l}, ${r}]: left + right = ${s}.` });
    return s;
  };
  const ans = rec(0, 0, 7);
  const full = status.filter((s) => s === "full").length;
  f.push({ status: [...status], cur: -1, total, line: [7, 8], msg: `Answer **${ans}** from ${full} full-overlap node${full === 1 ? "" : "s"}. At most 2 nodes per level are partial, so a query visits $O(\\log n)$ nodes.` });
  return { frames: f, tree, range };
}

export function SegmentTreeViz() {
  const [arr, setArr] = useState("5, 2, 7, 1, 4, 6, 3, 8");
  const [qs, setQs] = useState("2-6");
  const a = useMemo(() => {
    const x = parseNums(arr, 8).map((v) => Math.max(-99, Math.min(99, v)));
    while (x.length < 8) x.push(0);
    return x;
  }, [arr]);
  const [ql, qr] = useMemo(() => {
    const [x = 2, y = 6] = (qs.match(/\d+/g) ?? []).map(Number);
    const l = Math.max(0, Math.min(7, Math.min(x, y)));
    return [l, Math.max(l, Math.min(7, Math.max(x, y)))];
  }, [qs]);
  const { frames, tree, range } = useMemo(() => segFrames(a, ql, qr), [a, ql, qr]);
  const W = 560;
  return (
    <StepViz
      title="Segment tree: decompose a range query"
      frames={frames}
      code={SEG_CODE}
      inputs={
        <div className="stack" style={{ gap: 6 }}>
          <InputPicker value={qs} onChange={setQs} presets={["2-6", "0-7", "3-4", "1-5"].map((v) => ({ label: `query ${v}`, value: v }))} placeholder="ql-qr (0–7)" />
          <InputPicker value={arr} onChange={setArr} presets={[{ label: "array", value: "5, 2, 7, 1, 4, 6, 3, 8" }]} placeholder="8 values" />
        </div>
      }
      draw={(f) => {
        const toneOf = (i: number): Tone => (i === f.cur ? "cur" : f.status[i] === "full" ? "good" : f.status[i] === "none" ? "dim" : f.status[i] === "partial" ? "warn" : "none");
        return (
          <Svg w={W} h={330}>
            <TreeView values={tree} w={W} top={28} levelH={66} tone={toneOf} sub={(i) => (i < 7 ? `[${range[i][0]},${range[i][1]}]` : null)} />
            {a.map((v, k) => {
              const cx = ((k + 0.5) / 8) * W;
              return (
                <g key={k}>
                  <Cell x={cx - 20} y={268} w={40} h={32} text={v} tone={k >= ql && k <= qr ? "win" : "none"} />
                  <Label x={cx} y={318} anchor="middle" size={10}>
                    {k}
                  </Label>
                </g>
              );
            })}
          </Svg>
        );
      }}
      readout={(f) => (
        <>
          <Var name="query" value={`[${ql}, ${qr}]`} />
          <Var name="full-overlap total" value={f.total} tone="good" />
          <div className="small muted">Green = full overlap (used whole), amber = partial (split), grey = no overlap (pruned).</div>
        </>
      )}
      tasks={[
        "Predict which nodes are green for query **2-6** before playing.",
        "Query a single index (e.g. `3-3`): how many nodes are visited? Compare with `0-7`.",
        "For **range updates** (add v to [l, r]), lazy propagation stores a pending add on full-overlap nodes instead of descending. Where would you push it down?",
      ]}
    />
  );
}

// ───────────── Sparse table (static RMQ) ─────────────

const SPARSE_CODE = `def build(a):
    st = [a[:]]                     # level 0: blocks of length 1
    j = 1
    while (1 << j) <= len(a):
        prev, half = st[-1], 1 << (j - 1)
        st.append([min(prev[i], prev[i + half])
                   for i in range(len(a) - (1 << j) + 1)])
        j += 1
    return st

def query(st, l, r):                # min of a[l..r] in O(1)
    k = (r - l + 1).bit_length() - 1
    return min(st[k][l], st[k][r - (1 << k) + 1])`;

interface SparseFrame extends Frame {
  built: number;
  q?: { k: number; ans?: number };
}

export function SparseTableViz() {
  const [arr, setArr] = useState("5, 2, 7, 1, 4, 6, 3, 8, 9");
  const [qs, setQs] = useState("2-7");
  const a = useMemo(() => {
    const x = parseNums(arr, 10).map((v) => Math.max(-99, Math.min(99, v)));
    return x.length >= 2 ? x : [5, 2, 7, 1, 4, 6, 3, 8, 9];
  }, [arr]);
  const n = a.length;
  const [l, r] = useMemo(() => {
    const [x = 2, y = 7] = (qs.match(/\d+/g) ?? []).map(Number);
    const lo = Math.max(0, Math.min(n - 1, Math.min(x, y)));
    return [lo, Math.max(lo, Math.min(n - 1, Math.max(x, y)))];
  }, [qs, n]);
  const st = useMemo(() => {
    const t: number[][] = [[...a]];
    for (let j = 1; 1 << j <= n; j++) {
      const prev = t[j - 1];
      const half = 1 << (j - 1);
      t.push(Array.from({ length: n - (1 << j) + 1 }, (_, i) => Math.min(prev[i], prev[i + half])));
    }
    return t;
  }, [a, n]);
  const frames = useMemo(() => {
    const f: SparseFrame[] = [{ built: 1, line: 2, msg: "Level 0 is the array itself: the min of each block of length 1." }];
    for (let j = 1; j < st.length; j++)
      f.push({ built: j + 1, line: [4, 5, 6, 7], msg: `Level ${j}: blocks of length ${1 << j}. Each is the min of two level-${j - 1} blocks: \`st[${j}][i] = min(st[${j - 1}][i], st[${j - 1}][i + ${1 << (j - 1)}])\`.` });
    const k = Math.floor(Math.log2(r - l + 1));
    f.push({ built: st.length, q: { k }, line: 12, msg: `Query [${l}, ${r}] has length ${r - l + 1}; the largest power of two that fits is $2^{${k}} = ${1 << k}$.` });
    const ans = Math.min(st[k][l], st[k][r - (1 << k) + 1]);
    f.push({
      built: st.length,
      q: { k, ans },
      line: 13,
      msg: `Two blocks of length ${1 << k}, one starting at l = ${l} and one ending at r = ${r}, cover the range (they may overlap — fine for min/max, **not** for sums). min(${st[k][l]}, ${st[k][r - (1 << k) + 1]}) = **${ans}**.`,
    });
    return f;
  }, [st, l, r]);
  const cs = 44;
  return (
    <StepViz
      title="Sparse table: O(1) range minimum"
      frames={frames}
      code={SPARSE_CODE}
      inputs={
        <div className="stack" style={{ gap: 6 }}>
          <InputPicker value={qs} onChange={setQs} presets={["2-7", "0-8", "3-5", "4-4"].map((v) => ({ label: `min ${v}`, value: v }))} placeholder="l-r" />
          <InputPicker value={arr} onChange={setArr} presets={[{ label: "array", value: "5, 2, 7, 1, 4, 6, 3, 8, 9" }]} placeholder="≤ 10 values" />
        </div>
      }
      draw={(f) => {
        const k = f.q?.k ?? -1;
        const r0 = r - (1 << Math.max(k, 0)) + 1;
        return (
          <Svg w={560} h={70 + st.length * cs}>
            <GridView
              rows={st.length}
              cols={n}
              x={6}
              y={6}
              cs={cs}
              colHead={(c) => c}
              rowHead={(j) => `2^${j}`}
              cell={(j, i) => {
                if (j >= f.built || i >= st[j].length) return { tone: "dim" };
                const inQ = f.q && i >= l && i <= r;
                let tone: Tone = j === f.built - 1 && !f.q ? "win" : "none";
                if (f.q) {
                  if (j === k && i === l) tone = "cur";
                  else if (j === k && i === r0) tone = "alt";
                  else if (j === 0 && inQ) {
                    const inA = i < l + (1 << k);
                    const inB = i >= r0;
                    tone = inA && inB ? "good" : inA ? "win" : "warn";
                  }
                }
                return { text: st[j][i], tone };
              }}
            />
          </Svg>
        );
      }}
      readout={(f) => (
        <>
          <Var name="levels" value={`${st.length} (n log n cells)`} />
          {f.q && <Var name="k" value={f.q.k} />}
          {f.q?.ans !== undefined && <Var name="min" value={f.q.ans} tone="good" />}
          <div className="small muted">Level 0 row: blue = covered by the left block, amber = right block, green = both.</div>
        </>
      )}
      tasks={[
        "Try `min 4-4`: what is k, and why are both blocks the same cell?",
        "Why can't a sparse table answer range **sums** in $O(1)$ this way? (Which cells are counted twice?)",
        "The same doubling idea is binary lifting: `up[j][v]` = the $2^j$-th ancestor of v (Kth Ancestor of a Tree Node).",
      ]}
    />
  );
}

// ═════════════════════════ SORTING & SELECTION ═════════════════════════

const QS_CODE = `def findKthLargest(a, k):
    target = len(a) - k             # index in ascending order
    lo, hi = 0, len(a) - 1
    while True:
        pivot, store = a[hi], lo    # (real code: random pivot → hi)
        for i in range(lo, hi):
            if a[i] < pivot:
                a[i], a[store] = a[store], a[i]
                store += 1
        a[store], a[hi] = a[hi], a[store]   # pivot lands in place
        if store == target:
            return a[store]
        if store < target:
            lo = store + 1
        else:
            hi = store - 1`;

interface QsFrame extends Frame {
  a: number[];
  lo: number;
  hi: number;
  i: number;
  store: number;
  pivotAt: number;
  found?: boolean;
}

function qsFrames(input: number[], k: number): QsFrame[] {
  const a = [...input];
  const f: QsFrame[] = [];
  const target = a.length - k;
  let lo = 0;
  let hi = a.length - 1;
  f.push({ a: [...a], lo, hi, i: -1, store: -1, pivotAt: -1, line: [2, 3], msg: `The ${k}-th largest sits at index **${target}** of the sorted array. Partition until a pivot lands exactly there.` });
  for (let guard = 0; guard < 50; guard++) {
    const pivot = a[hi];
    let store = lo;
    f.push({ a: [...a], lo, hi, i: -1, store, pivotAt: hi, line: 5, msg: `Pivot = a[${hi}] = **${pivot}**. Invariant: a[lo:store] < pivot.` });
    for (let i = lo; i < hi; i++) {
      if (a[i] < pivot) {
        [a[i], a[store]] = [a[store], a[i]];
        store++;
        f.push({ a: [...a], lo, hi, i, store, pivotAt: hi, line: [7, 8, 9], msg: `${a[store - 1]} < ${pivot}: swap it into the "smaller" zone; store → ${store}.` });
      } else f.push({ a: [...a], lo, hi, i, store, pivotAt: hi, line: [6, 7], msg: `${a[i]} ≥ ${pivot}: leave it on the right.` });
    }
    [a[store], a[hi]] = [a[hi], a[store]];
    f.push({ a: [...a], lo, hi, i: -1, store, pivotAt: store, line: 10, msg: `Swap pivot into index ${store}: everything left is smaller, everything right is ≥. ${pivot} is in its final sorted position.` });
    if (store === target) {
      f.push({ a: [...a], lo, hi, i: -1, store, pivotAt: store, found: true, line: [11, 12], msg: `store == target → the ${k}-th largest is **${a[store]}**. Expected $O(n)$: each round keeps only one side.` });
      return f;
    }
    if (store < target) {
      lo = store + 1;
      f.push({ a: [...a], lo, hi, i: -1, store, pivotAt: -1, line: [13, 14], msg: `Target ${target} is right of ${store}: discard the left part, lo = ${lo}.` });
    } else {
      hi = store - 1;
      f.push({ a: [...a], lo, hi, i: -1, store, pivotAt: -1, line: [15, 16], msg: `Target ${target} is left of ${store}: discard the right part, hi = ${hi}.` });
    }
  }
  return f;
}

export function QuickselectViz() {
  const [input, setInput] = useState("3, 2, 1, 5, 6, 4 | 2");
  const [nums, k] = useMemo(() => {
    const [x, y] = input.split("|");
    const a = parseNums(x ?? "", 12);
    const arr = a.length >= 2 ? a : [3, 2, 1, 5, 6, 4];
    const kk = Math.max(1, Math.min(arr.length, parseNums(y ?? "", 1)[0] ?? 2));
    return [arr, kk] as const;
  }, [input]);
  const frames = useMemo(() => qsFrames(nums, k), [nums, k]);
  const target = nums.length - k;
  const cw = Math.min(44, (540 - 4 * nums.length) / nums.length);
  return (
    <StepViz
      title="Quickselect: k-th largest in expected O(n)"
      frames={frames}
      code={QS_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "k = 2", value: "3, 2, 1, 5, 6, 4 | 2" },
            { label: "k = 4, dups", value: "3, 2, 3, 1, 2, 4, 5, 5, 6 | 4" },
            { label: "sorted (bad pivot)", value: "1, 2, 3, 4, 5, 6, 7, 8 | 8" },
          ]}
          placeholder="nums | k"
        />
      }
      draw={(f) => (
        <Svg w={560} h={130}>
          <ArrayRow
            values={f.a}
            x={10}
            y={40}
            cw={cw}
            tone={(p) =>
              f.found && p === f.store
                ? "done"
                : p === f.pivotAt
                  ? "alt"
                  : p < f.lo || p > f.hi
                    ? "dim"
                    : p === f.i
                      ? "cur"
                      : f.i >= 0 && p >= f.lo && p < f.store
                        ? "warn"
                        : "none"
            }
            pointers={[
              { i: target, label: "target", tone: "good", above: true },
              ...(f.i >= 0 ? [{ i: f.i, label: "i" }] : []),
              ...(f.store >= 0 && !f.found ? [{ i: f.store, label: "store", tone: "warn" as const }] : []),
            ]}
          />
        </Svg>
      )}
      readout={(f) => (
        <>
          <Var name="lo, hi" value={`${f.lo}, ${f.hi}`} />
          <Var name="target" value={target} />
          {f.found && <Var name="answer" value={f.a[f.store]} tone="good" />}
        </>
      )}
      tasks={[
        "Run **sorted (bad pivot)**: each round only removes one element. That's the $O(n^2)$ worst case a random pivot avoids.",
        "Predict where the first pivot lands for **k = 2** before stepping.",
        "K Closest Points: same loop, comparing squared distances instead of values.",
      ]}
    />
  );
}

// ───────────── Merge sort counting inversions ─────────────

const MERGE_CODE = `def sort_count(a):
    if len(a) <= 1:
        return a, 0
    mid = len(a) // 2
    L, x = sort_count(a[:mid])
    R, y = sort_count(a[mid:])
    merged, inv, i, j = [], x + y, 0, 0
    while i < len(L) and j < len(R):
        if L[i] <= R[j]:
            merged.append(L[i]); i += 1
        else:
            merged.append(R[j]); j += 1
            inv += len(L) - i       # R[j] < every L[i:]
    merged += L[i:] + R[j:]
    return merged, inv`;

interface MergeFrame extends Frame {
  w: number[];
  lo: number;
  hi: number;
  L: number[];
  R: number[];
  i: number;
  j: number;
  merged: number[];
  inv: number;
  took?: "L" | "R";
}

function mergeFrames(input: number[]): MergeFrame[] {
  const w = [...input];
  const f: MergeFrame[] = [];
  let inv = 0;
  const rec = (lo: number, hi: number) => {
    if (hi - lo <= 1) return;
    const mid = (lo + hi) >> 1;
    rec(lo, mid);
    rec(mid, hi);
    const L = w.slice(lo, mid);
    const R = w.slice(mid, hi);
    const merged: number[] = [];
    let i = 0;
    let j = 0;
    f.push({ w: [...w], lo, hi, L, R, i, j, merged: [], inv, line: [4, 5, 6, 7], msg: `Merge the sorted halves ${repr(L)} and ${repr(R)} (recursion already sorted and counted inside each).` });
    while (i < L.length && j < R.length) {
      if (L[i] <= R[j]) {
        merged.push(L[i]);
        f.push({ w: [...w], lo, hi, L, R, i, j, merged: [...merged], inv, took: "L", line: [9, 10], msg: `L[${i}] = ${L[i]} ≤ R[${j}] = ${R[j]}: take from L. No inversion — it was already before everything in R.` });
        i++;
      } else {
        merged.push(R[j]);
        inv += L.length - i;
        f.push({
          w: [...w],
          lo,
          hi,
          L,
          R,
          i,
          j,
          merged: [...merged],
          inv,
          took: "R",
          line: [11, 12, 13],
          msg: `R[${j}] = ${R[j]} < L[${i}] = ${L[i]}: it jumps ahead of **all ${L.length - i}** remaining L elements ${repr(L.slice(i))}, each an inversion → inv = ${inv}.`,
        });
        j++;
      }
    }
    merged.push(...L.slice(i), ...R.slice(j));
    for (let k = 0; k < merged.length; k++) w[lo + k] = merged[k];
    f.push({ w: [...w], lo, hi, L, R, i: L.length, j: R.length, merged: [...merged], inv, line: [14, 15], msg: `Append leftovers → ${repr(merged)} written back to positions ${lo}..${hi - 1}.` });
  };
  rec(0, w.length);
  let brute = 0;
  for (let p = 0; p < input.length; p++) for (let q = p + 1; q < input.length; q++) if (input[p] > input[q]) brute++;
  f.push({ w: [...w], lo: 0, hi: w.length, L: [], R: [], i: 0, j: 0, merged: [], inv, line: 15, msg: `Total inversions **${inv}** (brute force agrees: ${brute}) in $O(n \\log n)$ instead of $O(n^2)$.` });
  return f;
}

export function MergeCountViz() {
  const [input, setInput] = useState("5, 3, 8, 1, 7, 2");
  const nums = useMemo(() => {
    const a = parseNums(input, 10).map((v) => Math.max(-99, Math.min(99, v)));
    return a.length >= 2 ? a : [5, 3, 8, 1, 7, 2];
  }, [input]);
  const frames = useMemo(() => mergeFrames(nums), [nums]);
  const cw = 40;
  return (
    <StepViz
      title="Merge sort that counts inversions"
      frames={frames}
      code={MERGE_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "mixed", value: "5, 3, 8, 1, 7, 2" },
            { label: "reversed", value: "6, 5, 4, 3, 2, 1" },
            { label: "nearly sorted", value: "1, 2, 4, 3, 5, 6, 8, 7" },
          ]}
          placeholder="numbers (≤ 10)"
        />
      }
      draw={(f) => (
        <Svg w={560} h={270}>
          <ArrayRow values={f.w} x={10} y={24} cw={cw} tone={(p) => (p >= f.lo && p < f.hi && f.L.length ? "win" : "none")} />
          {f.L.length > 0 && (
            <>
              <Label x={10} y={104} bold>
                L
              </Label>
              <ArrayRow
                values={f.L}
                x={28}
                y={86}
                cw={34}
                ch={34}
                showIndex={false}
                tone={(p) => (p < f.i ? "dim" : p === f.i ? (f.took === "L" ? "good" : f.took === "R" ? "bad" : "cur") : f.took === "R" && p > f.i ? "bad" : "none")}
                pointers={f.i < f.L.length ? [{ i: f.i, label: "i" }] : []}
              />
              <Label x={290} y={104} bold>
                R
              </Label>
              <ArrayRow
                values={f.R}
                x={308}
                y={86}
                cw={34}
                ch={34}
                showIndex={false}
                tone={(p) => (p < f.j ? "dim" : p === f.j ? (f.took === "R" ? "good" : "cur") : "none")}
                pointers={f.j < f.R.length ? [{ i: f.j, label: "j", tone: "alt" }] : []}
              />
              <Label x={10} y={196} bold>
                merged
              </Label>
              <ArrayRow values={f.merged} x={70} y={176} cw={34} ch={34} showIndex={false} tone={(p) => (p === f.merged.length - 1 && f.took ? "good" : "win")} />
            </>
          )}
          <Label x={10} y={258} size={13} color="var(--text)" bold>
            {`inversions = ${f.inv}`}
          </Label>
        </Svg>
      )}
      readout={(f) => (
        <>
          <Var name="range" value={`[${f.lo}, ${f.hi})`} />
          <Var name="inv" value={f.inv} tone="good" />
        </>
      )}
      tasks={[
        "Predict the inversion count of **reversed** ($\\binom{6}{2}$?) before playing.",
        "The red cells in L when R wins are exactly the pairs counted. Why can we count them all at once instead of one by one?",
        "Reverse Pairs counts `L[i] > 2 * R[j]`: do a separate two-pointer count pass **before** the merge, since the merge order uses plain `<=`.",
      ]}
    />
  );
}

// ───────────── Cyclic sort / index as hash ─────────────

const CYCLIC_CODE = `def firstMissingPositive(a):
    n = len(a)
    for i in range(n):
        while 1 <= a[i] <= n and a[a[i] - 1] != a[i]:
            j = a[i] - 1            # value v belongs at index v-1
            a[i], a[j] = a[j], a[i]
    for i in range(n):
        if a[i] != i + 1:
            return i + 1
    return n + 1`;

interface CycFrame extends Frame {
  a: number[];
  i: number;
  j?: number;
  scan?: boolean;
  ans?: number;
}

function cyclicFrames(input: number[]): CycFrame[] {
  const a = [...input];
  const n = a.length;
  const f: CycFrame[] = [];
  f.push({ a: [...a], i: -1, line: 2, msg: `Only 1..${n} can matter (n values can't hide more). Use the array itself as the hash set: value v lives at index v − 1.` });
  for (let i = 0; i < n; i++) {
    let moved = false;
    while (a[i] >= 1 && a[i] <= n && a[a[i] - 1] !== a[i]) {
      const v = a[i];
      const j = v - 1;
      [a[i], a[j]] = [a[j], a[i]];
      moved = true;
      f.push({ a: [...a], i, j, line: [4, 5, 6], msg: `a[${i}] = ${v} belongs at index ${j}: swap. Now a[${j}] = ${v} is home; re-check the new a[${i}] = ${a[i]}.` });
    }
    const v = a[i];
    const why = v < 1 || v > n ? `${v} is outside 1..${n}: ignore it.` : v === i + 1 ? `${v} is already home.` : `index ${v - 1} already holds ${v} (a duplicate): leave it.`;
    f.push({ a: [...a], i, line: [3, 4], msg: `${moved ? "Done with i = " + i + ". " : ""}${why}` });
  }
  f.push({ a: [...a], i: -1, scan: true, line: 7, msg: "Placement done. Each swap puts one value home for good, so at most n swaps: $O(n)$ total." });
  for (let i = 0; i < n; i++) {
    if (a[i] !== i + 1) {
      f.push({ a: [...a], i, scan: true, ans: i + 1, line: [8, 9], msg: `a[${i}] = ${a[i]} ≠ ${i + 1}: so **${i + 1}** is missing.` });
      return f;
    }
    f.push({ a: [...a], i, scan: true, line: 8, msg: `a[${i}] = ${i + 1} ✓` });
  }
  f.push({ a: [...a], i: -1, scan: true, ans: n + 1, line: 10, msg: `1..${n} all present → answer **${n + 1}**.` });
  return f;
}

export function CyclicSortViz() {
  const [input, setInput] = useState("3, 4, -1, 1");
  const nums = useMemo(() => {
    const a = parseNums(input, 11).map((v) => Math.max(-9, Math.min(99, v)));
    return a.length ? a : [3, 4, -1, 1];
  }, [input]);
  const frames = useMemo(() => cyclicFrames(nums), [nums]);
  const cw = 44;
  const step = cw + 4;
  const n = nums.length;
  return (
    <StepViz
      title="Cyclic sort: first missing positive"
      frames={frames}
      code={CYCLIC_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "classic", value: "3, 4, -1, 1" },
            { label: "dups", value: "4, 3, 2, 7, 8, 2, 3, 1" },
            { label: "all big", value: "7, 8, 9, 11, 12" },
            { label: "complete", value: "2, 1, 3" },
          ]}
          placeholder="integers"
        />
      }
      draw={(f) => (
        <Svg w={560} h={150}>
          {f.j !== undefined && f.j !== f.i && (
            <path
              d={`M ${10 + f.i * step + cw / 2} 46 Q ${10 + ((f.i + f.j) / 2) * step + cw / 2} ${10} ${10 + f.j * step + cw / 2} 46`}
              fill="none"
              stroke="var(--t-cx)"
              strokeWidth={2}
              markerEnd="url(#lc-arrow)"
              markerStart="url(#lc-arrow)"
            />
          )}
          <ArrayRow
            values={f.a}
            x={10}
            y={56}
            cw={cw}
            tone={(p) =>
              f.ans !== undefined && p === f.ans - 1 ? "bad" : p === f.i ? "cur" : p === f.j ? "alt" : f.a[p] === p + 1 ? "good" : f.a[p] < 1 || f.a[p] > n ? "dim" : "none"
            }
            pointers={f.i >= 0 ? [{ i: f.i, label: f.scan ? "scan" : "i" }] : []}
          />
          {f.a.map((_, p) => (
            <Label key={p} x={10 + p * step + cw / 2} y={142} anchor="middle" size={10}>
              {`wants ${p + 1}`}
            </Label>
          ))}
        </Svg>
      )}
      readout={(f) => (
        <>
          <Var name="home" value={`${f.a.filter((v, p) => v === p + 1).length} / ${n}`} />
          {f.ans !== undefined && <Var name="answer" value={f.ans} tone="good" />}
        </>
      )}
      tasks={[
        "Run **dups**: after placement, which indices don't hold their own value? Those values are exactly the duplicates (Find All Duplicates in an Array).",
        "Why is the nested `while` still $O(n)$ overall?",
        "Without swapping, you can mark presence by negating `a[v-1]`. When is that version easier?",
      ]}
    />
  );
}

// ═════════════════════════ MATH ═════════════════════════

const SIEVE_CODE = `def countPrimes(n):
    if n < 3:
        return 0
    is_p = [True] * n
    is_p[0] = is_p[1] = False
    p = 2
    while p * p < n:
        if is_p[p]:
            for m in range(p * p, n, p):
                is_p[m] = False     # smaller multiples already crossed
        p += 1
    return sum(is_p)`;

interface SieveFrame extends Frame {
  isP: boolean[];
  p: number;
  now: number[];
  final?: boolean;
}

function sieveFrames(n: number): SieveFrame[] {
  const isP = Array(n).fill(true);
  isP[0] = isP[1] = false;
  const f: SieveFrame[] = [{ isP: [...isP], p: -1, now: [], line: [4, 5], msg: `Assume every number < ${n} is prime; 0 and 1 are not.` }];
  let p = 2;
  while (p * p < n) {
    if (isP[p]) {
      const now: number[] = [];
      for (let m = p * p; m < n; m += p) {
        if (isP[m]) now.push(m);
        isP[m] = false;
      }
      f.push({ isP: [...isP], p, now, line: [7, 8, 9, 10], msg: `${p} is still unmarked → prime. Cross out ${p}·${p} = ${p * p}, ${p * p + p}, … (${now.length} new). Multiples below ${p * p} have a smaller factor, already crossed.` });
    } else f.push({ isP: [...isP], p, now: [], line: [7, 8], msg: `${p} is already crossed out (composite): its multiples are multiples of a smaller prime. Skip.` });
    p++;
  }
  const count = isP.filter(Boolean).length;
  f.push({ isP: [...isP], p, now: [], final: true, line: [7, 12], msg: `${p}² = ${p * p} ≥ ${n}: any composite < ${n} has a factor ≤ √${n}, so everything left is prime. **${count}** primes. $O(n \\log \\log n)$.` });
  return f;
}

export function SieveViz() {
  const [input, setInput] = useState("50");
  const n = useMemo(() => Math.max(3, Math.min(100, parseNums(input, 1)[0] ?? 50)), [input]);
  const frames = useMemo(() => sieveFrames(n), [n]);
  const rows = Math.ceil(n / 10);
  const cs = 44;
  return (
    <StepViz
      title="Sieve of Eratosthenes"
      frames={frames}
      code={SIEVE_CODE}
      inputs={<InputPicker value={input} onChange={setInput} presets={["30", "50", "100"].map((v) => ({ label: `n = ${v}`, value: v }))} placeholder="n (3–100)" />}
      draw={(f) => (
        <Svg w={460} h={rows * cs + 12}>
          <GridView
            rows={rows}
            cols={10}
            x={6}
            y={6}
            cs={cs}
            cell={(r, c) => {
              const v = r * 10 + c;
              if (v >= n) return { tone: "dim" };
              let tone: Tone = "none";
              if (v < 2) tone = "dim";
              else if (v === f.p && !f.final) tone = "cur";
              else if (f.now.includes(v)) tone = "bad";
              else if (!f.isP[v]) tone = "dim";
              else if (f.final || (f.p > 0 && v < f.p) || (f.p > 0 && v === f.p)) tone = "good";
              return { text: v, tone };
            }}
          />
        </Svg>
      )}
      readout={(f) => (
        <>
          <Var name="p" value={f.p < 0 ? "—" : f.p} />
          <Var name="primes so far" value={f.isP.filter((b, v) => b && (f.final || v < Math.max(f.p, 0))).length} tone="good" />
        </>
      )}
      tasks={[
        "Predict the last p that crosses anything out for n = 100.",
        "Why start crossing at $p^2$ rather than $2p$?",
        "Smallest-prime-factor sieve: store the first p that crosses m. Then any number factorises in $O(\\log m)$ (Largest Component Size by Common Factor).",
      ]}
    />
  );
}

// ───────────── Fast exponentiation ─────────────

const POW_CODE = `def power(x, n, M=10**9 + 7):
    result = 1
    x %= M
    while n > 0:
        if n & 1:                   # this bit of n is on
            result = result * x % M
        x = x * x % M               # x^1, x^2, x^4, x^8, ...
        n >>= 1
    return result`;

interface PowFrame extends Frame {
  k: number;
  result: bigint;
  sq: bigint[];
  used: number[];
  nLeft: number;
}

function powFrames(x: number, n: number): PowFrame[] {
  const M = BigInt(1e9 + 7);
  const f: PowFrame[] = [];
  let result = BigInt(1);
  let xx = BigInt(x) % M;
  let nn = n;
  let k = 0;
  const sq: bigint[] = [xx];
  const used: number[] = [];
  f.push({ k: -1, result, sq: [...sq], used: [], nLeft: nn, line: [2, 3], msg: `${x}^${n}: write n in binary, ${n} = 0b${n.toString(2)}. Then $x^n$ is the product of $x^{2^k}$ over the set bits k.` });
  while (nn > 0) {
    if (nn & 1) {
      result = (result * xx) % M;
      used.push(k);
      f.push({ k, result, sq: [...sq], used: [...used], nLeft: nn, line: [5, 6], msg: `Bit ${k} is 1 → multiply result by ${x}^${2 ** k} → result = ${result}.` });
    } else f.push({ k, result, sq: [...sq], used: [...used], nLeft: nn, line: 5, msg: `Bit ${k} is 0 → skip ${x}^${2 ** k}.` });
    xx = (xx * xx) % M;
    nn >>= 1;
    k++;
    if (nn > 0) sq.push(xx);
    f.push({ k, result, sq: [...sq], used: [...used], nLeft: nn, line: [7, 8], msg: nn > 0 ? `Square: x becomes ${x}^${2 ** k} (mod M) and shift n right → ${nn} = 0b${nn.toString(2)}.` : "n is now 0." });
  }
  f.push({ k, result, sq: [...sq], used, nLeft: 0, line: 9, msg: `${x}^${n} mod (1e9+7) = **${result}** using ${used.length} multiplications + ${k} squarings: $O(\\log n)$ instead of ${n}.` });
  return f;
}

export function FastPowViz() {
  const [input, setInput] = useState("3, 13");
  const [x, n] = useMemo(() => {
    const [a = 3, b = 13] = parseNums(input, 2);
    return [Math.max(2, Math.min(99, Math.abs(a))), Math.max(1, Math.min(1023, Math.abs(b)))];
  }, [input]);
  const frames = useMemo(() => powFrames(x, n), [x, n]);
  const nb = n.toString(2).length;
  const cw = 44;
  const X0 = 90;
  return (
    <StepViz
      title="Binary (fast) exponentiation"
      frames={frames}
      code={POW_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "3^13", value: "3, 13" },
            { label: "2^10", value: "2, 10" },
            { label: "7^1000", value: "7, 1000" },
          ]}
          placeholder="x, n"
        />
      }
      draw={(f) => (
        <Svg w={560} h={70 + nb * 22 + 24}>
          <Label x={X0 - 10} y={44} anchor="end" bold color="var(--text)">
            {`n = ${n}`}
          </Label>
          {bitsOf(n, nb).map((b, i) => {
            const k = nb - 1 - i;
            const tone: Tone = k === f.k ? "cur" : f.used.includes(k) ? "good" : k < f.k ? "dim" : b ? "win" : "none";
            return (
              <g key={i}>
                <Label x={X0 + i * (cw + 4) + cw / 2} y={16} anchor="middle" size={10}>
                  {`k=${k}`}
                </Label>
                <Cell x={X0 + i * (cw + 4)} y={22} w={cw} h={34} text={b} tone={tone} />
              </g>
            );
          })}
          <Label x={10} y={84} size={11} bold>
            k
          </Label>
          <Label x={44} y={84} size={11} bold>
            x^(2^k) mod M
          </Label>
          {f.sq.map((v, k) => {
            const col = f.used.includes(k) ? "var(--good)" : "var(--text)";
            return (
              <g key={k}>
                <Label x={10} y={106 + k * 22} size={12} color={col}>
                  {k}
                </Label>
                <Label x={44} y={106 + k * 22} size={12} color={col}>
                  {`${x}^${2 ** k} = ${v}`}
                </Label>
                {f.used.includes(k) && (
                  <Label x={380} y={106 + k * 22} size={12} color={col} bold>
                    ✓ multiplied in
                  </Label>
                )}
              </g>
            );
          })}
        </Svg>
      )}
      readout={(f) => (
        <>
          <Var name="result" value={String(f.result)} tone="good" />
          <Var name="n (remaining)" value={`${f.nLeft} = 0b${f.nLeft.toString(2)}`} />
        </>
      )}
      tasks={[
        "Predict which k rows get ✓ for 3^13 (13 = 0b1101).",
        "How many loop iterations does 7^1000 take? Compare with 1000 multiplications.",
        "Modular inverse when M is prime: $a^{-1} \\equiv a^{M-2} \\pmod M$ (Fermat), computed with this exact loop.",
      ]}
    />
  );
}

// ───────────── Reservoir sampling ─────────────

const RES_CODE = `def reservoir(stream):
    pick, i = None, 0
    for x in stream:
        i += 1
        if random.randrange(i) == 0:   # probability 1/i
            pick = x                   # replace the kept item
    return pick`;

interface ResFrame extends Frame {
  i: number;
  r?: number;
  pickIdx: number;
}

const STREAM = [7, 3, 9, 1, 5, 8, 2, 6];

export function ReservoirViz() {
  const [input, setInput] = useState("1");
  const seed = useMemo(() => parseNums(input, 1)[0] ?? 1, [input]);
  const frames = useMemo(() => {
    const rnd = mulberry32(seed * 7919 + 13);
    const f: ResFrame[] = [{ i: 0, pickIdx: -1, line: 2, msg: "We don't know the stream length in advance, and can keep only one item." }];
    let pickIdx = -1;
    STREAM.forEach((x, k) => {
      const i = k + 1;
      const r = Math.floor(rnd() * i);
      if (r === 0) {
        pickIdx = k;
        f.push({ i, r, pickIdx, line: [3, 4, 5, 6], msg: `Item #${i} (${x}): randrange(${i}) = ${r} → with probability 1/${i}, **keep ${x}**.` });
      } else f.push({ i, r, pickIdx, line: [3, 4, 5], msg: `Item #${i} (${x}): randrange(${i}) = ${r} ≠ 0 → keep ${STREAM[pickIdx]} (survives with probability ${i - 1}/${i}).` });
    });
    f.push({
      i: STREAM.length,
      pickIdx,
      line: 7,
      msg: `Result ${STREAM[pickIdx]}. Item j is picked with prob $\\frac1j$ and survives each later step t with prob $\\frac{t-1}{t}$; the product telescopes to $\\frac1n$ for every item.`,
    });
    return f;
  }, [seed]);
  const cw = 46;
  const step = cw + 6;
  return (
    <StepViz
      title="Reservoir sampling (k = 1)"
      frames={frames}
      code={RES_CODE}
      inputs={<InputPicker value={input} onChange={setInput} presets={["1", "2", "3", "4"].map((v) => ({ label: `seed ${v}`, value: v }))} placeholder="seed" />}
      draw={(f) => (
        <Svg w={560} h={140}>
          <ArrayRow values={STREAM} x={10} y={30} cw={cw} gap={6} showIndex={false} tone={(p) => (p === f.pickIdx ? "good" : p === f.i - 1 ? "cur" : p >= f.i ? "dim" : "none")} pointers={f.pickIdx >= 0 ? [{ i: f.pickIdx, label: "kept", tone: "good" }] : []} />
          {STREAM.map((_, p) => (
            <Label key={p} x={10 + p * step + cw / 2} y={20} anchor="middle" size={10}>
              {`#${p + 1}  p=1/${p + 1}`}
            </Label>
          ))}
        </Svg>
      )}
      readout={(f) => (
        <>
          <Var name="i" value={f.i} />
          {f.r !== undefined && <Var name="randrange(i)" value={f.r} />}
          <Var name="pick" value={f.pickIdx >= 0 ? STREAM[f.pickIdx] : "None"} tone="good" />
          <Var name="P(any item kept)" value={f.i ? `1/${f.i}` : "—"} />
        </>
      )}
      tasks={[
        "Try the four seeds: different winners, but each item is equally likely in the long run.",
        "Check the telescoping product for item #3 of 8: $\\frac13 \\cdot \\frac34 \\cdot \\frac45 \\cdots \\frac78$.",
        "For k items: keep the first k, then item i replaces a random slot with probability k/i.",
      ]}
    />
  );
}

export const VIZ: Record<string, ComponentType> = {
  "bit-playground": BitPlaygroundViz,
  "xor-single": XorSingleViz,
  "submask-enum": SubmaskViz,
  kmp: KmpViz,
  "rolling-hash": RollingHashViz,
  "expand-center": ExpandCenterViz,
  fenwick: FenwickViz,
  "segment-tree": SegmentTreeViz,
  "sparse-table": SparseTableViz,
  quickselect: QuickselectViz,
  "merge-count": MergeCountViz,
  "cyclic-sort": CyclicSortViz,
  sieve: SieveViz,
  "fast-pow": FastPowViz,
  reservoir: ReservoirViz,
};
