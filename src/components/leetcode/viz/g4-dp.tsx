"use client";

// Part 4 visuals: dynamic programming (1-D, 2-D, advanced).

import { useMemo, useState, type ComponentType } from "react";
import { ArrayRow, BoxList, GraphView, GridView, InputPicker, Label, StepViz, Svg, TreeView, Var, parseNums, repr, type Frame, type GEdge, type Tone } from "./kit";

// ───────────── local helpers ─────────────

function Modes<T extends string | number>({ value, options, onChange }: { value: T; options: { v: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="row" style={{ gap: 6, marginBottom: 6 }}>
      {options.map((o) => (
        <button key={String(o.v)} className={`chip ${o.v === value ? "on" : ""}`} onClick={() => onChange(o.v)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Curved arrow from (x1,y1) to (x2,y2), bowing upward by `lift`. */
function Arc({ x1, y1, x2, y2, lift = 26, color = "var(--accent)", marker = "url(#lc-arrow-acc)" }: { x1: number; y1: number; x2: number; y2: number; lift?: number; color?: string; marker?: string }) {
  const mx = (x1 + x2) / 2;
  const my = Math.min(y1, y2) - lift;
  return <path d={`M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`} fill="none" stroke={color} strokeWidth={2} markerEnd={marker} />;
}

const inf = (v: number) => (v === Infinity ? "∞" : v);
const copy2 = <T,>(g: T[][]) => g.map((r) => [...r]);
const key = (r: number, c: number) => `${r},${c}`;

// ═════════════════════════ dp-1d ═════════════════════════

// ───────────── Recursion tree: overlapping subproblems vs memo ─────────────

const FIB_CODE = `from functools import cache
@cache                      # delete this line → exponential
def f(n):                   # ways to climb n stairs
    if n <= 1:
        return 1
    return f(n - 1) + f(n - 2)`;

interface RNode {
  n: number;
  val?: number;
  state: "open" | "done" | "hit";
  dup?: boolean;
}
interface RecFrame extends Frame {
  nodes: Record<number, RNode>;
  cur: number;
  calls: number;
}

function recFrames(N: number, memoOn: boolean): RecFrame[] {
  const f: RecFrame[] = [];
  const nodes: Record<number, RNode> = {};
  const memo: Record<number, number> = {};
  const seen = new Set<number>();
  let calls = 0;
  const snap = (cur: number, line: number | number[], msg: string) =>
    f.push({ nodes: Object.fromEntries(Object.entries(nodes).map(([k, v]) => [k, { ...v }])), cur, calls, line, msg });
  function rec(n: number, idx: number): number {
    calls++;
    if (memoOn && n in memo) {
      nodes[idx] = { n, val: memo[n], state: "hit" };
      snap(idx, 2, `f(${n}) is already in the cache → return **${memo[n]}** at once. No subtree grows here.`);
      return memo[n];
    }
    const dup = seen.has(n);
    seen.add(n);
    nodes[idx] = { n, state: "open", dup };
    snap(idx, 3, dup ? `Call f(${n}) — **again**! This whole subtree was already computed once.` : `Call f(${n}).`);
    let v: number;
    if (n <= 1) {
      v = 1;
      nodes[idx] = { n, val: 1, state: "done", dup };
      snap(idx, [4, 5], `Base case: f(${n}) = 1.`);
    } else {
      const a = rec(n - 1, 2 * idx + 1);
      const b = rec(n - 2, 2 * idx + 2);
      v = a + b;
      nodes[idx] = { n, val: v, state: "done", dup };
      snap(idx, 6, `f(${n}) = f(${n - 1}) + f(${n - 2}) = ${a} + ${b} = **${v}**${memoOn ? ", stored in the cache" : ""}.`);
    }
    if (memoOn) memo[n] = v;
    return v;
  }
  rec(N, 0);
  snap(
    -1,
    6,
    memoOn
      ? `Done with **${calls} calls**: each f(k) is computed once, the rest are cache hits. That's $O(n)$ — the memo turned a tree into a line.`
      : `Done with **${calls} calls**. Orange nodes recompute work already done; the call count grows like $1.6^n$.`,
  );
  return f;
}

export function RecursionTreeViz() {
  const [N, setN] = useState(5);
  const [memoOn, setMemo] = useState(false);
  const frames = useMemo(() => recFrames(N, memoOn), [N, memoOn]);
  const levelH = 56;
  const H = 30 + (N - 1) * levelH + 34;
  return (
    <StepViz
      title="Recursion tree: overlapping subproblems → memo"
      frames={frames}
      code={FIB_CODE}
      inputs={
        <>
          <Modes value={N} onChange={setN} options={[3, 4, 5].map((v) => ({ v, label: `n = ${v}` }))} />
          <Modes
            value={memoOn ? "on" : "off"}
            onChange={(v) => setMemo(v === "on")}
            options={[
              { v: "off", label: "plain recursion" },
              { v: "on", label: "with @cache" },
            ]}
          />
        </>
      }
      draw={(f) => {
        const len = Math.max(...Object.keys(f.nodes).map(Number), 0) + 1;
        const values = Array.from({ length: len }, (_, i) => (f.nodes[i] ? `f${f.nodes[i].n}` : null));
        const tone = (i: number): Tone => {
          const nd = f.nodes[i];
          if (!nd) return "none";
          if (i === f.cur) return "cur";
          if (nd.state === "hit") return "good";
          if (nd.state === "open") return "win";
          return nd.dup ? "warn" : "none";
        };
        return (
          <Svg w={560} h={H}>
            <TreeView values={values} w={560} levelH={levelH} r={15} tone={tone} sub={(i) => (f.nodes[i]?.val !== undefined ? `=${f.nodes[i].val}` : null)} />
          </Svg>
        );
      }}
      readout={(f) => (
        <>
          <Var name="calls so far" value={f.calls} />
          <Var name="legend" value="blue = on the call stack, orange = repeated work, green = cache hit" />
        </>
      )}
      tasks={[
        "Predict: how many calls does plain recursion make for n = 5? Then switch on `@cache` and compare.",
        "Find the two orange `f3` subtrees in plain mode — that duplicated work is what **overlapping subproblems** means.",
        "The cache fills bottom-up (f1, f0, f2, f3…). That fill order is exactly the loop order of the bottom-up table.",
      ]}
    />
  );
}

// ───────────── House Robber: 1-D table with dependency arrows ─────────────

const ROB_CODE = `def rob(nums):
    n = len(nums)
    dp = [0] * n            # dp[i] = most loot from houses 0..i
    dp[0] = nums[0]
    if n > 1: dp[1] = max(nums[0], nums[1])
    for i in range(2, n):
        skip = dp[i - 1]              # don't rob house i
        take = dp[i - 2] + nums[i]    # rob i, so i-1 is off-limits
        dp[i] = max(skip, take)
    return dp[-1]`;

interface RobFrame extends Frame {
  dp: (number | null)[];
  i: number;
  deps: number[];
  took?: boolean;
  robbed: number[];
}

function robFrames(nums: number[]): RobFrame[] {
  const n = nums.length;
  const dp: (number | null)[] = Array(n).fill(null);
  const f: RobFrame[] = [];
  f.push({ dp: [...dp], i: -1, deps: [], robbed: [], line: [2, 3], msg: "**State:** `dp[i]` = the most money we can take from houses `0..i` without robbing two neighbours." });
  dp[0] = nums[0];
  f.push({ dp: [...dp], i: 0, deps: [], robbed: [], took: true, line: 4, msg: `Base case: with one house, rob it: dp[0] = ${nums[0]}.` });
  if (n > 1) {
    dp[1] = Math.max(nums[0], nums[1]);
    f.push({ dp: [...dp], i: 1, deps: [0], robbed: [], took: nums[1] > nums[0], line: 5, msg: `Base case: two houses → the richer one: dp[1] = max(${nums[0]}, ${nums[1]}) = ${dp[1]}.` });
  }
  for (let i = 2; i < n; i++) {
    const skip = dp[i - 1]!;
    const take = dp[i - 2]! + nums[i];
    dp[i] = Math.max(skip, take);
    f.push({
      dp: [...dp],
      i,
      deps: [i - 1, i - 2],
      robbed: [],
      took: take > skip,
      line: [7, 8, 9],
      msg: `**Transition:** skip house ${i} → dp[${i - 1}] = ${skip}; take it → dp[${i - 2}] + ${nums[i]} = ${take}. dp[${i}] = **${dp[i]}** (${take > skip ? "take" : "skip"}).`,
    });
  }
  const robbed: number[] = [];
  for (let i = n - 1; i >= 0; ) {
    if (i === 0 || dp[i] !== dp[i - 1]) {
      if (nums[i] > 0) robbed.push(i);
      i -= 2;
    } else i -= 1;
  }
  f.push({ dp: [...dp], i: -1, deps: [], robbed, line: 10, msg: `Answer dp[${n - 1}] = **${dp[n - 1]}**. Walking back (where did dp change?) recovers the houses: ${repr(robbed.reverse())}.` });
  return f;
}

export function HouseRobberViz() {
  const [input, setInput] = useState("2, 7, 9, 3, 1, 5, 8");
  const nums = useMemo(() => {
    const a = parseNums(input, 10).map((x) => Math.max(0, Math.min(x, 99)));
    return a.length ? a : [2, 7, 9, 3, 1];
  }, [input]);
  const frames = useMemo(() => robFrames(nums), [nums]);
  const n = nums.length;
  const cw = Math.min(46, (480 - 4 * n) / n);
  const x0 = 60;
  const cx = (i: number) => x0 + i * (cw + 4) + cw / 2;
  return (
    <StepViz
      title="House Robber: fill the table left to right"
      frames={frames}
      code={ROB_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "classic", value: "2, 7, 9, 3, 1, 5, 8" },
            { label: "greedy fails", value: "2, 1, 1, 2" },
            { label: "one big", value: "1, 1, 9, 1, 1" },
          ]}
          placeholder="house values"
        />
      }
      draw={(f) => {
        const robbed = new Set(f.robbed);
        return (
          <Svg w={560} h={200}>
            <Label x={8} y={56} bold>
              nums
            </Label>
            <Label x={8} y={156} bold>
              dp
            </Label>
            <ArrayRow values={nums} x={x0} y={30} cw={cw} tone={(i) => (robbed.has(i) ? "good" : i === f.i && f.took ? "alt" : "none")} />
            <ArrayRow
              values={f.dp}
              x={x0}
              y={130}
              cw={cw}
              showIndex={false}
              tone={(i) => (i === f.i ? "cur" : f.deps.includes(i) ? "win" : robbed.has(i) ? "good" : f.dp[i] === null ? "dim" : "none")}
            />
            {f.deps.map((d) => (
              <Arc key={d} x1={cx(d)} y1={130} x2={cx(f.i) - 4} y2={128} lift={d === f.i - 1 ? 18 : 34} color={d === f.i - 2 && f.took ? "var(--t-cx)" : "var(--accent)"} />
            ))}
            {f.i >= 0 && f.took && <line x1={cx(f.i)} y1={72} x2={cx(f.i)} y2={124} stroke="var(--t-cx)" strokeWidth={2} markerEnd="url(#lc-arrow)" />}
          </Svg>
        );
      }}
      readout={(f) => (
        <>
          <Var name="dp" value={repr(f.dp.map((v) => (v === null ? "·" : v)))} />
          {f.robbed.length > 0 && <Var name="houses robbed" value={repr(f.robbed)} tone="good" />}
        </>
      )}
      tasks={[
        "On **greedy fails**, “take every other house” gives 3. Predict the DP answer, then play it.",
        "Each dp[i] reads only dp[i-1] and dp[i-2]. Rewrite the loop with two variables `prev2, prev1` — $O(1)$ space.",
        "House Robber II (circle): run this twice, on `nums[1:]` and `nums[:-1]`, and take the max. Why does that cover every case?",
      ]}
    />
  );
}

// ───────────── Coin Change (unbounded, min coins) ─────────────

const COIN_CODE = `def coinChange(coins, amount):
    INF = float('inf')
    dp = [0] + [INF] * amount   # dp[a] = fewest coins summing to a
    for a in range(1, amount + 1):
        for c in coins:
            if c <= a and dp[a - c] + 1 < dp[a]:
                dp[a] = dp[a - c] + 1   # last coin is c
    return dp[amount] if dp[amount] < INF else -1`;

interface CoinFrame extends Frame {
  dp: number[];
  a: number;
  c?: number;
  chain: number[];
}

function coinFrames(coins: number[], amount: number): CoinFrame[] {
  const dp = [0, ...Array(amount).fill(Infinity)];
  const last = Array(amount + 1).fill(0);
  const f: CoinFrame[] = [];
  f.push({ dp: [...dp], a: -1, chain: [], line: [2, 3], msg: "`dp[a]` = fewest coins that sum to `a`. dp[0] = 0 (no coins); everything else starts at ∞ (unreachable)." });
  for (let a = 1; a <= amount; a++) {
    for (const c of coins) {
      if (c > a) {
        f.push({ dp: [...dp], a, c, chain: [], line: [5, 6], msg: `a = ${a}, coin ${c}: too big, skip.` });
        continue;
      }
      const cand = dp[a - c] + 1;
      if (cand < dp[a]) {
        const old = dp[a];
        dp[a] = cand;
        last[a] = c;
        f.push({ dp: [...dp], a, c, chain: [], line: [6, 7], msg: `a = ${a}, last coin ${c}: dp[${a - c}] + 1 = ${inf(cand)} < ${inf(old)} → dp[${a}] = **${cand}**.` });
      } else
        f.push({
          dp: [...dp],
          a,
          c,
          chain: [],
          line: 6,
          msg: dp[a - c] === Infinity ? `a = ${a}, coin ${c}: dp[${a - c}] is ∞ (unreachable), no help.` : `a = ${a}, coin ${c}: dp[${a - c}] + 1 = ${cand} is not better than ${inf(dp[a])}.`,
        });
    }
  }
  const chain: number[] = [];
  if (dp[amount] < Infinity) for (let a = amount; a > 0; a -= last[a]) chain.push(a);
  chain.push(0);
  f.push({
    dp: [...dp],
    a: -1,
    chain: dp[amount] < Infinity ? chain : [],
    line: 8,
    msg:
      dp[amount] < Infinity
        ? `dp[${amount}] = **${dp[amount]}**. Following “last coin” links: ${chain.join(" → ")} uses coins ${repr(chain.slice(0, -1).map((a) => last[a]))}.`
        : `dp[${amount}] is still ∞ → return **-1**: no combination works.`,
  });
  return f;
}

export function CoinChangeViz() {
  const [input, setInput] = useState("1, 3, 4 | 6");
  const { coins, amount } = useMemo(() => {
    const [l, r] = input.split("|");
    const cs = [...new Set(parseNums(l ?? "", 4).filter((c) => c > 0 && c <= 14))];
    const am = Math.max(1, Math.min(14, parseNums(r ?? "", 1)[0] ?? 6));
    return { coins: cs.length ? cs : [1, 3, 4], amount: am };
  }, [input]);
  const frames = useMemo(() => coinFrames(coins, amount), [coins, amount]);
  const cw = Math.min(40, (540 - 4 * (amount + 1)) / (amount + 1));
  return (
    <StepViz
      title="Coin Change: every amount tries every last coin"
      frames={frames}
      code={COIN_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "greedy fails", value: "1, 3, 4 | 6" },
            { label: "classic", value: "1, 2, 5 | 11" },
            { label: "impossible", value: "4, 6 | 9" },
          ]}
          placeholder="coins | amount"
        />
      }
      draw={(f) => {
        const chain = new Set(f.chain);
        return (
          <Svg w={560} h={170}>
            <BoxList x={10} y={22} items={coins} label="coins" tone={(i) => (coins[i] === f.c ? "alt" : "win")} />
            <ArrayRow
              values={f.dp.map(inf)}
              x={10}
              y={95}
              cw={cw}
              fontSize={13}
              tone={(i) => (i === f.a ? "cur" : f.c !== undefined && i === f.a - f.c ? "win" : chain.has(i) ? "good" : f.dp[i] === Infinity ? "dim" : "none")}
              pointers={f.a >= 0 ? [{ i: f.a, label: "a" }, ...(f.c !== undefined && f.a - f.c >= 0 ? [{ i: f.a - f.c, label: "a−c", tone: "alt" as const }] : [])] : []}
            />
          </Svg>
        );
      }}
      readout={(f) => (
        <>
          {f.a >= 0 && <Var name="a, c" value={`${f.a}, ${f.c ?? "-"}`} />}
          <Var name="dp" value={repr(f.dp.map(inf))} />
        </>
      )}
      tasks={[
        "On **greedy fails**, greedy takes 4+1+1 = 3 coins. Predict dp[6] before playing.",
        "**Coin Change II** (count ways) needs `for c in coins:` **outside** `for a in …:`. Why would this loop order count 1+2 and 2+1 twice?",
        "This is a shortest path: amounts are nodes, coins are edges of weight 1. Which graph algorithm would also work?",
      ]}
    />
  );
}

// ───────────── LIS in O(n log n): patience tails ─────────────

const LIS_CODE = `from bisect import bisect_left
def lengthOfLIS(nums):
    tails = []   # tails[k] = smallest tail of any increasing run of length k+1
    for x in nums:
        k = bisect_left(tails, x)
        if k == len(tails):
            tails.append(x)     # x extends the longest run
        else:
            tails[k] = x        # x is a better (smaller) tail for length k+1
    return len(tails)`;

interface LisFrame extends Frame {
  tails: number[];
  i: number;
  k?: number;
  action?: "append" | "replace";
}

function lisFrames(nums: number[]): LisFrame[] {
  const f: LisFrame[] = [];
  const tails: number[] = [];
  f.push({ tails: [], i: -1, line: 3, msg: "`tails[k]` = the smallest value that can end an increasing subsequence of length k+1. It is always **sorted**, so we can binary-search it." });
  nums.forEach((x, i) => {
    let lo = 0;
    let hi = tails.length;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (tails[m] < x) lo = m + 1;
      else hi = m;
    }
    const k = lo;
    f.push({ tails: [...tails], i, k, line: 5, msg: `x = ${x}: \`bisect_left\` finds k = ${k}, the first tail ≥ ${x}.` });
    if (k === tails.length) {
      tails.push(x);
      f.push({ tails: [...tails], i, k, action: "append", line: [6, 7], msg: `${x} is bigger than every tail → it extends the longest run. Length is now **${tails.length}**.` });
    } else {
      const old = tails[k];
      tails[k] = x;
      f.push({ tails: [...tails], i, k, action: "replace", line: [8, 9], msg: `Replace tails[${k}] = ${old} with ${x}: a run of length ${k + 1} can now end lower, leaving more room to grow.` });
    }
  });
  f.push({ tails: [...tails], i: -1, line: 10, msg: `LIS length = **${tails.length}**. Careful: ${repr(tails)} has the right length but need not be an actual subsequence.` });
  return f;
}

export function LisViz() {
  const [input, setInput] = useState("10, 9, 2, 5, 3, 7, 101, 18");
  const nums = useMemo(() => {
    const a = parseNums(input, 12);
    return a.length ? a : [10, 9, 2, 5, 3, 7, 101, 18];
  }, [input]);
  const frames = useMemo(() => lisFrames(nums), [nums]);
  const cw = Math.min(44, (500 - 4 * nums.length) / nums.length);
  return (
    <StepViz
      title="Longest Increasing Subsequence with patience tails"
      frames={frames}
      code={LIS_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "classic", value: "10, 9, 2, 5, 3, 7, 101, 18" },
            { label: "tails ≠ LIS", value: "3, 4, 5, 1" },
            { label: "zig-zag", value: "0, 8, 4, 12, 2, 10, 6, 14, 1, 9" },
          ]}
          placeholder="numbers"
        />
      }
      draw={(f) => (
        <Svg w={560} h={190}>
          <Label x={8} y={56} bold>
            nums
          </Label>
          <Label x={8} y={150} bold>
            tails
          </Label>
          <ArrayRow values={nums} x={52} y={30} cw={cw} tone={(i) => (i === f.i ? "cur" : i < f.i ? "dim" : "none")} />
          <ArrayRow
            values={f.tails.length ? f.tails : [null]}
            x={52}
            y={125}
            cw={cw}
            tone={(k) => (f.tails.length === 0 ? "dim" : k === f.k ? (f.action === "append" ? "good" : f.action === "replace" ? "warn" : "win") : "none")}
            pointers={f.k !== undefined && f.action === undefined ? [{ i: f.k, label: "k" }] : []}
          />
        </Svg>
      )}
      readout={(f) => (
        <>
          <Var name="tails" value={repr(f.tails)} />
          <Var name="length" value={f.tails.length} tone="good" />
        </>
      )}
      tasks={[
        "On **tails ≠ LIS**, the final tails is `[1, 4, 5]` — not a subsequence of the input. Why is the **length** still right?",
        "Change `bisect_left` to `bisect_right`: which problem does that solve? (Longest **non-decreasing** subsequence.)",
        "Russian Doll Envelopes: sort by width ascending and height **descending**, then run this on heights. Why descending?",
      ]}
    />
  );
}

// ═════════════════════════ dp-2d ═════════════════════════

// ───────────── Minimum Path Sum (grid DP) ─────────────

const GRID_CODE = `def minPathSum(grid):
    m, n = len(grid), len(grid[0])
    dp = [[0] * n for _ in range(m)]
    for r in range(m):
        for c in range(n):
            if r == 0 and c == 0:
                dp[r][c] = grid[0][0]
            elif r == 0:
                dp[r][c] = dp[r][c - 1] + grid[r][c]    # only from the left
            elif c == 0:
                dp[r][c] = dp[r - 1][c] + grid[r][c]    # only from above
            else:
                dp[r][c] = min(dp[r - 1][c], dp[r][c - 1]) + grid[r][c]
    return dp[m - 1][n - 1]`;

interface GridFrame extends Frame {
  dp: (number | null)[][];
  cur?: [number, number];
  deps: [number, number][];
  path: string[];
}

function gridFrames(g: number[][]): GridFrame[] {
  const m = g.length;
  const n = g[0].length;
  const dp: (number | null)[][] = g.map((r) => r.map(() => null));
  const f: GridFrame[] = [];
  f.push({ dp: copy2(dp), deps: [], path: [], line: [2, 3], msg: "`dp[r][c]` = cheapest path sum from the top-left to (r, c). You can only arrive from **above** or from the **left**." });
  for (let r = 0; r < m; r++)
    for (let c = 0; c < n; c++) {
      if (r === 0 && c === 0) {
        dp[0][0] = g[0][0];
        f.push({ dp: copy2(dp), cur: [0, 0], deps: [], path: [], line: [6, 7], msg: `Start cell: dp[0][0] = ${g[0][0]}.` });
      } else if (r === 0) {
        dp[r][c] = dp[r][c - 1]! + g[r][c];
        f.push({ dp: copy2(dp), cur: [r, c], deps: [[r, c - 1]], path: [], line: [8, 9], msg: `Top row: only from the left. ${dp[r][c - 1]} + ${g[r][c]} = **${dp[r][c]}**.` });
      } else if (c === 0) {
        dp[r][c] = dp[r - 1][c]! + g[r][c];
        f.push({ dp: copy2(dp), cur: [r, c], deps: [[r - 1, c]], path: [], line: [10, 11], msg: `Left column: only from above. ${dp[r - 1][c]} + ${g[r][c]} = **${dp[r][c]}**.` });
      } else {
        const up = dp[r - 1][c]!;
        const left = dp[r][c - 1]!;
        dp[r][c] = Math.min(up, left) + g[r][c];
        f.push({ dp: copy2(dp), cur: [r, c], deps: [[r - 1, c], [r, c - 1]], path: [], line: [12, 13], msg: `min(above ${up}, left ${left}) + ${g[r][c]} = **${dp[r][c]}**.` });
      }
    }
  const path: string[] = [];
  let r = m - 1;
  let c = n - 1;
  path.push(key(r, c));
  while (r > 0 || c > 0) {
    if (r === 0) c--;
    else if (c === 0) r--;
    else if (dp[r - 1][c]! <= dp[r][c - 1]!) r--;
    else c--;
    path.push(key(r, c));
  }
  f.push({ dp: copy2(dp), deps: [], path, line: 14, msg: `Answer **${dp[m - 1][n - 1]}**. Walking back to whichever neighbour was smaller traces the cheapest path.` });
  return f;
}

export function MinPathSumViz() {
  const [input, setInput] = useState("1, 3, 1; 1, 5, 1; 4, 2, 1");
  const g = useMemo(() => {
    const rows = input
      .split(/[;\n]/)
      .map((r) => parseNums(r, 5).map((v) => Math.max(0, Math.min(9, v))))
      .filter((r) => r.length)
      .slice(0, 5);
    if (!rows.length) return [[1, 3, 1], [1, 5, 1], [4, 2, 1]];
    const w = Math.min(...rows.map((r) => r.length));
    return rows.map((r) => r.slice(0, w));
  }, [input]);
  const frames = useMemo(() => gridFrames(g), [g]);
  const m = g.length;
  const n = g[0].length;
  const cs = 42;
  return (
    <StepViz
      title="Minimum Path Sum: each cell from above or left"
      frames={frames}
      code={GRID_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "classic", value: "1, 3, 1; 1, 5, 1; 4, 2, 1" },
            { label: "detour", value: "1, 9, 1, 1, 1; 1, 9, 1, 9, 1; 1, 1, 1, 9, 1" },
          ]}
          placeholder="rows separated by ;"
        />
      }
      draw={(f) => {
        const path = new Set(f.path);
        const isCur = (r: number, c: number) => f.cur?.[0] === r && f.cur?.[1] === c;
        const isDep = (r: number, c: number) => f.deps.some(([a, b]) => a === r && b === c);
        return (
          <Svg w={560} h={m * cs + 50}>
            <Label x={10} y={16} bold>
              grid
            </Label>
            <Label x={300} y={16} bold>
              dp
            </Label>
            <GridView rows={m} cols={n} x={10} y={24} cs={cs} cell={(r, c) => ({ text: g[r][c], tone: path.has(key(r, c)) ? "good" : isCur(r, c) ? "alt" : "none" })} />
            <GridView
              rows={m}
              cols={n}
              x={300}
              y={24}
              cs={cs}
              cell={(r, c) => ({
                text: f.dp[r][c] ?? "",
                tone: isCur(r, c) ? "cur" : isDep(r, c) ? "win" : path.has(key(r, c)) ? "good" : f.dp[r][c] === null ? "dim" : "none",
              })}
            />
          </Svg>
        );
      }}
      readout={(f) => <>{f.cur && <Var name="(r, c)" value={`(${f.cur[0]}, ${f.cur[1]})`} />}</>}
      tasks={[
        "On **detour**, predict the cheapest route before playing: does it go through the middle column?",
        "Each row only reads the row above. Rewrite with a single 1-D array `dp[c]` updated left to right.",
        "Unique Paths is this table with `+` instead of `min` and every cell cost 0: dp[r][c] = dp[r-1][c] + dp[r][c-1].",
      ]}
    />
  );
}

// ───────────── Two-string DP: LCS / Edit distance with traceback ─────────────

const LCS_CODE = `def lcs(a, b):
    m, n = len(a), len(b)
    dp = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if a[i - 1] == b[j - 1]:
                dp[i][j] = dp[i - 1][j - 1] + 1          # diagonal + 1
            else:
                dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])  # drop a char
    return dp[m][n]`;

const EDIT_CODE = `def minDistance(a, b):
    m, n = len(a), len(b)
    dp = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(m + 1): dp[i][0] = i    # delete all of a[:i]
    for j in range(n + 1): dp[0][j] = j    # insert all of b[:j]
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if a[i - 1] == b[j - 1]:
                dp[i][j] = dp[i - 1][j - 1]          # free match
            else:
                dp[i][j] = 1 + min(dp[i - 1][j],     # delete a[i-1]
                                   dp[i][j - 1],     # insert b[j-1]
                                   dp[i - 1][j - 1]) # replace
    return dp[m][n]`;

interface StrFrame extends Frame {
  dp: (number | null)[][];
  cur?: [number, number];
  deps: [number, number][];
  path: string[];
  match: string[];
  out?: string;
}

function lcsFrames(a: string, b: string): StrFrame[] {
  const m = a.length;
  const n = b.length;
  const dp: (number | null)[][] = Array.from({ length: m + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => (i === 0 || j === 0 ? 0 : null)));
  const f: StrFrame[] = [];
  f.push({ dp: copy2(dp), deps: [], path: [], match: [], line: [2, 3], msg: "`dp[i][j]` = LCS length of the prefixes `a[:i]` and `b[:j]`. Row 0 and column 0 are empty prefixes → 0." });
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1]! + 1;
        f.push({ dp: copy2(dp), cur: [i, j], deps: [[i - 1, j - 1]], path: [], match: [], line: [6, 7], msg: `'${a[i - 1]}' = '${b[j - 1]}': use it! diagonal ${dp[i - 1][j - 1]} + 1 = **${dp[i][j]}**.` });
      } else {
        dp[i][j] = Math.max(dp[i - 1][j]!, dp[i][j - 1]!);
        f.push({
          dp: copy2(dp),
          cur: [i, j],
          deps: [
            [i - 1, j],
            [i, j - 1],
          ],
          path: [],
          match: [],
          line: [8, 9],
          msg: `'${a[i - 1]}' ≠ '${b[j - 1]}': drop one of them. max(up ${dp[i - 1][j]}, left ${dp[i][j - 1]}) = **${dp[i][j]}**.`,
        });
      }
    }
  // traceback
  const path: string[] = [key(m, n)];
  const match: string[] = [];
  let out = "";
  let i = m;
  let j = n;
  while (i > 0 && j > 0) {
    if (a[i - 1] === b[j - 1]) {
      match.push(key(i, j));
      out = a[i - 1] + out;
      i--;
      j--;
      path.push(key(i, j));
      f.push({ dp: copy2(dp), deps: [], path: [...path], match: [...match], out, line: 10, msg: `Traceback: '${a[i]}' matched → step diagonally. LCS so far (built backwards): **${out}**.` });
    } else if (dp[i - 1][j]! >= dp[i][j - 1]!) {
      i--;
      path.push(key(i, j));
      f.push({ dp: copy2(dp), deps: [], path: [...path], match: [...match], out, line: 10, msg: "Traceback: no match; the value came from **above** → move up." });
    } else {
      j--;
      path.push(key(i, j));
      f.push({ dp: copy2(dp), deps: [], path: [...path], match: [...match], out, line: 10, msg: "Traceback: no match; the value came from the **left** → move left." });
    }
  }
  f.push({ dp: copy2(dp), deps: [], path, match, out, line: 10, msg: `LCS length **${dp[m][n]}**, one LCS = **"${out}"**. Green-filled cells are the matched characters.` });
  return f;
}

function editFrames(a: string, b: string): StrFrame[] {
  const m = a.length;
  const n = b.length;
  const dp: (number | null)[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(null));
  const f: StrFrame[] = [];
  f.push({ dp: copy2(dp), deps: [], path: [], match: [], line: [2, 3], msg: "`dp[i][j]` = fewest edits turning `a[:i]` into `b[:j]`." });
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  f.push({ dp: copy2(dp), deps: [], path: [], match: [], line: 4, msg: "Column 0: turning `a[:i]` into the empty string takes `i` deletions." });
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  f.push({ dp: copy2(dp), deps: [], path: [], match: [], line: 5, msg: "Row 0: building `b[:j]` from nothing takes `j` insertions." });
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
        f.push({ dp: copy2(dp), cur: [i, j], deps: [[i - 1, j - 1]], path: [], match: [], line: [8, 9], msg: `'${a[i - 1]}' = '${b[j - 1]}': free, copy the diagonal → **${dp[i][j]}**.` });
      } else {
        const del = dp[i - 1][j]!;
        const ins = dp[i][j - 1]!;
        const rep = dp[i - 1][j - 1]!;
        dp[i][j] = 1 + Math.min(del, ins, rep);
        f.push({
          dp: copy2(dp),
          cur: [i, j],
          deps: [
            [i - 1, j],
            [i, j - 1],
            [i - 1, j - 1],
          ],
          path: [],
          match: [],
          line: [10, 11, 12, 13],
          msg: `'${a[i - 1]}' ≠ '${b[j - 1]}': 1 + min(delete ↑${del}, insert ←${ins}, replace ↖${rep}) = **${dp[i][j]}**.`,
        });
      }
    }
  const path: string[] = [key(m, n)];
  const match: string[] = [];
  const ops: string[] = [];
  let i = m;
  let j = n;
  while (i > 0 || j > 0) {
    let op: string;
    if (i > 0 && j > 0 && a[i - 1] === b[j - 1] && dp[i][j] === dp[i - 1][j - 1]) {
      match.push(key(i, j));
      op = `keep '${a[i - 1]}'`;
      i--;
      j--;
    } else if (i > 0 && j > 0 && dp[i][j] === dp[i - 1][j - 1]! + 1) {
      op = `replace '${a[i - 1]}' → '${b[j - 1]}'`;
      i--;
      j--;
    } else if (i > 0 && dp[i][j] === dp[i - 1][j]! + 1) {
      op = `delete '${a[i - 1]}'`;
      i--;
    } else {
      op = `insert '${b[j - 1]}'`;
      j--;
    }
    ops.unshift(op);
    path.push(key(i, j));
    f.push({ dp: copy2(dp), deps: [], path: [...path], match: [...match], line: 14, msg: `Traceback: **${op}**.` });
  }
  f.push({ dp: copy2(dp), deps: [], path, match, line: 14, msg: `Edit distance **${dp[m][n]}**: ${ops.filter((o) => !o.startsWith("keep")).join(", ") || "strings already equal"}.` });
  return f;
}

export function TwoStringsViz() {
  const [mode, setMode] = useState<"lcs" | "edit">("lcs");
  const [input, setInput] = useState("ABCBDA, BDCABA");
  const [a, b] = useMemo(() => {
    const parts = input
      .split(/[,|\s]+/)
      .map((s) => s.replace(/[^A-Za-z]/g, "").slice(0, 7))
      .filter(Boolean);
    return [parts[0] ?? "ABCBDA", parts[1] ?? "BDCABA"];
  }, [input]);
  const frames = useMemo(() => (mode === "lcs" ? lcsFrames(a, b) : editFrames(a, b)), [mode, a, b]);
  const cs = 38;
  return (
    <StepViz
      title="Two-string DP table with traceback"
      frames={frames}
      code={mode === "lcs" ? LCS_CODE : EDIT_CODE}
      inputs={
        <>
          <Modes
            value={mode}
            onChange={setMode}
            options={[
              { v: "lcs", label: "Longest common subsequence" },
              { v: "edit", label: "Edit distance" },
            ]}
          />
          <InputPicker
            value={input}
            onChange={setInput}
            presets={[
              { label: "ABCBDA / BDCABA", value: "ABCBDA, BDCABA" },
              { label: "horse / ros", value: "horse, ros" },
              { label: "intent / execu", value: "intent, execu" },
            ]}
            placeholder="word1, word2"
          />
        </>
      }
      draw={(f) => {
        const path = new Set(f.path);
        const match = new Set(f.match);
        const isCur = (r: number, c: number) => f.cur?.[0] === r && f.cur?.[1] === c;
        const isDep = (r: number, c: number) => f.deps.some(([x, y]) => x === r && y === c);
        return (
          <Svg w={560} h={(a.length + 1) * cs + cs * 0.8 + 20}>
            <GridView
              rows={a.length + 1}
              cols={b.length + 1}
              x={10}
              y={6}
              cs={cs}
              rowHead={(r) => (r === 0 ? "∅" : a[r - 1])}
              colHead={(c) => (c === 0 ? "∅" : b[c - 1])}
              cell={(r, c) => ({
                text: f.dp[r][c] ?? "",
                tone: isCur(r, c) ? "cur" : isDep(r, c) ? "win" : match.has(key(r, c)) ? "done" : path.has(key(r, c)) ? "good" : f.dp[r][c] === null ? "dim" : "none",
              })}
            />
            <Label x={(b.length + 2) * cs + 24} y={40} size={12}>
              ↖ match / replace
            </Label>
            <Label x={(b.length + 2) * cs + 24} y={60} size={12}>
              ↑ drop a[i-1]
            </Label>
            <Label x={(b.length + 2) * cs + 24} y={80} size={12}>
              ← drop b[j-1]
            </Label>
          </Svg>
        );
      }}
      readout={(f) => (
        <>
          {f.cur && <Var name="i, j" value={`${f.cur[0]}, ${f.cur[1]}  ('${a[f.cur[0] - 1]}' vs '${b[f.cur[1] - 1]}')`} />}
          {f.out !== undefined && <Var name="LCS" value={`"${f.out}"`} tone="good" />}
        </>
      )}
      tasks={[
        "Before each step, name which neighbours the new cell will read. That pattern (↖ ↑ ←) is the same for almost every two-string DP.",
        "**horse / ros** in edit-distance mode: the answer is 3. Watch the traceback name the 3 operations.",
        "Delete Operation for Two Strings = `m + n - 2·LCS`. Check it on the current input.",
      ]}
    />
  );
}

// ───────────── 0/1 knapsack ─────────────

const KNAP_CODE = `def knapsack(items, W):          # items = [(weight, value)]
    n = len(items)
    dp = [[0] * (W + 1) for _ in range(n + 1)]
    for i in range(1, n + 1):
        w, v = items[i - 1]
        for c in range(W + 1):
            dp[i][c] = dp[i - 1][c]                  # skip item i
            if w <= c:
                dp[i][c] = max(dp[i][c], dp[i - 1][c - w] + v)  # take it
    return dp[n][W]`;

interface KnapFrame extends Frame {
  dp: (number | null)[][];
  cur?: [number, number];
  up?: [number, number];
  diag?: [number, number];
  took: number[];
  path: string[];
}

function knapFrames(items: [number, number][], W: number): KnapFrame[] {
  const n = items.length;
  const dp: (number | null)[][] = Array.from({ length: n + 1 }, (_, i) => Array(W + 1).fill(i === 0 ? 0 : null));
  const f: KnapFrame[] = [];
  f.push({ dp: copy2(dp), took: [], path: [], line: [2, 3], msg: "`dp[i][c]` = best value using only the **first i items** with capacity `c`. Row 0 (no items) is all 0." });
  for (let i = 1; i <= n; i++) {
    const [w, v] = items[i - 1];
    for (let c = 0; c <= W; c++) {
      const skip = dp[i - 1][c]!;
      if (w <= c) {
        const take = dp[i - 1][c - w]! + v;
        dp[i][c] = Math.max(skip, take);
        f.push({
          dp: copy2(dp),
          cur: [i, c],
          up: [i - 1, c],
          diag: [i - 1, c - w],
          took: [],
          path: [],
          line: [7, 8, 9],
          msg: `Item ${i} (w ${w}, v ${v}), cap ${c}: skip → ${skip}; take → dp[${i - 1}][${c - w}] + ${v} = ${take}. **${dp[i][c]}**.`,
        });
      } else {
        dp[i][c] = skip;
        f.push({ dp: copy2(dp), cur: [i, c], up: [i - 1, c], took: [], path: [], line: 7, msg: `Item ${i} (w ${w}) doesn't fit in cap ${c}: copy from above → ${skip}.` });
      }
    }
  }
  const took: number[] = [];
  const path: string[] = [key(n, W)];
  let c = W;
  for (let i = n; i >= 1; i--) {
    if (dp[i][c] !== dp[i - 1][c]) {
      took.push(i);
      c -= items[i - 1][0];
    }
    path.push(key(i - 1, c));
  }
  f.push({ dp: copy2(dp), took, path, line: 10, msg: `Best value **${dp[n][W]}**. Walking up: wherever a row's value differs from the row above, that item was taken → items ${repr(took.reverse())}.` });
  return f;
}

export function KnapsackViz() {
  const [input, setInput] = useState("7 | 1:1, 3:4, 4:5, 5:7");
  const { items, W } = useMemo(() => {
    const [l, r] = input.split("|");
    const cap = Math.max(1, Math.min(10, parseNums(l ?? "", 1)[0] ?? 7));
    const its: [number, number][] = [];
    for (const m of (r ?? "").matchAll(/(\d+)\s*:\s*(\d+)/g)) if (its.length < 5) its.push([Math.max(1, Math.min(10, Number(m[1]))), Math.min(99, Number(m[2]))]);
    return { items: its.length ? its : ([[1, 1], [3, 4], [4, 5], [5, 7]] as [number, number][]), W: cap };
  }, [input]);
  const frames = useMemo(() => knapFrames(items, W), [items, W]);
  const cs = 36;
  return (
    <StepViz
      title="0/1 knapsack table"
      frames={frames}
      code={KNAP_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "classic", value: "7 | 1:1, 3:4, 4:5, 5:7" },
            { label: "value = weight", value: "10 | 1:1, 5:5, 5:5, 6:6" },
            { label: "greedy-by-ratio fails", value: "10 | 6:30, 5:20, 5:20" },
          ]}
          placeholder="W | weight:value, …"
        />
      }
      draw={(f) => {
        const path = new Set(f.path);
        const is = (p: [number, number] | undefined, r: number, c: number) => p?.[0] === r && p?.[1] === c;
        return (
          <Svg w={560} h={(items.length + 1) * cs + cs * 0.8 + 30}>
            <GridView
              rows={items.length + 1}
              cols={W + 1}
              x={10}
              y={6}
              cs={cs}
              fontSize={12}
              rowHead={(r) => (r === 0 ? "∅" : `${items[r - 1][0]}:${items[r - 1][1]}`)}
              colHead={(c) => c}
              cell={(r, c) => ({
                text: f.dp[r][c] ?? "",
                tone: is(f.cur, r, c) ? "cur" : is(f.up, r, c) ? "win" : is(f.diag, r, c) ? "alt" : f.took.includes(r) && path.has(key(r, c)) ? "done" : path.has(key(r, c)) ? "good" : f.dp[r][c] === null ? "dim" : "none",
              })}
            />
            <Label x={10} y={(items.length + 1) * cs + cs * 0.8 + 24} size={11}>
              rows = items (weight:value), columns = capacity · blue = skip (above), purple = take (above, w columns left)
            </Label>
          </Svg>
        );
      }}
      readout={(f) => (
        <>
          {f.cur && <Var name="item, cap" value={`${f.cur[0]}, ${f.cur[1]}`} />}
          {f.took.length > 0 && <Var name="taken items" value={repr(f.took)} tone="good" />}
        </>
      )}
      tasks={[
        "Row i reads **only row i−1**. So one 1-D array works — but loop `c` from W **down** to w. Predict what goes wrong looping upward (hint: item reused = unbounded knapsack).",
        "**greedy-by-ratio fails**: best ratio is 6:30, yet the answer takes the two 5s. Confirm with the table.",
        "Partition Equal Subset Sum is this with value = weight and a yes/no table: can some subset hit exactly sum/2?",
      ]}
    />
  );
}

// ───────────── Stock with cooldown: state machine DP ─────────────

const STOCK_CODE = `def maxProfit(prices):
    hold, sold, rest = -prices[0], 0, 0
    for p in prices[1:]:
        prev_sold = sold
        sold = hold + p                 # sell today
        hold = max(hold, rest - p)      # keep holding, or buy after resting
        rest = max(rest, prev_sold)     # idle; yesterday's sale = cooldown
    return max(sold, rest)`;

type SState = "hold" | "sold" | "rest";
const SROWS: SState[] = ["hold", "sold", "rest"];

interface StockFrame extends Frame {
  vals: Record<SState, (number | null)[]>;
  day: number;
  st?: SState;
  deps: [SState, number][];
  edge?: string;
}

function stockFrames(prices: number[]): StockFrame[] {
  const n = prices.length;
  const vals: Record<SState, (number | null)[]> = { hold: Array(n).fill(null), sold: Array(n).fill(null), rest: Array(n).fill(null) };
  const snap = () => ({ hold: [...vals.hold], sold: [...vals.sold], rest: [...vals.rest] });
  const f: StockFrame[] = [];
  vals.hold[0] = -prices[0];
  vals.sold[0] = 0;
  vals.rest[0] = 0;
  f.push({ vals: snap(), day: 0, deps: [], line: 2, msg: `Three states at the end of each day: **hold** a share, just **sold** one, or **rest** (no share, free to buy). Day 0: buying costs ${prices[0]}, so hold = −${prices[0]}.` });
  for (let d = 1; d < n; d++) {
    const p = prices[d];
    vals.sold[d] = vals.hold[d - 1]! + p;
    f.push({ vals: snap(), day: d, st: "sold", deps: [["hold", d - 1]], edge: "hold-sold", line: [4, 5], msg: `Day ${d}, price ${p}: **sold** = yesterday's hold + ${p} = ${vals.sold[d]}.` });
    const keep = vals.hold[d - 1]!;
    const buy = vals.rest[d - 1]! - p;
    vals.hold[d] = Math.max(keep, buy);
    f.push({
      vals: snap(),
      day: d,
      st: "hold",
      deps: [
        ["hold", d - 1],
        ["rest", d - 1],
      ],
      edge: buy > keep ? "rest-hold" : undefined,
      line: 6,
      msg: `**hold** = max(keep ${keep}, buy from rest ${vals.rest[d - 1]} − ${p} = ${buy}) = ${vals.hold[d]}. Buying needs **rest**, never **sold** — that is the cooldown.`,
    });
    vals.rest[d] = Math.max(vals.rest[d - 1]!, vals.sold[d - 1]!);
    f.push({
      vals: snap(),
      day: d,
      st: "rest",
      deps: [
        ["rest", d - 1],
        ["sold", d - 1],
      ],
      edge: vals.sold[d - 1]! > vals.rest[d - 1]! ? "sold-rest" : undefined,
      line: 7,
      msg: `**rest** = max(stay idle ${vals.rest[d - 1]}, cool down after selling ${vals.sold[d - 1]}) = ${vals.rest[d]}.`,
    });
  }
  f.push({ vals: snap(), day: n - 1, deps: [], line: 8, msg: `Answer = max(sold, rest) on the last day = **${Math.max(vals.sold[n - 1]!, vals.rest[n - 1]!)}** (ending with a share is never optimal).` });
  return f;
}

export function StockViz() {
  const [input, setInput] = useState("1, 2, 3, 0, 2");
  const prices = useMemo(() => {
    const a = parseNums(input, 8).map((x) => Math.max(0, Math.min(99, x)));
    return a.length >= 2 ? a : [1, 2, 3, 0, 2];
  }, [input]);
  const frames = useMemo(() => stockFrames(prices), [prices]);
  const cs = 46;
  const nodes = [
    { id: "rest", x: 110, y: 262 },
    { id: "hold", x: 280, y: 222 },
    { id: "sold", x: 450, y: 262 },
  ];
  const edges: GEdge[] = [
    { u: "rest", v: "hold", w: "buy −p", directed: true },
    { u: "hold", v: "sold", w: "sell +p", directed: true },
    { u: "sold", v: "rest", w: "cooldown", directed: true },
  ];
  return (
    <StepViz
      title="Buy/sell with cooldown as a state machine"
      frames={frames}
      code={STOCK_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "classic", value: "1, 2, 3, 0, 2" },
            { label: "two waves", value: "2, 5, 1, 1, 6, 3, 8" },
          ]}
          placeholder="prices"
        />
      }
      draw={(f) => {
        const isDep = (s: SState, d: number) => f.deps.some(([a, b]) => a === s && b === d);
        return (
          <Svg w={560} h={310}>
            <GridView
              rows={3}
              cols={prices.length}
              x={10}
              y={6}
              cs={cs}
              rowHead={(r) => SROWS[r]}
              colHead={(c) => `$${prices[c]}`}
              cell={(r, c) => {
                const s = SROWS[r];
                const v = f.vals[s][c];
                return { text: v ?? "", tone: c === f.day && s === f.st ? "cur" : isDep(s, c) ? "win" : v === null ? "dim" : "none" };
              }}
            />
            <GraphView
              nodes={nodes}
              edges={edges}
              r={26}
              nodeTone={(id) => (id === f.st ? "cur" : f.deps.some(([s]) => s === id) ? "win" : "none")}
              edgeTone={(e) => (`${e.u}-${e.v}` === f.edge ? "good" : "none")}
            />
            <Label x={110} y={302} anchor="middle" size={11}>
              ↻ wait
            </Label>
            <Label x={280} y={186} anchor="middle" size={11}>
              ↻ keep
            </Label>
          </Svg>
        );
      }}
      readout={(f) => (
        <>
          <Var name="day, price" value={`${f.day}, ${prices[f.day]}`} />
          <Var name="hold / sold / rest" value={`${f.vals.hold[f.day] ?? "·"} / ${f.vals.sold[f.day] ?? "·"} / ${f.vals.rest[f.day] ?? "·"}`} />
        </>
      )}
      tasks={[
        "Draw the machine first, then the code writes itself: one variable per state, one `max` per incoming edge.",
        "With a **transaction fee** there is no cooldown: drop `sold`, and charge the fee on the sell edge.",
        "At most **k** transactions: add the count to the state, `hold[j]`, `free[j]` for j = 0..k. What does the table look like?",
      ]}
    />
  );
}

// ═════════════════════════ dp-advanced ═════════════════════════

// ───────────── Interval DP: LPS / Burst Balloons, filled by length ─────────────

const LPS_CODE = `def longestPalindromeSubseq(s):
    n = len(s)
    dp = [[0] * n for _ in range(n)]     # dp[i][j]: best for s[i..j]
    for i in range(n):
        dp[i][i] = 1
    for length in range(2, n + 1):      # short intervals first
        for i in range(n - length + 1):
            j = i + length - 1
            if s[i] == s[j]:
                dp[i][j] = dp[i + 1][j - 1] + 2
            else:
                dp[i][j] = max(dp[i + 1][j], dp[i][j - 1])
    return dp[0][n - 1]`;

const BURST_CODE = `def maxCoins(nums):
    a = [1] + nums + [1]
    n = len(a)
    dp = [[0] * n for _ in range(n)]   # dp[i][j]: balloons strictly between i, j
    for length in range(2, n):
        for i in range(n - length):
            j = i + length
            for k in range(i + 1, j):          # k = LAST balloon popped in (i, j)
                dp[i][j] = max(dp[i][j],
                    dp[i][k] + a[i] * a[k] * a[j] + dp[k][j])
    return dp[0][n - 1]`;

interface IvFrame extends Frame {
  dp: (number | null)[][];
  cur?: [number, number];
  deps: [number, number][];
  k?: number;
  len?: number;
}

function lpsFrames(s: string): IvFrame[] {
  const n = s.length;
  const dp: (number | null)[][] = Array.from({ length: n }, () => Array(n).fill(null));
  const f: IvFrame[] = [];
  f.push({ dp: copy2(dp), deps: [], line: 3, msg: "`dp[i][j]` = longest palindromic subsequence inside `s[i..j]`. Only the upper triangle (i ≤ j) means anything." });
  for (let i = 0; i < n; i++) dp[i][i] = 1;
  f.push({ dp: copy2(dp), deps: [], len: 1, line: [4, 5], msg: "Length-1 intervals: a single char is a palindrome → the diagonal is all 1." });
  for (let len = 2; len <= n; len++)
    for (let i = 0; i + len - 1 < n; i++) {
      const j = i + len - 1;
      if (s[i] === s[j]) {
        const inner = len === 2 ? 0 : dp[i + 1][j - 1]!;
        dp[i][j] = inner + 2;
        f.push({ dp: copy2(dp), cur: [i, j], deps: len === 2 ? [] : [[i + 1, j - 1]], len, line: [9, 10], msg: `len ${len}, s[${i}..${j}]: ends '${s[i]}' = '${s[j]}' → wrap the inside: ${inner} + 2 = **${dp[i][j]}**.` });
      } else {
        dp[i][j] = Math.max(dp[i + 1][j]!, dp[i][j - 1]!);
        f.push({
          dp: copy2(dp),
          cur: [i, j],
          deps: [
            [i + 1, j],
            [i, j - 1],
          ],
          len,
          line: [11, 12],
          msg: `len ${len}, s[${i}..${j}]: '${s[i]}' ≠ '${s[j]}' → drop one end: max(${dp[i + 1][j]}, ${dp[i][j - 1]}) = **${dp[i][j]}**.`,
        });
      }
    }
  f.push({ dp: copy2(dp), deps: [], line: 13, msg: `Answer in the top-right corner dp[0][${n - 1}] = **${dp[0][n - 1]}**. Notice the fill swept diagonal by diagonal: every cell only reads **shorter** intervals.` });
  return f;
}

function burstFrames(nums: number[]): IvFrame[] {
  const a = [1, ...nums, 1];
  const n = a.length;
  const dp: (number | null)[][] = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (j === i + 1 ? 0 : null)));
  const f: IvFrame[] = [];
  f.push({ dp: copy2(dp), deps: [], line: [2, 3, 4], msg: `Pad with 1s: a = ${repr(a)}. \`dp[i][j]\` = best coins from popping everything **strictly between** i and j (neighbours i, j stay). Adjacent pairs hold nothing → 0.` });
  for (let len = 2; len < n; len++)
    for (let i = 0; i + len < n; i++) {
      const j = i + len;
      let best = 0;
      for (let k = i + 1; k < j; k++) {
        const val = dp[i][k]! + a[i] * a[k] * a[j] + dp[k][j]!;
        const better = val > best;
        if (better) best = val;
        dp[i][j] = best;
        f.push({
          dp: copy2(dp),
          cur: [i, j],
          deps: [
            [i, k],
            [k, j],
          ],
          k,
          len,
          line: [8, 9, 10],
          msg: `(${i}, ${j}), pop **k = ${k} last**: its neighbours are then a[${i}]=${a[i]} and a[${j}]=${a[j]}. ${dp[i][k]} + ${a[i]}·${a[k]}·${a[j]} + ${dp[k][j]} = ${val}${better ? " → new best" : ""}.`,
        });
      }
    }
  f.push({ dp: copy2(dp), deps: [], line: 11, msg: `Answer dp[0][${n - 1}] = **${dp[0][n - 1]}**. Choosing the **last** balloon splits the problem into two independent halves — choosing the first would not.` });
  return f;
}

export function IntervalDpViz() {
  const [mode, setMode] = useState<"lps" | "burst">("lps");
  const [sIn, setSIn] = useState("bbbab");
  const [bIn, setBIn] = useState("3, 1, 5, 8");
  const s = useMemo(() => sIn.replace(/[^A-Za-z]/g, "").slice(0, 8) || "bbbab", [sIn]);
  const nums = useMemo(() => {
    const x = parseNums(bIn, 5).map((v) => Math.max(0, Math.min(9, v)));
    return x.length ? x : [3, 1, 5, 8];
  }, [bIn]);
  const frames = useMemo(() => (mode === "lps" ? lpsFrames(s) : burstFrames(nums)), [mode, s, nums]);
  const heads = mode === "lps" ? s.split("") : [1, ...nums, 1].map(String);
  const n = heads.length;
  const cs = 40;
  const a = [1, ...nums, 1];
  return (
    <StepViz
      title="Interval DP: fill by increasing length"
      frames={frames}
      code={mode === "lps" ? LPS_CODE : BURST_CODE}
      inputs={
        <>
          <Modes
            value={mode}
            onChange={setMode}
            options={[
              { v: "lps", label: "Longest palindromic subsequence" },
              { v: "burst", label: "Burst balloons" },
            ]}
          />
          {mode === "lps" ? (
            <InputPicker
              value={sIn}
              onChange={setSIn}
              presets={[
                { label: "bbbab", value: "bbbab" },
                { label: "character", value: "character" },
              ]}
              placeholder="a string"
            />
          ) : (
            <InputPicker
              value={bIn}
              onChange={setBIn}
              presets={[
                { label: "3,1,5,8", value: "3, 1, 5, 8" },
                { label: "1,5", value: "1, 5" },
              ]}
              placeholder="balloons"
            />
          )}
        </>
      }
      draw={(f) => {
        const isCur = (r: number, c: number) => f.cur?.[0] === r && f.cur?.[1] === c;
        const isDep = (r: number, c: number) => f.deps.some(([x, y]) => x === r && y === c);
        const gridH = n * cs + cs * 0.8;
        return (
          <Svg w={560} h={gridH + (mode === "burst" ? 92 : 24)}>
            <GridView
              rows={n}
              cols={n}
              x={10}
              y={6}
              cs={cs}
              rowHead={(r) => (mode === "lps" ? `${r}${heads[r]}` : `${r}`)}
              colHead={(c) => (mode === "lps" ? `${c}${heads[c]}` : `${c}`)}
              cell={(r, c) => {
                const below = mode === "lps" ? c < r : c <= r;
                const v = f.dp[r][c];
                return {
                  text: below ? "" : (v ?? ""),
                  tone: below ? "dim" : isCur(r, c) ? "cur" : isDep(r, c) ? "win" : v === null ? "dim" : c - r === (f.len ?? -1) - (mode === "lps" ? 1 : 0) ? "good" : "none",
                };
              }}
            />
            {mode === "burst" && (
              <ArrayRow
                values={a}
                x={10}
                y={gridH + 24}
                cw={36}
                ch={30}
                tone={(i) => (i === f.k ? "cur" : f.cur && (i === f.cur[0] || i === f.cur[1]) ? "alt" : f.cur && i > f.cur[0] && i < f.cur[1] ? "win" : "none")}
              />
            )}
            <Label x={10} y={gridH + (mode === "burst" ? 82 : 14)} size={11}>
              {mode === "lps" ? "row i, column j = interval s[i..j]" : "row i, column j = open interval (i, j)"} · green = the length being filled now
            </Label>
          </Svg>
        );
      }}
      readout={(f) => (
        <>
          {f.cur && <Var name="(i, j)" value={`(${f.cur[0]}, ${f.cur[1]})`} />}
          {f.len !== undefined && <Var name="length" value={f.len} />}
          {f.k !== undefined && <Var name="k (last popped)" value={f.k} />}
        </>
      )}
      tasks={[
        "Watch the order cells get filled: diagonal after diagonal. Why can't a plain row-by-row loop (i from 0 up) work here?",
        "Burst Balloons: rerun on `1,5`. Popping 1 first gives 1·1·5 + 1·5·1 = 10. Does the table find that?",
        "Minimum Cost to Cut a Stick uses the same shape: dp over cut positions, choose the **first** cut k in (i, j), cost = length of the piece.",
      ]}
    />
  );
}

// ───────────── Bitmask DP: partition to k equal-sum subsets ─────────────

const MASK_CODE = `def canPartitionKSubsets(nums, k):
    total = sum(nums)
    if total % k: return False
    target = total // k
    n = len(nums)
    dp = [-1] * (1 << n)   # dp[mask] = fill of the open bucket, -1 = unreachable
    dp[0] = 0
    for mask in range(1 << n):
        if dp[mask] == -1: continue
        for i in range(n):
            if mask >> i & 1: continue          # nums[i] already used
            if dp[mask] + nums[i] <= target:
                dp[mask | 1 << i] = (dp[mask] + nums[i]) % target
    return dp[(1 << n) - 1] == 0`;

interface MaskFrame extends Frame {
  dp: number[];
  mask: number;
  add?: number;
  next?: number;
  target: number;
}

function maskFrames(nums: number[], k: number): MaskFrame[] {
  const n = nums.length;
  const total = nums.reduce((a, b) => a + b, 0);
  const f: MaskFrame[] = [];
  const dp = Array(1 << n).fill(-1);
  if (total % k !== 0) {
    f.push({ dp: [...dp], mask: -1, target: 0, line: [2, 3], msg: `Sum ${total} isn't divisible by k = ${k} → **False** immediately.` });
    return f;
  }
  const target = total / k;
  dp[0] = 0;
  f.push({ dp: [...dp], mask: -1, target, line: [4, 5, 6, 7], msg: `Each bucket must sum to ${total} / ${k} = **${target}**. A mask's bit i says “nums[i] is used”; there are $2^${n} = ${1 << n}$ masks. Start: dp[0] = 0.` });
  for (let mask = 0; mask < 1 << n; mask++) {
    if (dp[mask] === -1) continue;
    f.push({ dp: [...dp], mask, target, line: [8, 9], msg: `mask ${mask.toString(2).padStart(n, "0")} is reachable; the open bucket holds ${dp[mask]}. Try adding each unused number.` });
    for (let i = 0; i < n; i++) {
      if ((mask >> i) & 1) continue;
      if (dp[mask] + nums[i] <= target) {
        const nx = mask | (1 << i);
        dp[nx] = (dp[mask] + nums[i]) % target;
        f.push({
          dp: [...dp],
          mask,
          add: i,
          next: nx,
          target,
          line: [12, 13],
          msg: `+ nums[${i}] = ${nums[i]} → ${dp[mask] + nums[i]}${dp[mask] + nums[i] === target ? " = target: bucket closed, next one starts at 0" : ""}. dp[${nx.toString(2).padStart(n, "0")}] = ${dp[nx]}.`,
        });
      }
    }
  }
  const full = (1 << n) - 1;
  f.push({ dp: [...dp], mask: full, target, line: 14, msg: dp[full] === 0 ? `All numbers used and the last bucket closed exactly → **True**.` : `The full mask is ${dp[full] === -1 ? "unreachable" : "reached with an unfinished bucket"} → **False**.` });
  return f;
}

export function BitmaskDpViz() {
  const [input, setInput] = useState("2 | 1, 2, 3, 4");
  const { nums, k } = useMemo(() => {
    const [l, r] = input.split("|");
    const kk = Math.max(1, Math.min(5, parseNums(l ?? "", 1)[0] ?? 2));
    const x = parseNums(r ?? "", 5).filter((v) => v > 0 && v < 50);
    return { nums: x.length ? x : [1, 2, 3, 4], k: kk };
  }, [input]);
  const frames = useMemo(() => maskFrames(nums, k), [nums, k]);
  const n = nums.length;
  const cols = Math.min(8, 1 << n);
  const rows = Math.ceil((1 << n) / cols);
  const cw = 64;
  const ch = 46;
  return (
    <StepViz
      title="Bitmask DP over subsets"
      frames={frames}
      code={MASK_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "k=2: 1,2,3,4", value: "2 | 1, 2, 3, 4" },
            { label: "k=3: 3,3,2,2,2", value: "3 | 3, 3, 2, 2, 2" },
            { label: "k=2: 1,5,5,11", value: "2 | 1, 5, 5, 11" },
          ]}
          placeholder="k | nums (≤ 5)"
        />
      }
      draw={(f) => (
        <Svg w={560} h={110 + rows * (ch + 6) + 10}>
          <Label x={10} y={16} bold>
            nums (bit i ↔ nums[i]; mask written with bit 0 on the right)
          </Label>
          <ArrayRow
            values={nums}
            x={10}
            y={40}
            cw={44}
            tone={(i) => (i === f.add ? "good" : f.mask >= 0 && (f.mask >> i) & 1 ? "win" : "none")}
          />
          {Array.from({ length: 1 << n }, (_, m) => {
            const x = 10 + (m % cols) * (cw + 4);
            const y = 110 + Math.floor(m / cols) * (ch + 6);
            const v = f.dp[m];
            const tone: Tone = m === f.mask ? "cur" : m === f.next ? "good" : v === -1 ? "dim" : "none";
            const t = { cur: { fill: "var(--accent)", stroke: "var(--accent)", text: "#fff" }, good: { fill: "var(--good-soft)", stroke: "var(--good)", text: "var(--text)" }, dim: { fill: "var(--surface-2)", stroke: "var(--border)", text: "var(--muted)" }, none: { fill: "var(--surface)", stroke: "var(--border)", text: "var(--text)" } }[tone as "cur" | "good" | "dim" | "none"];
            return (
              <g key={m}>
                <rect x={x} y={y} width={cw} height={ch} rx={5} fill={t.fill} stroke={t.stroke} strokeWidth={tone === "none" || tone === "dim" ? 1 : 2} />
                <text x={x + cw / 2} y={y + 15} textAnchor="middle" fontSize={11} fill={t.text} className="lc-mono" opacity={0.8}>
                  {m.toString(2).padStart(n, "0")}
                </text>
                <text x={x + cw / 2} y={y + 36} textAnchor="middle" fontSize={15} fontWeight={700} fill={t.text} className="lc-mono">
                  {v === -1 ? "·" : v}
                </text>
              </g>
            );
          })}
        </Svg>
      )}
      readout={(f) => (
        <>
          <Var name="target" value={f.target} />
          {f.mask >= 0 && <Var name="mask" value={`${f.mask.toString(2).padStart(n, "0")} = {${nums.filter((_, i) => (f.mask >> i) & 1).join(", ")}}`} />}
          {f.mask >= 0 && <Var name="dp[mask]" value={f.dp[f.mask]} />}
        </>
      )}
      tasks={[
        "Why can dp[mask] be one number instead of a list of bucket contents? (Hint: the used sum is fixed by the mask; only the open bucket's fill matters.)",
        "Masks are visited in increasing order. Why is every predecessor of a mask (fewer bits) guaranteed to come first?",
        "$2^n \\cdot n$ is fine for $n \\le 20$ (about $2 \\times 10^7$). That constraint is the tell-tale sign of bitmask DP.",
      ]}
    />
  );
}

// ───────────── Tree DP: House Robber III ─────────────

const TREE_CODE = `def rob(root):
    def dfs(node):                 # returns (rob_this, skip_this)
        if not node:
            return (0, 0)
        L = dfs(node.left)
        R = dfs(node.right)
        rob = node.val + L[1] + R[1]         # children must be skipped
        skip = max(L) + max(R)               # children free to choose
        return (rob, skip)
    return max(dfs(root))`;

interface TreeFrame extends Frame {
  res: Record<number, [number, number]>;
  cur: number;
  stack: number[];
  robbed: number[];
}

function treeFrames(vals: (number | null)[]): TreeFrame[] {
  const f: TreeFrame[] = [];
  const res: Record<number, [number, number]> = {};
  const stack: number[] = [];
  const has = (i: number) => i < vals.length && vals[i] !== null;
  const push = (cur: number, line: number | number[], msg: string, robbed: number[] = []) => f.push({ res: { ...res }, cur, stack: [...stack], robbed, line, msg });
  function dfs(i: number): [number, number] {
    if (!has(i)) return [0, 0];
    stack.push(i);
    push(i, 2, `Visit node ${vals[i]}: first solve both children (post-order).`);
    const L = dfs(2 * i + 1);
    const R = dfs(2 * i + 2);
    const robV = (vals[i] as number) + L[1] + R[1];
    const skipV = Math.max(...L) + Math.max(...R);
    res[i] = [robV, skipV];
    push(i, [7, 8, 9], `Node ${vals[i]}: **rob** = ${vals[i]} + ${L[1]} + ${R[1]} = ${robV} (children skipped); **skip** = max${repr(L)} + max${repr(R)} = ${skipV}.`);
    stack.pop();
    return [robV, skipV];
  }
  const root = dfs(0);
  const robbed: number[] = [];
  const pick = (i: number, canRob: boolean) => {
    if (!has(i)) return;
    const [r, s] = res[i];
    if (canRob && r >= s) {
      robbed.push(i);
      pick(2 * i + 1, false);
      pick(2 * i + 2, false);
    } else {
      pick(2 * i + 1, true);
      pick(2 * i + 2, true);
    }
  };
  pick(0, true);
  push(-1, 10, `Answer = max${repr(root)} = **${Math.max(...root)}**. Green nodes are one optimal choice: no two are parent and child.`, robbed);
  return f;
}

export function TreeDpViz() {
  const [input, setInput] = useState("3, 4, 5, 1, 3, null, 1");
  const vals = useMemo(() => {
    const parts = input
      .split(/[,\s]+/)
      .filter(Boolean)
      .slice(0, 15)
      .map((t) => (/^-?\d+$/.test(t) ? Math.max(0, Math.min(99, Number(t))) : null));
    if (!parts.length || parts[0] === null) return [3, 4, 5, 1, 3, null, 1];
    // drop nodes whose parent is missing
    return parts.map((v, i) => (i > 0 && parts[Math.floor((i - 1) / 2)] === null ? null : v));
  }, [input]);
  const frames = useMemo(() => treeFrames(vals), [vals]);
  const depth = Math.floor(Math.log2(vals.length)) + 1;
  return (
    <StepViz
      title="Tree DP: each node returns (rob, skip)"
      frames={frames}
      code={TREE_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "example 1", value: "3, 2, 3, null, 3, null, 1" },
            { label: "example 2", value: "3, 4, 5, 1, 3, null, 1" },
            { label: "skip two levels", value: "4, 1, null, 2, 3" },
          ]}
          placeholder="heap-order values, null = none"
        />
      }
      draw={(f) => {
        const robbed = new Set(f.robbed);
        return (
          <Svg w={560} h={30 + (depth - 1) * 70 + 40}>
            <TreeView
              values={vals}
              w={560}
              levelH={70}
              tone={(i) => (i === f.cur ? "cur" : robbed.has(i) ? "done" : f.stack.includes(i) ? "win" : f.res[i] ? "none" : "dim")}
              sub={(i) => (f.res[i] ? `(${f.res[i][0]},${f.res[i][1]})` : null)}
            />
          </Svg>
        );
      }}
      readout={(f) => (
        <>
          <Var name="call stack" value={repr(f.stack.map((i) => vals[i]))} />
          <Var name="label" value="(rob, skip) = best for this subtree if we do / don't rob this node" />
        </>
      )}
      tasks={[
        "Predict the answer for **example 2** before playing (answer: 9 = 4 + 5).",
        "Why return a **pair** instead of one number? Try to write the recurrence with just “best for this subtree”.",
        "Binary Tree Cameras is the same idea with **three** states per node: covered-with-camera, covered-without, not covered.",
      ]}
    />
  );
}

// ───────────── DP + monotonic deque: Jump Game VI ─────────────

const JUMP_CODE = `from collections import deque
def maxResult(nums, k):
    n = len(nums)
    dp = [0] * n
    dp[0] = nums[0]
    dq = deque([0])          # indices; their dp values are decreasing
    for i in range(1, n):
        while dq[0] < i - k:
            dq.popleft()                 # fell out of the window
        dp[i] = nums[i] + dp[dq[0]]      # best of the last k = front
        while dq and dp[dq[-1]] <= dp[i]:
            dq.pop()                     # dominated: older and no better
        dq.append(i)
    return dp[-1]`;

interface JumpFrame extends Frame {
  dp: (number | null)[];
  i: number;
  dq: number[];
  from?: number;
}

function jumpFrames(nums: number[], k: number): JumpFrame[] {
  const n = nums.length;
  const dp: (number | null)[] = Array(n).fill(null);
  dp[0] = nums[0];
  const dq: number[] = [0];
  const f: JumpFrame[] = [];
  f.push({ dp: [...dp], i: 0, dq: [...dq], line: [4, 5, 6], msg: `\`dp[i]\` = best score landing on i, = nums[i] + max(dp[i-${k}..i-1]). A naive max is $O(k)$ per step; the deque makes it $O(1)$ amortised.` });
  for (let i = 1; i < n; i++) {
    while (dq[0] < i - k) {
      const out = dq.shift()!;
      f.push({ dp: [...dp], i, dq: [...dq], line: [8, 9], msg: `Index ${out} is more than ${k} back → pop it from the front.` });
    }
    dp[i] = nums[i] + dp[dq[0]]!;
    f.push({ dp: [...dp], i, dq: [...dq], from: dq[0], line: 10, msg: `Front of the deque = index ${dq[0]} holds the window max dp = ${dp[dq[0]]}. dp[${i}] = ${nums[i]} + ${dp[dq[0]]} = **${dp[i]}**.` });
    while (dq.length && dp[dq[dq.length - 1]]! <= dp[i]!) {
      const out = dq.pop()!;
      f.push({ dp: [...dp], i, dq: [...dq], line: [11, 12], msg: `dp[${out}] = ${dp[out]} ≤ dp[${i}] = ${dp[i]}: index ${out} is older **and** no better, so it can never be a window max again. Pop from the back.` });
    }
    dq.push(i);
    f.push({ dp: [...dp], i, dq: [...dq], line: 13, msg: `Push ${i}. The deque's dp values stay decreasing front → back.` });
  }
  f.push({ dp: [...dp], i: -1, dq: [...dq], line: 14, msg: `Answer dp[${n - 1}] = **${dp[n - 1]}** in $O(n)$: each index enters and leaves the deque once.` });
  return f;
}

export function JumpGameViz() {
  const [input, setInput] = useState("2 | 1, -1, -2, 4, -7, 3");
  const { nums, k } = useMemo(() => {
    const [l, r] = input.split("|");
    const kk = Math.max(1, Math.min(6, parseNums(l ?? "", 1)[0] ?? 2));
    const x = parseNums(r ?? "", 10).map((v) => Math.max(-99, Math.min(99, v)));
    return { nums: x.length ? x : [1, -1, -2, 4, -7, 3], k: kk };
  }, [input]);
  const frames = useMemo(() => jumpFrames(nums, k), [nums, k]);
  const n = nums.length;
  const cw = Math.min(46, (480 - 4 * n) / n);
  const x0 = 60;
  const cx = (i: number) => x0 + i * (cw + 4) + cw / 2;
  return (
    <StepViz
      title="Jump Game VI: DP + monotonic deque"
      frames={frames}
      code={JUMP_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "k=2 example", value: "2 | 1, -1, -2, 4, -7, 3" },
            { label: "k=3", value: "3 | 10, -5, -2, 4, 0, 3" },
            { label: "k=1 (no choice)", value: "1 | 5, -1, 2, -3, 4" },
          ]}
          placeholder="k | nums"
        />
      }
      draw={(f) => (
        <Svg w={560} h={260}>
          <Label x={8} y={56} bold>
            nums
          </Label>
          <Label x={8} y={146} bold>
            dp
          </Label>
          <ArrayRow values={nums} x={x0} y={30} cw={cw} tone={(i) => (i === f.i ? "cur" : "none")} />
          <ArrayRow
            values={f.dp}
            x={x0}
            y={120}
            cw={cw}
            showIndex={false}
            tone={(i) => (i === f.i ? "cur" : i === f.from ? "good" : f.dq.includes(i) ? "alt" : f.i > 0 && i >= f.i - k && i < f.i ? "win" : f.dp[i] === null ? "dim" : "none")}
          />
          {f.from !== undefined && <Arc x1={cx(f.from)} y1={120} x2={cx(f.i) - 4} y2={118} lift={20} color="var(--good)" marker="url(#lc-arrow-good)" />}
          <BoxList x={x0} y={205} items={f.dq.map((i) => `${i}:${f.dp[i]}`)} label="deque (index:dp), front at left" cw={50} tone={(j) => (j === 0 ? "good" : "alt")} />
        </Svg>
      )}
      readout={(f) => (
        <>
          <Var name="window" value={f.i > 0 ? `[${Math.max(0, f.i - k)}, ${f.i - 1}]` : "-"} />
          <Var name="deque" value={repr(f.dq)} />
        </>
      )}
      tasks={[
        "Shaded blue = the window of k cells dp[i] may come from. Check the deque front is always the window's best.",
        "Constrained Subsequence Sum is identical except you may **restart**: dp[i] = nums[i] + max(0, window max).",
        "Why pop from the back when dp[back] ≤ dp[i]? Argue it in one sentence before reading the step.",
      ]}
    />
  );
}

export const VIZ: Record<string, ComponentType> = {
  "dp-recursion-tree": RecursionTreeViz,
  "dp-house-robber": HouseRobberViz,
  "coin-change": CoinChangeViz,
  "lis-patience": LisViz,
  "min-path-sum": MinPathSumViz,
  "dp-two-strings": TwoStringsViz,
  knapsack: KnapsackViz,
  "stock-state-machine": StockViz,
  "interval-dp": IntervalDpViz,
  "bitmask-dp": BitmaskDpViz,
  "tree-dp-rob": TreeDpViz,
  "jump-game-vi": JumpGameViz,
};
