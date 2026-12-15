"use client";

// Part 3 (first half) visuals: binary trees & BSTs, tries, graph BFS / DFS.

import { useMemo, useState, type ComponentType } from "react";
import { Choice } from "@/components/viz/Frame";
import { ArrayRow, BoxList, GraphView, GridView, InputPicker, Label, StepViz, Svg, TONES, TreeView, Var, parseNums, repr, type Frame, type GEdge, type Tone } from "./kit";

// ───────────────────────── tree helpers ─────────────────────────

type TreeArr = (number | null)[];
const MAXN = 15; // 4 levels

/** LeetCode level-order ("3,9,20,null,null,15,7") → heap-indexed array (children of i at 2i+1, 2i+2), 4 levels max. */
function parseTree(s: string): TreeArr {
  const toks = s.split(/[\s,[\]]+/).filter(Boolean);
  const val = (t: string): number | null => (/^(null|none|#|n)$/i.test(t) || !Number.isFinite(Number(t)) ? null : Math.max(-99, Math.min(99, Math.trunc(Number(t)))));
  if (!toks.length || val(toks[0]) === null) return [];
  const out: TreeArr = Array(MAXN).fill(null);
  out[0] = val(toks[0]);
  const q = [0];
  let k = 1;
  while (q.length && k < toks.length) {
    const i = q.shift()!;
    for (const c of [2 * i + 1, 2 * i + 2]) {
      if (k >= toks.length) break;
      const v = val(toks[k++]);
      if (v !== null && c < MAXN) {
        out[c] = v;
        q.push(c);
      }
    }
  }
  let n = out.length;
  while (n > 0 && out[n - 1] === null) n--;
  return out.slice(0, n);
}

const has = (t: TreeArr, i: number) => i < t.length && t[i] !== null;
const val = (t: TreeArr, i: number) => t[i] as number;
const levelsOf = (t: TreeArr) => Math.floor(Math.log2(Math.max(1, t.length))) + 1;
const fb = (x: number) => (x === Infinity ? "∞" : x === -Infinity ? "-∞" : String(x));

function useTree(initial: string, fallback: string) {
  const [input, setInput] = useState(initial);
  const t = useMemo(() => {
    const a = parseTree(input);
    return a.length ? a : parseTree(fallback);
  }, [input, fallback]);
  return { input, setInput, t };
}

// ───────────── Traversals: pre / in / post (recursive) and level order (BFS) ─────────────

type Order = "pre" | "in" | "post" | "level";

function dfsCode(order: Exclude<Order, "level">) {
  const V = "    out.append(node.val)   # visit";
  const L = "    dfs(node.left)";
  const R = "    dfs(node.right)";
  const body = order === "pre" ? [V, L, R] : order === "in" ? [L, V, R] : [L, R, V];
  return { code: ["def dfs(node):", "    if not node:", "        return", ...body].join("\n"), seq: body.map((b) => (b === V ? "V" : b === L ? "L" : "R")) };
}

const LEVEL_CODE = `def level_order(root):
    q, levels = deque([root]), []
    while q:
        level = []
        for _ in range(len(q)):     # exactly one level
            node = q.popleft()
            level.append(node.val)
            if node.left: q.append(node.left)
            if node.right: q.append(node.right)
        levels.append(level)
    return levels`;

interface TravFrame extends Frame {
  cur: number;
  stack: number[];
  out: number[];
  levels?: number[][];
}

function dfsFrames(t: TreeArr, order: Exclude<Order, "level">): TravFrame[] {
  const { seq } = dfsCode(order);
  const f: TravFrame[] = [];
  const stack: number[] = [];
  const out: number[] = [];
  const snap = (cur: number, line: number | number[], msg: string) => f.push({ cur, stack: [...stack], out: [...out], line, msg });
  const go = (i: number) => {
    stack.push(i);
    snap(i, 1, `Call \`dfs(${val(t, i)})\` — pushed on the call stack (depth ${stack.length}).`);
    seq.forEach((s, k) => {
      const line = 4 + k;
      const last = k === seq.length - 1;
      if (s === "V") {
        out.push(i);
        snap(i, line, `**Visit ${val(t, i)}** → out = ${repr(out.map((x) => val(t, x)))}.`);
        return;
      }
      const c = s === "L" ? 2 * i + 1 : 2 * i + 2;
      const side = s === "L" ? "left" : "right";
      if (has(t, c)) {
        go(c);
        if (!last) snap(i, line, `Back in \`dfs(${val(t, i)})\` after its ${side} subtree.`);
      } else snap(i, [line, 2, 3], `${side} child of ${val(t, i)} is None → that call returns immediately.`);
    });
    stack.pop();
    snap(i, 3 + seq.length, `\`dfs(${val(t, i)})\` is finished and popped off the stack.`);
  };
  go(0);
  const name = order === "pre" ? "Preorder (node, left, right)" : order === "in" ? "Inorder (left, node, right)" : "Postorder (left, right, node)";
  f.push({ cur: -1, stack: [], out: [...out], line: undefined, msg: `${name}: ${repr(out.map((x) => val(t, x)))}. Same walk every time — only **where the visit line sits** changes.` });
  return f;
}

function levelFrames(t: TreeArr): TravFrame[] {
  const f: TravFrame[] = [];
  const q = [0];
  const out: number[] = [];
  const levels: number[][] = [];
  const snap = (cur: number, line: number | number[], msg: string) => f.push({ cur, stack: [...q], out: [...out], levels: levels.map((l) => [...l]), line, msg });
  snap(-1, 2, `Queue starts with the root ${val(t, 0)}.`);
  while (q.length) {
    const size = q.length;
    const level: number[] = [];
    snap(-1, [4, 5], `New level: the queue holds exactly this level's **${size}** node${size === 1 ? "" : "s"}, so loop ${size} time${size === 1 ? "" : "s"}.`);
    for (let k = 0; k < size; k++) {
      const i = q.shift()!;
      out.push(i);
      level.push(val(t, i));
      snap(i, [6, 7], `Pop ${val(t, i)} from the front and record it.`);
      const kids = [2 * i + 1, 2 * i + 2].filter((c) => has(t, c));
      q.push(...kids);
      snap(i, [8, 9], kids.length ? `Enqueue its children ${kids.map((c) => val(t, c)).join(", ")} at the back (they belong to the next level).` : `${val(t, i)} is a leaf: nothing to enqueue.`);
    }
    levels.push(level);
    snap(-1, 10, `Level done: ${repr(level)}.`);
  }
  snap(-1, 11, `Levels: ${repr(levels)}. FIFO order = nodes come out in distance order from the root.`);
  return f;
}

function TreeTraversalsViz() {
  const { input, setInput, t } = useTree("1, 2, 3, 4, 5, null, 6", "1,2,3,4,5,null,6");
  const [order, setOrder] = useState<Order>("in");
  const frames = useMemo(() => (order === "level" ? levelFrames(t) : dfsFrames(t, order)), [t, order]);
  const code = order === "level" ? LEVEL_CODE : dfsCode(order).code;
  const top = 30;
  const treeH = top + (levelsOf(t) - 1) * 62 + 24;
  return (
    <StepViz
      title="Tree traversals: DFS orders vs BFS"
      frames={frames}
      code={code}
      inputs={
        <div className="stack" style={{ gap: 6 }}>
          <Choice
            value={order}
            onChange={setOrder}
            options={[
              { v: "pre", label: "Preorder" },
              { v: "in", label: "Inorder" },
              { v: "post", label: "Postorder" },
              { v: "level", label: "Level order (BFS)" },
            ]}
          />
          <InputPicker
            value={input}
            onChange={setInput}
            presets={[
              { label: "small", value: "1, 2, 3, 4, 5, null, 6" },
              { label: "BST", value: "8, 4, 12, 2, 6, 10, 14" },
              { label: "lopsided", value: "1, 2, null, 3, 4, 5" },
            ]}
            placeholder="level order, e.g. 3,9,20,null,null,15,7"
          />
        </div>
      }
      draw={(fr) => {
        const outPos = new Map(fr.out.map((x, k) => [x, k + 1]));
        const inStack = new Set(fr.stack);
        const tone = (i: number): Tone => (i === fr.cur ? "cur" : outPos.has(i) ? "good" : inStack.has(i) ? "win" : "none");
        return (
          <Svg w={560} h={treeH + 120}>
            <TreeView values={t} w={560} top={top} tone={tone} sub={(i) => (outPos.has(i) ? `#${outPos.get(i)}` : null)} />
            <BoxList x={14} y={treeH + 22} items={fr.stack.map((i) => val(t, i))} label={order === "level" ? "queue (front → back)" : "call stack (bottom → top)"} cw={32} />
            <BoxList x={14} y={treeH + 82} items={fr.out.map((i) => val(t, i))} label="out" cw={32} tone={() => "good"} />
          </Svg>
        );
      }}
      readout={(fr) => (
        <>
          <Var name="out" value={repr(fr.out.map((i) => val(t, i)))} tone="good" />
          {fr.levels && <Var name="levels" value={repr(fr.levels)} />}
        </>
      )}
      tasks={[
        "Predict: on the **BST** preset, what does inorder print? Why is it always sorted for a BST?",
        "Compare the maximum stack size (DFS) with the maximum queue size (BFS) on **lopsided**. Which is $O(h)$ and which is $O(w)$?",
        "Postorder visits a node only after both children are done — which problems need exactly that? (Height, diameter, deleting a tree.)",
      ]}
    />
  );
}

// ───────────── Binary Tree Maximum Path Sum (post-order returning gains) ─────────────

const MPS_CODE = `def maxPathSum(root):
    best = -inf
    def gain(node):
        nonlocal best
        if not node:
            return 0
        l = max(gain(node.left), 0)     # drop negative branches
        r = max(gain(node.right), 0)
        best = max(best, node.val + l + r)  # path bends here
        return node.val + max(l, r)     # parent gets ONE branch
    gain(root)
    return best`;

interface MpsFrame extends Frame {
  cur: number;
  gains: Record<number, number>;
  best: number;
  stack: number[];
  l?: number;
  r?: number;
  path?: number[];
}

function mpsFrames(t: TreeArr): MpsFrame[] {
  const f: MpsFrame[] = [];
  const gains: Record<number, number> = {};
  const stack: number[] = [];
  let best = -Infinity;
  let bestNode = -1;
  let bestLR: [number, number] = [0, 0];
  const snap = (cur: number, line: number | number[], msg: string, extra: Partial<MpsFrame> = {}) => f.push({ cur, gains: { ...gains }, best, stack: [...stack], line, msg, ...extra });
  snap(-1, 2, "`best` starts at $-\\infty$ (all values could be negative). Each call will **return** a one-sided gain but **record** a two-sided path.");
  const gain = (i: number): number => {
    stack.push(i);
    const v = val(t, i);
    snap(i, 3, `Enter \`gain(${v})\`. Post-order: we need both children's answers before deciding anything here.`);
    const lc = 2 * i + 1;
    const rc = 2 * i + 2;
    const lg = has(t, lc) ? gain(lc) : 0;
    const l = Math.max(lg, 0);
    snap(i, 7, has(t, lc) ? `Left child returned ${lg}${lg < 0 ? " — negative, so ignoring that branch is better" : ""}: l = **${l}**.` : "No left child → l = 0.", { l });
    const rg = has(t, rc) ? gain(rc) : 0;
    const r = Math.max(rg, 0);
    snap(i, 8, has(t, rc) ? `Right child returned ${rg}${rg < 0 ? " — negative, drop it" : ""}: r = **${r}**.` : "No right child → r = 0.", { l, r });
    const through = v + l + r;
    if (through > best) {
      best = through;
      bestNode = i;
      bestLR = [l, r];
      snap(i, 9, `Best path **bending at ${v}**: ${v} + ${l} + ${r} = ${through} → new best = **${best}**.`, { l, r });
    } else snap(i, 9, `Bending at ${v} gives ${through} ≤ best ${best}.`, { l, r });
    const g = v + Math.max(l, r);
    gains[i] = g;
    stack.pop();
    snap(i, 10, `Return ${v} + max(${l}, ${r}) = **${g}** — a path that continues up to the parent can't fork, so it takes one branch.`, { l, r });
    return g;
  };
  gain(0);
  const path: number[] = [];
  const chain = (i: number) => {
    path.push(i);
    const c = [2 * i + 1, 2 * i + 2].filter((x) => has(t, x)).sort((a, b) => gains[b] - gains[a])[0];
    if (c !== undefined && gains[c] > 0) chain(c);
  };
  if (bestNode >= 0) {
    path.push(bestNode);
    if (bestLR[0] > 0) chain(2 * bestNode + 1);
    if (bestLR[1] > 0) chain(2 * bestNode + 2);
  }
  snap(-1, 12, `Answer **${best}** — the highlighted path. Every node was visited once: $O(n)$.`, { path });
  return f;
}

function MaxPathSumViz() {
  const { input, setInput, t } = useTree("-10, 9, 20, null, null, 15, 7", "-10,9,20,null,null,15,7");
  const frames = useMemo(() => mpsFrames(t), [t]);
  const treeH = 30 + (levelsOf(t) - 1) * 62 + 24;
  return (
    <StepViz
      title="Binary Tree Maximum Path Sum"
      frames={frames}
      code={MPS_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "classic", value: "-10, 9, 20, null, null, 15, 7" },
            { label: "negatives", value: "2, -1, -3, 4, -5, null, 6" },
            { label: "long path", value: "5, 4, 8, 11, null, 13, 4, 7, 2, null, null, null, 1" },
          ]}
          placeholder="level order"
        />
      }
      draw={(fr) => {
        const onPath = new Set(fr.path ?? []);
        const inStack = new Set(fr.stack);
        const tone = (i: number): Tone => (onPath.has(i) ? "done" : i === fr.cur ? "cur" : fr.gains[i] !== undefined ? "good" : inStack.has(i) ? "win" : "none");
        return (
          <Svg w={560} h={treeH + 10}>
            <TreeView
              values={t}
              w={560}
              tone={tone}
              sub={(i) => (fr.gains[i] !== undefined ? `↑${fr.gains[i]}` : null)}
              edgeTone={(p, c) => (onPath.has(p) && onPath.has(c) ? "done" : "none")}
            />
          </Svg>
        );
      }}
      readout={(fr) => (
        <>
          {fr.l !== undefined && <Var name="l, r" value={`${fr.l}, ${fr.r ?? "?"}`} />}
          <Var name="best" value={fb(fr.best)} tone="good" />
          <div className="small muted">↑g = gain returned to the parent</div>
        </>
      )}
      tasks={[
        "On **classic**, why does node 20 return 35 but record 42?",
        "On **negatives**, find a node whose child returned a negative gain. What would go wrong without `max(…, 0)`?",
        "Diameter of Binary Tree is the same shape: return `1 + max(l, r)` (depth), record `l + r`. Say the two lines out loud.",
      ]}
    />
  );
}

// ───────────── Validate BST (bounds narrowing) ─────────────

const BST_CODE = `def isValidBST(root):
    def ok(node, lo, hi):
        if not node:
            return True
        if not (lo < node.val < hi):
            return False
        return (ok(node.left, lo, node.val) and
                ok(node.right, node.val, hi))
    return ok(root, -inf, inf)`;

interface BstFrame extends Frame {
  cur: number;
  bounds: Record<number, [number, number]>;
  status: Record<number, "ok" | "bad">;
  result?: boolean;
}

function bstFrames(t: TreeArr): BstFrame[] {
  const f: BstFrame[] = [];
  const bounds: Record<number, [number, number]> = {};
  const status: Record<number, "ok" | "bad"> = {};
  const snap = (cur: number, line: number | number[], msg: string, result?: boolean) => f.push({ cur, bounds: { ...bounds }, status: { ...status }, line, msg, result });
  const ok = (i: number, lo: number, hi: number, from: number): boolean => {
    if (!has(t, i)) return true;
    const v = val(t, i);
    bounds[i] = [lo, hi];
    snap(i, [from, 2], `Check ${v}: it must lie strictly inside (${fb(lo)}, ${fb(hi)}) — bounds inherited from **every** ancestor, not just the parent.`);
    if (!(lo < v && v < hi)) {
      status[i] = "bad";
      snap(i, [5, 6], `${v} is **outside** (${fb(lo)}, ${fb(hi)}) → False. ${v <= lo ? `It sits in the right subtree of an ancestor with value ${fb(lo)}.` : `It sits in the left subtree of an ancestor with value ${fb(hi)}.`}`);
      return false;
    }
    status[i] = "ok";
    snap(i, 5, `${fb(lo)} < ${v} < ${fb(hi)} ✓. Left child gets (${fb(lo)}, ${v}), right child gets (${v}, ${fb(hi)}).`);
    if (!ok(2 * i + 1, lo, v, 7)) return false;
    return ok(2 * i + 2, v, hi, 8);
  };
  const res = ok(0, -Infinity, Infinity, 9);
  snap(-1, 9, res ? "Every node fit its window → **valid BST**." : "A node broke its window → **not a BST** (the `and` short-circuits the rest).", res);
  return f;
}

function BstValidateViz() {
  const { input, setInput, t } = useTree("5, 4, 6, null, null, 3, 7", "5,4,6,null,null,3,7");
  const frames = useMemo(() => bstFrames(t), [t]);
  const treeH = 30 + (levelsOf(t) - 1) * 62 + 24;
  const vals = t.filter((x): x is number => x !== null);
  const lo = Math.min(...vals) - 2;
  const hi = Math.max(...vals) + 2;
  const X = (v: number) => 30 + ((Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo)) * 500;
  return (
    <StepViz
      title="Validate BST: each node gets a (lo, hi) window"
      frames={frames}
      code={BST_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "sneaky invalid", value: "5, 4, 6, null, null, 3, 7" },
            { label: "valid", value: "8, 4, 12, 2, 6, 10, 14" },
            { label: "classic invalid", value: "5, 1, 4, null, null, 3, 6" },
          ]}
          placeholder="level order"
        />
      }
      draw={(fr) => {
        const tone = (i: number): Tone => (fr.status[i] === "bad" ? "bad" : i === fr.cur ? "cur" : fr.status[i] === "ok" ? "good" : "none");
        const b = fr.cur >= 0 ? fr.bounds[fr.cur] : undefined;
        const ny = treeH + 40;
        return (
          <Svg w={560} h={treeH + 80}>
            <TreeView values={t} w={560} tone={tone} sub={(i) => (fr.bounds[i] ? `(${fb(fr.bounds[i][0])},${fb(fr.bounds[i][1])})` : null)} />
            <line x1={30} y1={ny} x2={530} y2={ny} stroke="var(--muted)" />
            {b && <rect x={X(b[0])} y={ny - 9} width={X(b[1]) - X(b[0])} height={18} fill="var(--accent-soft)" stroke="var(--accent)" rx={4} />}
            {vals.map((v, k) => (
              <Label key={k} x={X(v)} y={ny + 26} anchor="middle" size={10}>
                {v}
              </Label>
            ))}
            {b && fr.cur >= 0 && <circle cx={X(val(t, fr.cur))} cy={ny} r={6} fill={fr.status[fr.cur] === "bad" ? "var(--bad)" : "var(--accent)"} />}
            <Label x={30} y={ny - 14} size={11}>
              {b ? `window (${fb(b[0])}, ${fb(b[1])}) for ${val(t, fr.cur)}` : "allowed window"}
            </Label>
          </Svg>
        );
      }}
      readout={(fr) => (
        <>
          {fr.cur >= 0 && <Var name="node" value={val(t, fr.cur)} />}
          {fr.cur >= 0 && fr.bounds[fr.cur] && <Var name="(lo, hi)" value={`(${fb(fr.bounds[fr.cur][0])}, ${fb(fr.bounds[fr.cur][1])})`} />}
          {fr.result !== undefined && <Var name="valid" value={repr(fr.result)} tone={fr.result ? "good" : "bad"} />}
        </>
      )}
      tasks={[
        "On **sneaky invalid**, 3 < 6 so the parent check passes. Which ancestor's bound catches it?",
        "Alternative: an inorder walk must be strictly increasing. Run the traversal visual's **BST** preset to see why.",
        "What changes if duplicates are allowed on the left (`lo < val <= hi`)?",
      ]}
    />
  );
}

// ───────────── Lowest Common Ancestor ─────────────

const LCA_CODE = `def lca(root, p, q):
    if not root or root == p or root == q:
        return root
    left = lca(root.left, p, q)
    right = lca(root.right, p, q)
    if left and right:
        return root        # p, q split here
    return left or right   # pass up what we found`;

interface LcaFrame extends Frame {
  cur: number;
  stack: number[];
  ret: Record<number, number>;
  ans?: number;
}

function lcaFrames(t: TreeArr, p: number, q: number): LcaFrame[] {
  const f: LcaFrame[] = [];
  const stack: number[] = [];
  const ret: Record<number, number> = {};
  const name = (i: number) => (i >= 0 ? String(val(t, i)) : "None");
  const snap = (cur: number, line: number | number[], msg: string, ans?: number) => f.push({ cur, stack: [...stack], ret: { ...ret }, line, msg, ans });
  const go = (i: number): number => {
    if (!has(t, i)) return -1;
    stack.push(i);
    if (i === p || i === q) {
      ret[i] = i;
      snap(i, [2, 3], `${val(t, i)} **is** ${i === p ? "p" : "q"} → return it. No need to look below: if the other target is underneath, this node is still the answer.`);
      stack.pop();
      return i;
    }
    snap(i, 1, `Enter \`lca(${val(t, i)})\`: ask each subtree "did you find p or q?"`);
    const L = go(2 * i + 1);
    snap(i, 4, `left subtree of ${val(t, i)} reports **${name(L)}**.`);
    const R = go(2 * i + 2);
    snap(i, 5, `right subtree of ${val(t, i)} reports **${name(R)}**.`);
    if (L >= 0 && R >= 0) {
      ret[i] = i;
      snap(i, [6, 7], `Both sides found one → p and q are in different subtrees, so **${val(t, i)} is the LCA**. Return it.`);
      stack.pop();
      return i;
    }
    const res = L >= 0 ? L : R;
    ret[i] = res;
    snap(i, 8, `Only ${res >= 0 ? "one side" : "neither side"} found something → pass up ${name(res)}.`);
    stack.pop();
    return res;
  };
  const a = go(0);
  snap(-1, 8, `LCA(${val(t, p)}, ${val(t, q)}) = **${name(a)}**. One post-order pass, $O(n)$.`, a);
  return f;
}

function LcaViz() {
  const { input, setInput, t } = useTree("3, 5, 1, 6, 2, 0, 8, null, null, 7, 4", "3,5,1,6,2,0,8,null,null,7,4");
  const [pq, setPq] = useState("7, 8");
  const [p, q] = useMemo(() => {
    const [a, b] = parseNums(pq, 2);
    const ia = t.findIndex((x) => x === a);
    const ib = t.findIndex((x) => x === b);
    if (ia >= 0 && ib >= 0 && ia !== ib) return [ia, ib];
    const nodes = t.map((x, i) => (x === null ? -1 : i)).filter((i) => i >= 0);
    return [nodes[nodes.length - 1], nodes[Math.max(0, nodes.length - 2)]];
  }, [pq, t]);
  const frames = useMemo(() => lcaFrames(t, p, q), [t, p, q]);
  const treeH = 30 + (levelsOf(t) - 1) * 62 + 24;
  return (
    <StepViz
      title="Lowest Common Ancestor (binary tree)"
      frames={frames}
      code={LCA_CODE}
      inputs={
        <div className="stack" style={{ gap: 6 }}>
          <InputPicker value={input} onChange={setInput} presets={[{ label: "classic", value: "3, 5, 1, 6, 2, 0, 8, null, null, 7, 4" }]} placeholder="tree, level order" />
          <InputPicker
            value={pq}
            onChange={setPq}
            presets={[
              { label: "p=7, q=8", value: "7, 8" },
              { label: "p=5, q=4", value: "5, 4" },
              { label: "p=6, q=4", value: "6, 4" },
            ]}
            placeholder="p, q values"
          />
        </div>
      }
      draw={(fr) => {
        const inStack = new Set(fr.stack);
        const tone = (i: number): Tone => (fr.ans === i ? "done" : i === fr.cur ? "cur" : i === p || i === q ? "alt" : fr.ret[i] !== undefined && fr.ret[i] >= 0 ? "good" : inStack.has(i) ? "win" : "none");
        return (
          <Svg w={560} h={treeH + 10}>
            <TreeView values={t} w={560} tone={tone} sub={(i) => (fr.ret[i] !== undefined ? `→${fr.ret[i] >= 0 ? val(t, fr.ret[i]) : "∅"}` : null)} />
          </Svg>
        );
      }}
      readout={(fr) => (
        <>
          <Var name="p, q" value={`${val(t, p)}, ${val(t, q)}`} />
          {fr.ans !== undefined && <Var name="LCA" value={fr.ans >= 0 ? val(t, fr.ans) : "None"} tone="good" />}
          <div className="small muted">→x = what that call returned (∅ = None)</div>
        </>
      )}
      tasks={[
        "With **p=5, q=4**, the search never enters 5's subtree. Why is returning 5 still correct?",
        "For a **BST** you don't need both subtrees: walk left if both values are smaller, right if both larger, else stop. What's the cost?",
        "How would you handle p or q possibly **missing** from the tree (LC 1644)?",
      ]}
    />
  );
}

// ───────────── Construct tree from preorder + inorder ─────────────

const BUILD_CODE = `def buildTree(preorder, inorder):
    idx = {v: i for i, v in enumerate(inorder)}
    pre = iter(preorder)
    def build(lo, hi):          # subtree = inorder[lo..hi]
        if lo > hi:
            return None
        root = TreeNode(next(pre))
        mid = idx[root.val]     # splits left | right
        root.left = build(lo, mid - 1)
        root.right = build(mid + 1, hi)
        return root
    return build(0, len(inorder) - 1)`;

interface BuildFrame extends Frame {
  built: TreeArr;
  lo: number;
  hi: number;
  mid: number;
  k: number;
}

function buildFrames(t: TreeArr): { pre: number[]; ino: number[]; frames: BuildFrame[] } {
  const pre: number[] = [];
  const ino: number[] = [];
  const preH: number[] = [];
  const walk = (i: number) => {
    if (!has(t, i)) return;
    pre.push(val(t, i));
    preH.push(i);
    walk(2 * i + 1);
    ino.push(val(t, i));
    walk(2 * i + 2);
  };
  walk(0);
  const idx = new Map(ino.map((v, i) => [v, i]));
  const built: TreeArr = Array(t.length).fill(null);
  const frames: BuildFrame[] = [];
  let k = 0;
  const snap = (lo: number, hi: number, mid: number, line: number | number[], msg: string) => frames.push({ built: [...built], lo, hi, mid, k, line, msg });
  snap(0, ino.length - 1, -1, [2, 3], "Map each value to its inorder index (values must be unique). Preorder's **first** value is always the root.");
  const build = (lo: number, hi: number, h: number) => {
    if (lo > hi) return;
    const v = pre[k++];
    built[h] = v;
    const mid = idx.get(v)!;
    snap(lo, hi, mid, [7, 8], `Next preorder value **${v}** is the root of inorder[${lo}..${hi}]. It sits at index ${mid}: ${mid - lo} value${mid - lo === 1 ? "" : "s"} to its left → left subtree, ${hi - mid} to its right → right subtree.`);
    build(lo, mid - 1, 2 * h + 1);
    build(mid + 1, hi, 2 * h + 2);
  };
  build(0, ino.length - 1, 0);
  snap(-1, -2, -1, [11, 12], "Every preorder value consumed once, each split found in $O(1)$ via the map → $O(n)$.");
  return { pre, ino, frames };
}

function BuildTreeViz() {
  const { input, setInput, t: raw } = useTree("3, 9, 20, null, null, 15, 7", "3,9,20,null,null,15,7");
  const t = useMemo(() => {
    const v = raw.filter((x) => x !== null);
    return new Set(v).size === v.length ? raw : parseTree("3,9,20,null,null,15,7");
  }, [raw]);
  const { pre, ino, frames } = useMemo(() => buildFrames(t), [t]);
  const n = pre.length;
  const cw = Math.min(36, (450 - 4 * n) / n);
  const treeTop = 175;
  const H = treeTop + (levelsOf(t) - 1) * 55 + 30;
  return (
    <StepViz
      title="Build tree from preorder + inorder"
      frames={frames}
      code={BUILD_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "classic", value: "3, 9, 20, null, null, 15, 7" },
            { label: "full", value: "4, 2, 6, 1, 3, 5, 7" },
            { label: "chain", value: "1, null, 2, 3" },
          ]}
          placeholder="target tree (unique values)"
        />
      }
      draw={(fr) => (
        <Svg w={560} h={H}>
          <Label x={10} y={52} bold>
            preorder
          </Label>
          <ArrayRow values={pre} x={90} y={26} cw={cw} ch={34} fontSize={13} tone={(i): Tone => (i < fr.k - 1 ? "good" : i === fr.k - 1 && fr.mid >= 0 ? "cur" : "none")} />
          <Label x={10} y={126} bold>
            inorder
          </Label>
          <ArrayRow
            values={ino}
            x={90}
            y={100}
            cw={cw}
            ch={34}
            fontSize={13}
            tone={(i): Tone => (fr.lo < 0 ? "good" : i === fr.mid ? "cur" : i >= fr.lo && i <= fr.hi ? (fr.mid >= 0 && i < fr.mid ? "win" : fr.mid >= 0 ? "alt" : "win") : "dim")}
          />
          <TreeView values={fr.built} w={560} top={treeTop} levelH={55} tone={(i): Tone => (fr.built[i] === pre[fr.k - 1] && fr.mid >= 0 ? "cur" : "good")} />
        </Svg>
      )}
      readout={(fr) => (
        <>
          {fr.lo >= 0 && <Var name="lo..hi" value={`${fr.lo}..${fr.hi}`} />}
          {fr.mid >= 0 && <Var name="mid" value={fr.mid} />}
          <div className="small muted">inorder: blue = left part, purple = right part</div>
        </>
      )}
      tasks={[
        "Why must we build the **left** subtree before the right? (Hint: preorder is node, left, right.)",
        "Postorder + inorder: take roots from the **end** of postorder and build **right** first.",
        "Why can't preorder + postorder alone rebuild every tree uniquely?",
      ]}
    />
  );
}

// ───────────────────────── Tries ─────────────────────────

interface TNode {
  id: number;
  ch: string;
  parent: number;
  depth: number;
  children: Map<string, number>;
  x: number;
  y: number;
}

function buildTrieShape(words: string[]): TNode[] {
  const nodes: TNode[] = [{ id: 0, ch: "", parent: -1, depth: 0, children: new Map(), x: 0, y: 0 }];
  for (const w of words) {
    let cur = 0;
    for (const ch of w) {
      let nx = nodes[cur].children.get(ch);
      if (nx === undefined) {
        nx = nodes.length;
        nodes.push({ id: nx, ch, parent: cur, depth: nodes[cur].depth + 1, children: new Map(), x: 0, y: 0 });
        nodes[cur].children.set(ch, nx);
      }
      cur = nx;
    }
  }
  // Leaf slots in DFS order (children sorted by letter); parents centred over children.
  const leaves: number[] = [];
  const order = (i: number) => {
    const kids = [...nodes[i].children.entries()].sort((a, b) => a[0].localeCompare(b[0])).map((e) => e[1]);
    if (!kids.length) leaves.push(i);
    kids.forEach(order);
  };
  order(0);
  const L = Math.max(1, leaves.length);
  leaves.forEach((id, k) => (nodes[id].x = L === 1 ? 280 : 30 + (k * 500) / (L - 1)));
  const place = (i: number): number => {
    const kids = [...nodes[i].children.values()];
    if (kids.length) nodes[i].x = kids.map(place).reduce((a, b) => a + b, 0) / kids.length;
    nodes[i].y = 24 + nodes[i].depth * 44;
    return nodes[i].x;
  };
  place(0);
  return nodes;
}

interface TrieFrame extends Frame {
  created: number;
  ends: number[];
  cur: number;
  path: number[];
  dead: number[];
  found?: boolean;
  phase: "insert" | "search";
  query?: string;
  i?: number;
}

const TRIE_CODE = `class Trie:
    def __init__(self):
        self.root = {}
    def insert(self, word):
        node = self.root
        for ch in word:
            node = node.setdefault(ch, {})
        node["$"] = True            # end-of-word mark
    def search(self, word, prefix=False):
        node = self.root
        for ch in word:
            if ch not in node:
                return False
            node = node[ch]
        return prefix or "$" in node`;

const WILD_CODE = `def insert(root, word):
    node = root
    for ch in word:
        node = node.setdefault(ch, {})
    node["$"] = True
def search(node, word, i=0):
    if i == len(word):
        return "$" in node
    ch = word[i]
    if ch == ".":
        return any(search(child, word, i + 1)
                   for k, child in node.items() if k != "$")
    if ch not in node:
        return False
    return search(node[ch], word, i + 1)`;

function trieFrames(words: string[], queries: string[], nodes: TNode[], wild: boolean): TrieFrame[] {
  const f: TrieFrame[] = [];
  const ends = new Set<number>();
  let created = 1;
  const base = (): Pick<TrieFrame, "created" | "ends"> => ({ created, ends: [...ends] });
  for (const w of words) {
    let cur = 0;
    const path = [0];
    if (!wild) f.push({ ...base(), cur, path: [...path], dead: [], phase: "insert", line: [4, 5], msg: `insert("${w}"): start at the root.` });
    for (const ch of w) {
      const nx = nodes[cur].children.get(ch)!;
      const isNew = nx >= created;
      if (isNew) created = nx + 1;
      cur = nx;
      path.push(cur);
      if (!wild) f.push({ ...base(), cur, path: [...path], dead: [], phase: "insert", line: [6, 7], msg: isNew ? `'${ch}' isn't a child yet → **create** it.` : `'${ch}' already exists → **share** it (common prefix).` });
    }
    ends.add(cur);
    f.push({ ...base(), cur, path: [...path], dead: [], phase: "insert", line: wild ? [1, 2, 3, 4, 5] : 8, msg: `Mark the end of **"${w}"** (double ring). ${wild ? "" : "Without the mark, a prefix like \"ca\" would look like a word."}` });
  }
  for (const qy of queries) {
    if (!wild) {
      let cur = 0;
      const path = [0];
      f.push({ ...base(), cur, path: [...path], dead: [], phase: "search", query: qy, i: 0, line: [9, 10], msg: `search("${qy}"): walk one edge per character.` });
      let ok = true;
      for (let i = 0; i < qy.length; i++) {
        const nx = nodes[cur].children.get(qy[i]);
        if (nx === undefined) {
          f.push({ ...base(), cur, path: [...path], dead: [cur], phase: "search", query: qy, i, found: false, line: [12, 13], msg: `No edge '${qy[i]}' out of here → "${qy}" is **not** in the trie (not even as a prefix).` });
          ok = false;
          break;
        }
        cur = nx;
        path.push(cur);
        f.push({ ...base(), cur, path: [...path], dead: [], phase: "search", query: qy, i: i + 1, line: 14, msg: `Follow '${qy[i]}'.` });
      }
      if (ok) {
        const isWord = ends.has(cur);
        f.push({
          ...base(),
          cur,
          path: [...path],
          dead: [],
          phase: "search",
          query: qy,
          i: qy.length,
          found: isWord,
          line: 15,
          msg: isWord ? `Reached a marked node → **"${qy}" is a word**. Cost $O(L)$, independent of how many words are stored.` : `Path exists but no end mark → "${qy}" is only a **prefix** (startsWith = True, search = False).`,
        });
      }
      continue;
    }
    const dead = new Set<number>();
    const path: number[] = [];
    const snap = (cur: number, i: number, line: number | number[], msg: string, found?: boolean) =>
      f.push({ ...base(), cur, path: [...path], dead: [...dead], phase: "search", query: qy, i, found, line, msg });
    const rec = (node: number, i: number): boolean => {
      path.push(node);
      if (i === qy.length) {
        const r = ends.has(node);
        snap(node, i, [7, 8], r ? `Used all of "${qy}" and this node is marked → **match**.` : "Used all characters but this node isn't a word end → fail.", r ? true : undefined);
        if (!r) dead.add(node);
        path.pop();
        return r;
      }
      const ch = qy[i];
      if (ch === ".") {
        const kids = [...nodes[node].children.entries()].sort((a, b) => a[0].localeCompare(b[0]));
        snap(node, i, [9, 10, 11, 12], `'.' matches anything → try each of the ${kids.length} child${kids.length === 1 ? "" : "ren"} (${kids.map((k) => k[0]).join(", ") || "none"}) — backtracking.`);
        for (const [, c] of kids)
          if (rec(c, i + 1)) {
            path.pop();
            return true;
          }
        dead.add(node);
        path.pop();
        return false;
      }
      const nx = nodes[node].children.get(ch);
      if (nx === undefined) {
        snap(node, i, [13, 14], `No '${ch}' edge here → this branch fails.`);
        dead.add(node);
        path.pop();
        return false;
      }
      snap(node, i, [9, 15], `'${ch}' is a fixed letter → exactly one edge to follow.`);
      const r = rec(nx, i + 1);
      if (!r) dead.add(node);
      path.pop();
      return r;
    };
    const r = rec(0, 0);
    f.push({ ...base(), cur: -1, path: [], dead: [...dead], phase: "search", query: qy, i: qy.length, found: r, line: 11, msg: r ? `search("${qy}") = **True**.` : `search("${qy}") = **False** — every branch the dots allowed was a dead end.` });
  }
  return f;
}

const parseWords = (s: string, wild: boolean) =>
  s
    .toLowerCase()
    .split(/[\s,]+/)
    .map((w) => w.replace(wild ? /[^a-z.]/g : /[^a-z]/g, "").slice(0, 6))
    .filter(Boolean)
    .slice(0, 7);

function TrieViz({ wild }: { wild: boolean }) {
  const [wordsIn, setWordsIn] = useState("cat, car, cart, care, dog, do");
  const [qIn, setQIn] = useState(wild ? "c.r, .o, d.." : "car, ca, cab");
  const words = useMemo(() => {
    const w = parseWords(wordsIn, false);
    return w.length ? w : ["cat", "car"];
  }, [wordsIn]);
  const queries = useMemo(() => parseWords(qIn, wild).slice(0, 4), [qIn, wild]);
  const nodes = useMemo(() => buildTrieShape(words), [words]);
  const frames = useMemo(() => trieFrames(words, queries, nodes, wild), [words, queries, nodes, wild]);
  const maxDepth = Math.max(...nodes.map((n) => n.depth));
  return (
    <StepViz
      title={wild ? "Wildcard search ('.') = trie + DFS backtracking" : "Trie: insert shares prefixes, search walks edges"}
      frames={frames}
      code={wild ? WILD_CODE : TRIE_CODE}
      inputs={
        <div className="stack" style={{ gap: 6 }}>
          <InputPicker
            value={wordsIn}
            onChange={setWordsIn}
            presets={[
              { label: "car family", value: "cat, car, cart, care, dog, do" },
              { label: "no sharing", value: "ox, bee, ant" },
            ]}
            placeholder="words to insert"
          />
          <InputPicker
            value={qIn}
            onChange={setQIn}
            presets={wild ? [{ label: "dots", value: "c.r, .o, d.." }, { label: "all dots", value: "..., .." }] : [{ label: "queries", value: "car, ca, cab" }]}
            placeholder={wild ? "patterns with ." : "words to search"}
          />
        </div>
      }
      draw={(fr) => {
        const onPath = new Set(fr.path);
        const dead = new Set(fr.dead);
        const ends = new Set(fr.ends);
        const toneOf = (id: number): Tone =>
          id === fr.cur ? (fr.found === true ? "done" : fr.found === false ? "bad" : "cur") : dead.has(id) ? "bad" : onPath.has(id) ? (fr.phase === "insert" ? "good" : "win") : "none";
        const vis = nodes.filter((n) => n.id < fr.created);
        return (
          <Svg w={560} h={24 + maxDepth * 44 + 34}>
            {vis
              .filter((n) => n.parent >= 0)
              .map((n) => {
                const p = nodes[n.parent];
                const hot = onPath.has(n.id) && onPath.has(p.id);
                return <line key={`e${n.id}`} x1={p.x} y1={p.y} x2={n.x} y2={n.y} stroke={hot ? "var(--accent)" : "var(--muted)"} strokeWidth={hot ? 3 : 1.5} />;
              })}
            {vis.map((n) => {
              const t = TONES[toneOf(n.id)];
              return (
                <g key={n.id}>
                  {ends.has(n.id) && <circle cx={n.x} cy={n.y} r={18} fill="none" stroke="var(--good)" strokeWidth={2} />}
                  <circle cx={n.x} cy={n.y} r={13} fill={t.fill} stroke={t.stroke} strokeWidth={2} />
                  <text x={n.x} y={n.y + 5} textAnchor="middle" fontSize={14} fontWeight={700} fill={t.text}>
                    {n.id === 0 ? "•" : n.ch}
                  </text>
                </g>
              );
            })}
          </Svg>
        );
      }}
      readout={(fr) => (
        <>
          <Var name="phase" value={fr.phase} />
          {fr.query !== undefined && (
            <Var
              name="query"
              value={
                <>
                  <span style={{ color: "var(--good)" }}>{fr.query.slice(0, fr.i)}</span>
                  {fr.query.slice(fr.i)}
                </>
              }
            />
          )}
          <Var name="nodes" value={`${fr.created} (vs ${words.reduce((a, w) => a + w.length, 0) + 1} without sharing)`} />
        </>
      )}
      tasks={
        wild
          ? [
              "Pattern `...` on **car family**: how many branches are explored before the first match?",
              "Worst case for `search` with only dots is the whole trie. Why is that still fine for LC 211's limits?",
              "Word Search II runs this same DFS, but the 'dots' are the 4 grid neighbours.",
            ]
          : [
              "Predict: how many nodes does inserting **care** create after **car** and **cart** exist?",
              "Why does `search(\"ca\")` fail but `startsWith(\"ca\")` succeed?",
              "Try **no sharing**: when does a trie save no space over a hash set?",
            ]
      }
    />
  );
}

const TrieBuildViz = () => <TrieViz wild={false} />;
const TrieWildViz = () => <TrieViz wild />;

// ───────────── Maximum XOR of two numbers (bitwise trie) ─────────────

const B = 4;
const XOR_CODE = `def findMaximumXOR(nums, B=4):
    root, best = {}, 0
    for x in nums:                # insert x, MSB first
        node = root
        for b in range(B - 1, -1, -1):
            node = node.setdefault((x >> b) & 1, {})
    for x in nums:                # greedy: want opposite bits
        node, cur = root, 0
        for b in range(B - 1, -1, -1):
            bit = (x >> b) & 1
            if 1 - bit in node:
                cur |= 1 << b
                node = node[1 - bit]
            else:
                node = node[bit]
        best = max(best, cur)
    return best`;

interface XorFrame extends Frame {
  created: string[];
  path: string[];
  forced: string[];
  x?: number;
  cur?: number;
  best: number;
}

const bin = (x: number) => x.toString(2).padStart(B, "0");

function xorFrames(nums: number[]): XorFrame[] {
  const f: XorFrame[] = [];
  const created = new Set<string>(["0:0"]);
  let best = 0;
  for (const x of nums) {
    const path = ["0:0"];
    let p = 0;
    for (let b = B - 1; b >= 0; b--) {
      p = p * 2 + ((x >> b) & 1);
      const key = `${B - b}:${p}`;
      created.add(key);
      path.push(key);
    }
    f.push({ created: [...created], path, forced: [], x, best, line: [3, 4, 5, 6], msg: `Insert ${x} = \`${bin(x)}\`: one node per bit, most significant first.` });
  }
  for (const x of nums) {
    const path = ["0:0"];
    const forced: string[] = [];
    let p = 0;
    let cur = 0;
    f.push({ created: [...created], path: [...path], forced: [], x, cur, best, line: [7, 8], msg: `Query x = ${x} (\`${bin(x)}\`): at every level prefer the **opposite** bit — a 1 in a higher bit beats all lower bits combined.` });
    for (let b = B - 1; b >= 0; b--) {
      const bit = (x >> b) & 1;
      const opp = `${B - b}:${p * 2 + (1 - bit)}`;
      if (created.has(opp)) {
        p = p * 2 + (1 - bit);
        cur |= 1 << b;
        path.push(opp);
        f.push({ created: [...created], path: [...path], forced: [...forced], x, cur, best, line: [10, 11, 12, 13], msg: `bit ${b} of x is ${bit}; branch ${1 - bit} exists → take it, XOR gains $2^${b}$ = ${1 << b}. cur = \`${bin(cur)}\`.` });
      } else {
        p = p * 2 + bit;
        const k = `${B - b}:${p}`;
        path.push(k);
        forced.push(k);
        f.push({ created: [...created], path: [...path], forced: [...forced], x, cur, best, line: [10, 14, 15], msg: `bit ${b} of x is ${bit}; no ${1 - bit} branch → forced to follow ${bit}, this bit of the XOR is 0.` });
      }
    }
    const nb = Math.max(best, cur);
    f.push({ created: [...created], path: [...path], forced: [...forced], x, cur, best: nb, line: 16, msg: `${x} XOR ${p} = ${cur}${cur > best ? " → **new best**" : ""}.` });
    best = nb;
  }
  f.push({ created: [...created], path: [], forced: [], best, line: 17, msg: `Answer **${best}**. Each query is $O(B)$, so $O(nB)$ total instead of $O(n^2)$ pairs.` });
  return f;
}

function XorTrieViz() {
  const [input, setInput] = useState("3, 10, 5, 12, 2, 8");
  const nums = useMemo(() => {
    const a = [...new Set(parseNums(input, 8).map((x) => Math.max(0, Math.min(15, x))))];
    return a.length >= 2 ? a : [3, 10, 5, 12, 2, 8];
  }, [input]);
  const frames = useMemo(() => xorFrames(nums), [nums]);
  const pos = (key: string) => {
    const [d, p] = key.split(":").map(Number);
    return { x: 20 + ((p + 0.5) / (1 << d)) * 520, y: 26 + d * 56, d, p };
  };
  return (
    <StepViz
      title="Maximum XOR with a bitwise trie"
      frames={frames}
      code={XOR_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "mixed", value: "3, 10, 5, 12, 2, 8" },
            { label: "powers of 2", value: "1, 2, 4, 8" },
          ]}
          placeholder="numbers 0–15"
        />
      }
      draw={(fr) => {
        const on = new Set(fr.path);
        const forced = new Set(fr.forced);
        return (
          <Svg w={560} h={26 + B * 56 + 40}>
            {fr.created
              .filter((k) => k !== "0:0")
              .map((k) => {
                const c = pos(k);
                const par = pos(`${c.d - 1}:${c.p >> 1}`);
                const hot = on.has(k);
                return (
                  <g key={`e${k}`}>
                    <line x1={par.x} y1={par.y} x2={c.x} y2={c.y} stroke={hot ? (forced.has(k) ? "var(--warn)" : "var(--accent)") : "var(--muted)"} strokeWidth={hot ? 3 : 1.2} />
                    <text x={(par.x + c.x) / 2 + (c.p & 1 ? 6 : -10)} y={(par.y + c.y) / 2} fontSize={10} fill="var(--muted)" className="lc-halo">
                      {c.p & 1}
                    </text>
                  </g>
                );
              })}
            {fr.created.map((k) => {
              const c = pos(k);
              const t = TONES[on.has(k) ? (forced.has(k) ? "warn" : "cur") : "none"];
              const leaf = c.d === B;
              return (
                <g key={k}>
                  <circle cx={c.x} cy={c.y} r={leaf ? 9 : 8} fill={t.fill} stroke={t.stroke} strokeWidth={2} />
                  {leaf && (
                    <text x={c.x} y={c.y + 24} textAnchor="middle" fontSize={11} fontWeight={700} fill="var(--text)" className="lc-mono">
                      {c.p}
                    </text>
                  )}
                </g>
              );
            })}
          </Svg>
        );
      }}
      readout={(fr) => (
        <>
          {fr.x !== undefined && <Var name="x" value={`${fr.x} = ${bin(fr.x)}`} />}
          {fr.cur !== undefined && <Var name="cur xor" value={`${fr.cur} = ${bin(fr.cur)}`} />}
          <Var name="best" value={fr.best} tone="good" />
          <div className="small muted">orange edges = forced to match x&apos;s bit</div>
        </>
      )}
      tasks={[
        "Predict the answer for **powers of 2** before playing. Which pair wins?",
        "Why is greedy correct here? Compare $2^3$ with $2^2 + 2^1 + 2^0$.",
        "LC 1707 adds a limit per query: sort queries by limit and insert numbers offline as the limit grows.",
      ]}
    />
  );
}

// ───────────────────────── Grids & graphs ─────────────────────────

function parseGrid(s: string, allowed: RegExp, maxR = 6, maxC = 8): number[][] {
  const rows = s
    .split(/[/|;\n]+/)
    .map((r) => r.replace(allowed, "").slice(0, maxC))
    .filter(Boolean)
    .slice(0, maxR);
  const C = Math.max(0, ...rows.map((r) => r.length));
  return rows.map((r) => Array.from({ length: C }, (_, c) => Number(r[c] ?? 0)));
}

const ISLAND_CODE = `def numIslands(grid):
    R, C = len(grid), len(grid[0])
    count = 0
    def sink(r, c):
        if r < 0 or r >= R or c < 0 or c >= C or grid[r][c] != "1":
            return
        grid[r][c] = "0"              # mark visited
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            sink(r + dr, c + dc)
    for r in range(R):
        for c in range(C):
            if grid[r][c] == "1":
                count += 1
                sink(r, c)
    return count`;

interface IslandFrame extends Frame {
  id: number[][];
  cur: [number, number] | null;
  count: number;
  depth: number;
}

const ISLAND_TONES: Tone[] = ["good", "alt", "warn", "win", "bad"];

function islandFrames(g: number[][]): IslandFrame[] {
  const R = g.length;
  const C = g[0]?.length ?? 0;
  const id = g.map((r) => r.map(() => 0));
  const f: IslandFrame[] = [];
  let count = 0;
  let depth = 0;
  const snap = (cur: [number, number] | null, line: number | number[], msg: string) => f.push({ id: id.map((r) => [...r]), cur, count, depth, line, msg });
  snap(null, [2, 3], "Scan every cell. Each time we hit **unvisited land**, that's a new island — then flood it so we never count it again.");
  const sink = (r: number, c: number) => {
    if (r < 0 || r >= R || c < 0 || c >= C || g[r][c] !== 1 || id[r][c]) return;
    depth++;
    id[r][c] = count;
    snap([r, c], 7, `Mark (${r},${c}) as part of island #${count}, then recurse into its 4 neighbours (recursion depth ${depth}).`);
    for (const [dr, dc] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ])
      sink(r + dr, c + dc);
    depth--;
  };
  for (let r = 0; r < R; r++)
    for (let c = 0; c < C; c++)
      if (g[r][c] === 1 && !id[r][c]) {
        count++;
        snap([r, c], [12, 13, 14], `(${r},${c}) is unvisited land → **island #${count}**. Sink the whole island.`);
        sink(r, c);
      }
  snap(null, 15, `Scan finished: **${count}** island${count === 1 ? "" : "s"}. Every cell is marked once → $O(R \\cdot C)$.`);
  return f;
}

function GridIslandsViz() {
  const [input, setInput] = useState("11000/11010/00100/00011");
  const g = useMemo(() => {
    const x = parseGrid(input, /[^01]/g);
    return x.length && x[0].length ? x : parseGrid("11000/11010/00100/00011", /[^01]/g);
  }, [input]);
  const frames = useMemo(() => islandFrames(g), [g]);
  const cs = Math.min(52, Math.floor(520 / g[0].length), Math.floor(300 / g.length));
  return (
    <StepViz
      title="Number of Islands (grid DFS / flood fill)"
      frames={frames}
      code={ISLAND_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "four", value: "11000/11010/00100/00011" },
            { label: "snake", value: "11110/00010/11110/10000/11111" },
            { label: "checker", value: "1010/0101/1010" },
          ]}
          placeholder="rows of 0/1 separated by /"
        />
      }
      draw={(fr) => (
        <Svg w={560} h={g.length * cs + 20}>
          <GridView
            rows={g.length}
            cols={g[0].length}
            cs={cs}
            x={(560 - g[0].length * cs) / 2}
            cell={(r, c) => {
              const isCur = fr.cur && fr.cur[0] === r && fr.cur[1] === c;
              if (isCur) return { text: fr.id[r][c] ? `#${fr.id[r][c]}` : "1", tone: "cur" };
              if (g[r][c] === 0) return { text: "", tone: "dim" };
              if (fr.id[r][c]) return { text: `#${fr.id[r][c]}`, tone: ISLAND_TONES[(fr.id[r][c] - 1) % ISLAND_TONES.length] };
              return { text: "1", tone: "none" };
            }}
          />
        </Svg>
      )}
      readout={(fr) => (
        <>
          <Var name="count" value={fr.count} tone="good" />
          <Var name="recursion depth" value={fr.depth} />
        </>
      )}
      tasks={[
        "On **snake**, watch the recursion depth. For a 300×300 all-land grid Python would overflow — rewrite `sink` with an explicit stack.",
        "Max Area of Island: make `sink` return `1 + sum(neighbours)` instead of nothing.",
        "Surrounded Regions: flood from the **border** first, then everything unmarked is captured.",
      ]}
    />
  );
}

const ROT_CODE = `def orangesRotting(grid):
    R, C = len(grid), len(grid[0])
    q = deque((r, c) for r in range(R) for c in range(C) if grid[r][c] == 2)
    fresh = sum(row.count(1) for row in grid)
    minutes = 0
    while q and fresh:
        for _ in range(len(q)):           # one minute = one BFS layer
            r, c = q.popleft()
            for nr, nc in ((r+1, c), (r-1, c), (r, c+1), (r, c-1)):
                if 0 <= nr < R and 0 <= nc < C and grid[nr][nc] == 1:
                    grid[nr][nc] = 2
                    fresh -= 1
                    q.append((nr, nc))
        minutes += 1
    return minutes if fresh == 0 else -1`;

interface RotFrame extends Frame {
  g: number[][];
  t: number[][];
  q: [number, number][];
  cur: [number, number] | null;
  fresh: number;
  minutes: number;
  newly: string[];
}

function rotFrames(g0: number[][]): RotFrame[] {
  const g = g0.map((r) => [...r]);
  const R = g.length;
  const C = g[0].length;
  const t: number[][] = g.map((r) => r.map((v) => (v === 2 ? 0 : -1)));
  const q: [number, number][] = [];
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (g[r][c] === 2) q.push([r, c]);
  let fresh = g.flat().filter((v) => v === 1).length;
  let minutes = 0;
  const f: RotFrame[] = [];
  const snap = (cur: [number, number] | null, newly: string[], line: number | number[], msg: string) =>
    f.push({ g: g.map((r) => [...r]), t: t.map((r) => [...r]), q: q.map((x) => [x[0], x[1]] as [number, number]), cur, fresh, minutes, newly, line, msg });
  snap(null, [], [3, 4, 5], `**Multi-source** BFS: all ${q.length} rotten orange${q.length === 1 ? "" : "s"} start in the queue at minute 0. Fresh = ${fresh}.`);
  while (q.length && fresh) {
    const size = q.length;
    snap(null, [], [6, 7], `Minute ${minutes + 1}: process exactly the ${size} orange${size === 1 ? "" : "s"} that rotted at minute ${minutes}.`);
    for (let k = 0; k < size; k++) {
      const [r, c] = q.shift()!;
      const newly: string[] = [];
      for (const [nr, nc] of [
        [r + 1, c],
        [r - 1, c],
        [r, c + 1],
        [r, c - 1],
      ])
        if (nr >= 0 && nr < R && nc >= 0 && nc < C && g[nr][nc] === 1) {
          g[nr][nc] = 2;
          t[nr][nc] = minutes + 1;
          fresh--;
          q.push([nr, nc]);
          newly.push(`${nr},${nc}`);
        }
      snap([r, c], newly, newly.length ? [8, 9, 10, 11, 12, 13] : [8, 9, 10], newly.length ? `(${r},${c}) infects ${newly.length} fresh neighbour${newly.length === 1 ? "" : "s"} → they join the back of the queue.` : `(${r},${c}) has no fresh neighbours.`);
    }
    minutes++;
    snap(null, [], 14, `End of minute ${minutes}. Fresh left: ${fresh}.`);
  }
  snap(null, [], 15, fresh === 0 ? `All oranges rotten after **${minutes}** minute${minutes === 1 ? "" : "s"}.` : `${fresh} fresh orange${fresh === 1 ? " is" : "s are"} unreachable → **-1**.`);
  return f;
}

function MultiSourceBfsViz() {
  const [input, setInput] = useState("2110/1100/0111/1012");
  const g = useMemo(() => {
    const x = parseGrid(input, /[^012]/g);
    return x.length && x[0].length ? x : parseGrid("211/110/011", /[^012]/g);
  }, [input]);
  const frames = useMemo(() => rotFrames(g), [g]);
  const cs = Math.min(52, Math.floor(520 / g[0].length), Math.floor(300 / g.length));
  return (
    <StepViz
      title="Rotting Oranges (multi-source BFS)"
      frames={frames}
      code={ROT_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "two sources", value: "2110/1100/0111/1012" },
            { label: "classic", value: "211/110/011" },
            { label: "unreachable", value: "211/011/101" },
          ]}
          placeholder="rows of 0/1/2 separated by /"
        />
      }
      draw={(fr) => {
        const inQ = new Set(fr.q.map(([r, c]) => `${r},${c}`));
        const newly = new Set(fr.newly);
        return (
          <Svg w={560} h={g.length * cs + 20}>
            <GridView
              rows={g.length}
              cols={g[0].length}
              cs={cs}
              x={(560 - g[0].length * cs) / 2}
              cell={(r, c) => {
                const v = fr.g[r][c];
                const k = `${r},${c}`;
                if (fr.cur && fr.cur[0] === r && fr.cur[1] === c) return { text: `t${fr.t[r][c]}`, tone: "cur" };
                if (v === 0) return { text: "", tone: "dim" };
                if (v === 1) return { text: "🍊", tone: "warn" };
                return { text: `t${fr.t[r][c]}`, tone: newly.has(k) ? "alt" : inQ.has(k) ? "bad" : "dim" };
              }}
            />
          </Svg>
        );
      }}
      readout={(fr) => (
        <>
          <Var name="minutes" value={fr.minutes} />
          <Var name="fresh" value={fr.fresh} tone={fr.fresh ? "warn" : "good"} />
          <Var name="queue" value={fr.q.map(([r, c]) => `(${r},${c})`).join(" ") || "empty"} />
          <div className="small muted">tN = rotted at minute N · red = in queue · purple = just infected</div>
        </>
      )}
      tasks={[
        "Why start with **all** rotten oranges in the queue instead of running BFS from each one?",
        "01 Matrix is identical: start from every 0, the BFS layer number is the distance.",
        "What breaks if you forget the `for _ in range(len(q))` layer loop?",
      ]}
    />
  );
}

const BIP_CODE = `def isBipartite(graph):
    color = {}
    for s in range(len(graph)):
        if s in color:
            continue
        color[s] = 0
        q = deque([s])
        while q:
            u = q.popleft()
            for v in graph[u]:
                if v not in color:
                    color[v] = 1 - color[u]
                    q.append(v)
                elif color[v] == color[u]:
                    return False     # odd cycle
    return True`;

interface BipFrame extends Frame {
  color: Record<number, number>;
  cur: number;
  edge?: [number, number];
  conflict?: [number, number];
  q: number[];
  result?: boolean;
}

function bipFrames(n: number, edges: [number, number][]): BipFrame[] {
  const adj: number[][] = Array.from({ length: n }, () => []);
  for (const [a, b] of edges) {
    adj[a].push(b);
    adj[b].push(a);
  }
  adj.forEach((l) => l.sort((a, b) => a - b));
  const color: Record<number, number> = {};
  const f: BipFrame[] = [];
  let q: number[] = [];
  const snap = (cur: number, line: number | number[], msg: string, extra: Partial<BipFrame> = {}) => f.push({ color: { ...color }, cur, q: [...q], line, msg, ...extra });
  for (let s = 0; s < n; s++) {
    if (s in color) continue;
    color[s] = 0;
    q = [s];
    snap(s, [6, 7], `Node ${s} is uncoloured → new component. Colour it **A** and BFS from it.`);
    while (q.length) {
      const u = q.shift()!;
      snap(u, 9, `Pop ${u} (colour ${color[u] ? "B" : "A"}). Every neighbour must get the **other** colour.`);
      for (const v of adj[u]) {
        if (!(v in color)) {
          color[v] = 1 - color[u];
          q.push(v);
          snap(u, [11, 12, 13], `${v} uncoloured → colour it ${color[v] ? "B" : "A"}, enqueue.`, { edge: [u, v] });
        } else if (color[v] === color[u]) {
          snap(u, [14, 15], `${u} and ${v} are adjacent **and** both ${color[u] ? "B" : "A"} → an odd cycle exists → **not bipartite**.`, { edge: [u, v], conflict: [u, v], result: false });
          return f;
        } else snap(u, 14, `${v} already has the opposite colour ✓.`, { edge: [u, v] });
      }
    }
  }
  snap(-1, 16, "Every edge joins A to B → **bipartite** (equivalently: no odd cycle).", { result: true });
  return f;
}

function BipartiteViz() {
  const [input, setInput] = useState("0-1, 1-2, 2-3, 3-0, 3-4, 4-5");
  const { n, edges } = useMemo(() => {
    const es: [number, number][] = [];
    for (const m of input.matchAll(/(\d+)\s*-\s*(\d+)/g)) {
      const a = Number(m[1]);
      const b = Number(m[2]);
      if (a < 8 && b < 8 && a !== b && !es.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) es.push([a, b]);
    }
    if (!es.length) es.push([0, 1]);
    return { n: Math.max(...es.flat()) + 1, edges: es };
  }, [input]);
  const frames = useMemo(() => bipFrames(n, edges), [n, edges]);
  const nodes = Array.from({ length: n }, (_, i) => ({ id: i, x: 280 + 120 * Math.cos((2 * Math.PI * i) / n - Math.PI / 2), y: 150 + 115 * Math.sin((2 * Math.PI * i) / n - Math.PI / 2) }));
  const gEdges: GEdge[] = edges.map(([u, v]) => ({ u, v }));
  return (
    <StepViz
      title="Is Graph Bipartite? (BFS 2-colouring)"
      frames={frames}
      code={BIP_CODE}
      inputs={
        <InputPicker
          value={input}
          onChange={setInput}
          presets={[
            { label: "even cycle", value: "0-1, 1-2, 2-3, 3-0, 3-4, 4-5" },
            { label: "odd cycle", value: "0-1, 1-2, 2-3, 3-4, 4-0" },
            { label: "two parts", value: "0-1, 1-2, 3-4, 4-5, 5-6" },
          ]}
          placeholder="edges like 0-1, 1-2"
        />
      }
      draw={(fr) => {
        const same = (e: GEdge, p?: [number, number]) => !!p && ((e.u === p[0] && e.v === p[1]) || (e.u === p[1] && e.v === p[0]));
        return (
          <Svg w={560} h={300}>
            <GraphView
              nodes={nodes}
              edges={gEdges}
              nodeTone={(id) => (id === fr.cur ? "cur" : fr.color[id as number] === 0 ? "win" : fr.color[id as number] === 1 ? "alt" : "none")}
              edgeTone={(e) => (same(e, fr.conflict) ? "bad" : same(e, fr.edge) ? "cur" : "none")}
              nodeSub={(id) => (fr.color[id as number] === undefined ? null : fr.color[id as number] ? "B" : "A")}
            />
          </Svg>
        );
      }}
      readout={(fr) => (
        <>
          <Var name="queue" value={repr(fr.q)} />
          {fr.result !== undefined && <Var name="bipartite" value={repr(fr.result)} tone={fr.result ? "good" : "bad"} />}
          <div className="small muted">blue = colour A · purple = colour B</div>
        </>
      )}
      tasks={[
        "Predict: is a cycle of length 5 bipartite? Run **odd cycle**.",
        "Why does the outer `for s` loop matter? Try **two parts**.",
        "Possible Bipartition (LC 886) is this exact check on a 'dislike' graph.",
      ]}
    />
  );
}

export const VIZ: Record<string, ComponentType> = {
  "tree-traversals": TreeTraversalsViz,
  "max-path-sum": MaxPathSumViz,
  "bst-validate": BstValidateViz,
  lca: LcaViz,
  "build-tree": BuildTreeViz,
  "trie-build": TrieBuildViz,
  "trie-wildcard": TrieWildViz,
  "xor-trie": XorTrieViz,
  "grid-islands": GridIslandsViz,
  "multi-source-bfs": MultiSourceBfsViz,
  "bipartite-color": BipartiteViz,
};
