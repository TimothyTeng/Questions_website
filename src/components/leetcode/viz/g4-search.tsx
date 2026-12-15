"use client";

// Part 4 visuals (first half): backtracking (decision trees, N-Queens, word search, memoised word break)
// and greedy (coin counterexample, jump game levels, gas station, candy two-pass).

import { useMemo, useState, type ComponentType } from "react";
import { ArrayRow, Bars, BoxList, Cell, InputPicker, Label, StepViz, Svg, Var, parseNums, repr, type Frame, type Tone } from "./kit";

function Chips<T extends string | number>({ value, options, onChange }: { value: T; options: { v: T; label: string }[]; onChange: (v: T) => void }) {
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

// ═════════════════════════ Backtracking: subsets / permutations decision tree ═════════════════════════

type TreeMode = "subsets" | "subsets2" | "perms";

const TREE_CODE: Record<TreeMode, string> = {
  subsets: `def subsets(nums):
    res, path = [], []
    def dfs(start):
        res.append(path[:])          # every node is an answer
        for i in range(start, len(nums)):
            path.append(nums[i])     # choose
            dfs(i + 1)               # explore
            path.pop()               # un-choose
    dfs(0)
    return res`,
  subsets2: `def subsetsWithDup(nums):
    nums.sort()
    res, path = [], []
    def dfs(start):
        res.append(path[:])
        for i in range(start, len(nums)):
            if i > start and nums[i] == nums[i - 1]:
                continue             # same value, same level
            path.append(nums[i])
            dfs(i + 1)
            path.pop()
    dfs(0)
    return res`,
  perms: `def permute(nums):
    res, path = [], []
    used = [False] * len(nums)
    def dfs():
        if len(path) == len(nums):
            res.append(path[:])      # only leaves are answers
            return
        for i in range(len(nums)):
            if used[i]:
                continue
            used[i] = True; path.append(nums[i])
            dfs()
            path.pop(); used[i] = False
    dfs()
    return res`,
};

const TREE_LINES: Record<TreeMode, { rec: number[]; choose: number[]; unchoose: number[]; ret: number[]; skip?: number[] }> = {
  subsets: { rec: [4], choose: [6, 7], unchoose: [8], ret: [9, 10] },
  subsets2: { rec: [5], choose: [9, 10], unchoose: [11], ret: [12, 13], skip: [7, 8] },
  perms: { rec: [5, 6, 7], choose: [11, 12], unchoose: [13], ret: [14, 15] },
};

interface TNode {
  id: number;
  parent: number;
  path: number[];
  depth: number;
  edge?: number;
  pruned?: boolean;
}

interface TreeFrame extends Frame {
  n: number;
  cur: number;
  done: number[];
  path: number[];
  res: number[][];
  used: boolean[];
}

function buildTree(mode: TreeMode, input: number[]) {
  const nums = mode === "subsets2" ? [...input].sort((a, b) => a - b) : [...input];
  const n = nums.length;
  const L = TREE_LINES[mode];
  const nodes: TNode[] = [{ id: 0, parent: -1, path: [], depth: 0 }];
  const frames: TreeFrame[] = [];
  const done = new Set<number>();
  const res: number[][] = [];
  const path: number[] = [];
  const used = nums.map(() => false);
  const add = (parent: number, p: number[], edge: number, pruned = false) => {
    const id = nodes.length;
    nodes.push({ id, parent, path: p, depth: nodes[parent].depth + 1, edge, pruned });
    return id;
  };
  const snap = (cur: number, line: number[], msg: string) =>
    frames.push({ n: nodes.length, cur, done: [...done], path: [...path], res: res.map((r) => [...r]), used: [...used], line, msg });

  if (mode === "subsets2") snap(0, [2], `Sort first → ${repr(nums)}, so equal values are adjacent and a duplicate is one comparison away.`);

  const sub = (id: number, start: number) => {
    res.push([...path]);
    snap(id, L.rec, `Record ${repr(path)}. In subsets **every node** of the tree is an answer, not just the leaves.`);
    for (let i = start; i < n; i++) {
      if (mode === "subsets2" && i > start && nums[i] === nums[i - 1]) {
        const p = add(id, [...path, nums[i]], nums[i], true);
        done.add(p);
        snap(id, L.skip!, `nums[${i}] = ${nums[i]} equals nums[${i - 1}] **at the same level** (i > start): its subtree would rebuild the one we just finished. Prune it.`);
        continue;
      }
      path.push(nums[i]);
      const c = add(id, [...path], nums[i]);
      snap(c, L.choose, `Choose nums[${i}] = ${nums[i]} → path ${repr(path)}. Explore with start = ${i + 1}: only later indices, so [1,2] and [2,1] can't both appear.`);
      sub(c, i + 1);
      path.pop();
      done.add(c);
      snap(id, L.unchoose, `Back up: un-choose ${nums[i]} → path ${repr(path)}. The next loop iteration tries a sibling.`);
    }
  };

  const perm = (id: number) => {
    if (path.length === n) {
      res.push([...path]);
      snap(id, L.rec, `Path has all ${n} numbers → record ${repr(path)} and return. In permutations only **leaves** are answers.`);
      return;
    }
    for (let i = 0; i < n; i++) {
      if (used[i]) continue;
      used[i] = true;
      path.push(nums[i]);
      const c = add(id, [...path], nums[i]);
      snap(c, L.choose, `Choose nums[${i}] = ${nums[i]} and set used[${i}] = True → path ${repr(path)}. Indices already used are skipped by lines 9–10.`);
      perm(c);
      path.pop();
      used[i] = false;
      done.add(c);
      snap(id, L.unchoose, `Un-choose ${nums[i]}: pop it and clear used[${i}] so a later sibling branch may use it.`);
    }
  };

  if (mode === "perms") perm(0);
  else sub(0, 0);
  done.add(0);
  snap(
    0,
    L.ret,
    mode === "perms"
      ? `Done: ${res.length} permutations ($${n}!$), from a tree of ${nodes.length} nodes. Work is $O(n \\cdot n!)$ — fine only for $n \\le 8$ or so.`
      : mode === "subsets"
        ? `Done: ${res.length} = $2^{${n}}$ subsets, one per node. Work is $O(n \\cdot 2^n)$ — fine up to $n \\approx 20$.`
        : `Done: ${res.length} unique subsets. Each ✂ is a whole subtree we never built.`,
  );
  return { nodes, frames };
}

function treeXs(nodes: TNode[]) {
  const kids: number[][] = nodes.map(() => []);
  nodes.forEach((nd) => nd.parent >= 0 && kids[nd.parent].push(nd.id));
  const xs: number[] = new Array(nodes.length).fill(0);
  let leaf = 0;
  const rec = (id: number) => {
    if (!kids[id].length) {
      xs[id] = leaf++;
      return;
    }
    kids[id].forEach(rec);
    xs[id] = (xs[kids[id][0]] + xs[kids[id][kids[id].length - 1]]) / 2;
  };
  rec(0);
  return { xs, leaves: Math.max(leaf, 1) };
}

export function SubsetsTreeViz() {
  const [mode, setMode] = useState<TreeMode>("subsets");
  const [input, setInput] = useState("1, 2, 3");
  const nums = useMemo(() => {
    const a = parseNums(input, mode === "perms" ? 3 : 4).map((x) => Math.max(-9, Math.min(9, x)));
    return a.length ? a : [1, 2, 3];
  }, [input, mode]);
  const { nodes, frames } = useMemo(() => buildTree(mode, nums), [mode, nums]);
  const lay = useMemo(() => treeXs(nodes), [nodes]);
  const maxDepth = Math.max(...nodes.map((x) => x.depth));
  const W = 560;
  const LH = 62;
  const H = 30 + maxDepth * LH + 26;
  const sp = (W - 20) / lay.leaves;
  const px = (id: number) => 10 + (lay.xs[id] + 0.5) * sp;
  const py = (id: number) => 24 + nodes[id].depth * LH;
  const isAns = (nd: TNode) => mode !== "perms" || nd.path.length === nums.length;
  return (
    <StepViz
      title="The recursion tree of subsets / permutations"
      frames={frames}
      code={TREE_CODE[mode]}
      inputs={
        <>
          <Chips
            value={mode}
            onChange={setMode}
            options={[
              { v: "subsets", label: "Subsets" },
              { v: "subsets2", label: "Subsets II (duplicates)" },
              { v: "perms", label: "Permutations" },
            ]}
          />
          <InputPicker
            value={input}
            onChange={setInput}
            presets={[
              { label: "1,2,3", value: "1, 2, 3" },
              { label: "1,2,2", value: "1, 2, 2" },
              { label: "1,2,3,4", value: "1, 2, 3, 4" },
            ]}
            placeholder={mode === "perms" ? "up to 3 numbers" : "up to 4 numbers"}
          />
        </>
      }
      draw={(f) => {
        const doneSet = new Set(f.done);
        const vis = nodes.slice(0, f.n);
        return (
          <Svg w={W} h={H}>
            {vis.map((nd) =>
              nd.parent < 0 ? null : (
                <g key={`e${nd.id}`}>
                  <line
                    x1={px(nd.parent)}
                    y1={py(nd.parent) + 12}
                    x2={px(nd.id)}
                    y2={py(nd.id) - 12}
                    stroke={nd.pruned ? "var(--bad)" : "var(--muted)"}
                    strokeDasharray={nd.pruned ? "4 3" : undefined}
                    strokeWidth={1.5}
                  />
                  <Label x={(px(nd.parent) + px(nd.id)) / 2 + (px(nd.id) < px(nd.parent) ? -6 : 6)} y={(py(nd.parent) + py(nd.id)) / 2 + 4} anchor={px(nd.id) < px(nd.parent) ? "end" : "start"} size={10} color={nd.pruned ? "var(--bad)" : "var(--accent)"} bold>
                    {nd.pruned ? `✂${nd.edge}` : `+${nd.edge}`}
                  </Label>
                </g>
              ),
            )}
            {vis.map((nd) => {
              const label = nd.path.length ? nd.path.join(",") : "∅";
              const bw = Math.min(sp - 4, 14 + 7.5 * label.length);
              const tone: Tone = nd.pruned ? "bad" : nd.id === f.cur ? "cur" : doneSet.has(nd.id) ? (isAns(nd) ? "good" : "dim") : "win";
              return <Cell key={nd.id} x={px(nd.id) - bw / 2} y={py(nd.id) - 12} w={bw} h={24} text={label} tone={tone} fontSize={11} r={12} />;
            })}
          </Svg>
        );
      }}
      readout={(f) => (
        <>
          <Var name="path" value={repr(f.path)} />
          {mode === "perms" && <Var name="used" value={repr(f.used)} />}
          <Var name={`res (${f.res.length})`} value={repr(f.res)} tone="good" />
        </>
      )}
      tasks={[
        "Predict: how many nodes does the **Subsets** tree have for 4 numbers? Every node is one subset.",
        "Switch to **Subsets II** with `1,2,2`: find the ✂ branch. Why is `i > start` (not `i > 0`) the right condition?",
        "In **Permutations**, why does the loop start from 0 each time instead of from `start`?",
      ]}
    />
  );
}

// ═════════════════════════ Backtracking: N-Queens ═════════════════════════

const QUEENS_CODE = `def solveNQueens(n):
    cols, d1, d2 = set(), set(), set()
    board, res = [-1] * n, []
    def place(r):
        if r == n:
            res.append(board[:])
            return
        for c in range(n):
            if c in cols or r - c in d1 or r + c in d2:
                continue            # attacked: prune
            cols.add(c); d1.add(r - c); d2.add(r + c); board[r] = c
            place(r + 1)
            cols.remove(c); d1.remove(r - c); d2.remove(r + c)
    place(0)
    return res`;

interface QFrame extends Frame {
  q: number[];
  row: number;
  dead?: boolean;
  placedNow?: boolean;
  sols: number[][];
  nodes: number;
  cols: number[];
  d1: number[];
  d2: number[];
}

function queensFrames(n: number, firstOnly: boolean): QFrame[] {
  const f: QFrame[] = [];
  const q: number[] = [];
  const sols: number[][] = [];
  const cols = new Set<number>();
  const d1 = new Set<number>();
  const d2 = new Set<number>();
  let nodes = 0;
  let stop = false;
  let truncated = false;
  const snap = (row: number, line: number[], msg: string, extra: Partial<QFrame> = {}) =>
    f.push({ q: [...q], row, sols: sols.map((s) => [...s]), nodes, cols: [...cols], d1: [...d1], d2: [...d2], line, msg, ...extra });
  snap(0, [2, 3], "Empty board. One queen per row, placed top to bottom, so only **columns** and **diagonals** need tracking: a ↘ diagonal has constant $r-c$, a ↙ diagonal constant $r+c$.");
  const place = (r: number) => {
    if (f.length > 650) {
      stop = truncated = true;
      return;
    }
    if (r === n) {
      sols.push([...q]);
      snap(r, [5, 6, 7], `All ${n} rows filled → solution #${sols.length}: queen columns ${repr(q)}.`);
      if (firstOnly) stop = true;
      return;
    }
    const attacked: number[] = [];
    for (let c = 0; c < n; c++) if (cols.has(c) || d1.has(r - c) || d2.has(r + c)) attacked.push(c);
    let placed = false;
    for (let c = 0; c < n; c++) {
      if (cols.has(c) || d1.has(r - c) || d2.has(r + c)) continue;
      placed = true;
      cols.add(c);
      d1.add(r - c);
      d2.add(r + c);
      q.push(c);
      nodes++;
      snap(r, [11], `Row ${r}: column ${c} is safe${attacked.length ? ` (columns ${attacked.join(", ")} are attacked, $O(1)$ set checks)` : ""} → place a queen and mark its column and both diagonals.`, { placedNow: true });
      place(r + 1);
      if (stop) return;
      q.pop();
      cols.delete(c);
      d1.delete(r - c);
      d2.delete(r + c);
      snap(r, [13], `Back in row ${r}: lift the queen from column ${c}, free its column and diagonals, try the next column.`);
    }
    if (!placed) snap(r, [9, 10], `Row ${r}: **every** column is attacked → dead end. Return, and row ${r - 1} tries its next column.`, { dead: true });
  };
  place(0);
  snap(
    -1,
    [14, 15],
    truncated
      ? `Stopped after ${f.length} steps to keep the animation short — ${sols.length} solution(s) so far.`
      : firstOnly
        ? `First solution found after placing only ${nodes} queens.`
        : `Search complete: **${sols.length} solutions**, ${nodes} queens placed in total. Blindly trying every board would be $${n}^{${n}} = ${n ** n}$ placements.`,
  );
  return f;
}

export function NQueensViz() {
  const [n, setN] = useState(4);
  const [first, setFirst] = useState(false);
  const frames = useMemo(() => queensFrames(n, first), [n, first]);
  const cs = Math.min(48, 264 / n);
  const ox = 28;
  const oy = 26;
  return (
    <StepViz
      title="N-Queens: place, prune, backtrack"
      frames={frames}
      code={QUEENS_CODE}
      inputs={
        <div className="row" style={{ gap: 14 }}>
          <Chips value={n} onChange={setN} options={[4, 5, 6].map((v) => ({ v, label: `n = ${v}` }))} />
          <Chips
            value={first ? "first" : "all"}
            onChange={(v) => setFirst(v === "first")}
            options={[
              { v: "all", label: "all solutions" },
              { v: "first", label: "stop at first" },
            ]}
          />
        </div>
      }
      draw={(f) => {
        const attacked = (r: number, c: number) => f.q.some((qc, qr) => qr !== r && (qc === c || qr - qc === r - c || qr + qc === r + c));
        const cells = [];
        for (let r = 0; r < n; r++)
          for (let c = 0; c < n; c++) {
            const isQ = f.q[r] === c;
            let tone: Tone = (r + c) % 2 ? "dim" : "none";
            let text = "";
            if (isQ) {
              tone = f.placedNow && r === f.q.length - 1 ? "cur" : "done";
              text = "♛";
            } else if (r >= f.q.length && attacked(r, c)) tone = "bad";
            else if (r === f.row && r >= f.q.length) tone = "good";
            if (f.dead && r === f.row) tone = "bad";
            cells.push(<Cell key={`${r}-${c}`} x={ox + c * cs} y={oy + r * cs} w={cs - 1} h={cs - 1} r={2} tone={tone} text={text} fontSize={cs * 0.5} />);
          }
        const mini = 64;
        const shown = f.sols.slice(0, 9);
        const H = Math.max(oy + n * cs + 16, 40 + Math.ceil(Math.max(shown.length, 1) / 3) * (mini + 14));
        return (
          <Svg w={560} h={H}>
            {Array.from({ length: n }, (_, i) => (
              <g key={i}>
                <Label x={ox + i * cs + cs / 2} y={oy - 8} anchor="middle" size={10}>
                  {i}
                </Label>
                <Label x={ox - 8} y={oy + i * cs + cs / 2 + 4} anchor="end" size={10} color={i === f.row ? "var(--accent)" : "var(--muted)"} bold={i === f.row}>
                  {i}
                </Label>
              </g>
            ))}
            {cells}
            <Label x={312} y={18} size={11} bold>
              solutions found ({f.sols.length})
            </Label>
            {shown.map((s, k) => {
              const bx = 312 + (k % 3) * (mini + 12);
              const by = 28 + Math.floor(k / 3) * (mini + 14);
              const m = mini / n;
              return (
                <g key={k}>
                  {s.map((qc, qr) =>
                    Array.from({ length: n }, (_, c) => (
                      <rect key={`${qr}-${c}`} x={bx + c * m} y={by + qr * m} width={m - 0.5} height={m - 0.5} fill={qc === c ? "var(--good)" : (qr + c) % 2 ? "var(--surface-2)" : "var(--surface)"} stroke="var(--border)" strokeWidth={0.5} />
                    )),
                  )}
                </g>
              );
            })}
          </Svg>
        );
      }}
      readout={(f) => (
        <>
          <Var name="cols" value={repr(new Set(f.cols))} />
          <Var name="d1 (r−c)" value={repr(new Set(f.d1))} />
          <Var name="d2 (r+c)" value={repr(new Set(f.d2))} />
          <Var name="queens placed" value={f.nodes} />
          <Var name="solutions" value={f.sols.length} tone="good" />
        </>
      )}
      tasks={[
        "Red cells are attacked; green cells in the current row are the only candidates. Predict where row 1 goes on $n = 4$.",
        "Find the first **dead end** on $n = 4$. Which earlier choice gets undone because of it?",
        "Compare **queens placed** for $n = 6$ against $6^6 = 46656$: that gap is what pruning buys.",
      ]}
    />
  );
}

// ═════════════════════════ Backtracking: Word Search on a grid ═════════════════════════

const WS_BOARD = ["ABCE", "SFCS", "ADEE"];

const WS_CODE = `def exist(board, word):
    R, C = len(board), len(board[0])
    def dfs(r, c, k):
        if k == len(word):
            return True
        if not (0 <= r < R and 0 <= c < C) or board[r][c] != word[k]:
            return False
        board[r][c] = "#"           # mark: on the current path
        found = (dfs(r + 1, c, k + 1) or dfs(r - 1, c, k + 1) or
                 dfs(r, c + 1, k + 1) or dfs(r, c - 1, k + 1))
        board[r][c] = word[k]       # unmark: backtrack
        return found
    return any(dfs(r, c, 0) for r in range(R) for c in range(C))`;

interface WSFrame extends Frame {
  path: [number, number][];
  cur: [number, number] | null;
  bad: [number, number] | null;
  k: number;
  found?: boolean;
}

function wordSearchFrames(word: string): WSFrame[] {
  const b = WS_BOARD.map((r) => r.split(""));
  const R = b.length;
  const C = b[0].length;
  const f: WSFrame[] = [];
  const path: [number, number][] = [];
  const snap = (line: number[], msg: string, k: number, cur: [number, number] | null = null, bad: [number, number] | null = null, found?: boolean) =>
    f.push({ path: path.map((p) => [...p] as [number, number]), cur, bad, k, line, msg, found });
  const dfs = (r: number, c: number, k: number): boolean => {
    if (f.length > 450) return false;
    if (k === word.length) {
      snap([4, 5], `k = ${k} = len(word): every letter matched along a simple path → **True**.`, k, null, null, true);
      return true;
    }
    if (r < 0 || r >= R || c < 0 || c >= C) return false;
    if (b[r][c] !== word[k]) {
      snap([6, 7], b[r][c] === "#" ? `(${r},${c}) is already on the path (marked #) → False. Marking is what stops a cell being reused.` : `(${r},${c}) holds '${b[r][c]}' but word[${k}] = '${word[k]}' → False.`, k, null, [r, c]);
      return false;
    }
    b[r][c] = "#";
    path.push([r, c]);
    snap([8], `(${r},${c}) = '${word[k]}' matches word[${k}] → mark it '#' and try its 4 neighbours (down, up, right, left).`, k + 1, [r, c]);
    const found = dfs(r + 1, c, k + 1) || dfs(r - 1, c, k + 1) || dfs(r, c + 1, k + 1) || dfs(r, c - 1, k + 1);
    b[r][c] = word[k];
    path.pop();
    if (!found) snap([11, 12], `Every direction from (${r},${c}) failed → restore '${word[k]}' (un-choose) and return False, so other paths may use this cell.`, k, null, [r, c]);
    return found;
  };
  snap([13], `Try every cell whose letter is word[0] = '${word[0]}' as a start.`, 0);
  for (let r = 0; r < R; r++)
    for (let c = 0; c < C; c++) {
      if (b[r][c] !== word[0]) continue;
      snap([13], `Start a DFS at (${r},${c}).`, 0, [r, c]);
      if (dfs(r, c, 0)) {
        snap([13], `Found **${word}** → return True. (Path cells were restored on the way back up.)`, word.length, null, null, true);
        return f;
      }
    }
  snap([13], `No start cell works → **False**.`, 0, null, null, false);
  return f;
}

export function WordSearchViz() {
  const [input, setInput] = useState("ABCCED");
  const word = useMemo(() => input.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 8) || "ABCCED", [input]);
  const frames = useMemo(() => wordSearchFrames(word), [word]);
  const cs = 52;
  const ox = 20;
  const oy = 24;
  const cx = (c: number) => ox + c * cs + cs / 2;
  const cy = (r: number) => oy + r * cs + cs / 2;
  return (
    <StepViz
      title="Word Search: mark, explore 4 ways, unmark"
      frames={frames}
      code={WS_CODE}
      inputs={
        <InputPicker
          value={word}
          onChange={setInput}
          presets={[
            { label: "ABCCED", value: "ABCCED" },
            { label: "SEE", value: "SEE" },
            { label: "ABCB", value: "ABCB" },
          ]}
          placeholder="word (A–Z)"
        />
      }
      draw={(f) => {
        const onPath = (r: number, c: number) => f.path.findIndex(([pr, pc]) => pr === r && pc === c);
        return (
          <Svg w={560} h={210}>
            {WS_BOARD.map((row, r) =>
              row.split("").map((ch, c) => {
                const k = onPath(r, c);
                const isCur = f.cur && f.cur[0] === r && f.cur[1] === c;
                const isBad = f.bad && f.bad[0] === r && f.bad[1] === c;
                const tone: Tone = isCur ? "cur" : isBad ? "bad" : k >= 0 ? (f.found ? "good" : "win") : "none";
                return <Cell key={`${r}-${c}`} x={ox + c * cs + 2} y={oy + r * cs + 2} w={cs - 4} h={cs - 4} text={k >= 0 && !isCur ? "#" : ch} tone={tone} fontSize={18} />;
              }),
            )}
            {f.path.slice(1).map(([r, c], i) => {
              const [pr, pc] = f.path[i];
              return <line key={i} x1={cx(pc)} y1={cy(pr)} x2={cx(pc) + (cx(c) - cx(pc)) * 0.62} y2={cy(pr) + (cy(r) - cy(pr)) * 0.62} stroke="var(--accent)" strokeWidth={2.5} markerEnd="url(#lc-arrow-acc)" />;
            })}
            <Label x={260} y={34} size={11} bold>
              word
            </Label>
            <ArrayRow values={word.split("")} x={260} y={46} cw={32} ch={32} gap={3} tone={(i) => (i < f.k ? (f.found ? "done" : "good") : i === f.k ? "win" : "none")} pointers={f.k < word.length ? [{ i: f.k, label: "k" }] : []} />
            <Label x={260} y={150} size={11}>
              # = on the current path (can&apos;t be reused)
            </Label>
          </Svg>
        );
      }}
      readout={(f) => (
        <>
          <Var name="k (letters matched)" value={f.k} />
          <Var name="path" value={f.path.map(([r, c]) => `(${r},${c})`).join(" → ") || "—"} />
          {f.found !== undefined && <Var name="result" value={f.found ? "True" : "False"} tone={f.found ? "good" : "bad"} />}
        </>
      )}
      tasks={[
        "Run **ABCB**: the B at (0,1) is needed twice. Which line stops the path reusing it?",
        "Run **ABCCED** and find a step where the search backs out of a wrong C. What gets restored?",
        "Worst case is $O(R \\cdot C \\cdot 3^{L})$: why 3 and not 4 after the first letter?",
      ]}
    />
  );
}

// ═════════════════════════ Backtracking → DP: Word Break with / without memo ═════════════════════════

const WB_CODE = `def wordBreak(s, words):
    memo = {}
    def can(i):
        if i == len(s):
            return True
        if i in memo:               # memo ON only
            return memo[i]
        ok = False
        for w in words:
            if s.startswith(w, i) and can(i + len(w)):
                ok = True
                break
        memo[i] = ok                # memo ON only
        return ok
    return can(0)`;

interface WBFrame extends Frame {
  stack: number[];
  memo: Record<number, boolean>;
  cur: number;
  calls: number;
  perIndex: number[];
  span?: [number, number];
  result?: boolean;
}

function wordBreakFrames(s: string, words: string[], memoOn: boolean): WBFrame[] {
  const f: WBFrame[] = [];
  const stack: number[] = [];
  const memo: Record<number, boolean> = {};
  const perIndex = new Array(s.length + 1).fill(0);
  let calls = 0;
  let truncated = false;
  const snap = (cur: number, line: number[], msg: string, span?: [number, number], result?: boolean) =>
    f.push({ stack: [...stack], memo: { ...memo }, cur, calls, perIndex: [...perIndex], line, msg, span, result });
  const can = (i: number, via?: string, from?: number): boolean => {
    if (f.length > 420) {
      truncated = true;
      return false;
    }
    calls++;
    perIndex[i]++;
    stack.push(i);
    snap(i, [3], `${via !== undefined ? `'${via}' matches at ${from}, so ` : ""}call **can(${i})**: can s[${i}:] = '${s.slice(i)}' be split?${perIndex[i] > 1 ? ` This is call #${perIndex[i]} for i = ${i}.` : ""}`, via !== undefined && from !== undefined ? [from, i] : undefined);
    if (i === s.length) {
      snap(i, [4, 5], `Reached the end of s → True.`);
      stack.pop();
      return true;
    }
    if (memoOn && i in memo) {
      snap(i, [6, 7], `**Memo hit**: can(${i}) = ${memo[i] ? "True" : "False"} was already computed — return it without exploring again.`);
      stack.pop();
      return memo[i];
    }
    let ok = false;
    for (const w of words) {
      if (s.startsWith(w, i) && can(i + w.length, w, i)) {
        ok = true;
        break;
      }
      if (truncated) return false;
    }
    if (memoOn) memo[i] = ok;
    snap(i, memoOn ? [13, 14] : [14], `can(${i}) = **${ok ? "True" : "False"}**${memoOn ? " — stored in memo" : " — forgotten as soon as we return (no memo)"}.`);
    stack.pop();
    return ok;
  };
  const ans = can(0);
  snap(
    0,
    [15],
    truncated
      ? `Stopped after ${f.length} steps with ${calls} calls and still going — without memo this grows exponentially. Turn memo **on**.`
      : `Answer **${ans ? "True" : "False"}** after **${calls} calls**. ${memoOn ? `With memo each i is expanded once: $O(n \\cdot |words|)$ calls at most.` : "Without memo the same suffixes are re-solved again and again — look at the ×counts."}`,
    undefined,
    ans,
  );
  return f;
}

export function WordBreakMemoViz() {
  const [input, setInput] = useState("aaaaaaab | a, aa, aaa");
  const [memoOn, setMemoOn] = useState(false);
  const { s, words } = useMemo(() => {
    const [a, b = ""] = input.split("|");
    const str = a.trim().toLowerCase().replace(/[^a-z]/g, "").slice(0, 10) || "aaaaaaab";
    const ws = b
      .split(/[,\s]+/)
      .map((w) => w.toLowerCase().replace(/[^a-z]/g, ""))
      .filter(Boolean)
      .slice(0, 6);
    return { s: str, words: ws.length ? ws : ["a", "aa", "aaa"] };
  }, [input]);
  const frames = useMemo(() => wordBreakFrames(s, words, memoOn), [s, words, memoOn]);
  const n = s.length;
  const cw = Math.min(44, 520 / (n + 1) - 4);
  const ox = 16;
  const cx = (i: number) => ox + i * (cw + 4);
  return (
    <StepViz
      title="Word Break: exponential search vs memoised"
      frames={frames}
      code={WB_CODE}
      inputs={
        <>
          <Chips
            value={memoOn ? "on" : "off"}
            onChange={(v) => setMemoOn(v === "on")}
            options={[
              { v: "off", label: "memo off (plain backtracking)" },
              { v: "on", label: "memo on (top-down DP)" },
            ]}
          />
          <InputPicker
            value={input}
            onChange={setInput}
            presets={[
              { label: "aaaaaaab", value: "aaaaaaab | a, aa, aaa" },
              { label: "catsanddog", value: "catsanddog | cat, cats, and, sand, dog" },
              { label: "leetcode", value: "leetcode | leet, code" },
            ]}
            placeholder="s | word1, word2"
          />
        </>
      }
      draw={(f) => {
        const onStack = new Set(f.stack);
        const tone = (i: number): Tone => (i === f.cur ? "cur" : memoOn && i in f.memo ? (f.memo[i] ? "good" : "bad") : onStack.has(i) ? "win" : "none");
        return (
          <Svg w={560} h={200}>
            {[...s.split(""), "end"].map((ch, i) => (
              <g key={i}>
                <Cell x={cx(i)} y={40} w={cw} h={36} text={ch} tone={tone(i)} fontSize={i === n ? 10 : 15} />
                <Label x={cx(i) + cw / 2} y={34} anchor="middle" size={10}>
                  {i}
                </Label>
                {f.perIndex[i] > 0 && (
                  <Label x={cx(i) + cw / 2} y={92} anchor="middle" size={11} bold color={f.perIndex[i] > 1 ? "var(--bad)" : "var(--muted)"}>
                    ×{f.perIndex[i]}
                  </Label>
                )}
              </g>
            ))}
            {f.span && <rect x={cx(f.span[0]) - 2} y={37} width={cx(f.span[1]) - cx(f.span[0])} height={42} rx={6} fill="none" stroke="var(--t-cx)" strokeWidth={2.5} />}
            <Label x={ox} y={110} size={10}>
              ×k = times can(i) was called
            </Label>
            <BoxList x={ox} y={136} items={f.stack.map((i) => `can(${i})`)} label="call stack (bottom → top)" cw={Math.min(56, 520 / Math.max(f.stack.length, 1) - 3)} ch={26} fontSize={10} tone={(k) => (k === f.stack.length - 1 ? "cur" : "win")} />
            <Label x={548} y={22} anchor="end" size={14} bold color="var(--accent)">
              calls: {f.calls}
            </Label>
          </Svg>
        );
      }}
      readout={(f) => (
        <>
          <Var name="calls so far" value={f.calls} tone={f.calls > 30 ? "bad" : undefined} />
          {memoOn && <Var name="memo" value={repr(new Map(Object.entries(f.memo).map(([k, v]) => [Number(k), v])))} />}
          {f.result !== undefined && <Var name="answer" value={f.result ? "True" : "False"} tone={f.result ? "good" : "bad"} />}
        </>
      )}
      tasks={[
        "Run **aaaaaaab** with memo **off** and note the final call count. Predict the count with memo **on**, then check.",
        "The state of `can` is just `i`. Why is that enough information to cache the answer?",
        "Which word list makes `catsanddog` explore a dead branch first? (Order of `words` matters for the path, not the answer.)",
      ]}
    />
  );
}

// ═════════════════════════ Greedy: coin change counterexample ═════════════════════════

const COIN_CODE = `def greedy_coins(coins, amount):
    coins.sort(reverse=True)
    used = []
    for c in coins:
        while amount >= c:
            amount -= c
            used.append(c)      # biggest coin that fits
    return used if amount == 0 else None`;

interface CoinFrame extends Frame {
  used: number[];
  rem: number;
  c?: number;
  opt?: number[] | null;
  verdict?: "fail" | "ok" | "stuck";
}

function optimalCoins(coins: number[], amount: number): number[] | null {
  const dp: (number[] | null)[] = new Array(amount + 1).fill(null);
  dp[0] = [];
  for (let a = 1; a <= amount; a++)
    for (const c of coins) {
      const prev = a >= c ? dp[a - c] : null;
      if (prev && (!dp[a] || prev.length + 1 < dp[a]!.length)) dp[a] = [...prev, c];
    }
  return dp[amount] ? [...dp[amount]!].sort((x, y) => y - x) : null;
}

function coinFrames(coinsIn: number[], amount: number): CoinFrame[] {
  const coins = [...new Set(coinsIn)].sort((a, b) => b - a);
  const f: CoinFrame[] = [];
  const used: number[] = [];
  let rem = amount;
  f.push({ used: [], rem, line: [2, 3], msg: `Greedy rule: always take the **largest** coin that still fits. Coins sorted: ${repr(coins)}.` });
  for (const c of coins) {
    if (rem < c) {
      if (rem > 0) f.push({ used: [...used], rem, c, line: [4, 5], msg: `${c} > remaining ${rem}: move to the next coin.` });
      continue;
    }
    while (rem >= c) {
      rem -= c;
      used.push(c);
      f.push({ used: [...used], rem, c, line: [5, 6, 7], msg: `Take **${c}**. Remaining = ${rem}.` });
    }
  }
  const opt = optimalCoins(coins, amount);
  let verdict: CoinFrame["verdict"];
  let msg: string;
  if (rem !== 0) {
    verdict = "stuck";
    msg = opt ? `Greedy is **stuck** with ${rem} left, yet ${repr(opt)} pays it exactly. Greedy isn't even feasible here.` : `Greedy is stuck with ${rem} left — and no combination pays ${amount}.`;
  } else if (opt && opt.length < used.length) {
    verdict = "fail";
    msg = `Greedy used **${used.length}** coins; the optimum (DP) uses **${opt.length}**: ${repr(opt)}. **Greedy fails** — no exchange argument holds for these coins, so use DP (Coin Change).`;
  } else {
    verdict = "ok";
    msg = `Greedy matches the optimum (${used.length} coins). These coins happen to be "canonical" — but one passing example proves nothing; you need an exchange argument.`;
  }
  f.push({ used: [...used], rem, opt, verdict, line: [8], msg });
  return f;
}

export function CoinGreedyViz() {
  const [input, setInput] = useState("1, 3, 4 | 6");
  const { coins, amount } = useMemo(() => {
    const [a, b = ""] = input.split("|");
    const cs = parseNums(a, 6).filter((x) => x > 0 && x <= 40);
    const am = parseNums(b, 1)[0];
    return { coins: cs.length ? cs : [1, 3, 4], amount: am && am > 0 ? Math.min(am, 60) : 6 };
  }, [input]);
  const frames = useMemo(() => coinFrames(coins, amount), [coins, amount]);
  const ox = 90;
  const scale = (540 - ox) / amount;
  const row = (y: number, items: number[], tone: Tone, label: string) => {
    let x = ox;
    return (
      <g>
        <Label x={10} y={y + 22} size={12} bold>
          {label}
        </Label>
        <rect x={ox} y={y} width={amount * scale} height={34} rx={4} fill="none" stroke="var(--border)" strokeDasharray="4 3" />
        {items.map((c, k) => {
          const cell = <Cell key={k} x={x} y={y} w={c * scale - 2} h={34} text={c * scale > 16 ? c : ""} tone={tone} r={4} fontSize={13} />;
          x += c * scale;
          return cell;
        })}
      </g>
    );
  };
  return (
    <StepViz
      title="Greedy coin change — and why it can fail"
      frames={frames}
      code={COIN_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "1,3,4 → 6", value: "1, 3, 4 | 6" },
            { label: "1,7,10 → 14", value: "1, 7, 10 | 14" },
            { label: "2,5 → 6", value: "2, 5 | 6" },
            { label: "US coins → 63", value: "1, 5, 10, 25 | 63" },
          ]}
          placeholder="coins | amount"
        />
      }
      draw={(f) => (
        <Svg w={560} h={190}>
          <Label x={ox} y={20} size={11}>
            amount = {amount}
          </Label>
          {row(30, f.used, f.verdict === "fail" || f.verdict === "stuck" ? "bad" : "win", `greedy (${f.used.length})`)}
          {f.opt !== undefined && row(84, f.opt ?? [], "good", f.opt ? `optimal (${f.opt.length})` : "optimal: none")}
          <BoxList x={ox} y={146} items={[...new Set(coins)].sort((a, b) => b - a)} label="coins (largest first)" tone={(i) => ([...new Set(coins)].sort((a, b) => b - a)[i] === f.c ? "cur" : "win")} />
        </Svg>
      )}
      readout={(f) => (
        <>
          <Var name="remaining" value={f.rem} />
          <Var name="greedy" value={repr(f.used)} tone={f.verdict === "ok" ? "good" : f.verdict ? "bad" : undefined} />
          {f.opt !== undefined && <Var name="optimal" value={repr(f.opt)} tone="good" />}
        </>
      )}
      tasks={[
        "Run **1,3,4 → 6**. Which first choice locks greedy into a worse answer?",
        "Run **US coins → 63**: greedy is optimal there. Can you find an amount where it isn't? (You can't — that coin system is canonical.)",
        "Find your own counterexample: try `1, 6, 9 | 12`.",
      ]}
    />
  );
}

// ═════════════════════════ Greedy: Jump Game II as BFS levels ═════════════════════════

const JUMP_CODE = `def jump(nums):
    jumps, end, far = 0, 0, 0
    for i in range(len(nums) - 1):
        far = max(far, i + nums[i])
        if i == end:            # scanned this whole level
            if far == i:
                return -1       # stuck (Jump Game I: False)
            jumps += 1
            end = far           # next level ends at far
    return jumps`;

interface JumpFrame extends Frame {
  i: number;
  end: number;
  far: number;
  jumps: number;
  lvl: (number | null)[];
  stuck?: boolean;
  done?: boolean;
}

function jumpFrames(nums: number[]): JumpFrame[] {
  const n = nums.length;
  const f: JumpFrame[] = [];
  const lvl: (number | null)[] = nums.map((_, k) => (k === 0 ? 0 : null));
  let jumps = 0;
  let end = 0;
  let far = 0;
  const snap = (i: number, line: number[], msg: string, extra: Partial<JumpFrame> = {}) => f.push({ i, end, far, jumps, lvl: [...lvl], line, msg, ...extra });
  snap(-1, [2], "Think BFS without a queue: **level 0** is index 0. A level is the contiguous range of indices reachable with that many jumps.");
  for (let i = 0; i < n - 1; i++) {
    const before = far;
    far = Math.max(far, i + nums[i]);
    snap(i, [3, 4], `From i = ${i} you can reach up to ${i + nums[i]}. ${far > before ? `far grows to **${far}**.` : `far stays ${far}.`}`);
    if (i === end) {
      if (far === i) {
        snap(i, [5, 6, 7], `i reached the end of level ${jumps}, but far = ${far} = i: nothing beyond is reachable. **Stuck.**`, { stuck: true });
        return f;
      }
      const old = end;
      jumps++;
      end = far;
      for (let j = old + 1; j <= Math.min(end, n - 1); j++) lvl[j] = jumps;
      snap(i, [5, 8, 9], `i = end: level ${jumps - 1} is fully scanned, so one more jump is unavoidable. **Level ${jumps}** = indices ${old + 1}…${Math.min(end, n - 1)}.`);
    }
  }
  snap(-1, [10], `Loop ends at index ${n - 2} (we never jump *from* the last index). Minimum jumps = **${jumps}**, in one $O(n)$ pass.`, { done: true });
  return f;
}

export function JumpGameViz() {
  const [input, setInput] = useState("2, 3, 1, 1, 4");
  const nums = useMemo(() => {
    const a = parseNums(input, 12).map((x) => Math.max(0, Math.min(x, 9)));
    return a.length >= 2 ? a : [2, 3, 1, 1, 4];
  }, [input]);
  const frames = useMemo(() => jumpFrames(nums), [nums]);
  const cw = Math.min(42, (540 - 4 * nums.length) / nums.length);
  const ox = 10;
  const oy = 110;
  const cx = (i: number) => ox + i * (cw + 4) + cw / 2;
  return (
    <StepViz
      title="Jump Game II: levels of reach"
      frames={frames}
      code={JUMP_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "2,3,1,1,4", value: "2, 3, 1, 1, 4" },
            { label: "all ones", value: "1, 1, 1, 1, 1, 1" },
            { label: "long jumps", value: "4, 1, 1, 3, 1, 1, 1, 2, 1" },
            { label: "stuck", value: "3, 2, 1, 0, 4" },
          ]}
          placeholder="jump lengths"
        />
      }
      draw={(f) => {
        const tone = (k: number): Tone => (k === f.i ? "cur" : f.stuck && k > f.far ? "bad" : f.lvl[k] === null ? (k <= f.far ? "warn" : "none") : f.lvl[k]! % 2 ? "alt" : "win");
        const reachTo = f.i >= 0 ? Math.min(f.i + nums[f.i], nums.length - 1) : -1;
        return (
          <Svg w={560} h={200}>
            {f.i >= 0 && reachTo > f.i && (
              <path d={`M ${cx(f.i)} ${oy - 16} Q ${(cx(f.i) + cx(reachTo)) / 2} ${oy - 16 - Math.min(70, 18 * (reachTo - f.i))} ${cx(reachTo)} ${oy - 16}`} fill="none" stroke="var(--accent)" strokeWidth={2} markerEnd="url(#lc-arrow-acc)" />
            )}
            <ArrayRow
              values={nums}
              x={ox}
              y={oy}
              cw={cw}
              tone={tone}
              pointers={[...(f.i >= 0 ? [{ i: f.i, label: "i" }] : []), { i: Math.min(f.end, nums.length - 1), label: "end", tone: "alt" as const }, { i: Math.min(f.far, nums.length - 1), label: f.far > nums.length - 1 ? "far→" : "far", tone: "good" as const }]}
            />
            {f.lvl.map((l, k) =>
              l === null ? null : (
                <Label key={k} x={cx(k)} y={oy + 76} anchor="middle" size={10} bold color={l % 2 ? "var(--t-cx)" : "var(--accent)"}>
                  L{l}
                </Label>
              ),
            )}
            <Label x={10} y={196} size={10}>
              colour = level (min jumps to reach) · amber = reachable, level not closed yet
            </Label>
          </Svg>
        );
      }}
      readout={(f) => (
        <>
          <Var name="i" value={f.i < 0 ? "—" : f.i} />
          <Var name="end (current level's last index)" value={f.end} />
          <Var name="far (furthest reach so far)" value={f.far} />
          <Var name="jumps" value={f.jumps} tone={f.done ? "good" : f.stuck ? "bad" : undefined} />
        </>
      )}
      tasks={[
        "Predict the level of every index on **long jumps** before playing.",
        "Why don't we need to know *which* index in a level we jump from?",
        "On **stuck**, what single check turns this into Jump Game I (`can you reach the end?`)?",
      ]}
    />
  );
}

// ═════════════════════════ Greedy: Gas Station ═════════════════════════

const GAS_CODE = `def canCompleteCircuit(gas, cost):
    total, tank, start = 0, 0, 0
    for i in range(len(gas)):
        gain = gas[i] - cost[i]
        total += gain
        tank += gain
        if tank < 0:            # can't reach i+1 from start
            start = i + 1       # nor from anything in [start, i]
            tank = 0
    return start if total >= 0 else -1`;

interface GasFrame extends Frame {
  i: number;
  tank: number;
  total: number;
  start: number;
  reset?: boolean;
  done?: boolean;
}

function gasFrames(gas: number[], cost: number[]): GasFrame[] {
  const f: GasFrame[] = [];
  let total = 0;
  let tank = 0;
  let start = 0;
  f.push({ i: -1, tank, total, start, line: [2], msg: "Track two sums: `total` (all gains — decides **whether** any start works) and `tank` (fuel since the current candidate start)." });
  for (let i = 0; i < gas.length; i++) {
    const g = gas[i] - cost[i];
    total += g;
    tank += g;
    f.push({ i, tank, total, start, line: [4, 5, 6], msg: `Station ${i}: gain = ${gas[i]} − ${cost[i]} = ${g}. tank = ${tank}, total = ${total}.` });
    if (tank < 0) {
      f.push({ i, tank, total, start, line: [7], msg: `tank < 0: starting at ${start} we can't reach station ${i + 1}. Any start in [${start}, ${i}] arrives at ${i} with **no more** fuel (it skips a prefix whose tank was ≥ 0), so none of them work either.` });
      start = i + 1;
      tank = 0;
      f.push({ i, tank, total, start, reset: true, line: [8, 9], msg: `Jump the candidate start to **${start}** and reset tank = 0.` });
    }
  }
  f.push({
    i: -1,
    tank,
    total,
    start,
    done: true,
    line: [10],
    msg: total >= 0 ? `total = ${total} ≥ 0, so a start exists — and it must be **${start}** (every earlier start was ruled out). It is the station right after the lowest point of the running sum.` : `total = ${total} < 0: there isn't enough gas overall, answer **−1**.`,
  });
  return f;
}

export function GasStationViz() {
  const [input, setInput] = useState("1, 2, 3, 4, 5 | 3, 4, 5, 1, 2");
  const { gas, cost } = useMemo(() => {
    const [a, b = ""] = input.split("|");
    const g = parseNums(a, 9).map((x) => Math.max(0, Math.min(x, 20)));
    const c = parseNums(b, 9).map((x) => Math.max(0, Math.min(x, 20)));
    const m = Math.min(g.length, c.length);
    return m >= 2 ? { gas: g.slice(0, m), cost: c.slice(0, m) } : { gas: [1, 2, 3, 4, 5], cost: [3, 4, 5, 1, 2] };
  }, [input]);
  const frames = useMemo(() => gasFrames(gas, cost), [gas, cost]);
  const n = gas.length;
  const gains = gas.map((g, i) => g - cost[i]);
  const prefix = [0];
  gains.forEach((g) => prefix.push(prefix[prefix.length - 1] + g));
  const ox = 70;
  const cw = Math.min(46, (540 - ox - 4 * n) / n);
  const cx = (i: number) => ox + i * (cw + 4) + cw / 2;
  const lo = Math.min(...prefix);
  const hi = Math.max(...prefix);
  const chartTop = 196;
  const chartH = 100;
  const yOf = (v: number) => chartTop + chartH - ((v - lo) / Math.max(1, hi - lo)) * chartH;
  // prefix[k] = running sum after stations 0..k-1; draw it at the boundary between k-1 and k.
  const bx = (k: number) => ox + k * (cw + 4) - 2;
  return (
    <StepViz
      title="Gas Station: one pass, reset the start"
      frames={frames}
      code={GAS_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "classic", value: "1, 2, 3, 4, 5 | 3, 4, 5, 1, 2" },
            { label: "impossible", value: "2, 3, 4 | 3, 4, 3" },
            { label: "late start", value: "5, 1, 2, 3, 4 | 4, 4, 1, 5, 1" },
          ]}
          placeholder="gas | cost"
        />
      }
      draw={(f) => {
        const doneUpTo = f.i;
        const tone = (k: number): Tone => (k === f.i ? "cur" : k < f.start && k <= doneUpTo ? "dim" : k === f.start && (f.done || f.reset) ? "good" : "none");
        const pts = prefix.slice(0, (f.i < 0 ? (f.done ? n : 0) : f.i + 1) + 1);
        return (
          <Svg w={560} h={310}>
            <Label x={10} y={50} size={12} bold>
              gas
            </Label>
            <ArrayRow values={gas} x={ox} y={26} cw={cw} ch={34} tone={tone} showIndex />
            <Label x={10} y={92} size={12} bold>
              cost
            </Label>
            <ArrayRow values={cost} x={ox} y={70} cw={cw} ch={34} tone={tone} showIndex={false} />
            <Label x={10} y={136} size={12} bold>
              gain
            </Label>
            <ArrayRow values={gains} x={ox} y={114} cw={cw} ch={34} showIndex={false} tone={(k) => (k <= doneUpTo || f.done ? (gains[k] >= 0 ? "good" : "bad") : "none")} />
            <Label x={10} y={chartTop - 14} size={11} bold>
              running sum of gains (= total so far)
            </Label>
            <line x1={ox - 4} x2={540} y1={yOf(0)} y2={yOf(0)} stroke="var(--border)" strokeDasharray="4 3" />
            <Label x={ox - 8} y={yOf(0) + 4} anchor="end" size={10}>
              0
            </Label>
            {pts.length > 1 && <polyline points={pts.map((v, k) => `${bx(k)},${yOf(v)}`).join(" ")} fill="none" stroke="var(--accent)" strokeWidth={2} />}
            {pts.map((v, k) => (
              <circle key={k} cx={bx(k)} cy={yOf(v)} r={3.5} fill={f.done && k === f.start && f.total >= 0 ? "var(--good)" : "var(--accent)"} />
            ))}
            {f.done && f.total >= 0 && (
              <Label x={bx(f.start)} y={yOf(prefix[f.start]) + 18} anchor="middle" size={11} bold color="var(--good)">
                lowest point → start {f.start}
              </Label>
            )}
            {f.i >= 0 && <path d={`M ${cx(f.i)} 162 l -5 8 l 10 0 z`} fill="var(--accent)" />}
          </Svg>
        );
      }}
      readout={(f) => (
        <>
          <Var name="start" value={f.start} tone={f.done && f.total >= 0 ? "good" : undefined} />
          <Var name="tank (since start)" value={f.tank} tone={f.tank < 0 ? "bad" : undefined} />
          <Var name="total" value={f.total} tone={f.done ? (f.total >= 0 ? "good" : "bad") : undefined} />
        </>
      )}
      tasks={[
        "On **classic**, predict the answer from the chart alone: start just after the running sum's minimum.",
        "Why does `total >= 0` guarantee the remaining candidate really completes the loop?",
        "Run **impossible** and check that the reset logic alone would have returned a wrong start without the `total` check.",
      ]}
    />
  );
}

// ═════════════════════════ Greedy: Candy (two passes) ═════════════════════════

const CANDY_CODE = `def candy(r):
    n = len(r)
    c = [1] * n
    for i in range(1, n):              # left → right
        if r[i] > r[i - 1]:
            c[i] = c[i - 1] + 1
    for i in range(n - 2, -1, -1):     # right → left
        if r[i] > r[i + 1]:
            c[i] = max(c[i], c[i + 1] + 1)
    return sum(c)`;

interface CandyFrame extends Frame {
  c: number[];
  i: number;
  pass: 0 | 1 | 2 | 3;
}

function candyFrames(r: number[]): CandyFrame[] {
  const n = r.length;
  const c = new Array(n).fill(1);
  const f: CandyFrame[] = [];
  f.push({ c: [...c], i: -1, pass: 0, line: [2, 3], msg: "Everyone starts with 1 candy. Two rules: a child rated higher than its **left** neighbour gets more, and likewise for the **right** neighbour." });
  for (let i = 1; i < n; i++) {
    if (r[i] > r[i - 1]) {
      c[i] = c[i - 1] + 1;
      f.push({ c: [...c], i, pass: 1, line: [4, 5, 6], msg: `r[${i}] = ${r[i]} > r[${i - 1}] = ${r[i - 1]} → c[${i}] = c[${i - 1}] + 1 = **${c[i]}**.` });
    } else f.push({ c: [...c], i, pass: 1, line: [4, 5], msg: `r[${i}] = ${r[i]} ≤ r[${i - 1}]: the left rule doesn't constrain child ${i}.` });
  }
  const broken = r.map((_, i) => i).filter((i) => i < n - 1 && r[i] > r[i + 1] && c[i] <= c[i + 1]);
  f.push({ c: [...c], i: -1, pass: 1, line: [7], msg: `Pass 1 done: every **left** rule holds. ${broken.length ? `Right rules still broken at ${broken.join(", ")} (red).` : "No right rule is broken here."} Fix them sweeping from the right.` });
  for (let i = n - 2; i >= 0; i--) {
    if (r[i] > r[i + 1]) {
      const old = c[i];
      c[i] = Math.max(c[i], c[i + 1] + 1);
      f.push({ c: [...c], i, pass: 2, line: [7, 8, 9], msg: `r[${i}] > r[${i + 1}] → c[${i}] = max(${old}, ${c[i + 1]} + 1) = **${c[i]}**. Taking the **max** keeps the left rule from pass 1 true.` });
    } else f.push({ c: [...c], i, pass: 2, line: [7, 8], msg: `r[${i}] ≤ r[${i + 1}]: no right constraint on child ${i}.` });
  }
  f.push({ c: [...c], i: -1, pass: 3, line: [10], msg: `Both rules hold everywhere, and each c[i] is the smallest value forced by its slopes. Total = **${c.reduce((a, b) => a + b, 0)}**.` });
  return f;
}

export function CandyViz() {
  const [input, setInput] = useState("1, 3, 4, 5, 2, 1, 2");
  const r = useMemo(() => {
    const a = parseNums(input, 11).map((x) => Math.max(0, Math.min(x, 20)));
    return a.length >= 2 ? a : [1, 0, 2];
  }, [input]);
  const frames = useMemo(() => candyFrames(r), [r]);
  const n = r.length;
  const gap = 6;
  const W = 540;
  const cw = (W - gap * (n - 1)) / n;
  const cx = (i: number) => 10 + i * (cw + gap) + cw / 2;
  return (
    <StepViz
      title="Candy: satisfy left rules, then right rules"
      frames={frames}
      code={CANDY_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "mountain", value: "1, 3, 4, 5, 2, 1, 2" },
            { label: "valley", value: "5, 3, 1, 2, 4" },
            { label: "descending", value: "5, 4, 3, 2, 1" },
          ]}
          placeholder="ratings"
        />
      }
      draw={(f) => {
        const broken = (i: number) => f.pass >= 1 && ((i < n - 1 && r[i] > r[i + 1] && f.c[i] <= f.c[i + 1]) || (i > 0 && r[i] > r[i - 1] && f.c[i] <= f.c[i - 1]));
        const nb = f.i < 0 ? -1 : f.pass === 1 ? f.i - 1 : f.i + 1;
        const tone = (i: number): Tone => (i === f.i ? "cur" : i === nb ? "win" : broken(i) ? "bad" : f.pass === 3 ? "good" : "none");
        return (
          <Svg w={560} h={240}>
            <Label x={10} y={14} size={11} bold>
              ratings
            </Label>
            <Bars values={r} x={10} y={16} w={W} h={110} gap={gap} tone={(i) => (i === f.i ? "cur" : i === nb ? "win" : "none")} />
            <Label x={10} y={150} size={11} bold>
              candies
            </Label>
            {f.c.map((v, i) => (
              <Cell key={i} x={cx(i) - Math.min(cw, 40) / 2} y={158} w={Math.min(cw, 40)} h={36} text={v} tone={tone(i)} />
            ))}
            {f.i >= 0 && nb >= 0 && nb < n && (
              <line x1={cx(nb)} y1={204} x2={cx(f.i) + (nb < f.i ? -8 : 8)} y2={204} stroke="var(--accent)" strokeWidth={2} markerEnd="url(#lc-arrow-acc)" />
            )}
            <Label x={10} y={232} size={10}>
              {f.pass === 1 ? "pass 1: compare with LEFT neighbour" : f.pass === 2 ? "pass 2: compare with RIGHT neighbour" : f.pass === 3 ? "done" : "start"} · red = a rule still broken
            </Label>
          </Svg>
        );
      }}
      readout={(f) => (
        <>
          <Var name="c" value={repr(f.c)} />
          <Var name="sum(c)" value={f.c.reduce((a, b) => a + b, 0)} tone={f.pass === 3 ? "good" : undefined} />
        </>
      )}
      tasks={[
        "On **mountain**, which child's count changes in pass 2? Predict it from the bars.",
        "Why `max(c[i], c[i+1] + 1)` and not just `c[i+1] + 1`? Try **valley** to see a case where it matters.",
        "Can a single pass ever be enough? Try **descending**.",
      ]}
    />
  );
}

export const VIZ: Record<string, ComponentType> = {
  "subsets-tree": SubsetsTreeViz,
  "n-queens": NQueensViz,
  "word-search-grid": WordSearchViz,
  "word-break-memo": WordBreakMemoViz,
  "coin-greedy": CoinGreedyViz,
  "jump-game": JumpGameViz,
  "gas-station": GasStationViz,
  candy: CandyViz,
};
