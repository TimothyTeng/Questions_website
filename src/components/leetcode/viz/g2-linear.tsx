"use client";

// Part 2 visuals: stacks & monotonic structures, linked lists, heaps, intervals.

import { useMemo, useState, type ComponentType, type ReactNode } from "react";
import { ArrayRow, Bars, BoxList, Cell, GraphView, InputPicker, Label, StepViz, Svg, TreeView, Var, parseNums, repr, type Frame, type GEdge, type GNode, type Tone } from "./kit";

// ───────────── shared helpers ─────────────

function parseWithK(input: string, defNums: number[], defK: number, max = 12) {
  const m = input.match(/k\s*=\s*(-?\d+)/i);
  const nums = parseNums(input.replace(/k\s*=\s*-?\d+/i, ""), max);
  const a = nums.length ? nums : defNums;
  const k = Math.max(1, Math.min(m ? Number(m[1]) : defK, a.length));
  return { nums: a, k };
}

/** "1-3, 2-6" / "[[1,3],[2,6]]" → [[1,3],[2,6]], values clamped to 0..30, start < end. */
function parseIntervals(s: string, max = 8): [number, number][] {
  const n = parseNums(s, max * 2).map((x) => Math.max(0, Math.min(30, Math.abs(x))));
  const out: [number, number][] = [];
  for (let i = 0; i + 1 < n.length; i += 2) {
    const a = Math.min(n[i], n[i + 1]);
    const b = Math.max(n[i], n[i + 1]);
    if (a < b) out.push([a, b]);
  }
  return out;
}

const top = <T,>(a: T[]) => a[a.length - 1];

function TimeAxis({ x0, w, M, y }: { x0: number; w: number; M: number; y: number }) {
  const step = M <= 12 ? 1 : M <= 24 ? 2 : 5;
  const ticks: number[] = [];
  for (let t = 0; t <= M; t += step) ticks.push(t);
  return (
    <g>
      <line x1={x0} y1={y} x2={x0 + w} y2={y} stroke="var(--muted)" strokeWidth={1} />
      {ticks.map((t) => (
        <g key={t}>
          <line x1={x0 + (t / M) * w} y1={y} x2={x0 + (t / M) * w} y2={y + 4} stroke="var(--muted)" />
          <text x={x0 + (t / M) * w} y={y + 15} textAnchor="middle" fontSize={10} fill="var(--muted)" className="lc-mono">
            {t}
          </text>
        </g>
      ))}
    </g>
  );
}

function IvBar({ x0, w, M, y, s, e, tone = "none", label }: { x0: number; w: number; M: number; y: number; s: number; e: number; tone?: Tone; label?: ReactNode }) {
  const xs = x0 + (s / M) * w;
  const xe = x0 + (e / M) * w;
  return <Cell x={xs} y={y} w={Math.max(xe - xs, 3)} h={18} r={4} tone={tone} text={label} fontSize={11} />;
}

// ───────────── Decode String (stack of saved contexts) ─────────────

const DECODE_CODE = `def decodeString(s):
    st, cur, k = [], "", 0
    for ch in s:
        if ch.isdigit():
            k = k * 10 + int(ch)
        elif ch == "[":
            st.append((cur, k))   # save context
            cur, k = "", 0
        elif ch == "]":
            prev, cnt = st.pop()
            cur = prev + cur * cnt
        else:
            cur += ch
    return cur`;

interface DecodeFrame extends Frame {
  i: number;
  st: [string, number][];
  cur: string;
  k: number;
}

function decodeFrames(s: string): DecodeFrame[] | null {
  const f: DecodeFrame[] = [];
  const st: [string, number][] = [];
  let cur = "";
  let k = 0;
  const snap = (i: number, line: number | number[], msg: string) => f.push({ i, st: st.map((x) => [x[0], x[1]] as [string, number]), cur, k, line, msg });
  snap(-1, 2, "`cur` is the string being built at the current bracket depth; `k` is the pending repeat count.");
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (/\d/.test(ch)) {
      k = k * 10 + Number(ch);
      snap(i, [4, 5], `Digit → \`k = ${k}\` (multi-digit counts build up).`);
    } else if (ch === "[") {
      st.push([cur, k]);
      snap(i, 7, `\`[\` opens a new level: save the context ("${cur}", ${k}) on the stack.`);
      cur = "";
      k = 0;
      snap(i, 8, "Start a fresh `cur` for the inside of the brackets.");
    } else if (ch === "]") {
      const p = st.pop();
      if (!p) return null;
      const inner = cur;
      cur = p[0] + inner.repeat(p[1]);
      if (cur.length > 120) return null;
      snap(i, [10, 11], `\`]\` closes the level: pop ("${p[0]}", ${p[1]}); cur = "${p[0]}" + "${inner}" × ${p[1]} = "${cur}".`);
    } else if (/[a-z]/i.test(ch)) {
      cur += ch;
      snap(i, 13, `Letter → append: cur = "${cur}".`);
    } else return null;
  }
  if (st.length) return null;
  snap(-1, 14, `Done: **"${cur}"**. The stack is exactly the recursion stack you'd have in a recursive-descent parser.`);
  return f;
}

export function DecodeStringViz() {
  const [input, setInput] = useState("3[a2[c]]ef");
  const { frames, chars } = useMemo(() => {
    const s = input.replace(/\s/g, "").slice(0, 18);
    const fr = decodeFrames(s);
    return fr ? { frames: fr, chars: s.split("") } : { frames: decodeFrames("3[a2[c]]ef")!, chars: "3[a2[c]]ef".split("") };
  }, [input]);
  const cw = Math.min(30, (540 - 3 * chars.length) / chars.length);
  return (
    <StepViz
      title="Decode String with a stack of contexts"
      frames={frames}
      code={DECODE_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "nested", value: "3[a2[c]]ef" },
            { label: "siblings", value: "2[ab]3[c]" },
            { label: "multi-digit", value: "x12[y]z" },
          ]}
          placeholder="e.g. 2[a3[b]]"
        />
      }
      draw={(f) => (
        <Svg w={560} h={210}>
          <ArrayRow values={chars} x={10} y={28} cw={cw} gap={3} fontSize={14} tone={(k) => (k === f.i ? "cur" : f.i >= 0 && k < f.i ? "dim" : "none")} />
          <BoxList x={10} y={110} items={f.st.map(([p, c]) => `("${p}",${c})`)} label="stack of (prev, k) — bottom → top" cw={86} fontSize={12} tone={(k) => (k === f.st.length - 1 ? "alt" : "win")} />
          <Label x={10} y={182} size={14} bold color="var(--accent)">
            cur = &quot;{f.cur.length > 50 ? f.cur.slice(0, 50) + "…" : f.cur}&quot;
          </Label>
          <Label x={10} y={202} size={12}>
            k = {f.k}
          </Label>
        </Svg>
      )}
      readout={(f) => (
        <>
          <Var name="depth" value={f.st.length} />
          <Var name="cur" value={repr(f.cur)} tone="good" />
        </>
      )}
      tasks={[
        "Predict: on **nested**, what is on the stack right after the second `[`?",
        "Why save `cur` **before** the bracket instead of after? What would `2[ab]3[c]` produce otherwise?",
        "Rewrite it recursively: a function that parses until `]` and returns (string, index).",
      ]}
    />
  );
}

// ───────────── Daily Temperatures (monotonic decreasing stack) ─────────────

const TEMPS_CODE = `def dailyTemperatures(t):
    ans = [0] * len(t)
    st = []            # indices; temps non-increasing
    for i, x in enumerate(t):
        while st and t[st[-1]] < x:
            j = st.pop()
            ans[j] = i - j  # i is j's next warmer day
        st.append(i)
    return ans`;

interface TempFrame extends Frame {
  i: number;
  st: number[];
  ans: number[];
  popped?: number;
}

function tempFrames(t: number[]): TempFrame[] {
  const f: TempFrame[] = [];
  const ans = t.map(() => 0);
  const st: number[] = [];
  f.push({ i: -1, st: [], ans: [...ans], line: [2, 3], msg: "The stack holds indices of days still **waiting** for a warmer day. Their temperatures never increase from bottom to top." });
  t.forEach((x, i) => {
    f.push({ i, st: [...st], ans: [...ans], line: 4, msg: `Day ${i}: temperature **${x}**. It is the answer for every waiting day colder than it.` });
    while (st.length && t[top(st)] < x) {
      const j = st.pop()!;
      ans[j] = i - j;
      f.push({ i, st: [...st], ans: [...ans], popped: j, line: [5, 6, 7], msg: `${x} > t[${j}] = ${t[j]}: day ${j} found its warmer day, ${i - j} day${i - j === 1 ? "" : "s"} later. Pop it — it is resolved.` });
    }
    st.push(i);
    f.push({ i, st: [...st], ans: [...ans], line: 8, msg: `Push day ${i}. Stack temps: ${st.map((k) => t[k]).join(" ≥ ")}.` });
  });
  f.push({ i: -1, st: [...st], ans: [...ans], line: 9, msg: `Days still on the stack (${st.length ? st.join(", ") : "none"}) never get warmer → 0. Each index is pushed once and popped at most once: $O(n)$.` });
  return f;
}

export function MonoStackTempsViz() {
  const [input, setInput] = useState("73, 74, 75, 71, 69, 72, 76, 73");
  const t = useMemo(() => {
    const a = parseNums(input, 11);
    return a.length ? a : [73, 74, 75, 71, 69, 72, 76, 73];
  }, [input]);
  const frames = useMemo(() => tempFrames(t), [t]);
  const cw = Math.min(42, (500 - 4 * t.length) / t.length);
  return (
    <StepViz
      title="Daily Temperatures: a stack of unanswered days"
      frames={frames}
      code={TEMPS_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "classic", value: "73, 74, 75, 71, 69, 72, 76, 73" },
            { label: "cooling", value: "80, 70, 60, 50, 90" },
            { label: "warming", value: "30, 40, 50, 60" },
          ]}
          placeholder="temperatures"
        />
      }
      draw={(f) => (
        <Svg w={560} h={235}>
          <Label x={6} y={54} bold>
            t
          </Label>
          <ArrayRow values={t} x={40} y={30} cw={cw} tone={(k) => (k === f.popped ? "good" : k === f.i ? "cur" : f.st.includes(k) ? "win" : "none")} pointers={f.i >= 0 ? [{ i: f.i, label: "i" }] : []} />
          <Label x={6} y={136} bold>
            ans
          </Label>
          <ArrayRow values={f.ans} x={40} y={112} cw={cw} showIndex={false} tone={(k) => (k === f.popped ? "done" : f.ans[k] > 0 ? "good" : "none")} />
          <BoxList x={40} y={190} items={f.st.map((k) => `${k}:${t[k]}`)} label="stack (index:temp), bottom → top" cw={48} />
        </Svg>
      )}
      readout={(f) => (
        <>
          <Var name="stack" value={repr(f.st)} />
          <Var name="ans" value={repr(f.ans)} tone="good" />
        </>
      )}
      tasks={[
        "Predict: on **cooling**, how many pops happen when 90 arrives?",
        "Count total pushes + pops on any input. Why is it at most $2n$ even though there is a nested loop?",
        "Change `<` to `<=` in line 5. Which problem does that solve instead (strictly warmer vs. not colder)?",
      ]}
    />
  );
}

// ───────────── Largest Rectangle in Histogram ─────────────

const HIST_CODE = `def largestRectangleArea(h):
    h = h + [0]           # sentinel bar flushes the stack
    st, best = [], 0      # indices; heights increasing
    for i, x in enumerate(h):
        while st and h[st[-1]] >= x:
            top = h[st.pop()]
            left = st[-1] if st else -1
            best = max(best, top * (i - left - 1))
        st.append(i)
    return best`;

interface HistFrame extends Frame {
  i: number;
  st: number[];
  best: number;
  rect?: { l: number; r: number; ht: number };
  bestRect?: { l: number; r: number; ht: number };
}

function histFrames(h: number[]): HistFrame[] {
  const hh = [...h, 0];
  const f: HistFrame[] = [];
  const st: number[] = [];
  let best = 0;
  let bestRect: HistFrame["bestRect"];
  f.push({ i: -1, st: [], best, line: [2, 3], msg: "For each bar, the best rectangle **using its full height** stretches left and right until a shorter bar. The stack finds both limits." });
  hh.forEach((x, i) => {
    while (st.length && hh[top(st)] >= x) {
      const j = st.pop()!;
      const ht = hh[j];
      const left = st.length ? top(st) : -1;
      const area = ht * (i - left - 1);
      const rect = { l: left + 1, r: i - 1, ht };
      if (area > best) {
        best = area;
        bestRect = rect;
      }
      f.push({
        i,
        st: [...st],
        best,
        rect,
        bestRect,
        line: [5, 6, 7, 8],
        msg: `h[${i}]=${x} ≤ ${ht}: bar ${j} can't extend past ${i}. Its left limit is ${left === -1 ? "the start" : `bar ${left} (the new stack top, shorter)`}, so width ${i - left - 1} × ${ht} = **${area}**${area === best && bestRect === rect ? " (new best)" : ""}.`,
      });
    }
    st.push(i);
    f.push({ i, st: [...st], best, bestRect, line: [4, 9], msg: i === h.length ? "Sentinel 0 pushed: every real bar has been popped and measured." : `Push bar ${i} (height ${x}). Stack heights stay increasing: ${st.map((k) => hh[k]).join(" < ")}.` });
  });
  f.push({ i: -1, st: [], best, bestRect, line: 10, msg: `Largest rectangle = **${best}**. Each bar is pushed and popped once: $O(n)$.` });
  return f;
}

export function LargestRectangleViz() {
  const [input, setInput] = useState("2, 1, 5, 6, 2, 3");
  const h = useMemo(() => {
    const a = parseNums(input, 11).map((x) => Math.max(0, Math.min(x, 12)));
    return a.length ? a : [2, 1, 5, 6, 2, 3];
  }, [input]);
  const frames = useMemo(() => histFrames(h), [h]);
  const hh = [...h, 0];
  const W = 560;
  const gap = 6;
  const bw = (W - 20 - gap * (hh.length - 1)) / hh.length;
  const bx = (i: number) => 10 + i * (bw + gap);
  const m = Math.max(1, ...hh);
  const yOf = (v: number) => 10 + 180 - (v / m) * (180 - 16);
  const rectEl = (r: { l: number; r: number; ht: number }, fill: string, dashed: boolean) => (
    <rect x={bx(r.l)} y={yOf(r.ht)} width={bx(r.r) + bw - bx(r.l)} height={190 - yOf(r.ht)} fill={dashed ? "none" : fill} opacity={dashed ? 1 : 0.25} stroke={dashed ? "var(--good)" : "none"} strokeWidth={2.5} strokeDasharray={dashed ? "6 4" : undefined} />
  );
  return (
    <StepViz
      title="Largest Rectangle in Histogram"
      frames={frames}
      code={HIST_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "classic", value: "2, 1, 5, 6, 2, 3" },
            { label: "increasing", value: "1, 2, 3, 4, 5" },
            { label: "plateau", value: "3, 3, 1, 3, 3, 3" },
          ]}
          placeholder="heights ≤ 12"
        />
      }
      draw={(f) => (
        <Svg w={W} h={250}>
          {f.rect && rectEl(f.rect, "var(--accent)", false)}
          <Bars values={hh} x={10} y={10} w={W - 20} h={180} gap={gap} tone={(k) => (k === hh.length - 1 ? "dim" : k === f.i ? "cur" : f.st.includes(k) ? "win" : "none")} />
          {f.bestRect && rectEl(f.bestRect, "", true)}
          {hh.map((_, k) => (
            <Label key={k} x={bx(k) + bw / 2} y={206} anchor="middle" size={11}>
              {k === hh.length - 1 ? "s" : k}
            </Label>
          ))}
          {f.i >= 0 && (
            <Label x={bx(f.i) + bw / 2} y={226} anchor="middle" bold color="var(--accent)" size={13}>
              i
            </Label>
          )}
          <Label x={10} y={244} size={11}>
            stack: [{f.st.join(", ")}] · blue = rectangle just measured · dashed = best
          </Label>
        </Svg>
      )}
      readout={(f) => (
        <>
          <Var name="stack" value={repr(f.st)} />
          {f.rect && <Var name="measured" value={`h=${f.rect.ht}, cols ${f.rect.l}..${f.rect.r}`} />}
          <Var name="best" value={f.best} tone="good" />
        </>
      )}
      tasks={[
        "Predict: on **increasing**, nothing is popped until which bar? Then play it.",
        "Why is the left limit the **new** stack top after popping, not `j - 1`?",
        "Maximal Rectangle (85): run this on each row of a 0/1 matrix where `h[c]` = consecutive 1s above. Sketch it.",
      ]}
    />
  );
}

// ───────────── Sliding Window Maximum (monotonic deque) ─────────────

const DEQUE_CODE = `def maxSlidingWindow(nums, k):
    dq, out = deque(), []   # indices; values decreasing
    for i, x in enumerate(nums):
        while dq and nums[dq[-1]] <= x:
            dq.pop()        # dominated: older AND smaller
        dq.append(i)
        if dq[0] <= i - k:
            dq.popleft()    # front slid out of the window
        if i >= k - 1:
            out.append(nums[dq[0]])
    return out`;

interface DequeFrame extends Frame {
  i: number;
  dq: number[];
  out: number[];
  drop?: number;
}

function dequeFrames(nums: number[], k: number): DequeFrame[] {
  const f: DequeFrame[] = [];
  const dq: number[] = [];
  const out: number[] = [];
  const s = (i: number, line: number | number[], msg: string, drop?: number) => f.push({ i, dq: [...dq], out: [...out], line, msg, drop });
  s(-1, 2, `Window size k = ${k}. The deque keeps only indices that could still become a window maximum, values **decreasing** front → back.`);
  nums.forEach((x, i) => {
    s(i, 3, `Read nums[${i}] = **${x}**.`);
    while (dq.length && nums[top(dq)] <= x) {
      const j = dq.pop()!;
      s(i, [4, 5], `nums[${j}] = ${nums[j]} ≤ ${x}: it leaves the window before ${x} does and is no bigger, so it can never be a max again. Pop from the back.`, j);
    }
    dq.push(i);
    s(i, 6, `Append index ${i}.`);
    if (dq[0] <= i - k) {
      const j = dq.shift()!;
      s(i, [7, 8], `Index ${j} is outside the window [${i - k + 1}, ${i}]. Drop it from the front.`, j);
    }
    if (i >= k - 1) {
      out.push(nums[dq[0]]);
      s(i, [9, 10], `Window [${i - k + 1}..${i}] is full: its max is the front, nums[${dq[0]}] = **${nums[dq[0]]}**.`);
    }
  });
  s(-1, 11, `Result ${repr(out)} in $O(n)$: every index enters and leaves the deque once.`);
  return f;
}

export function SlidingMaxDequeViz() {
  const [input, setInput] = useState("1, 3, -1, -3, 5, 3, 6, 7; k=3");
  const { nums, k } = useMemo(() => parseWithK(input, [1, 3, -1, -3, 5, 3, 6, 7], 3, 12), [input]);
  const frames = useMemo(() => dequeFrames(nums, k), [nums, k]);
  const cw = Math.min(42, (500 - 4 * nums.length) / nums.length);
  return (
    <StepViz
      title="Sliding Window Maximum with a monotonic deque"
      frames={frames}
      code={DEQUE_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "classic", value: "1, 3, -1, -3, 5, 3, 6, 7; k=3" },
            { label: "decreasing", value: "9, 8, 7, 6, 5, 4; k=3" },
            { label: "k=2", value: "4, 2, 12, 3, 8, 1, 5; k=2" },
          ]}
          placeholder="nums; k=3"
        />
      }
      draw={(f) => (
        <Svg w={560} h={240}>
          <Label x={6} y={54} bold>
            nums
          </Label>
          <ArrayRow
            values={nums}
            x={46}
            y={30}
            cw={cw}
            tone={(j) => (j === f.drop ? "bad" : f.dq.length && j === f.dq[0] && f.i >= 0 ? "good" : f.dq.includes(j) ? "alt" : j === f.i ? "cur" : f.i >= 0 && j > f.i - k && j <= f.i ? "win" : "none")}
            pointers={f.i >= 0 ? [{ i: f.i, label: "i" }] : []}
          />
          <BoxList x={46} y={130} items={f.dq.map((j) => `${j}:${nums[j]}`)} label="deque (index:value) front → back" cw={48} tone={(q) => (q === 0 ? "good" : "alt")} />
          <BoxList x={46} y={198} items={f.out} label="out" cw={36} tone={() => "done"} />
        </Svg>
      )}
      readout={(f) => (
        <>
          {f.i >= 0 && <Var name="window" value={`[${Math.max(0, f.i - k + 1)}..${f.i}]`} />}
          <Var name="deque" value={repr(f.dq)} />
          <Var name="out" value={repr(f.out)} tone="good" />
        </>
      )}
      tasks={[
        "Predict: on **decreasing**, does the back-pop (line 5) ever fire? What fires instead?",
        "Why store **indices** in the deque rather than values?",
        "For window **minimum**, which single comparison flips? Where else is this used (Jump Game VI, 1696)?",
      ]}
    />
  );
}

// ───────────── Reverse a linked list ─────────────

const REVERSE_CODE = `def reverseList(head):
    prev, cur = None, head
    while cur:
        nxt = cur.next      # save before breaking the link
        cur.next = prev     # flip one arrow
        prev, cur = cur, nxt
    return prev`;

interface RevFrame extends Frame {
  next: number[];
  rev: boolean[];
  prev: number;
  cur: number;
  nxt?: number;
}

function reverseFrames(n: number): RevFrame[] {
  const next = Array.from({ length: n }, (_, i) => (i + 1 < n ? i + 1 : -1));
  const rev = Array.from({ length: n }, () => false);
  const f: RevFrame[] = [];
  let prev = -1;
  let cur = 0;
  const s = (line: number | number[], msg: string, nxt?: number) => f.push({ next: [...next], rev: [...rev], prev, cur, nxt, line, msg });
  s(2, "`prev` = None (the reversed part is empty), `cur` = head.");
  while (cur !== -1) {
    const nxt = next[cur];
    s([3, 4], `Save \`nxt = cur.next\` — after the next line we'd lose the rest of the list.`, nxt);
    next[cur] = prev;
    rev[cur] = true;
    s(5, `Flip: node ${cur} now points back to ${prev === -1 ? "None" : `node ${prev}`}.`, nxt);
    prev = cur;
    cur = nxt;
    s(6, `Advance both: \`prev\` = node ${prev}, \`cur\` = ${cur === -1 ? "None" : `node ${cur}`}.`);
  }
  s([3, 7], "`cur` is None, so every arrow is flipped. `prev` is the new head. $O(n)$ time, $O(1)$ space.");
  return f;
}

export function ReverseListViz() {
  const [input, setInput] = useState("1, 2, 3, 4, 5");
  const vals = useMemo(() => {
    const a = parseNums(input, 6);
    return a.length ? a : [1, 2, 3, 4, 5];
  }, [input]);
  const frames = useMemo(() => reverseFrames(vals.length), [vals]);
  const n = vals.length;
  const sp = n > 1 ? Math.min(80, 320 / (n - 1)) : 80;
  const X = (i: number) => 120 + i * sp;
  const xL = 40;
  const xR = X(n - 1) + 80;
  const Y = 60;
  return (
    <StepViz
      title="Reverse Linked List: flip one arrow at a time"
      frames={frames}
      code={REVERSE_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "5 nodes", value: "1, 2, 3, 4, 5" },
            { label: "2 nodes", value: "7, 9" },
          ]}
          placeholder="values (≤ 6)"
        />
      }
      draw={(f) => {
        const px = (i: number, side: "L" | "R") => (i === -1 ? (side === "L" ? xL : xR) : X(i));
        const ptrs: { x: number; label: string; color: string }[] = [
          { x: px(f.prev, "L"), label: "prev", color: "var(--bad)" },
          { x: px(f.cur, "R"), label: "cur", color: "var(--accent)" },
          ...(f.nxt !== undefined ? [{ x: px(f.nxt, "R"), label: "nxt", color: "var(--t-cx)" }] : []),
        ];
        const seen: Record<number, number> = {};
        return (
          <Svg w={560} h={205}>
            <Cell x={xL - 22} y={Y} w={44} h={34} text="None" tone="dim" fontSize={11} />
            <Cell x={xR - 22} y={Y} w={44} h={34} text="None" tone="dim" fontSize={11} />
            {vals.map((_, i) => {
              const t = f.next[i];
              if (t === i + 1 || (t === -1 && !f.rev[i]))
                return <line key={`a${i}`} x1={X(i) + 22} y1={Y + 17} x2={(t === -1 ? xR : X(t)) - 25} y2={Y + 17} stroke="var(--muted)" strokeWidth={2} markerEnd="url(#lc-arrow)" />;
              const tx = t === -1 ? xL : X(t);
              return <path key={`a${i}`} d={`M ${X(i) - 8} ${Y + 36} Q ${(X(i) + tx) / 2} ${Y + 80} ${tx + 8} ${Y + 38}`} fill="none" stroke="var(--good)" strokeWidth={2.5} markerEnd="url(#lc-arrow-good)" />;
            })}
            {vals.map((v, i) => (
              <Cell key={i} x={X(i) - 22} y={Y} w={44} h={34} text={v} tone={i === f.cur ? "cur" : i === f.prev ? "bad" : f.rev[i] ? "good" : "none"} />
            ))}
            {ptrs.map((p, k) => {
              const lvl = (seen[p.x] = (seen[p.x] ?? -1) + 1);
              return (
                <text key={k} x={p.x} y={Y - 12 - lvl * 14} textAnchor="middle" fontSize={12} fontWeight={700} fill={p.color}>
                  {p.label}
                </text>
              );
            })}
            <Label x={10} y={196} size={11}>
              grey arrows = original next pointers · green = already reversed
            </Label>
          </Svg>
        );
      }}
      readout={(f) => (
        <>
          <Var name="prev" value={f.prev === -1 ? "None" : `node(${vals[f.prev]})`} />
          <Var name="cur" value={f.cur === -1 ? "None" : `node(${vals[f.cur]})`} />
          {f.nxt !== undefined && <Var name="nxt" value={f.nxt === -1 ? "None" : `node(${vals[f.nxt]})`} />}
        </>
      )}
      tasks={[
        "Predict: what goes wrong if you swap lines 4 and 5?",
        "Reverse Nodes in k-Group: run this loop exactly $k$ times on a segment, then reconnect the segment's old head to the next group. Which two nodes must you remember?",
        "Write the recursive version: `reverse(head.next)` then `head.next.next = head`.",
      ]}
    />
  );
}

// ───────────── Floyd's cycle detection ─────────────

const FLOYD_CODE = `def detectCycle(head):
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
        if slow is fast:
            break
    else:
        return None         # fast fell off: no cycle
    slow = head
    while slow is not fast:
        slow, fast = slow.next, fast.next
    return slow             # the cycle's entry`;

interface FloydFrame extends Frame {
  slow: number;
  fast: number;
  phase: 1 | 2;
  steps: number;
}

function floydFrames(n: number, pos: number): FloydFrame[] {
  const nx = (i: number) => (i === -1 ? -1 : i + 1 < n ? i + 1 : pos);
  const f: FloydFrame[] = [];
  let slow = 0;
  let fast = 0;
  let steps = 0;
  f.push({ slow, fast, phase: 1, steps, line: 2, msg: "Both start at the head. `slow` moves 1 step, `fast` moves 2." });
  for (;;) {
    if (fast === -1 || nx(fast) === -1) {
      f.push({ slow, fast, phase: 1, steps, line: [3, 8, 9], msg: "`fast` reached the end of the list → there is **no cycle**." });
      return f;
    }
    slow = nx(slow);
    steps++;
    f.push({ slow, fast, phase: 1, steps, line: 4, msg: `slow → node ${slow}.` });
    fast = nx(nx(fast));
    f.push({ slow, fast, phase: 1, steps, line: 5, msg: `fast → node ${fast === -1 ? "None" : fast}. Inside the cycle the gap closes by 1 each step, so they must meet.` });
    if (slow === fast) {
      f.push({ slow, fast, phase: 1, steps, line: [6, 7], msg: `**They meet at node ${slow}** after ${steps} steps. A cycle exists.` });
      break;
    }
  }
  slow = 0;
  f.push({ slow, fast, phase: 2, steps, line: 10, msg: "Phase 2: reset `slow` to the head; now both move **1** step at a time." });
  while (slow !== fast) {
    slow = nx(slow);
    fast = nx(fast);
    f.push({ slow, fast, phase: 2, steps, line: [11, 12], msg: slow === fast ? `Met again at node ${slow}.` : `slow → ${slow}, fast → ${fast}.` });
  }
  f.push({ slow, fast, phase: 2, steps, line: 13, msg: `They meet exactly at the **cycle entry, node ${slow}**: head→entry distance $a$ equals meeting point→entry distance (mod cycle length).` });
  return f;
}

export function FloydCycleViz() {
  const [input, setInput] = useState("n=8, pos=3");
  const { n, pos } = useMemo(() => {
    const a = parseNums(input, 2);
    const nn = Math.max(3, Math.min(10, a[0] ?? 8));
    const p = a.length > 1 ? (a[1] < 0 ? -1 : Math.min(a[1], nn - 3)) : 3;
    return { n: nn, pos: p };
  }, [input]);
  const frames = useMemo(() => floydFrames(n, pos), [n, pos]);
  const { nodes, edges } = useMemo(() => {
    const nodes: GNode[] = [];
    const edges: GEdge[] = [];
    if (pos < 0) {
      const sp = Math.min(56, 500 / (n - 1));
      for (let i = 0; i < n; i++) nodes.push({ id: i, x: 30 + i * sp, y: 120 });
    } else {
      const L = n - pos;
      const R = Math.max(50, (L * 56) / (2 * Math.PI));
      const a = pos;
      const sp = a > 0 ? Math.min(56, (500 - 2 * R) / a) : 56;
      const cx = 30 + a * sp + R;
      for (let i = 0; i < a; i++) nodes.push({ id: i, x: 30 + i * sp, y: 125 });
      for (let k = 0; k < L; k++) {
        const th = Math.PI + (k * 2 * Math.PI) / L;
        nodes.push({ id: pos + k, x: cx + R * Math.cos(th), y: 125 + R * Math.sin(th) });
      }
    }
    for (let i = 0; i < n; i++) {
      if (i + 1 < n) edges.push({ u: i, v: i + 1, directed: true });
      else if (pos >= 0) edges.push({ u: i, v: pos, directed: true });
    }
    return { nodes, edges };
  }, [n, pos]);
  return (
    <StepViz
      title="Floyd's tortoise and hare (Linked List Cycle II)"
      frames={frames}
      code={FLOYD_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "tail 3, loop 5", value: "n=8, pos=3" },
            { label: "long tail", value: "n=10, pos=6" },
            { label: "full loop", value: "n=7, pos=0" },
            { label: "no cycle", value: "n=6, pos=-1" },
          ]}
          placeholder="n=8, pos=3"
        />
      }
      draw={(f) => (
        <Svg w={560} h={250}>
          <GraphView
            nodes={nodes}
            edges={edges}
            r={16}
            nodeTone={(id) => (id === f.slow && id === f.fast ? "done" : id === f.slow ? "cur" : id === f.fast ? "alt" : id === pos && f.phase === 2 ? "warn" : "none")}
            nodeSub={(id) => (id === f.slow && id === f.fast ? "S F" : id === f.slow ? "S" : id === f.fast ? "F" : null)}
          />
          <Label x={10} y={244} size={11}>
            S = slow (1 step) · F = fast ({f.phase === 1 ? "2 steps" : "1 step in phase 2"}){pos >= 0 ? ` · tail a = ${pos}, cycle L = ${n - pos}` : ""}
          </Label>
        </Svg>
      )}
      readout={(f) => (
        <>
          <Var name="phase" value={f.phase === 1 ? "1: find a meeting point" : "2: find the entry"} />
          <Var name="slow, fast" value={`${f.slow}, ${f.fast === -1 ? "None" : f.fast}`} />
          <Var name="steps" value={f.steps} />
        </>
      )}
      tasks={[
        "Proof sketch: at the meeting, slow walked $a + b$, fast walked $2(a+b)$, so $a + b$ is a multiple of $L$. Why does that make walking $a$ more steps from the meeting point land on the entry?",
        "Predict on **full loop** (`pos = 0`): where do they meet in phase 1?",
        "Find the Duplicate Number (287) is this exact algorithm on `i → nums[i]`. Which node is the duplicate?",
      ]}
    />
  );
}

// ───────────── LRU cache (hash map + doubly linked list) ─────────────

const LRU_CODE = `class LRUCache:
    def __init__(self, cap):
        self.cap, self.map = cap, {}
        self.head, self.tail = Node(0, 0), Node(0, 0)
        self.head.next, self.tail.prev = self.tail, self.head
    def _remove(self, n):
        n.prev.next, n.next.prev = n.next, n.prev
    def _push_front(self, n):   # right after head = most recent
        n.prev, n.next = self.head, self.head.next
        self.head.next.prev = n
        self.head.next = n
    def get(self, key):
        if key not in self.map: return -1
        n = self.map[key]
        self._remove(n); self._push_front(n)
        return n.val
    def put(self, key, val):
        if key in self.map:
            self._remove(self.map[key])
        n = self.map[key] = Node(key, val)
        self._push_front(n)
        if len(self.map) > self.cap:
            lru = self.tail.prev
            self._remove(lru)
            del self.map[lru.key]`;

type Op = { t: "get"; k: number } | { t: "put"; k: number; v: number };

function parseOps(s: string): { cap: number; ops: Op[] } {
  const cm = s.match(/cap(?:acity)?\s*=\s*(\d+)/i);
  const cap = Math.max(1, Math.min(4, cm ? Number(cm[1]) : 2));
  const ops: Op[] = [];
  for (const tok of s.replace(/cap(?:acity)?\s*=\s*\d+/i, "").split(/[,;]/)) {
    const t = tok.trim();
    let m = t.match(/^p(?:ut)?\s*\(?\s*(-?\d+)[\s,]+(-?\d+)/i);
    if (m) ops.push({ t: "put", k: Number(m[1]), v: Number(m[2]) });
    else if ((m = t.match(/^g(?:et)?\s*\(?\s*(-?\d+)/i))) ops.push({ t: "get", k: Number(m[1]) });
  }
  return { cap, ops: ops.slice(0, 10) };
}

interface LruFrame extends Frame {
  list: [number, number][];
  op: number;
  out: number[];
  hl?: number;
  evicted?: [number, number];
}

function lruFrames(cap: number, ops: Op[]): LruFrame[] {
  const f: LruFrame[] = [];
  let list: [number, number][] = [];
  const out: number[] = [];
  const s = (op: number, line: number | number[], msg: string, hl?: number, evicted?: [number, number]) => f.push({ list: list.map((x) => [x[0], x[1]] as [number, number]), op, out: [...out], line, msg, hl, evicted });
  s(-1, [2, 3, 4, 5], `Capacity ${cap}. Dummy \`head\`/\`tail\` nodes mean insert/remove never special-case an empty list. Most recent sits right after \`head\`, least recent right before \`tail\`.`);
  ops.forEach((o, idx) => {
    const at = list.findIndex((x) => x[0] === o.k);
    if (o.t === "get") {
      if (at === -1) {
        out.push(-1);
        s(idx, [12, 13], `get(${o.k}): not in the map → **-1**.`);
        return;
      }
      s(idx, [12, 14], `get(${o.k}): the map gives us the node in $O(1)$ — no list scan.`, o.k);
      const [node] = list.splice(at, 1);
      list = [node, ...list];
      s(idx, 15, `Unlink it and push it to the front: key ${o.k} is now the **most recently used**.`, o.k);
      out.push(node[1]);
      s(idx, 16, `Return ${node[1]}.`, o.k);
    } else {
      if (at !== -1) {
        list.splice(at, 1);
        s(idx, [17, 18, 19], `put(${o.k}, ${o.v}): key exists — unlink the old node first.`);
      }
      list = [[o.k, o.v], ...list];
      s(idx, [20, 21], `put(${o.k}, ${o.v}): new node, record it in the map and push it to the front.`, o.k);
      if (list.length > cap) {
        const lru = list.pop()!;
        s(idx, [22, 23, 24, 25], `Over capacity (${cap + 1} > ${cap}): evict \`tail.prev\` = key ${lru[0]}, the **least recently used**, from both list and map. That's why the node stores its key.`, undefined, lru);
      }
    }
  });
  s(ops.length, 25, `All operations done. Every get/put is $O(1)$: the map finds nodes, the doubly linked list reorders them.`);
  return f;
}

export function LruCacheViz() {
  const [input, setInput] = useState("cap=2; put 1 1, put 2 2, get 1, put 3 3, get 2, put 4 4, get 1, get 3, get 4");
  const { cap, ops } = useMemo(() => {
    const p = parseOps(input);
    return p.ops.length ? p : parseOps("cap=2; put 1 1, put 2 2, get 1, put 3 3, get 2, put 4 4, get 1, get 3, get 4");
  }, [input]);
  const frames = useMemo(() => lruFrames(cap, ops), [cap, ops]);
  const ow = Math.min(62, (540 - 4 * (ops.length - 1)) / ops.length);
  const bw = 58;
  const gap = 18;
  return (
    <StepViz
      title="LRU Cache = hash map + doubly linked list"
      frames={frames}
      code={LRU_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "LeetCode example", value: "cap=2; put 1 1, put 2 2, get 1, put 3 3, get 2, put 4 4, get 1, get 3, get 4" },
            { label: "update existing", value: "cap=3; put 1 10, put 2 20, put 3 30, put 1 11, put 4 40, get 2, get 1" },
          ]}
          placeholder="cap=2; put 1 1, get 1"
        />
      }
      draw={(f) => {
        const boxes: { text: string; tone: Tone }[] = [{ text: "head", tone: "dim" }, ...f.list.map(([k, v]) => ({ text: `${k}:${v}`, tone: (k === f.hl ? "cur" : "win") as Tone })), { text: "tail", tone: "dim" }];
        const keys = [...f.list].map((x) => x[0]).sort((a, b) => a - b);
        return (
          <Svg w={560} h={235}>
            <Label x={10} y={12} size={11} bold>
              operations
            </Label>
            {ops.map((o, i) => (
              <Cell key={i} x={10 + i * (ow + 4)} y={18} w={ow} h={26} r={4} fontSize={10} text={o.t === "get" ? `get ${o.k}` : `put ${o.k},${o.v}`} tone={i === f.op ? "cur" : i < f.op ? "dim" : "none"} />
            ))}
            <Label x={10} y={80} size={11} bold>
              list: most recent → least recent
            </Label>
            {boxes.map((b, j) => (
              <g key={j}>
                <Cell x={10 + j * (bw + gap)} y={90} w={bw} h={36} text={b.text} tone={b.tone} fontSize={13} />
                {j < boxes.length - 1 && (
                  <>
                    <line x1={10 + j * (bw + gap) + bw + 1} y1={101} x2={10 + (j + 1) * (bw + gap) - 3} y2={101} stroke="var(--muted)" strokeWidth={1.5} markerEnd="url(#lc-arrow)" />
                    <line x1={10 + (j + 1) * (bw + gap) - 1} y1={116} x2={10 + j * (bw + gap) + bw + 3} y2={116} stroke="var(--muted)" strokeWidth={1.5} markerEnd="url(#lc-arrow)" />
                  </>
                )}
              </g>
            ))}
            <Label x={10} y={160} size={11} bold>
              map: key → node
            </Label>
            {keys.map((k, j) => (
              <Cell key={k} x={10 + j * 64} y={168} w={58} h={28} text={`${k} → •`} tone={k === f.hl ? "cur" : "win"} fontSize={12} r={4} />
            ))}
            {f.evicted && (
              <Label x={300} y={186} size={13} bold color="var(--bad)">
                evicted {f.evicted[0]}:{f.evicted[1]}
              </Label>
            )}
            <Label x={10} y={226} size={12}>
              get results: {f.out.length ? f.out.join(", ") : "—"}
            </Label>
          </Svg>
        );
      }}
      readout={(f) => (
        <>
          <Var name="size" value={`${f.list.length} / ${cap}`} />
          <Var name="order" value={f.list.map((x) => x[0]).join(" → ") || "empty"} />
          <Var name="outputs" value={repr(f.out)} tone="good" />
        </>
      )}
      tasks={[
        "Predict: in the example, which key is evicted by `put 4 4`, and why not key 1?",
        "Why a **doubly** linked list? Which operation would be $O(n)$ with a singly linked one?",
        "In Python, `OrderedDict.move_to_end` + `popitem(last=False)` does the same. Explain an interviewer's follow-up: LFU Cache (460) adds what structure?",
      ]}
    />
  );
}

// ───────────── Heap push / pop (sift up / sift down) ─────────────

const HEAP_CODE = `def push(h, x):
    h.append(x)
    i = len(h) - 1
    while i > 0 and h[(i - 1) // 2] > h[i]:
        p = (i - 1) // 2
        h[i], h[p] = h[p], h[i]     # sift up
        i = p
def pop(h):
    top, h[0] = h[0], h[-1]         # last leaf to the root
    h.pop()
    i = 0
    while True:
        l, r, m = 2 * i + 1, 2 * i + 2, i
        if l < len(h) and h[l] < h[m]: m = l
        if r < len(h) and h[r] < h[m]: m = r
        if m == i: break
        h[i], h[m] = h[m], h[i]     # sift down
        i = m
    return top`;

type HeapOp = { t: "push"; v: number } | { t: "pop" };

interface HeapFrame extends Frame {
  h: number[];
  a?: number;
  b?: number;
  out: number[];
}

function heapFrames(ops: HeapOp[]): HeapFrame[] {
  const h: number[] = [];
  const out: number[] = [];
  const f: HeapFrame[] = [];
  const s = (line: number | number[], msg: string, a?: number, b?: number) => f.push({ h: [...h], out: [...out], line, msg, a, b });
  s([1, 8], "A min-heap is a complete binary tree stored in an array: children of `i` are `2i+1` and `2i+2`, parent is `(i-1)//2`. Every parent ≤ its children.");
  for (const o of ops) {
    if (o.t === "push") {
      if (h.length >= 15) continue;
      h.push(o.v);
      let i = h.length - 1;
      s([1, 2, 3], `push(${o.v}): append as the last leaf (index ${i}).`, i);
      while (i > 0 && h[(i - 1) >> 1] > h[i]) {
        const p = (i - 1) >> 1;
        s(4, `Parent h[${p}] = ${h[p]} > ${h[i]}: heap property broken.`, i, p);
        [h[i], h[p]] = [h[p], h[i]];
        i = p;
        s([5, 6, 7], `Swap up. ${o.v} is now at index ${i}.`, i);
      }
      s(4, i === 0 ? `${o.v} reached the root — it is the new minimum.` : `Parent ${h[(i - 1) >> 1]} ≤ ${h[i]}: stop. At most $\\log_2 n$ swaps.`, i);
    } else {
      if (!h.length) {
        s(8, "pop() on an empty heap — skipped.");
        continue;
      }
      const t = h[0];
      h[0] = h[h.length - 1];
      h.pop();
      out.push(t);
      s([8, 9, 10], `pop(): take the min ${t}; move the last leaf to the root so the tree stays complete.`, h.length ? 0 : undefined);
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < h.length && h[l] < h[m]) m = l;
        if (r < h.length && h[r] < h[m]) m = r;
        if (m === i) {
          s([13, 14, 15, 16], h.length ? `h[${i}] = ${h[i]} ≤ its children: heap property restored.` : "Heap is empty.", h.length ? i : undefined);
          break;
        }
        s([13, 14, 15], `Smaller child of h[${i}] = ${h[i]} is h[${m}] = ${h[m]}.`, i, m);
        [h[i], h[m]] = [h[m], h[i]];
        i = m;
        s([17, 18], `Swap down with the **smaller** child (so the new parent ≤ both children).`, i);
      }
      s(19, `Returned ${t}.`);
    }
  }
  s(19, `Final heap array ${repr(h)}. Popped so far: ${repr(out)} — always in increasing order.`);
  return f;
}

function parseHeapOps(s: string): HeapOp[] {
  const ops: HeapOp[] = [];
  for (const tok of s.split(/[,;]/)) {
    const t = tok.trim();
    if (/^pop/i.test(t)) ops.push({ t: "pop" });
    else {
      const m = t.match(/-?\d+/);
      if (m) ops.push({ t: "push", v: Math.max(-99, Math.min(99, Number(m[0]))) });
    }
  }
  return ops.slice(0, 14);
}

export function HeapOpsViz() {
  const [input, setInput] = useState("push 5, push 3, push 8, push 1, push 4, push 7, pop, push 2, pop");
  const ops = useMemo(() => {
    const o = parseHeapOps(input);
    return o.length ? o : parseHeapOps("push 5, push 3, push 8, push 1, push 4, push 7, pop, push 2, pop");
  }, [input]);
  const frames = useMemo(() => heapFrames(ops), [ops]);
  return (
    <StepViz
      title="Binary heap: sift up on push, sift down on pop"
      frames={frames}
      code={HEAP_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "mixed", value: "push 5, push 3, push 8, push 1, push 4, push 7, pop, push 2, pop" },
            { label: "descending pushes", value: "9, 8, 7, 6, 5, 4, 3" },
            { label: "heap sort", value: "6, 2, 9, 4, 1, pop, pop, pop, pop, pop" },
          ]}
          placeholder="push 4, pop, 7…"
        />
      }
      draw={(f) => {
        const tone = (i: number): Tone => (i === f.a ? "cur" : i === f.b ? "warn" : "none");
        const cw = 32;
        return (
          <Svg w={560} h={285}>
            <TreeView values={f.h} w={560} top={24} levelH={52} r={16} tone={tone} sub={(i) => (f.h.length > 1 ? i : null)} />
            <Label x={10} y={222} size={11} bold>
              array
            </Label>
            <ArrayRow values={f.h} x={10} y={240} cw={cw} ch={30} gap={3} tone={tone} fontSize={13} />
            {f.h.length === 0 && (
              <Label x={280} y={120} anchor="middle" size={13}>
                (empty heap)
              </Label>
            )}
          </Svg>
        );
      }}
      readout={(f) => (
        <>
          <Var name="h" value={repr(f.h)} />
          <Var name="popped" value={repr(f.out)} tone="good" />
        </>
      )}
      tasks={[
        "Predict: on **descending pushes**, how many swaps does each push make? That's the worst case, $O(\\log n)$.",
        "Why does pop swap with the **smaller** child, not the left one?",
        "`heapify` of an array is $O(n)$, not $O(n \\log n)$: most nodes are near the bottom and sift down only a little.",
      ]}
    />
  );
}

// ───────────── Kth largest with a size-k min-heap ─────────────

function hpush(h: number[], x: number) {
  h.push(x);
  let i = h.length - 1;
  while (i > 0 && h[(i - 1) >> 1] > h[i]) {
    const p = (i - 1) >> 1;
    [h[i], h[p]] = [h[p], h[i]];
    i = p;
  }
}
function hpop(h: number[]): number {
  const t = h[0];
  const last = h.pop()!;
  if (h.length) {
    h[0] = last;
    let i = 0;
    for (;;) {
      const l = 2 * i + 1;
      let m = i;
      if (l < h.length && h[l] < h[m]) m = l;
      if (l + 1 < h.length && h[l + 1] < h[m]) m = l + 1;
      if (m === i) break;
      [h[i], h[m]] = [h[m], h[i]];
      i = m;
    }
  }
  return t;
}

const TOPK_CODE = `def findKthLargest(nums, k):
    h = []                  # min-heap of the k largest so far
    for x in nums:
        heappush(h, x)
        if len(h) > k:
            heappop(h)      # drop the smallest of k + 1
    return h[0]             # smallest of the k largest`;

interface TopKFrame extends Frame {
  i: number;
  h: number[];
  dropped: number[];
}

function topkFrames(nums: number[], k: number): TopKFrame[] {
  const h: number[] = [];
  const dropped: number[] = [];
  const f: TopKFrame[] = [];
  const s = (i: number, line: number | number[], msg: string) => f.push({ i, h: [...h], dropped: [...dropped], line, msg });
  s(-1, 2, `Keep only the **${k} largest** values seen so far in a min-heap. Its root is the weakest member — the one to evict.`);
  nums.forEach((x, i) => {
    hpush(h, x);
    s(i, [3, 4], `Push ${x}.`);
    if (h.length > k) {
      const d = hpop(h);
      dropped.push(d);
      s(i, [5, 6], `Heap has ${k + 1} items: pop the smallest, **${d}** — it can't be among the top ${k}.`);
    }
  });
  s(-1, 7, `The root **${h[0]}** is the ${k}${k === 1 ? "st" : k === 2 ? "nd" : k === 3 ? "rd" : "th"} largest. $O(n \\log k)$ time, $O(k)$ space — great when $k \\ll n$ or the data streams in.`);
  return f;
}

export function TopKHeapViz() {
  const [input, setInput] = useState("3, 2, 1, 5, 6, 4; k=2");
  const { nums, k } = useMemo(() => {
    const r = parseWithK(input, [3, 2, 1, 5, 6, 4], 2, 12);
    return { nums: r.nums, k: Math.min(r.k, 7) };
  }, [input]);
  const frames = useMemo(() => topkFrames(nums, k), [nums, k]);
  const cw = Math.min(40, (540 - 4 * nums.length) / nums.length);
  return (
    <StepViz
      title="Kth Largest: a size-k min-heap as a bouncer"
      frames={frames}
      code={TOPK_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "k=2", value: "3, 2, 1, 5, 6, 4; k=2" },
            { label: "k=4", value: "3, 2, 3, 1, 2, 4, 5, 5, 6; k=4" },
          ]}
          placeholder="nums; k=2"
        />
      }
      draw={(f) => (
        <Svg w={560} h={255}>
          <ArrayRow values={nums} x={10} y={26} cw={cw} tone={(j) => (j === f.i ? "cur" : f.i >= 0 && j < f.i ? "dim" : "none")} />
          <g transform="translate(120, 0)">
            <TreeView values={f.h} w={320} top={110} levelH={46} r={16} tone={(j) => (j === 0 ? "good" : "win")} />
          </g>
          <Label x={10} y={100} size={11} bold>
            min-heap (size ≤ {k}), root = kth largest so far
          </Label>
          <BoxList x={10} y={222} items={f.dropped} label="evicted (too small)" cw={34} tone={() => "bad"} />
        </Svg>
      )}
      readout={(f) => (
        <>
          <Var name="heap" value={repr(f.h)} />
          {f.h.length === k && <Var name={`${k}th largest`} value={f.h[0]} tone="good" />}
        </>
      )}
      tasks={[
        "Why a **min**-heap to find the **largest** values?",
        "Compare with sorting ($O(n \\log n)$) and quickselect (average $O(n)$). When does the heap win?",
        "Top K Frequent Elements: push `(count, value)` pairs instead. What's the bucket-sort alternative?",
      ]}
    />
  );
}

// ───────────── Two heaps: running median ─────────────

const MEDIAN_CODE = `lo, hi = [], []   # lo: max-heap (negated), hi: min-heap
def addNum(x):
    heappush(lo, -x)
    heappush(hi, -heappop(lo))    # lo's max crosses over
    if len(hi) > len(lo):
        heappush(lo, -heappop(hi))  # rebalance: lo >= hi
def findMedian():
    if len(lo) > len(hi): return -lo[0]
    return (-lo[0] + hi[0]) / 2`;

interface MedFrame extends Frame {
  idx: number;
  lo: number[];
  hi: number[];
  mv?: number;
  med?: number;
}

function medianFrames(stream: number[]): MedFrame[] {
  const lo: number[] = [];
  const hi: number[] = [];
  const f: MedFrame[] = [];
  const asc = (a: number[]) => [...a].sort((x, y) => x - y);
  const s = (idx: number, line: number | number[], msg: string, mv?: number, med?: number) => f.push({ idx, lo: asc(lo), hi: asc(hi), line, msg, mv, med });
  s(-1, 1, "`lo` holds the smaller half (max on top), `hi` the larger half (min on top). The median lives at the two tops.");
  stream.forEach((x, idx) => {
    lo.push(x);
    s(idx, [2, 3], `addNum(${x}): push into \`lo\` first.`, x);
    const m = Math.max(...lo);
    lo.splice(lo.indexOf(m), 1);
    hi.push(m);
    s(idx, 4, `Move \`lo\`'s max (${m}) to \`hi\`. Now every value in \`lo\` ≤ every value in \`hi\`.`, m);
    if (hi.length > lo.length) {
      const k = Math.min(...hi);
      hi.splice(hi.indexOf(k), 1);
      lo.push(k);
      s(idx, [5, 6], `\`hi\` is bigger → move its min (${k}) back. Sizes: lo ${lo.length}, hi ${hi.length}.`, k);
    }
    const med = lo.length > hi.length ? Math.max(...lo) : (Math.max(...lo) + Math.min(...hi)) / 2;
    s(idx, lo.length > hi.length ? [7, 8] : [7, 9], lo.length > hi.length ? `Odd count: median = top of lo = **${med}**.` : `Even count: median = (${Math.max(...lo)} + ${Math.min(...hi)}) / 2 = **${med}**.`, undefined, med);
  });
  s(-1, 9, "Each addNum is $O(\\log n)$, findMedian $O(1)$.");
  return f;
}

export function TwoHeapsMedianViz() {
  const [input, setInput] = useState("5, 15, 1, 3, 8, 7, 9, 10");
  const stream = useMemo(() => {
    const a = parseNums(input, 10).map((x) => Math.max(-99, Math.min(99, x)));
    return a.length ? a : [5, 15, 1, 3, 8, 7, 9, 10];
  }, [input]);
  const frames = useMemo(() => medianFrames(stream), [stream]);
  const cw = Math.min(40, (540 - 4 * stream.length) / stream.length);
  return (
    <StepViz
      title="Find Median from Data Stream with two heaps"
      frames={frames}
      code={MEDIAN_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "mixed", value: "5, 15, 1, 3, 8, 7, 9, 10" },
            { label: "increasing", value: "1, 2, 3, 4, 5, 6" },
          ]}
          placeholder="stream"
        />
      }
      draw={(f) => {
        const bw = 40;
        return (
          <Svg w={560} h={215}>
            <ArrayRow values={stream} x={10} y={24} cw={cw} tone={(j) => (j === f.idx ? "cur" : f.idx >= 0 && j < f.idx ? "dim" : "none")} />
            <Label x={270} y={104} anchor="end" size={11} bold>
              lo · max-heap (top = max) →
            </Label>
            <Label x={290} y={104} size={11} bold>
              ← hi · min-heap (top = min)
            </Label>
            <line x1={280} y1={108} x2={280} y2={160} stroke="var(--muted)" strokeDasharray="3 3" />
            {f.lo.map((v, j) => (
              <Cell key={`l${j}`} x={272 - (f.lo.length - j) * (bw + 3)} y={115} w={bw} h={34} text={v} tone={j === f.lo.length - 1 ? "cur" : v === f.mv ? "warn" : "win"} />
            ))}
            {f.hi.map((v, j) => (
              <Cell key={`h${j}`} x={288 + j * (bw + 3)} y={115} w={bw} h={34} text={v} tone={j === 0 ? "alt" : v === f.mv ? "warn" : "win"} />
            ))}
            {f.med !== undefined && (
              <Label x={280} y={190} anchor="middle" size={15} bold color="var(--good)">
                median = {f.med}
              </Label>
            )}
          </Svg>
        );
      }}
      readout={(f) => (
        <>
          <Var name="lo (sorted)" value={repr(f.lo)} />
          <Var name="hi (sorted)" value={repr(f.hi)} />
          {f.med !== undefined && <Var name="median" value={f.med} tone="good" />}
        </>
      )}
      tasks={[
        "Predict: why push into `lo` and immediately move its max to `hi`, instead of comparing `x` with the tops?",
        "Invariant check: after every addNum, `len(lo) - len(hi)` is 0 or 1. Watch it hold.",
        "Sliding Window Median (480) also needs deletions. How do **lazy deletion** maps make that work?",
      ]}
    />
  );
}

// ───────────── IPO (greedy with a heap) ─────────────

const IPO_CODE = `def findMaximizedCapital(k, w, profits, capital):
    proj = sorted(zip(capital, profits))
    h, i = [], 0            # max-heap of affordable profits
    for _ in range(k):
        while i < len(proj) and proj[i][0] <= w:
            heappush(h, -proj[i][1])   # unlock
            i += 1
        if not h:
            break
        w -= heappop(h)     # take the most profitable
    return w`;

interface IpoFrame extends Frame {
  i: number;
  w: number;
  heap: number[];
  taken: number[];
  round: number;
}

function parseIpo(s: string) {
  const parts = s.split("|");
  const head = parts[0] ?? "";
  const km = head.match(/k\s*=\s*(\d+)/i);
  const wm = head.match(/w\s*=\s*(\d+)/i);
  const profits = parseNums(parts[1] ?? "", 8);
  const capital = parseNums(parts[2] ?? "", 8);
  const n = Math.min(profits.length, capital.length);
  if (!km || !wm || n === 0) return null;
  return { k: Math.min(8, Number(km[1])), w: Number(wm[1]), profits: profits.slice(0, n), capital: capital.slice(0, n) };
}

function ipoFrames(k: number, w0: number, profits: number[], capital: number[]) {
  const proj = capital.map((c, j) => [c, profits[j]] as [number, number]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const f: IpoFrame[] = [];
  const heap: number[] = [];
  const taken: number[] = [];
  let w = w0;
  let i = 0;
  const s = (round: number, line: number | number[], msg: string) => f.push({ i, w, heap: [...heap], taken: [...taken], round, line, msg });
  s(0, 2, "Sort projects by required capital. A pointer `i` will unlock them in that order as capital grows.");
  for (let r = 1; r <= k; r++) {
    while (i < proj.length && proj[i][0] <= w) {
      heap.push(i);
      i++;
      s(r, [5, 6, 7], `Capital ${w} ≥ ${proj[i - 1][0]}: unlock project (cap ${proj[i - 1][0]}, profit ${proj[i - 1][1]}) into the heap.`);
    }
    if (!heap.length) {
      s(r, [8, 9], "Nothing affordable: stop early.");
      break;
    }
    let best = 0;
    for (let q = 1; q < heap.length; q++) if (proj[heap[q]][1] > proj[heap[best]][1]) best = q;
    const j = heap.splice(best, 1)[0];
    taken.push(j);
    w += proj[j][1];
    s(r, 10, `Round ${r}: take the **largest profit** available, ${proj[j][1]} → capital ${w}. Unlocked-but-skipped projects stay in the heap for later rounds.`);
  }
  s(k, 11, `Final capital **${w}**. Greedy is safe: taking the biggest profit now never shrinks what you can afford later. $O(n \\log n)$.`);
  return { f, proj };
}

export function IpoViz() {
  const [input, setInput] = useState("k=3 w=1 | 5, 1, 4, 2 | 3, 0, 1, 6");
  const p = useMemo(() => parseIpo(input) ?? parseIpo("k=3 w=1 | 5, 1, 4, 2 | 3, 0, 1, 6")!, [input]);
  const { f: frames, proj } = useMemo(() => ipoFrames(p.k, p.w, p.profits, p.capital), [p]);
  const cw = 46;
  return (
    <StepViz
      title="IPO: unlock by capital, pick by profit"
      frames={frames}
      code={IPO_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "growing", value: "k=3 w=1 | 5, 1, 4, 2 | 3, 0, 1, 6" },
            { label: "LeetCode ex 1", value: "k=2 w=0 | 1, 2, 3 | 0, 1, 1" },
            { label: "stuck", value: "k=3 w=0 | 4, 5 | 1, 2" },
          ]}
          placeholder="k=2 w=0 | profits | capital"
        />
      }
      draw={(f) => {
        const tone = (j: number): Tone => (f.taken.includes(j) ? "done" : f.heap.includes(j) ? "win" : j >= f.i ? "dim" : "none");
        return (
          <Svg w={560} h={240}>
            <Label x={6} y={58} bold>
              capital
            </Label>
            <ArrayRow values={proj.map((x) => x[0])} x={70} y={36} cw={cw} tone={tone} pointers={f.i < proj.length ? [{ i: f.i, label: "i" }] : []} />
            <Label x={6} y={138} bold>
              profit
            </Label>
            <ArrayRow values={proj.map((x) => x[1])} x={70} y={116} cw={cw} tone={tone} showIndex={false} />
            <BoxList x={70} y={194} items={[...f.heap].map((j) => proj[j][1]).sort((a, b) => b - a)} label="max-heap of unlocked profits" cw={36} />
            <Label x={420} y={210} size={14} bold color="var(--good)">
              w = {f.w}
            </Label>
          </Svg>
        );
      }}
      readout={(f) => (
        <>
          <Var name="round" value={`${f.round} / ${p.k}`} />
          <Var name="capital w" value={f.w} tone="good" />
        </>
      )}
      tasks={[
        "Predict on **growing**: which project is taken first, and which becomes affordable only afterwards?",
        "Why sort by capital **and** use a heap on profit? What would each alone get wrong?",
        "Same shape: Course Schedule III (630) — sort by deadline, max-heap of durations, drop the longest when over time.",
      ]}
    />
  );
}

// ───────────── Merge Intervals ─────────────

const MERGE_CODE = `def merge(iv):
    iv.sort(key=lambda x: x[0])
    out = []
    for s, e in iv:
        if out and s <= out[-1][1]:     # overlaps the last block
            out[-1][1] = max(out[-1][1], e)
        else:
            out.append([s, e])
    return out`;

interface MergeFrame extends Frame {
  k: number;
  out: [number, number][];
}

function mergeFrames(iv: [number, number][]): { frames: MergeFrame[]; sorted: [number, number][] } {
  const sorted = [...iv].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const out: [number, number][] = [];
  const f: MergeFrame[] = [];
  const s = (k: number, line: number | number[], msg: string) => f.push({ k, out: out.map((x) => [x[0], x[1]] as [number, number]), line, msg });
  s(-1, 2, `Sort by start: ${repr(sorted)}. Now any interval that overlaps the current block must come **next** — overlaps can't hide further away.`);
  sorted.forEach(([a, b], k) => {
    const last = out[out.length - 1];
    if (last && a <= last[1]) {
      const old = last[1];
      last[1] = Math.max(last[1], b);
      s(k, [5, 6], `[${a}, ${b}] starts at ${a} ≤ ${old} (end of the last block) → overlap. Extend the end to max(${old}, ${b}) = ${last[1]}.`);
    } else {
      out.push([a, b]);
      s(k, [7, 8], last ? `[${a}, ${b}] starts after ${last[1]} → gap. Start a new block.` : `First interval starts the first block.`);
    }
  });
  s(-1, 9, `${out.length} merged block${out.length === 1 ? "" : "s"}. $O(n \\log n)$ for the sort, $O(n)$ for the scan.`);
  return { frames: f, sorted };
}

export function MergeIntervalsViz() {
  const [input, setInput] = useState("1-3, 2-6, 8-10, 15-18");
  const iv = useMemo(() => {
    const a = parseIntervals(input);
    return a.length ? a : parseIntervals("1-3, 2-6, 8-10, 15-18");
  }, [input]);
  const { frames, sorted } = useMemo(() => mergeFrames(iv), [iv]);
  const M = Math.max(...sorted.map((x) => x[1]), 1);
  const x0 = 70;
  const w = 470;
  const outY = 20 + sorted.length * 24 + 26;
  return (
    <StepViz
      title="Merge Intervals on a timeline"
      frames={frames}
      code={MERGE_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "classic", value: "1-3, 2-6, 8-10, 15-18" },
            { label: "nested", value: "1-10, 2-3, 4-5, 6-12, 14-16" },
            { label: "touching", value: "1-4, 4-5, 7-8, 8-9" },
          ]}
          placeholder="1-3, 2-6, …"
        />
      }
      draw={(f) => (
        <Svg w={560} h={outY + 50}>
          {sorted.map(([a, b], k) => (
            <g key={k}>
              <Label x={6} y={20 + k * 24 + 13} size={11}>
                [{a},{b}]
              </Label>
              <IvBar x0={x0} w={w} M={M} y={20 + k * 24} s={a} e={b} tone={k === f.k ? "cur" : f.k === -1 || k < f.k ? "win" : "none"} />
            </g>
          ))}
          <Label x={6} y={outY + 13} size={11} bold color="var(--good)">
            out
          </Label>
          {f.out.map(([a, b], k) => (
            <IvBar key={k} x0={x0} w={w} M={M} y={outY} s={a} e={b} tone="done" label={`${a}–${b}`} />
          ))}
          <TimeAxis x0={x0} w={w} M={M} y={outY + 28} />
        </Svg>
      )}
      readout={(f) => <Var name="out" value={repr(f.out)} tone="good" />}
      tasks={[
        "Predict on **touching**: do `[1,4]` and `[4,5]` merge? Which character in line 5 decides it?",
        "On **nested**, why is `max(...)` in line 6 needed rather than just `e`?",
        "Insert Interval (57): the list is already sorted. Do it in one $O(n)$ pass: copy before, merge overlapping, copy after.",
      ]}
    />
  );
}

// ───────────── Meeting Rooms II via sweep line ─────────────

const SWEEP_CODE = `def minMeetingRooms(iv):
    ev = []
    for s, e in iv:
        ev += [(s, 1), (e, -1)]
    ev.sort()       # at equal times, -1 (end) sorts before +1
    cur = best = 0
    for t, d in ev:
        cur += d
        best = max(best, cur)
    return best`;

interface SweepFrame extends Frame {
  e: number;
  t?: number;
  cur: number;
  best: number;
  active: number[];
  hist: [number, number][];
}

function sweepFrames(iv: [number, number][]) {
  const ev: [number, number, number][] = [];
  iv.forEach(([s, e], id) => ev.push([s, 1, id], [e, -1, id]));
  ev.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const f: SweepFrame[] = [];
  const active: number[] = [];
  const hist: [number, number][] = [[0, 0]];
  let cur = 0;
  let best = 0;
  f.push({ e: -1, cur, best, active: [], hist: [...hist], line: [2, 3, 4, 5], msg: `Turn each meeting into two events: +1 at its start, −1 at its end. Sorted: ${ev.map(([t, d]) => `(${t},${d > 0 ? "+1" : "−1"})`).join(" ")}.` });
  f.push({ e: -1, cur, best, active: [], hist: [...hist], line: 6, msg: "Sweep left to right keeping `cur` = rooms in use right now." });
  ev.forEach(([t, d, id], k) => {
    cur += d;
    if (d > 0) active.push(id);
    else active.splice(active.indexOf(id), 1);
    hist.push([t, cur]);
    const nb = Math.max(best, cur);
    f.push({
      e: k,
      t,
      cur,
      best: nb,
      active: [...active],
      hist: [...hist],
      line: [7, 8, 9],
      msg: d > 0 ? `t=${t}: meeting [${iv[id][0]},${iv[id][1]}] starts → cur = ${cur}${nb > best ? ` (new peak: **${nb} rooms**)` : ""}.` : `t=${t}: meeting [${iv[id][0]},${iv[id][1]}] ends → a room frees up, cur = ${cur}.`,
    });
    best = nb;
  });
  f.push({ e: ev.length, cur, best, active: [], hist: [...hist], line: 10, msg: `Peak overlap = **${best}** rooms. $O(n \\log n)$. The same sweep solves Car Pooling (weights instead of ±1) and My Calendar.` });
  return f;
}

export function SweepLineRoomsViz() {
  const [input, setInput] = useState("0-30, 5-10, 15-20, 12-25, 25-28");
  const iv = useMemo(() => {
    const a = parseIntervals(input);
    return a.length ? a : parseIntervals("0-30, 5-10, 15-20, 12-25, 25-28");
  }, [input]);
  const frames = useMemo(() => sweepFrames(iv), [iv]);
  const M = Math.max(...iv.map((x) => x[1]), 1);
  const x0 = 70;
  const w = 470;
  const X = (t: number) => x0 + (t / M) * w;
  const rowsH = 20 + iv.length * 24;
  const chartTop = rowsH + 30;
  const maxC = Math.max(1, frames[frames.length - 1].best);
  const unit = Math.min(16, 70 / maxC);
  const base = chartTop + 80;
  return (
    <StepViz
      title="Meeting Rooms II: sweep the events"
      frames={frames}
      code={SWEEP_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "busy", value: "0-30, 5-10, 15-20, 12-25, 25-28" },
            { label: "back-to-back", value: "1-5, 5-9, 9-12" },
            { label: "pile-up", value: "1-10, 2-9, 3-8, 4-7, 11-12" },
          ]}
          placeholder="0-30, 5-10, …"
        />
      }
      draw={(f) => {
        let d = `M ${X(0)} ${base}`;
        for (let k = 1; k < f.hist.length; k++) d += ` H ${X(f.hist[k][0])} V ${base - f.hist[k][1] * unit}`;
        return (
          <Svg w={560} h={base + 40}>
            {iv.map(([a, b], k) => (
              <g key={k}>
                <Label x={6} y={20 + k * 24 + 13} size={11}>
                  [{a},{b}]
                </Label>
                <IvBar x0={x0} w={w} M={M} y={20 + k * 24} s={a} e={b} tone={f.active.includes(k) ? "cur" : f.t !== undefined && b <= f.t ? "dim" : "none"} />
              </g>
            ))}
            {f.t !== undefined && <line x1={X(f.t)} y1={10} x2={X(f.t)} y2={base} stroke="var(--bad)" strokeWidth={2} strokeDasharray="4 3" />}
            <Label x={6} y={chartTop + 10} size={11} bold>
              rooms in use
            </Label>
            <line x1={x0} y1={base} x2={x0 + w} y2={base} stroke="var(--muted)" />
            <path d={d} fill="none" stroke="var(--accent)" strokeWidth={2.5} />
            <line x1={x0} y1={base - f.best * unit} x2={x0 + w} y2={base - f.best * unit} stroke="var(--good)" strokeDasharray="5 4" />
            <Label x={x0 + w} y={base - f.best * unit - 4} anchor="end" size={11} color="var(--good)" bold>
              peak {f.best}
            </Label>
            <TimeAxis x0={x0} w={w} M={M} y={base + 6} />
          </Svg>
        );
      }}
      readout={(f) => (
        <>
          {f.t !== undefined && <Var name="t" value={f.t} />}
          <Var name="cur" value={f.cur} />
          <Var name="best" value={f.best} tone="good" />
        </>
      )}
      tasks={[
        "Predict on **back-to-back**: 1 room or 2? Which sort tie-break makes it right?",
        "Heap version: sort by start, keep a min-heap of end times, pop when the earliest end ≤ the new start. Its final size is the answer. Why?",
        "Car Pooling (1094): replace ±1 with ±passengers and check `cur ≤ capacity` at every event.",
      ]}
    />
  );
}

// ───────────── Non-overlapping Intervals (greedy by earliest end) ─────────────

const GREEDY_END_CODE = `def eraseOverlapIntervals(iv):
    iv.sort(key=lambda x: x[1])     # by END
    end, keep = float("-inf"), 0
    for s, e in iv:
        if s >= end:                # compatible with the last kept
            keep += 1
            end = e
    return len(iv) - keep`;

interface EndFrame extends Frame {
  k: number;
  end: number;
  kept: number[];
  removed: number[];
}

function greedyEndFrames(iv: [number, number][]) {
  const sorted = [...iv].sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  const f: EndFrame[] = [];
  const kept: number[] = [];
  const removed: number[] = [];
  let end = -Infinity;
  const s = (k: number, line: number | number[], msg: string) => f.push({ k, end, kept: [...kept], removed: [...removed], line, msg });
  s(-1, [2, 3], "Sort by **end time**. The interval that finishes first leaves the most room for everything after it, so keeping it is never worse (exchange argument).");
  sorted.forEach(([a, b], k) => {
    if (a >= end) {
      kept.push(k);
      end = b;
      s(k, [5, 6, 7], `[${a}, ${b}] starts at ${a} ≥ last end → keep it; \`end\` = ${b}.`);
    } else {
      removed.push(k);
      s(k, 5, `[${a}, ${b}] starts at ${a} < ${end} → overlaps a kept interval that ends **no later**. Remove this one.`);
    }
  });
  s(-1, 8, `Kept ${kept.length}, removed **${removed.length}**. This is the classic activity-selection greedy. $O(n \\log n)$.`);
  return { frames: f, sorted };
}

export function NonOverlapGreedyViz() {
  const [input, setInput] = useState("1-2, 2-3, 3-4, 1-3");
  const iv = useMemo(() => {
    const a = parseIntervals(input);
    return a.length ? a : parseIntervals("1-2, 2-3, 3-4, 1-3");
  }, [input]);
  const { frames, sorted } = useMemo(() => greedyEndFrames(iv), [iv]);
  const M = Math.max(...sorted.map((x) => x[1]), 1);
  const x0 = 70;
  const w = 470;
  const h = 20 + sorted.length * 24 + 40;
  return (
    <StepViz
      title="Non-overlapping Intervals: keep the earliest finisher"
      frames={frames}
      code={GREEDY_END_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "LeetCode ex", value: "1-2, 2-3, 3-4, 1-3" },
            { label: "long one", value: "1-12, 2-3, 4-5, 6-7, 8-9, 10-11" },
            { label: "chain", value: "1-4, 3-6, 5-8, 7-10, 9-12" },
          ]}
          placeholder="1-2, 2-3, …"
        />
      }
      draw={(f) => (
        <Svg w={560} h={h}>
          {sorted.map(([a, b], k) => (
            <g key={k}>
              <Label x={6} y={20 + k * 24 + 13} size={11}>
                [{a},{b}]
              </Label>
              <IvBar x0={x0} w={w} M={M} y={20 + k * 24} s={a} e={b} tone={k === f.k ? (f.kept.includes(k) ? "done" : "bad") : f.kept.includes(k) ? "good" : f.removed.includes(k) ? "bad" : "none"} />
            </g>
          ))}
          {Number.isFinite(f.end) && (
            <>
              <line x1={x0 + (f.end / M) * w} y1={10} x2={x0 + (f.end / M) * w} y2={h - 30} stroke="var(--good)" strokeWidth={2} strokeDasharray="5 4" />
              <Label x={x0 + (f.end / M) * w + 4} y={14} size={11} bold color="var(--good)">
                end = {f.end}
              </Label>
            </>
          )}
          <TimeAxis x0={x0} w={w} M={M} y={h - 26} />
        </Svg>
      )}
      readout={(f) => (
        <>
          <Var name="end" value={Number.isFinite(f.end) ? f.end : "-inf"} />
          <Var name="kept" value={f.kept.length} tone="good" />
          <Var name="removed" value={f.removed.length} tone="bad" />
        </>
      )}
      tasks={[
        "Predict on **long one**: sorting by **start** would keep `[1,12]` first. How many would it remove vs. sorting by end?",
        "Minimum Arrows (452): same scan, but shoot at `end` and count a new arrow when `s > end` (strict — touching balloons share an arrow).",
        "Why is `s >= end` (not `>`) right here? Re-run **LeetCode ex** in your head with `>`.",
      ]}
    />
  );
}

export const VIZ: Record<string, ComponentType> = {
  "decode-string": DecodeStringViz,
  "mono-stack-temps": MonoStackTempsViz,
  "largest-rectangle": LargestRectangleViz,
  "sliding-max-deque": SlidingMaxDequeViz,
  "reverse-list": ReverseListViz,
  "floyd-cycle": FloydCycleViz,
  "lru-cache": LruCacheViz,
  "heap-ops": HeapOpsViz,
  "topk-heap": TopKHeapViz,
  "two-heaps-median": TwoHeapsMedianViz,
  "ipo-heap": IpoViz,
  "merge-intervals": MergeIntervalsViz,
  "sweep-line-rooms": SweepLineRoomsViz,
  "non-overlap-greedy": NonOverlapGreedyViz,
};
