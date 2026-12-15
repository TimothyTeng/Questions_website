"use client";

// Part 3 (second half) visuals: topological sort, shortest paths, union-find and MSTs.

import { useMemo, useState, type ComponentType } from "react";
import { Choice } from "@/components/viz/Frame";
import { ArrayRow, BoxList, GraphView, GridView, Label, StepViz, Svg, Var, repr, type Frame, type GEdge, type GNode, type Tone } from "./kit";

type Pt = [number, number];
interface GraphPreset {
  label: string;
  n: number;
  pos: Pt[];
  /** [u, v] or [u, v, w]. */
  edges: number[][];
  directed?: boolean;
  names?: string[];
}

const nodesOf = (g: GraphPreset): GNode[] => g.pos.map(([x, y], i) => ({ id: i, x, y, label: g.names?.[i] }));
const fmtD = (d: number) => (d === Infinity ? "∞" : String(d));
/** Edge key; undirected edges are normalised so u–v and v–u match. */
const ek = (u: number, v: number, directed = true) => (directed || u < v ? `${u}-${v}` : `${v}-${u}`);
const eKeyOf = (e: GEdge, directed = true) => ek(Number(e.u), Number(e.v), directed);

function presetChoice(presets: { label: string }[], value: number, onChange: (v: number) => void) {
  return <Choice value={value} options={presets.map((p, i) => ({ v: i, label: p.label }))} onChange={onChange} />;
}

// ───────────────────────── Kahn's algorithm ─────────────────────────

const TOPO_PRESETS: GraphPreset[] = [
  {
    label: "course plan (DAG)",
    n: 7,
    pos: [
      [60, 70],
      [190, 40],
      [190, 150],
      [320, 80],
      [470, 140],
      [320, 215],
      [60, 215],
    ],
    edges: [
      [0, 1],
      [0, 2],
      [1, 3],
      [2, 3],
      [3, 4],
      [2, 5],
      [5, 4],
      [6, 5],
    ],
    directed: true,
  },
  {
    label: "has a cycle",
    n: 6,
    pos: [
      [60, 130],
      [190, 55],
      [340, 55],
      [265, 165],
      [150, 230],
      [380, 230],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 1],
      [0, 4],
      [4, 5],
    ],
    directed: true,
  },
];

const adjOf = (g: GraphPreset) => {
  const adj: number[][] = Array.from({ length: g.n }, () => []);
  for (const [u, v] of g.edges) adj[u].push(v);
  return adj;
};

const KAHN_CODE = `def topo_sort(n, edges):
    graph = [[] for _ in range(n)]
    indeg = [0] * n
    for u, v in edges:
        graph[u].append(v)
        indeg[v] += 1
    q = deque(i for i in range(n) if indeg[i] == 0)
    order = []
    while q:
        u = q.popleft()
        order.append(u)
        for v in graph[u]:
            indeg[v] -= 1
            if indeg[v] == 0:
                q.append(v)
    return order if len(order) == n else []  # [] → cycle`;

interface KahnFrame extends Frame {
  indeg: number[];
  q: number[];
  order: number[];
  used: string[];
  u?: number;
  edge?: string;
  stuck?: boolean;
}

function kahnFrames(g: GraphPreset): KahnFrame[] {
  const adj = adjOf(g);
  const indeg = Array<number>(g.n).fill(0);
  for (const [, v] of g.edges) indeg[v]++;
  const q: number[] = [];
  const order: number[] = [];
  const used: string[] = [];
  const f: KahnFrame[] = [];
  const push = (x: Omit<KahnFrame, "indeg" | "q" | "order" | "used">) => f.push({ indeg: [...indeg], q: [...q], order: [...order], used: [...used], ...x });
  push({ line: [2, 3, 4, 5, 6], msg: "Build adjacency lists and count incoming edges. **Indegree** (above each node) = number of prerequisites not yet satisfied." });
  for (let i = 0; i < g.n; i++) if (indeg[i] === 0) q.push(i);
  push({ line: 7, msg: `Nodes with indegree 0 depend on nothing, so they can go first: queue = ${repr(q)}.` });
  while (q.length) {
    const u = q.shift()!;
    order.push(u);
    push({ u, line: [10, 11], msg: `Pop **${u}** and output it: everything it depends on is already in \`order\`.` });
    for (const v of adj[u]) {
      indeg[v]--;
      used.push(ek(u, v));
      push({ u, edge: ek(u, v), line: 13, msg: `Edge ${u}→${v} is now satisfied: indeg[${v}] drops to **${indeg[v]}**.` });
      if (indeg[v] === 0) {
        q.push(v);
        push({ u, edge: ek(u, v), line: [14, 15], msg: `indeg[${v}] = 0: all prerequisites of ${v} are done, so enqueue it.` });
      }
    }
  }
  if (order.length === g.n) push({ line: 16, msg: `All ${g.n} nodes output: **${order.join(" → ")}** is a valid topological order.` });
  else {
    const left = Array.from({ length: g.n }, (_, i) => i).filter((i) => !order.includes(i));
    push({
      line: 16,
      stuck: true,
      msg: `Queue empty but only ${order.length}/${g.n} nodes output. Nodes ${left.join(", ")} still wait on each other, so they lie on a **cycle** (or depend on one). Return \`[]\`.`,
    });
  }
  return f;
}

export function KahnViz() {
  const [pi, setPi] = useState(0);
  const g = TOPO_PRESETS[pi];
  const frames = useMemo(() => kahnFrames(TOPO_PRESETS[pi]), [pi]);
  const nodes = nodesOf(g);
  const edges: GEdge[] = g.edges.map(([u, v]) => ({ u, v, directed: true }));
  return (
    <StepViz
      title="Kahn's algorithm (BFS on indegrees)"
      frames={frames}
      code={KAHN_CODE}
      inputs={presetChoice(TOPO_PRESETS, pi, setPi)}
      draw={(f) => (
        <Svg w={560} h={380}>
          <GraphView
            nodes={nodes}
            edges={edges}
            nodeTone={(id) => {
              const i = Number(id);
              if (i === f.u) return "cur";
              if (f.order.includes(i)) return "done";
              if (f.q.includes(i)) return "win";
              return f.stuck ? "bad" : "none";
            }}
            edgeTone={(e) => {
              const k = eKeyOf(e);
              return k === f.edge ? "cur" : f.used.includes(k) ? "dim" : "none";
            }}
            nodeSub={(id) => `in=${f.indeg[Number(id)]}`}
          />
          <BoxList x={10} y={290} items={f.q} label="queue (indegree 0, ready to output)" />
          <BoxList x={10} y={345} items={f.order} label="order (output)" tone={() => "done"} />
        </Svg>
      )}
      readout={(f) => (
        <>
          <Var name="indeg" value={repr(f.indeg)} />
          <Var name="q" value={repr(f.q)} />
          <Var name="order" value={repr(f.order)} tone={f.stuck ? "bad" : f.order.length === g.n ? "good" : undefined} />
        </>
      )}
      tasks={[
        "Predict: in the **course plan**, which node is output last, and why must it be?",
        "Switch to **has a cycle**. Which indegrees never reach 0? That is exactly the cycle test of Course Schedule.",
        "The queue sometimes holds 2+ nodes. What does that say about how many valid orders exist? (Course Schedule II accepts any.)",
      ]}
    />
  );
}

// ───────────────────────── DFS three colours ─────────────────────────

const DFS_TOPO_CODE = `def topo_dfs(n, graph):
    color = [0] * n          # 0 white, 1 grey, 2 black
    order = []
    def dfs(u):
        color[u] = 1         # grey: on the current path
        for v in graph[u]:
            if color[v] == 1:
                return False  # back edge → cycle
            if color[v] == 0 and not dfs(v):
                return False
        color[u] = 2         # black: fully explored
        order.append(u)      # post-order
        return True
    for u in range(n):
        if color[u] == 0 and not dfs(u):
            return []
    return order[::-1]`;

interface DfsFrame extends Frame {
  color: number[];
  order: number[];
  stack: number[];
  edge?: string;
  edgeTone?: Tone;
  done?: boolean;
}

function dfsTopoFrames(g: GraphPreset): DfsFrame[] {
  const adj = adjOf(g);
  const color = Array<number>(g.n).fill(0);
  const order: number[] = [];
  const stack: number[] = [];
  const f: DfsFrame[] = [];
  const push = (x: Omit<DfsFrame, "color" | "order" | "stack">) => f.push({ color: [...color], order: [...order], stack: [...stack], ...x });
  push({ line: [2, 3], msg: "Every node starts **white** (unvisited)." });
  const dfs = (u: number): boolean => {
    color[u] = 1;
    stack.push(u);
    push({ line: 5, msg: `Enter ${u}: colour it **grey**, meaning it is on the current recursion path.` });
    for (const v of adj[u]) {
      const k = ek(u, v);
      if (color[v] === 1) {
        push({ line: [7, 8], edge: k, edgeTone: "bad", msg: `Edge ${u}→${v} reaches a **grey** node: ${v} is an ancestor on the current path, so this back edge closes a **cycle**.` });
        return false;
      }
      if (color[v] === 2) {
        push({ line: 9, edge: k, edgeTone: "good", msg: `${v} is **black** (already finished and in \`order\`), so it will end up after ${u}. Nothing to do.` });
        continue;
      }
      push({ line: 9, edge: k, edgeTone: "cur", msg: `${v} is white: recurse into it.` });
      if (!dfs(v)) return false;
      push({ line: 6, edge: k, edgeTone: "good", msg: `Back in ${u} after finishing ${v}; try ${u}'s next edge.` });
    }
    color[u] = 2;
    stack.pop();
    order.push(u);
    push({ line: [11, 12], msg: `Everything reachable from ${u} is finished, so colour ${u} **black** and append it: post-order = ${repr(order)}.` });
    return true;
  };
  for (let u = 0; u < g.n; u++) {
    if (color[u] !== 0) continue;
    push({ line: 15, msg: `${u} is still white: start a DFS from it.` });
    if (!dfs(u)) {
      push({ line: 16, msg: "Cycle found, so no topological order exists. Return `[]`." });
      return f;
    }
  }
  push({
    line: 17,
    done: true,
    msg: `Reverse the post-order: **${[...order].reverse().join(" → ")}**. A node finishes only after everything it points to, so reversing puts every edge forward.`,
  });
  return f;
}

export function DfsTopoViz() {
  const [pi, setPi] = useState(0);
  const g = TOPO_PRESETS[pi];
  const frames = useMemo(() => dfsTopoFrames(TOPO_PRESETS[pi]), [pi]);
  const nodes = nodesOf(g);
  const edges: GEdge[] = g.edges.map(([u, v]) => ({ u, v, directed: true }));
  return (
    <StepViz
      title="DFS topological sort with white / grey / black"
      frames={frames}
      code={DFS_TOPO_CODE}
      inputs={presetChoice(TOPO_PRESETS, pi, setPi)}
      draw={(f) => {
        const pathEdges = new Set(f.stack.slice(1).map((v, i) => ek(f.stack[i], v)));
        const top = f.stack[f.stack.length - 1];
        return (
          <Svg w={560} h={380}>
            <GraphView
              nodes={nodes}
              edges={edges}
              nodeTone={(id) => {
                const i = Number(id);
                if (f.color[i] === 2) return "done";
                if (f.color[i] === 1) return i === top ? "cur" : "warn";
                return "none";
              }}
              edgeTone={(e) => {
                const k = eKeyOf(e);
                if (k === f.edge) return f.edgeTone ?? "cur";
                return pathEdges.has(k) ? "win" : "none";
              }}
              nodeSub={(id) => ["white", "grey", "black"][f.color[Number(id)]]}
            />
            <BoxList x={10} y={290} items={f.stack} label="recursion path (grey nodes)" tone={(i) => (i === f.stack.length - 1 ? "cur" : "warn")} />
            <BoxList
              x={10}
              y={345}
              items={f.done ? [...f.order].reverse() : f.order}
              label={f.done ? "answer = reversed post-order" : "post-order (black nodes, in finishing order)"}
              tone={() => "done"}
            />
          </Svg>
        );
      }}
      readout={(f) => (
        <>
          <Var name="color" value={repr(f.color)} />
          <Var name="path" value={repr(f.stack)} />
          <Var name="order" value={repr(f.order)} tone="good" />
        </>
      )}
      tasks={[
        "Why isn't a visited (black) node enough to signal a cycle? Find a black-target edge in the course plan that is **not** a cycle.",
        "Switch to **has a cycle**: which grey node does the back edge hit, and what's on the recursion path at that moment?",
        "Predict the first node appended to post-order before playing. (It's a node with no outgoing edges.)",
      ]}
    />
  );
}

// ───────────────────────── DAG DP: earliest finish (Parallel Courses III) ─────────────────────────

const DAG_DP_CODE = `def minimumTime(n, relations, time):
    graph = [[] for _ in range(n)]
    indeg = [0] * n
    for u, v in relations:
        graph[u].append(v); indeg[v] += 1
    finish = time[:]          # earliest finish of each course
    q = deque(i for i in range(n) if indeg[i] == 0)
    while q:
        u = q.popleft()
        for v in graph[u]:
            finish[v] = max(finish[v], finish[u] + time[v])
            indeg[v] -= 1
            if indeg[v] == 0:
                q.append(v)
    return max(finish)`;

const DAG_TIMES = [
  [3, 2, 5, 4, 1, 6, 2],
  [1, 1, 1, 1, 1, 1, 1],
];

interface DagFrame extends Frame {
  finish: number[];
  indeg: number[];
  q: number[];
  popped: number[];
  u?: number;
  edge?: string;
  improved?: boolean;
  /** Best predecessor of each node (for the critical path). */
  from: number[];
  done?: boolean;
}

function dagFrames(g: GraphPreset, time: number[]): DagFrame[] {
  const adj = adjOf(g);
  const indeg = Array<number>(g.n).fill(0);
  for (const [, v] of g.edges) indeg[v]++;
  const finish = [...time];
  const from = Array<number>(g.n).fill(-1);
  const q: number[] = [];
  const popped: number[] = [];
  const f: DagFrame[] = [];
  const push = (x: Omit<DagFrame, "finish" | "indeg" | "q" | "popped" | "from">) =>
    f.push({ finish: [...finish], indeg: [...indeg], q: [...q], popped: [...popped], from: [...from], ...x });
  push({ line: [2, 3, 4, 5, 6], msg: `Start with finish[i] = time[i]: a course with no prerequisites finishes after its own duration. Times = ${repr(time)}.` });
  for (let i = 0; i < g.n; i++) if (indeg[i] === 0) q.push(i);
  push({ line: 7, msg: `Courses with no prerequisites start at time 0: queue = ${repr(q)}.` });
  while (q.length) {
    const u = q.shift()!;
    popped.push(u);
    push({ u, line: 9, msg: `Pop ${u}. Its finish time **${finish[u]}** is final: every predecessor has already pushed its value into it.` });
    for (const v of adj[u]) {
      const cand = finish[u] + time[v];
      const improved = cand > finish[v];
      if (improved) {
        finish[v] = cand;
        from[v] = u;
      }
      indeg[v]--;
      push({
        u,
        edge: ek(u, v),
        improved,
        line: [11, 12],
        msg: improved
          ? `${v} can't start before ${u} ends: finish[${v}] = max(…, finish[${u}] + time[${v}]) = max(…, ${cand - time[v]} + ${time[v]}) = **${cand}**.`
          : `finish[${u}] + time[${v}] = ${cand} ≤ ${finish[v]}: another prerequisite of ${v} ends later, so keep ${finish[v]}.`,
      });
      if (indeg[v] === 0) {
        q.push(v);
        push({ u, edge: ek(u, v), line: [13, 14], msg: `All prerequisites of ${v} processed, so its value is final: enqueue it.` });
      }
    }
  }
  const best = Math.max(...finish);
  push({ line: 15, done: true, msg: `Answer = max(finish) = **${best}**. The highlighted chain is the **critical path**: the longest path in the DAG, weighted by time.` });
  return f;
}

export function DagDpViz() {
  const [ti, setTi] = useState(0);
  const g = TOPO_PRESETS[0];
  const time = DAG_TIMES[ti];
  const frames = useMemo(() => dagFrames(TOPO_PRESETS[0], DAG_TIMES[ti]), [ti]);
  const nodes = nodesOf(g).map((n) => ({ ...n, label: `${n.id}` }));
  const edges: GEdge[] = g.edges.map(([u, v]) => ({ u, v, directed: true }));
  return (
    <StepViz
      title="DP on a DAG: earliest finish time"
      frames={frames}
      code={DAG_DP_CODE}
      inputs={
        <Choice
          value={ti}
          options={[
            { v: 0, label: "time = [3,2,5,4,1,6,2]" },
            { v: 1, label: "all times 1 (= longest path length)" },
          ]}
          onChange={setTi}
        />
      }
      draw={(f) => {
        const crit = new Set<string>();
        if (f.done) {
          let v = f.finish.indexOf(Math.max(...f.finish));
          while (f.from[v] >= 0) {
            crit.add(ek(f.from[v], v));
            v = f.from[v];
          }
        }
        return (
          <Svg w={560} h={330}>
            <GraphView
              nodes={nodes}
              edges={edges}
              nodeTone={(id) => {
                const i = Number(id);
                if (i === f.u) return "cur";
                if (f.popped.includes(i)) return "done";
                if (f.q.includes(i)) return "win";
                return "none";
              }}
              edgeTone={(e) => {
                const k = eKeyOf(e);
                if (crit.has(k)) return "warn";
                if (k === f.edge) return f.improved ? "good" : "bad";
                return "none";
              }}
              nodeSub={(id) => `t=${time[Number(id)]} fin=${f.finish[Number(id)]}`}
            />
            <BoxList x={10} y={290} items={f.q} label="queue" />
          </Svg>
        );
      }}
      readout={(f) => (
        <>
          <Var name="finish" value={repr(f.finish)} tone={f.done ? "good" : undefined} />
          <Var name="indeg" value={repr(f.indeg)} />
        </>
      )}
      tasks={[
        "Why is it safe to read `finish[u]` when `u` is popped? (What does topological order guarantee about its predecessors?)",
        "With all times 1, the answer is the number of nodes on the longest path. Check it against the picture.",
        "Swap `max` for `min` and `+ time[v]` for `+ w(u,v)`: what does the same loop compute? (Shortest paths in a DAG, even with negative weights.)",
      ]}
    />
  );
}

// ───────────────────────── Dijkstra ─────────────────────────

const DIJKSTRA_CODE = `def dijkstra(n, graph, src):
    dist = [inf] * n
    dist[src] = 0
    heap = [(0, src)]
    while heap:
        d, u = heappop(heap)
        if d > dist[u]:
            continue            # stale entry: u was improved
        for v, w in graph[u]:
            nd = d + w
            if nd < dist[v]:
                dist[v] = nd
                heappush(heap, (nd, v))
    return dist`;

const DIJ_PRESETS: GraphPreset[] = [
  {
    label: "undirected (6 nodes)",
    n: 6,
    directed: false,
    pos: [
      [50, 150],
      [150, 245],
      [220, 140],
      [380, 230],
      [500, 130],
      [300, 50],
    ],
    edges: [
      [0, 1, 7],
      [0, 2, 9],
      [0, 5, 14],
      [1, 2, 10],
      [1, 3, 15],
      [2, 3, 11],
      [2, 5, 2],
      [3, 4, 6],
      [4, 5, 9],
    ],
  },
  {
    label: "directed, with stale entries",
    n: 5,
    directed: true,
    pos: [
      [60, 150],
      [220, 60],
      [220, 240],
      [380, 150],
      [510, 150],
    ],
    edges: [
      [0, 1, 4],
      [0, 2, 1],
      [2, 1, 2],
      [1, 3, 1],
      [2, 3, 5],
      [3, 4, 3],
    ],
  },
];

const wAdjOf = (g: GraphPreset) => {
  const adj: [number, number][][] = Array.from({ length: g.n }, () => []);
  for (const [u, v, w] of g.edges) {
    adj[u].push([v, w]);
    if (!g.directed) adj[v].push([u, w]);
  }
  return adj;
};

interface DijFrame extends Frame {
  dist: number[];
  heap: [number, number][];
  settled: boolean[];
  prev: number[];
  u?: number;
  edge?: string;
  edgeTone?: Tone;
  popped?: [number, number];
}

function dijkstraFrames(g: GraphPreset): DijFrame[] {
  const adj = wAdjOf(g);
  const dist = Array<number>(g.n).fill(Infinity);
  const prev = Array<number>(g.n).fill(-1);
  const settled = Array<boolean>(g.n).fill(false);
  const heap: [number, number][] = [];
  const f: DijFrame[] = [];
  const push = (x: Omit<DijFrame, "dist" | "heap" | "settled" | "prev">) =>
    f.push({ dist: [...dist], heap: [...heap].sort((a, b) => a[0] - b[0] || a[1] - b[1]), settled: [...settled], prev: [...prev], ...x });
  dist[0] = 0;
  heap.push([0, 0]);
  push({ line: [2, 3, 4], msg: "dist = ∞ everywhere except the source 0. The heap holds (distance, node) pairs, smallest first." });
  while (heap.length) {
    heap.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const [d, u] = heap.shift()!;
    if (d > dist[u]) {
      push({
        u,
        popped: [d, u],
        line: [6, 7, 8],
        msg: `Pop (${d}, ${u}), but dist[${u}] is already ${dist[u]} < ${d}. This is a **stale** entry pushed before ${u} improved: skip it. (Lazy deletion: we never search the heap to decrease a key.)`,
      });
      continue;
    }
    settled[u] = true;
    push({
      u,
      popped: [d, u],
      line: 6,
      msg: `Pop (${d}, ${u}), the smallest tentative distance. Every other route would leave the heap with a distance ≥ ${d} and only add non-negative edges, so dist[${u}] = **${d}** is final.`,
    });
    for (const [v, w] of adj[u]) {
      const nd = d + w;
      const k = ek(u, v, g.directed);
      if (nd < dist[v]) {
        const old = dist[v];
        dist[v] = nd;
        prev[v] = u;
        heap.push([nd, v]);
        push({ u, edge: k, edgeTone: "good", line: [10, 11, 12, 13], msg: `Relax ${u}→${v}: ${d} + ${w} = ${nd} < ${fmtD(old)}, so dist[${v}] = **${nd}** and push (${nd}, ${v}).` });
      } else {
        push({
          u,
          edge: k,
          edgeTone: "bad",
          line: [10, 11],
          msg: `Relax ${u}→${v}: ${d} + ${w} = ${nd} ≥ dist[${v}] = ${dist[v]}${settled[v] ? " (already final)" : ""}. No improvement.`,
        });
      }
    }
  }
  push({ line: 14, msg: `Heap empty. dist = ${repr(dist)}. The highlighted edges (each node's \`prev\`) form the **shortest-path tree**.` });
  return f;
}

export function DijkstraViz() {
  const [pi, setPi] = useState(0);
  const g = DIJ_PRESETS[pi];
  const frames = useMemo(() => dijkstraFrames(DIJ_PRESETS[pi]), [pi]);
  const nodes = nodesOf(g);
  const edges: GEdge[] = g.edges.map(([u, v, w]) => ({ u, v, w, directed: g.directed }));
  return (
    <StepViz
      title="Dijkstra with a binary heap"
      frames={frames}
      code={DIJKSTRA_CODE}
      inputs={presetChoice(DIJ_PRESETS, pi, setPi)}
      draw={(f) => (
        <Svg w={560} h={350}>
          <GraphView
            nodes={nodes}
            edges={edges}
            nodeTone={(id) => {
              const i = Number(id);
              if (i === f.u) return "cur";
              if (f.settled[i]) return "done";
              if (f.dist[i] < Infinity) return "win";
              return "none";
            }}
            edgeTone={(e) => {
              const a = Number(e.u);
              const b = Number(e.v);
              const k = ek(a, b, g.directed);
              if (k === f.edge) return f.edgeTone ?? "cur";
              if (f.prev[b] === a || (!g.directed && f.prev[a] === b)) return "win";
              return "dim";
            }}
            nodeSub={(id) => fmtD(f.dist[Number(id)])}
          />
          <BoxList
            x={10}
            y={300}
            cw={50}
            items={f.heap.map(([d, u]) => `${d},${u}`)}
            label="heap (d, node), smallest first"
            tone={(i) => (f.dist[f.heap[i][1]] < f.heap[i][0] ? "dim" : i === 0 ? "warn" : "win")}
          />
        </Svg>
      )}
      readout={(f) => (
        <>
          {f.popped && <Var name="popped" value={`(${f.popped[0]}, ${f.popped[1]})`} />}
          <Var name="dist" value={repr(f.dist)} />
          <Var name="final" value={repr(f.settled.flatMap((s, i) => (s ? [i] : [])))} tone="good" />
        </>
      )}
      tasks={[
        "Predict: in the 6-node graph, does 5 get its final distance through 0 directly (14) or through 2? Play to check.",
        "On **directed, with stale entries**, count the stale pops (greyed heap entries). Why is skipping them cheaper than a decrease-key?",
        "Change a weight in your head to −5. Which \"final\" claim in the pop message stops being true?",
      ]}
    />
  );
}

// ───────────────────────── Bellman-Ford with at most k stops ─────────────────────────

const BF_N = 4;
const BF_FLIGHTS = [
  [0, 1, 100],
  [1, 2, 100],
  [2, 0, 100],
  [1, 3, 600],
  [2, 3, 200],
];
const BF_GRAPH: GraphPreset = {
  label: "",
  n: BF_N,
  directed: true,
  pos: [
    [70, 150],
    [250, 60],
    [250, 240],
    [480, 150],
  ],
  edges: BF_FLIGHTS,
};

const bfCode = (bug: boolean) => `def findCheapestPrice(n, flights, src, dst, k):
    prices = [inf] * n
    prices[src] = 0
    for _ in range(k + 1):          # round r allows r+1 flights
        ${bug ? "tmp = prices              # BUG: same list!" : "tmp = prices[:]           # read last round only"}
        for u, v, w in flights:
            if prices[u] + w < tmp[v]:
                tmp[v] = prices[u] + w
        prices = tmp
    return -1 if prices[dst] == inf else prices[dst]`;

interface BfFrame extends Frame {
  round: number;
  prices: number[];
  tmp: number[];
  edge?: string;
  edgeTone?: Tone;
  changed?: number;
}

function bfFrames(k: number, bug: boolean): BfFrame[] {
  const f: BfFrame[] = [];
  let prices = Array<number>(BF_N).fill(Infinity);
  prices[0] = 0;
  f.push({ round: 0, prices: [...prices], tmp: [...prices], line: [2, 3], msg: "With 0 flights only the source (0) is reachable, at cost 0." });
  for (let r = 0; r <= k; r++) {
    const tmp = bug ? prices : [...prices];
    const snap = (x: Omit<BfFrame, "round" | "prices" | "tmp">) => f.push({ round: r + 1, prices: [...prices], tmp: [...tmp], ...x });
    snap({
      line: [4, 5],
      msg: bug
        ? `Round ${r + 1}: \`tmp\` is the **same list** as \`prices\`, so a price set by one edge is read by later edges in this same round.`
        : `Round ${r + 1} (paths of ≤ ${r + 1} flights): copy, so every relaxation reads only prices from the previous round.`,
    });
    for (const [u, v, w] of BF_FLIGHTS) {
      const key = ek(u, v);
      if (prices[u] + w < tmp[v]) {
        const old = tmp[v];
        tmp[v] = prices[u] + w;
        snap({ edge: key, edgeTone: "good", changed: v, line: [7, 8], msg: `${u}→${v} costs ${w}: prices[${u}] = ${prices[u]}, + ${w} = ${tmp[v]} < ${fmtD(old)}, so tmp[${v}] = **${tmp[v]}**.` });
      } else {
        snap({
          edge: key,
          edgeTone: "bad",
          line: 7,
          msg:
            prices[u] === Infinity
              ? `${u}→${v}: ${u} isn't reachable yet (prices[${u}] = ∞), skip.`
              : `${u}→${v}: ${prices[u]} + ${w} = ${prices[u] + w} ≥ tmp[${v}] = ${fmtD(tmp[v])}, no change.`,
        });
      }
    }
    prices = tmp;
    f.push({ round: r + 1, prices: [...prices], tmp: [...prices], line: 9, msg: `After round ${r + 1}: cheapest cost using ≤ ${r + 1} flights = ${repr(prices)}.` });
  }
  const ans = prices[3] === Infinity ? -1 : prices[3];
  const correct = [-1, 700, 400][Math.min(k, 2)];
  f.push({
    round: k + 1,
    prices: [...prices],
    tmp: [...prices],
    line: 10,
    msg:
      ans === correct
        ? `Answer **${ans}** with at most ${k} stop${k === 1 ? "" : "s"}.`
        : `Returned **${ans}**, but the true answer with ≤ ${k} stop${k === 1 ? "" : "s"} is ${correct}. Updating in place let one round chain several flights.`,
  });
  return f;
}

export function BellmanFordKViz() {
  const [k, setK] = useState(1);
  const [bug, setBug] = useState(0);
  const frames = useMemo(() => bfFrames(k, bug === 1), [k, bug]);
  const nodes = nodesOf(BF_GRAPH);
  const edges: GEdge[] = BF_FLIGHTS.map(([u, v, w]) => ({ u, v, w, directed: true }));
  return (
    <StepViz
      title="Cheapest Flights Within K Stops (Bellman-Ford, k+1 rounds)"
      frames={frames}
      code={bfCode(bug === 1)}
      inputs={
        <div className="stack" style={{ display: "grid", gap: 6 }}>
          <Choice value={k} options={[0, 1, 2].map((v) => ({ v, label: `k = ${v}` }))} onChange={setK} />
          <Choice
            value={bug}
            options={[
              { v: 0, label: "copy each round (correct)" },
              { v: 1, label: "update in place (bug)" },
            ]}
            onChange={setBug}
          />
        </div>
      }
      draw={(f) => (
        <Svg w={560} h={420}>
          <GraphView
            nodes={nodes}
            edges={edges}
            nodeTone={(id) => {
              const i = Number(id);
              if (i === f.changed) return "good";
              if (i === 0) return "alt";
              if (i === 3) return "warn";
              return "none";
            }}
            edgeTone={(e) => (eKeyOf(e) === f.edge ? (f.edgeTone ?? "cur") : "none")}
            nodeSub={(id) => fmtD(f.tmp[Number(id)])}
          />
          <Label x={10} y={325} bold>
            prices
          </Label>
          <Label x={10} y={340} size={10}>
            (last round)
          </Label>
          <ArrayRow values={f.prices.map(fmtD)} x={110} y={305} cw={56} ch={36} />
          <Label x={10} y={390} bold>
            tmp
          </Label>
          <Label x={10} y={405} size={10}>
            (this round)
          </Label>
          <ArrayRow values={f.tmp.map(fmtD)} x={110} y={372} cw={56} ch={36} tone={(i) => (i === f.changed ? "good" : "none")} showIndex={false} />
          <Label x={360} y={330} size={11}>
            src = 0 (purple), dst = 3 (amber)
          </Label>
          <Label x={360} y={348} size={11}>
            round {f.round} of {k + 1}
          </Label>
        </Svg>
      )}
      readout={(f) => (
        <>
          <Var name="round" value={f.round} />
          <Var name="prices" value={repr(f.prices)} />
          <Var name="tmp" value={repr(f.tmp)} />
        </>
      )}
      tasks={[
        "Run **k = 0** with the bug: it returns 400, a 3-flight route. Find the frame where a price set this round is read again.",
        "With the copy, why does round $r$ give exactly the cheapest price using **at most** $r$ flights?",
        "Plain Dijkstra on cost alone fails here. Build a 2-node example where the cheapest route has too many stops.",
      ]}
    />
  );
}

// ───────────────────────── Floyd–Warshall ─────────────────────────

const FW_CODE = `def floyd_warshall(n, edges):
    d = [[inf] * n for _ in range(n)]
    for i in range(n):
        d[i][i] = 0
    for u, v, w in edges:
        d[u][v] = d[v][u] = w
    for k in range(n):              # now allow k as a midpoint
        for i in range(n):
            for j in range(n):
                if d[i][k] + d[k][j] < d[i][j]:
                    d[i][j] = d[i][k] + d[k][j]
    return d`;

const FW_PRESETS: GraphPreset[] = [
  {
    label: "square + diagonal",
    n: 4,
    pos: [
      [50, 60],
      [210, 60],
      [210, 230],
      [50, 230],
    ],
    edges: [
      [0, 1, 3],
      [0, 3, 10],
      [1, 2, 1],
      [2, 3, 2],
      [1, 3, 7],
    ],
  },
  {
    label: "chain + long shortcut",
    n: 5,
    pos: [
      [130, 40],
      [230, 115],
      [190, 235],
      [70, 235],
      [30, 115],
    ],
    edges: [
      [0, 1, 1],
      [1, 2, 2],
      [2, 3, 3],
      [3, 4, 4],
      [0, 4, 20],
    ],
  },
];

interface FwFrame extends Frame {
  d: number[][];
  k: number;
  cell?: [number, number];
}

function fwFrames(g: GraphPreset): FwFrame[] {
  const n = g.n;
  const d = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity)));
  for (const [u, v, w] of g.edges) d[u][v] = d[v][u] = w;
  const f: FwFrame[] = [];
  const push = (x: Omit<FwFrame, "d">) => f.push({ d: d.map((r) => [...r]), ...x });
  push({ k: -1, line: [2, 3, 4, 5, 6], msg: "Start: d[i][j] = direct edge weight (∞ if none, 0 on the diagonal). Paths may use **no** intermediate nodes yet." });
  for (let k = 0; k < n; k++) {
    push({ k, line: 7, msg: `k = ${k}: now paths may pass through nodes 0..${k}. Row ${k} and column ${k} (shaded) are the only values read this round.` });
    let any = false;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        if (d[i][k] + d[k][j] < d[i][j]) {
          const old = d[i][j];
          d[i][j] = d[i][k] + d[k][j];
          any = true;
          push({ k, cell: [i, j], line: [10, 11], msg: `d[${i}][${k}] + d[${k}][${j}] = ${d[i][k]} + ${d[k][j]} = ${d[i][j]} < ${fmtD(old)}: going ${i} → ${k} → ${j} is shorter.` });
        }
      }
    if (!any) push({ k, line: [8, 9, 10], msg: `No pair improves by routing through ${k}.` });
  }
  push({ k: -1, line: 12, msg: `Done: all-pairs shortest distances in $O(n^3)$. Order matters: \`k\` must be the **outer** loop.` });
  return f;
}

export function FloydWarshallViz() {
  const [pi, setPi] = useState(0);
  const g = FW_PRESETS[pi];
  const frames = useMemo(() => fwFrames(FW_PRESETS[pi]), [pi]);
  const nodes = nodesOf(g);
  const edges: GEdge[] = g.edges.map(([u, v, w]) => ({ u, v, w }));
  const cs = g.n === 4 ? 50 : 44;
  return (
    <StepViz
      title="Floyd–Warshall: allow one more midpoint per round"
      frames={frames}
      code={FW_CODE}
      inputs={presetChoice(FW_PRESETS, pi, setPi)}
      draw={(f) => (
        <Svg w={560} h={280}>
          <GraphView
            nodes={nodes}
            edges={edges}
            nodeTone={(id) => {
              const i = Number(id);
              if (f.cell && (i === f.cell[0] || i === f.cell[1])) return "cur";
              if (i === f.k) return "alt";
              return "none";
            }}
          />
          <GridView
            rows={g.n}
            cols={g.n}
            x={270}
            y={14}
            cs={cs}
            rowHead={(r) => `${r}`}
            colHead={(c) => `${c}`}
            cell={(r, c) => ({
              text: fmtD(f.d[r][c]),
              tone: f.cell && f.cell[0] === r && f.cell[1] === c ? "good" : r === c ? "dim" : r === f.k || c === f.k ? "win" : "none",
            })}
          />
        </Svg>
      )}
      readout={(f) => (
        <>
          <Var name="k" value={f.k < 0 ? "–" : f.k} />
          {f.cell && <Var name="updated" value={`d[${f.cell[0]}][${f.cell[1]}] = ${f.d[f.cell[0]][f.cell[1]]}`} tone="good" />}
        </>
      )}
      tasks={[
        "On **chain + long shortcut**, predict d[0][4] after each round of k. When does it drop below 20?",
        "Why is it safe to update d in place during round k? (Hint: d[i][k] and d[k][j] can't change in round k.)",
        "1334 asks, per city, how many others are within a threshold. Once you have the matrix, what's left is one line.",
      ]}
    />
  );
}

// ───────────────────────── Union-Find ─────────────────────────

const UF_CODE = `def find(x):
    if parent[x] != x:
        parent[x] = find(parent[x])  # path compression
    return parent[x]

def union(a, b):
    ra, rb = find(a), find(b)
    if ra == rb:
        return False                 # already connected
    if size[ra] < size[rb]:
        ra, rb = rb, ra              # union by size
    parent[rb] = ra                  # small tree under big root
    size[ra] += size[rb]
    return True`;

const UF_PRESETS = [
  {
    label: "merge 8 nodes",
    n: 8,
    ops: [
      [0, 1],
      [2, 3],
      [0, 2],
      [4, 5],
      [6, 7],
      [4, 6],
      [0, 4],
      [7, 3],
    ],
  },
  {
    label: "chain-maker",
    n: 6,
    ops: [
      [1, 0],
      [2, 1],
      [3, 2],
      [4, 3],
      [5, 4],
      [0, 5],
    ],
  },
];

const UF_MODES = ["size + compression", "compression only", "naive (neither)"];

interface UfFrame extends Frame {
  parent: number[];
  size: number[];
  path: number[];
  changed: number[];
  op: string;
}

function depthOf(parent: number[], x: number) {
  let d = 0;
  while (parent[x] !== x) {
    x = parent[x];
    d++;
  }
  return d;
}

function ufFrames(n: number, ops: number[][], mode: number): UfFrame[] {
  const parent = Array.from({ length: n }, (_, i) => i);
  const size = Array<number>(n).fill(1);
  const compress = mode !== 2;
  const bySize = mode === 0;
  const f: UfFrame[] = [];
  let op = "";
  const push = (x: { line?: number | number[]; msg: string; path?: number[]; changed?: number[] }) =>
    f.push({ parent: [...parent], size: [...size], path: x.path ?? [], changed: x.changed ?? [], op, line: x.line, msg: x.msg });
  push({ msg: `${n} singletons: every node is its own root, parent[x] = x.` });
  const find = (x: number) => {
    const path = [x];
    while (parent[path[path.length - 1]] !== path[path.length - 1]) path.push(parent[path[path.length - 1]]);
    const root = path[path.length - 1];
    push({
      line: [2, 4],
      path,
      msg: path.length === 1 ? `find(${x}): ${x} is a root.` : `find(${x}) walks up ${path.join(" → ")} to root **${root}** (${path.length - 1} hop${path.length === 2 ? "" : "s"}).`,
    });
    if (compress && path.length > 2) {
      const ch = path.slice(0, -2);
      for (const c of ch) parent[c] = root;
      push({ line: 3, path, changed: ch, msg: `**Path compression**: point ${ch.join(", ")} straight at ${root}. The next find on any of them takes 1 hop.` });
    }
    return root;
  };
  for (const [a, b] of ops) {
    op = `union(${a}, ${b})`;
    push({ line: 6, msg: `**${op}**` });
    let ra = find(a);
    let rb = find(b);
    if (ra === rb) {
      push({ line: [8, 9], msg: `Same root ${ra}: ${a} and ${b} are already connected. (In Redundant Connection, this edge is the answer.)` });
      continue;
    }
    if (bySize && size[ra] < size[rb]) {
      [ra, rb] = [rb, ra];
      push({ line: [10, 11], msg: `size[${rb}] = ${size[rb]} < size[${ra}] = ${size[ra]}: swap so the bigger tree's root stays the root.` });
    }
    parent[rb] = ra;
    size[ra] += size[rb];
    push({ line: [12, 13], changed: [rb], msg: `parent[${rb}] = ${ra}: hang tree ${rb} under root ${ra}${bySize ? "" : " (no size check, so trees can grow into long chains)"}.` });
  }
  op = "";
  const roots = parent.filter((p, i) => p === i).length;
  const maxD = Math.max(...parent.map((_, i) => depthOf(parent, i)));
  push({ msg: `Finished: **${roots}** component${roots === 1 ? "" : "s"}, deepest node is ${maxD} hop${maxD === 1 ? "" : "s"} from its root.` });
  return f;
}

/** Lay out the forest given by a parent array: roots left to right, children under parents. */
function forestLayout(parent: number[], W: number, top: number, maxH: number) {
  const n = parent.length;
  const kids: number[][] = Array.from({ length: n }, () => []);
  parent.forEach((p, i) => p !== i && kids[p].push(i));
  const roots = parent.flatMap((p, i) => (p === i ? [i] : []));
  const leaves = (u: number): number => (kids[u].length ? kids[u].reduce((a, c) => a + leaves(c), 0) : 1);
  const maxDepth = Math.max(0, ...parent.map((_, i) => depthOf(parent, i)));
  const levelH = Math.min(58, maxH / Math.max(1, maxDepth));
  const total = roots.reduce((a, r) => a + leaves(r), 0);
  const slot = (W - 20) / total;
  const pos: { x: number; y: number }[] = Array.from({ length: n }, () => ({ x: 0, y: 0 }));
  let cursor = 10;
  const place = (u: number, d: number): number => {
    let x: number;
    if (!kids[u].length) {
      x = cursor + slot / 2;
      cursor += slot;
    } else {
      const xs = kids[u].map((c) => place(c, d + 1));
      x = (Math.min(...xs) + Math.max(...xs)) / 2;
    }
    pos[u] = { x, y: top + d * levelH };
    return x;
  };
  roots.forEach((r) => place(r, 0));
  return pos;
}

export function UnionFindViz() {
  const [pi, setPi] = useState(0);
  const [mode, setMode] = useState(0);
  const frames = useMemo(() => ufFrames(UF_PRESETS[pi].n, UF_PRESETS[pi].ops, mode), [pi, mode]);
  return (
    <StepViz
      title="Union-Find: union by size + path compression"
      frames={frames}
      code={UF_CODE}
      inputs={
        <div style={{ display: "grid", gap: 6 }}>
          {presetChoice(UF_PRESETS, pi, setPi)}
          <Choice value={mode} options={UF_MODES.map((label, v) => ({ v, label }))} onChange={setMode} />
        </div>
      }
      draw={(f) => {
        const pos = forestLayout(f.parent, 560, 40, 200);
        const nodes: GNode[] = pos.map((q, i) => ({ id: i, x: q.x, y: q.y }));
        const edges: GEdge[] = f.parent.flatMap((par, i) => (par === i ? [] : [{ u: i, v: par, directed: true }]));
        return (
          <Svg w={560} h={345}>
            <Label x={10} y={18} bold color="var(--accent)">
              {f.op}
            </Label>
            <GraphView
              nodes={nodes}
              edges={edges}
              r={16}
              nodeTone={(id) => {
                const i = Number(id);
                if (f.changed.includes(i)) return "good";
                if (f.path.includes(i)) return "cur";
                return f.parent[i] === i ? "alt" : "none";
              }}
              edgeTone={(e) => {
                const c = Number(e.u);
                if (f.changed.includes(c)) return "good";
                if (f.path.includes(c) && f.path.includes(Number(e.v))) return "cur";
                return "none";
              }}
              nodeSub={(id) => (f.parent[Number(id)] === Number(id) ? `size ${f.size[Number(id)]}` : null)}
            />
            <Label x={10} y={296} bold>
              parent
            </Label>
            <ArrayRow values={f.parent} x={80} y={278} cw={40} ch={34} tone={(i) => (f.changed.includes(i) ? "good" : f.path.includes(i) ? "win" : "none")} />
          </Svg>
        );
      }}
      readout={(f) => (
        <>
          <Var name="parent" value={repr(f.parent)} />
          <Var name="size" value={repr(f.size)} />
          <Var name="mode" value={UF_MODES[mode]} />
        </>
      )}
      tasks={[
        "Run **chain-maker** in **naive** mode, then in **size + compression**. Compare the depth of the tree before the last union.",
        "In **merge 8 nodes**, which `find` triggers path compression, and how many hops does the next `find(7)` take?",
        "With both tricks, each operation is $O(\\alpha(n))$ amortised, effectively constant. Which trick alone already gives $O(\\log n)$?",
      ]}
    />
  );
}

// ───────────────────────── Kruskal ─────────────────────────

const KRUSKAL_CODE = `def kruskal(n, edges):
    edges.sort(key=lambda e: e[2])
    dsu = DSU(n)
    mst, cost = [], 0
    for u, v, w in edges:
        if dsu.union(u, v):          # joins two components
            mst.append((u, v, w))
            cost += w
            if len(mst) == n - 1:
                break
        # else: u, v already connected → edge closes a cycle
    return cost, mst`;

const KR_PRESETS: GraphPreset[] = [
  {
    label: "textbook (7 nodes)",
    n: 7,
    names: ["A", "B", "C", "D", "E", "F", "G"],
    pos: [
      [50, 60],
      [190, 40],
      [340, 60],
      [70, 190],
      [220, 170],
      [130, 285],
      [340, 265],
    ],
    edges: [
      [0, 1, 7],
      [0, 3, 5],
      [1, 2, 8],
      [1, 3, 9],
      [1, 4, 7],
      [2, 4, 5],
      [3, 4, 15],
      [3, 5, 6],
      [4, 5, 8],
      [4, 6, 9],
      [5, 6, 11],
    ],
  },
  {
    label: "square + hub",
    n: 5,
    names: ["A", "B", "C", "D", "E"],
    pos: [
      [60, 60],
      [320, 60],
      [320, 260],
      [60, 260],
      [190, 160],
    ],
    edges: [
      [0, 1, 4],
      [1, 2, 4],
      [2, 3, 4],
      [3, 0, 4],
      [0, 4, 1],
      [1, 4, 2],
      [2, 4, 3],
      [3, 4, 5],
    ],
  },
];

interface KrFrame extends Frame {
  i: number;
  acc: number[];
  rej: number[];
  root: number[];
  cost: number;
}

function kruskalFrames(g: GraphPreset): KrFrame[] {
  const sorted = g.edges.map((e, idx) => ({ e, idx })).sort((a, b) => a.e[2] - b.e[2] || a.idx - b.idx);
  const parent = Array.from({ length: g.n }, (_, i) => i);
  const find = (x: number): number => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  const acc: number[] = [];
  const rej: number[] = [];
  let cost = 0;
  const f: KrFrame[] = [];
  const name = (i: number) => g.names?.[i] ?? String(i);
  const push = (x: Omit<KrFrame, "acc" | "rej" | "root" | "cost">) => f.push({ acc: [...acc], rej: [...rej], root: parent.map((_, i) => find(i)), cost, ...x });
  push({ i: -1, line: [2, 3, 4], msg: "Sort edges by weight (list on the right). Every node starts as its own component." });
  for (let i = 0; i < sorted.length; i++) {
    const [u, v, w] = sorted[i].e;
    const ru = find(u);
    const rv = find(v);
    if (ru !== rv) {
      parent[rv] = ru;
      acc.push(i);
      cost += w;
      push({ i, line: [6, 7, 8], msg: `${name(u)}–${name(v)} (${w}) joins two different components, so take it. Cost = **${cost}**.` });
      if (acc.length === g.n - 1) {
        push({ i, line: [9, 10], msg: `${g.n - 1} edges = $n-1$: the tree spans every node. Stop early. MST cost **${cost}**.` });
        break;
      }
    } else {
      rej.push(i);
      push({ i, line: [6, 11], msg: `${name(u)} and ${name(v)} are already in the same component: ${name(u)}–${name(v)} (${w}) would close a **cycle**, so skip it.` });
    }
  }
  push({ i: -1, line: 12, msg: `MST: ${acc.length} edges, total weight **${cost}**. Cut property: the lightest edge crossing any cut is safe to take.` });
  return f;
}

export function KruskalViz() {
  const [pi, setPi] = useState(0);
  const g = KR_PRESETS[pi];
  const frames = useMemo(() => kruskalFrames(KR_PRESETS[pi]), [pi]);
  const sorted = useMemo(() => KR_PRESETS[pi].edges.map((e, idx) => ({ e, idx })).sort((a, b) => a.e[2] - b.e[2] || a.idx - b.idx), [pi]);
  const nodes = nodesOf(g);
  const edges: GEdge[] = sorted.map(({ e: [u, v, w] }) => ({ u, v, w }));
  const name = (i: number) => g.names?.[i] ?? String(i);
  return (
    <StepViz
      title="Kruskal's MST = sort edges + union-find"
      frames={frames}
      code={KRUSKAL_CODE}
      inputs={presetChoice(KR_PRESETS, pi, setPi)}
      draw={(f) => (
        <Svg w={560} h={320}>
          <GraphView
            nodes={nodes}
            edges={edges}
            nodeTone={(id) => {
              const i = Number(id);
              if (f.i >= 0 && (sorted[f.i].e[0] === i || sorted[f.i].e[1] === i)) return "cur";
              return "none";
            }}
            edgeTone={(e) => {
              const k = edges.indexOf(e);
              if (k === f.i) return f.rej.includes(k) ? "bad" : "cur";
              if (f.acc.includes(k)) return "good";
              if (f.rej.includes(k)) return "dim";
              return "none";
            }}
            nodeSub={(id) => `{${name(f.root[Number(id)])}}`}
          />
          <Label x={400} y={24} bold>
            sorted edges
          </Label>
          {sorted.map(({ e: [u, v, w] }, k) => (
            <Label
              key={k}
              x={400}
              y={46 + k * 24}
              size={13}
              bold={k === f.i}
              color={k === f.i ? "var(--accent)" : f.acc.includes(k) ? "var(--good)" : f.rej.includes(k) ? "var(--bad)" : "var(--muted)"}
            >
              {`${w}  ${name(u)}–${name(v)}  ${f.acc.includes(k) ? "✓" : f.rej.includes(k) ? "✗ cycle" : ""}`}
            </Label>
          ))}
        </Svg>
      )}
      readout={(f) => (
        <>
          <Var name="cost" value={f.cost} tone="good" />
          <Var name="mst" value={f.acc.map((k) => `${name(sorted[k].e[0])}${name(sorted[k].e[1])}`).join(" ")} />
        </>
      )}
      tasks={[
        "Predict which of the textbook edges with weight 8 are rejected, then check.",
        "Labels above nodes show each node's component root. Watch two labels merge when an edge is accepted.",
        "Min Cost to Connect All Points has $n^2$ implicit edges. Why is Prim's ($O(n^2)$ with an array) better there than Kruskal's ($O(n^2 \\log n)$)?",
      ]}
    />
  );
}

// ───────────────────────── Offline DSU: edge-length-limited paths ─────────────────────────

const OFFLINE_CODE = `def distanceLimitedPathsExist(n, edges, queries):
    edges.sort(key=lambda e: e[2])
    order = sorted(range(len(queries)), key=lambda i: queries[i][2])
    dsu, ans, j = DSU(n), [False] * len(queries), 0
    for qi in order:
        p, q, limit = queries[qi]
        while j < len(edges) and edges[j][2] < limit:
            dsu.union(edges[j][0], edges[j][1])
            j += 1
        ans[qi] = dsu.find(p) == dsu.find(q)
    return ans`;

const OFF_GRAPH: GraphPreset = {
  label: "",
  n: 5,
  pos: [
    [50, 80],
    [170, 40],
    [290, 100],
    [250, 235],
    [80, 225],
  ],
  edges: [
    [0, 1, 2],
    [1, 2, 4],
    [2, 3, 8],
    [3, 4, 3],
    [0, 4, 16],
  ],
};

const OFF_QUERIES = [
  {
    label: "queries A",
    qs: [
      [0, 2, 5],
      [0, 3, 6],
      [2, 4, 9],
      [1, 4, 20],
    ],
  },
  {
    label: "queries B (strict <)",
    qs: [
      [0, 1, 2],
      [4, 2, 5],
      [0, 3, 9],
      [1, 3, 4],
    ],
  },
];

interface OffFrame extends Frame {
  added: number[];
  newEdge?: number;
  qi?: number;
  ans: (boolean | null)[];
  root: number[];
}

function offlineFrames(qs: number[][]): OffFrame[] {
  const sortedE = OFF_GRAPH.edges.map((e, idx) => ({ e, idx })).sort((a, b) => a.e[2] - b.e[2]);
  const order = qs.map((_, i) => i).sort((a, b) => qs[a][2] - qs[b][2]);
  const parent = Array.from({ length: OFF_GRAPH.n }, (_, i) => i);
  const find = (x: number): number => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  const added: number[] = [];
  const ans: (boolean | null)[] = qs.map(() => null);
  const f: OffFrame[] = [];
  const push = (x: Omit<OffFrame, "added" | "ans" | "root">) => f.push({ added: [...added], ans: [...ans], root: parent.map((_, i) => find(i)), ...x });
  push({ line: [2, 3, 4], msg: `Sort edges by weight and answer queries in order of **limit** (${order.map((i) => qs[i][2]).join(", ")}), not input order. Edges only ever get added.` });
  let j = 0;
  for (const qi of order) {
    const [p, q, limit] = qs[qi];
    push({ qi, line: [5, 6], msg: `Query ${qi}: can ${p} reach ${q} using only edges with weight < **${limit}**?` });
    while (j < sortedE.length && sortedE[j].e[2] < limit) {
      const [u, v, w] = sortedE[j].e;
      parent[find(v)] = find(u);
      added.push(sortedE[j].idx);
      push({ qi, newEdge: sortedE[j].idx, line: [7, 8, 9], msg: `Edge ${u}–${v} (${w}) < ${limit}: union it. It stays for all later (larger) limits.` });
      j++;
    }
    ans[qi] = find(p) === find(q);
    push({ qi, line: 10, msg: `find(${p}) ${ans[qi] ? "==" : "!="} find(${q}), so answer[${qi}] = **${ans[qi] ? "True" : "False"}**.` });
  }
  push({ line: 11, msg: `All queries answered with one pass over the edges: $O((E + Q)\\log)$ for sorting, plus near-constant DSU work.` });
  return f;
}

export function OfflineDsuViz() {
  const [qi, setQi] = useState(0);
  const qs = OFF_QUERIES[qi].qs;
  const frames = useMemo(() => offlineFrames(OFF_QUERIES[qi].qs), [qi]);
  const nodes = nodesOf(OFF_GRAPH);
  const edges: GEdge[] = OFF_GRAPH.edges.map(([u, v, w]) => ({ u, v, w }));
  return (
    <StepViz
      title="Offline queries: sort by threshold, grow the DSU"
      frames={frames}
      code={OFFLINE_CODE}
      inputs={presetChoice(OFF_QUERIES, qi, setQi)}
      draw={(f) => (
        <Svg w={560} h={290}>
          <GraphView
            nodes={nodes}
            edges={edges}
            nodeTone={(id) => {
              const i = Number(id);
              if (f.qi !== undefined && (qs[f.qi][0] === i || qs[f.qi][1] === i)) return "cur";
              return "none";
            }}
            edgeTone={(e) => {
              const k = edges.indexOf(e);
              if (k === f.newEdge) return "cur";
              return f.added.includes(k) ? "good" : "dim";
            }}
            nodeSub={(id) => `comp ${f.root[Number(id)]}`}
          />
          <Label x={360} y={30} bold>
            queries (p, q, limit)
          </Label>
          {qs.map(([p, q, limit], k) => (
            <Label
              key={k}
              x={360}
              y={56 + k * 26}
              size={13}
              bold={k === f.qi}
              color={k === f.qi ? "var(--accent)" : f.ans[k] === null ? "var(--muted)" : f.ans[k] ? "var(--good)" : "var(--bad)"}
            >
              {`#${k}: ${p}↔${q} < ${limit}   ${f.ans[k] === null ? "" : f.ans[k] ? "True" : "False"}`}
            </Label>
          ))}
        </Svg>
      )}
      readout={(f) => <Var name="ans" value={repr(f.ans)} />}
      tasks={[
        "Why must queries be processed by increasing limit? What would go wrong in input order?",
        "In **queries B**, query 0 asks about an edge of weight exactly 2 with limit 2. Why is the answer False?",
        "Swim in Rising Water is the same idea with one query: add cells in order of height until the corners connect.",
      ]}
    />
  );
}

export const VIZ: Record<string, ComponentType> = {
  "kahn-topo": KahnViz,
  "dfs-topo-colors": DfsTopoViz,
  "dag-dp": DagDpViz,
  dijkstra: DijkstraViz,
  "bellman-ford-k": BellmanFordKViz,
  "floyd-warshall": FloydWarshallViz,
  "union-find": UnionFindViz,
  kruskal: KruskalViz,
  "dsu-offline": OfflineDsuViz,
};
