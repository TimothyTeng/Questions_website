import type { Topic } from "@/lib/leetcode/types";

const TOPO_SORT: Topic = {
  id: "topo-sort",
  name: "Topological sort",
  part: 3,
  color: "var(--t-dft)",
  blurb: "Order the nodes of a directed graph so every edge points forward, or prove a cycle makes that impossible.",
  bigPicture: `A **topological order** lists the nodes of a directed graph so that for every edge $u \\to v$, $u$ comes before $v$. It exists **if and only if the graph has no directed cycle** (it is a DAG).
Whenever a problem says *prerequisite*, *depends on*, *must come before*, *build order* or *recipe needs ingredient*, the input is a dependency graph and the question is either "is there a valid order?" (cycle detection) or "give me one" (the order itself).
- **Kahn's algorithm** (BFS): repeatedly output a node with no remaining incoming edges. Simple, iterative, and the leftover nodes tell you about cycles.
- **DFS post-order**: a node finishes after everything reachable from it; reversing finishing order gives a topological order. Grey (on-stack) nodes detect cycles.
- Once you have an order, **DP on a DAG** (longest path, earliest finish, counting paths) is a single pass in that order, because every predecessor is final before you read it.`,
  sections: [
    {
      title: "Kahn's algorithm (BFS on indegrees)",
      intuition: `A node with **indegree 0** has no unmet prerequisite, so it can be output now. Outputting it "removes" its outgoing edges, which may drop other nodes to indegree 0. Repeat until the queue is empty.
If the graph has a cycle, the nodes on it can never reach indegree 0 (each waits on the previous one), so fewer than $n$ nodes are output. That count check **is** the cycle test.`,
      visuals: ["kahn-topo"],
      recognize: [
        "Prerequisites / dependencies / ordering constraints: \"course `a` requires `b`\", \"task `x` before `y`\".",
        "\"Can all tasks be finished?\" → cycle detection on a directed graph.",
        "\"Return any valid order\" or \"the lexicographically smallest order\" (swap the queue for a min-heap).",
        "Processing a tree or graph **from the leaves inward** (peeling layers).",
      ],
      keyIdeas: [
        "Edge direction: for \"to take `a` you must take `b`\" ([a, b] in Course Schedule) the edge is `b → a`. Getting this backwards still detects cycles but returns the reversed order.",
        "Cycle ⇔ `len(order) < n`. No separate visited set is needed.",
        "The number of BFS **layers** (process the queue level by level) = the minimum number of semesters when unlimited courses can run in parallel.",
        "Min-heap instead of a queue gives the lexicographically smallest topological order.",
        "Leaf peeling for undirected trees: push all degree-1 nodes, strip layer by layer; the last 1–2 nodes are the centres (Minimum Height Trees).",
      ],
      templates: [
        {
          title: "Kahn's algorithm",
          code: `from collections import deque

def topo_sort(n, edges):          # edges: u -> v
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
    return order if len(order) == n else []   # [] means a cycle`,
        },
        {
          title: "Layered version (number of rounds)",
          code: `def min_semesters(n, edges):
    graph = [[] for _ in range(n)]
    indeg = [0] * n
    for u, v in edges:
        graph[u].append(v); indeg[v] += 1
    q = [i for i in range(n) if indeg[i] == 0]
    rounds, seen = 0, 0
    while q:
        rounds += 1
        seen += len(q)
        nxt = []
        for u in q:
            for v in graph[u]:
                indeg[v] -= 1
                if indeg[v] == 0:
                    nxt.append(v)
        q = nxt
    return rounds if seen == n else -1`,
        },
      ],
      complexity: "Time $O(V + E)$ · Space $O(V + E)$",
      problems: [
        { n: 207, name: "Course Schedule", diff: "Medium", insight: "Kahn's; possible ⇔ all $n$ courses get output." },
        { n: 210, name: "Course Schedule II", diff: "Medium", insight: "Return Kahn's `order`, or `[]` if it is short." },
        { n: 310, name: "Minimum Height Trees", diff: "Medium", insight: "Peel degree-1 leaves layer by layer; the last 1 or 2 nodes are the roots." },
        { n: 2115, name: "Find All Possible Recipes from Given Supplies", diff: "Medium", insight: "Ingredient → recipe edges; start the queue with supplies; output recipes that reach indegree 0." },
        { n: 802, name: "Find Eventual Safe States", diff: "Medium", insight: "Reverse the edges and run Kahn's from terminal nodes; whatever gets output is safe." },
        { n: 1203, name: "Sort Items by Groups Respecting Dependencies", diff: "Hard", insight: "Two levels of topo sort: groups among themselves, then items inside each group." },
      ],
      pitfalls: [
        "Reversing the edge direction from the input pair `[a, b]`.",
        "Nodes with no edges at all still need to be output: initialise the queue from **all** $n$ nodes.",
        "Duplicate edges inflate indegrees; that's fine as long as you decrement once per stored edge.",
      ],
    },
    {
      title: "DFS post-order and three-colour cycle detection",
      intuition: `Run DFS. A node **finishes** only after everything reachable from it has finished, so in finishing (post-)order every edge $u \\to v$ has $v$ finishing before $u$. Reverse it and every edge points forward.
For cycles you need three states, not two. **Grey** = on the current recursion path, **black** = completely finished. Reaching a grey node means you walked back to an ancestor: a cycle. Reaching a black node is harmless; it was explored from a different branch.`,
      visuals: ["dfs-topo-colors"],
      recognize: [
        "Cycle detection in a **directed** graph, especially when you also want per-node results (\"is this node on / leading to a cycle?\").",
        "You're already writing a DFS (memoised recursion over a dependency graph).",
        "\"Safe\" or \"terminal\" nodes: a node is safe iff its DFS finishes without touching a grey node.",
      ],
      keyIdeas: [
        "White → grey on entry, grey → black on exit, and append to `order` on exit (post-order).",
        "Grey → grey edge = back edge = cycle. A plain `visited` boolean can't tell a back edge from a cross edge.",
        "For **undirected** graphs, use `parent` instead: any visited neighbour other than the parent closes a cycle.",
        "Deep graphs ($n \\sim 10^5$) overflow Python's recursion limit: use Kahn's or an explicit stack, or raise `sys.setrecursionlimit`.",
        "The colour array doubles as a memo: in Eventual Safe States, black = safe and grey-forever = unsafe.",
      ],
      templates: [
        {
          title: "DFS topological sort with cycle detection",
          code: `def topo_dfs(n, graph):
    WHITE, GREY, BLACK = 0, 1, 2
    color = [WHITE] * n
    order = []
    def dfs(u):
        color[u] = GREY
        for v in graph[u]:
            if color[v] == GREY:
                return False             # back edge → cycle
            if color[v] == WHITE and not dfs(v):
                return False
        color[u] = BLACK
        order.append(u)
        return True
    for u in range(n):
        if color[u] == WHITE and not dfs(u):
            return []
    return order[::-1]`,
        },
        {
          title: "Alien Dictionary: build edges from adjacent words",
          code: `def alien_order(words):
    graph = {c: set() for w in words for c in w}
    for a, b in zip(words, words[1:]):
        for x, y in zip(a, b):
            if x != y:
                graph[x].add(y)          # first difference decides
                break
        else:
            if len(a) > len(b):
                return ""               # "abc" before "ab" is invalid
    # then topo sort graph (Kahn's or DFS); a cycle → ""`,
        },
      ],
      complexity: "Time $O(V + E)$ · Space $O(V)$ for colours + recursion depth",
      problems: [
        { n: 802, name: "Find Eventual Safe States", diff: "Medium", insight: "A node is safe iff its DFS turns black without meeting grey." },
        { n: 269, name: "Alien Dictionary", diff: "Hard", insight: "Only the first differing letter of adjacent words gives an edge; prefix-after-longer-word is invalid." },
        { n: 2392, name: "Build a Matrix With Conditions", diff: "Hard", insight: "Two independent topo sorts: one for rows, one for columns." },
        { n: 1059, name: "All Paths from Source Lead to Destination", diff: "Medium", insight: "Grey = cycle → false; a dead end that isn't `destination` → false." },
        { n: 2360, name: "Longest Cycle in a Graph", diff: "Hard", insight: "Out-degree ≤ 1: walk from each unvisited node with timestamps; revisiting a node from this walk gives the cycle length." },
      ],
      pitfalls: [
        "Using one `visited` set for directed cycle detection: it reports false cycles on diamonds (two paths to the same node).",
        "Forgetting to reverse post-order (or reversing it twice).",
        "Python recursion limit (default 1000) on long chains.",
      ],
    },
    {
      title: "DP on a DAG: longest paths, earliest finish, counting",
      intuition: `In topological order, by the time you reach node $v$, **every** predecessor $u$ has its final value. So any recurrence of the form $\\text{dp}[v] = \\text{combine}_{u \\to v}(\\text{dp}[u])$ can be filled in one pass, with no recursion and no revisiting.
Longest path is NP-hard on general graphs but linear on a DAG for exactly this reason. Earliest-finish problems (parallel courses with durations) are longest paths weighted by node time.`,
      visuals: ["dag-dp"],
      recognize: [
        "\"Minimum time to finish all tasks\" when unlimited tasks can run in parallel → longest (critical) path.",
        "\"Longest increasing path\" in a grid, or anything where moves strictly increase some value: the state graph is automatically a DAG.",
        "Count paths, or take max/min of something along paths, in a dependency graph.",
      ],
      keyIdeas: [
        "Pattern: Kahn's loop + one relaxation line `dp[v] = best(dp[v], dp[u] + cost)` before decrementing `indeg[v]`.",
        "Shortest paths on a DAG work with **negative** weights too: same loop with `min`.",
        "Per-node state can be a vector: Largest Color Value keeps `cnt[v][c]` = max count of colour `c` on a path ending at `v`.",
        "Implicit DAGs (strictly increasing moves) don't need an explicit topo sort: memoised DFS gives the same result.",
      ],
      templates: [
        {
          title: "Earliest finish with durations (Parallel Courses III)",
          code: `def minimum_time(n, relations, time):
    graph = [[] for _ in range(n)]
    indeg = [0] * n
    for u, v in relations:              # 0-indexed u -> v
        graph[u].append(v); indeg[v] += 1
    finish = time[:]
    q = deque(i for i in range(n) if indeg[i] == 0)
    while q:
        u = q.popleft()
        for v in graph[u]:
            finish[v] = max(finish[v], finish[u] + time[v])
            indeg[v] -= 1
            if indeg[v] == 0:
                q.append(v)
    return max(finish)`,
        },
        {
          title: "Longest increasing path in a grid (implicit DAG, memo DFS)",
          code: `from functools import cache

def longest_increasing_path(M):
    R, C = len(M), len(M[0])
    @cache
    def dfs(r, c):
        best = 1
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < R and 0 <= nc < C and M[nr][nc] > M[r][c]:
                best = max(best, 1 + dfs(nr, nc))
        return best
    return max(dfs(r, c) for r in range(R) for c in range(C))`,
        },
      ],
      complexity: "Time $O(V + E)$ (× state size) · Space $O(V)$",
      problems: [
        { n: 2050, name: "Parallel Courses III", diff: "Hard", insight: "Longest path weighted by course time: `finish[v] = max(finish[u]) + time[v]`." },
        { n: 329, name: "Longest Increasing Path in a Matrix", diff: "Hard", insight: "Strictly increasing moves form a DAG; memoised DFS from every cell." },
        { n: 1857, name: "Largest Color Value in a Directed Graph", diff: "Hard", insight: "Kahn's with a 26-wide count vector per node; a cycle → -1." },
        { n: 1462, name: "Course Schedule IV", diff: "Medium", insight: "Propagate prerequisite sets along topological order (or Floyd–Warshall closure for $n \\le 100$)." },
        { n: 851, name: "Loud and Rich", diff: "Medium", insight: "Richer → poorer edges; push the quietest-so-far down in topological order." },
      ],
      pitfalls: [
        "Relaxing `dp[v]` **after** pushing `v` onto the queue is still fine in Kahn's, but reading `dp[v]` before its indegree hits 0 is not.",
        "Initialising `finish` to 0 instead of each node's own `time`.",
      ],
    },
  ],
};

const SHORTEST_PATHS: Topic = {
  id: "shortest-paths",
  name: "Shortest paths",
  part: 3,
  color: "var(--t-det)",
  blurb: "Dijkstra for non-negative weights, Bellman-Ford when the number of edges is limited, Floyd–Warshall for all pairs.",
  bigPicture: `Pick the algorithm from the **weights** and the **question**:
- **Unweighted** (every edge costs 1) → plain BFS, $O(V + E)$.
- **Weights 0 or 1** → 0-1 BFS with a deque, $O(V + E)$.
- **Non-negative weights**, one source → **Dijkstra** with a heap, $O(E \\log V)$.
- **Limit on the number of edges** (at most $k$ stops), or negative weights → **Bellman-Ford** rounds, $O(kE)$.
- **All pairs**, $n \\le$ a few hundred → **Floyd–Warshall**, $O(n^3)$.
Many "hard" problems are shortest paths on a **state graph**: the node is (cell, keys held) or (city, stops used), and the edges are the allowed moves. Once you name the state, the algorithm above does the rest.`,
  sections: [
    {
      title: "Dijkstra (heap + lazy deletion), 0-1 BFS",
      intuition: `Keep a min-heap of tentative distances. The smallest one in the heap can't be improved later: any other route must leave through a node with a distance that is at least as large, then add **non-negative** edges. So pop it, mark it final, and relax its edges.
Instead of decreasing keys inside the heap, push a new pair every time a distance improves and **skip stale pairs** on pop (\`d > dist[u]\`). The heap holds at most $E$ entries, so the cost is $O(E \\log E) = O(E \\log V)$.`,
      visuals: ["dijkstra"],
      recognize: [
        "Weighted graph, non-negative costs, \"minimum cost / time / effort to reach\".",
        "Grid where each move has a cost (effort, height difference, obstacle removal).",
        "\"Minimise the maximum edge on the path\" (bottleneck): same algorithm with `nd = max(d, w)`.",
        "Maximise a product of probabilities in $[0, 1]$: max-heap with `nd = d * p`.",
      ],
      keyIdeas: [
        "Generalised relaxation: Dijkstra works for any path cost that never decreases as the path grows (sum of non-negative, max, product of values ≤ 1).",
        "You can return early when the **target** is popped, not when it is first pushed.",
        "Count shortest paths: `ways[v] = ways[u]` when strictly better, `ways[v] += ways[u]` when equal (Number of Ways to Arrive).",
        "**0-1 BFS**: with weights in {0, 1}, push 0-edges to the deque front and 1-edges to the back. Each node pops at its final distance, $O(V + E)$.",
        "Negative edges break the \"popped = final\" argument; use Bellman-Ford. (A*: Dijkstra ordered by `dist + h(v)` with an admissible heuristic $h$, e.g. Manhattan distance on a grid.)",
      ],
      templates: [
        {
          title: "Dijkstra with lazy deletion",
          code: `import heapq

def dijkstra(n, adj, src):            # adj[u] = [(v, w), ...]
    dist = [float('inf')] * n
    dist[src] = 0
    heap = [(0, src)]
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:
            continue                  # stale
        for v, w in adj[u]:
            nd = d + w
            if nd < dist[v]:
                dist[v] = nd
                heapq.heappush(heap, (nd, v))
    return dist`,
        },
        {
          title: "Minimax path on a grid (Path With Minimum Effort)",
          code: `def minimum_effort(H):
    R, C = len(H), len(H[0])
    best = [[float('inf')] * C for _ in range(R)]
    best[0][0] = 0
    heap = [(0, 0, 0)]
    while heap:
        e, r, c = heapq.heappop(heap)
        if (r, c) == (R - 1, C - 1):
            return e
        if e > best[r][c]:
            continue
        for nr, nc in ((r+1, c), (r-1, c), (r, c+1), (r, c-1)):
            if 0 <= nr < R and 0 <= nc < C:
                ne = max(e, abs(H[nr][nc] - H[r][c]))
                if ne < best[nr][nc]:
                    best[nr][nc] = ne
                    heapq.heappush(heap, (ne, nr, nc))`,
        },
        {
          title: "0-1 BFS",
          code: `from collections import deque

def zero_one_bfs(n, adj, src):        # weights are 0 or 1
    dist = [float('inf')] * n
    dist[src] = 0
    dq = deque([src])
    while dq:
        u = dq.popleft()
        for v, w in adj[u]:
            if dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
                (dq.appendleft if w == 0 else dq.append)(v)
    return dist`,
        },
      ],
      complexity: "Dijkstra $O(E \\log V)$ · 0-1 BFS $O(V + E)$ · Space $O(V + E)$",
      problems: [
        { n: 743, name: "Network Delay Time", diff: "Medium", insight: "Dijkstra from `k`; answer is `max(dist)` or -1 if any node is unreached." },
        { n: 1631, name: "Path With Minimum Effort", diff: "Medium", insight: "Minimax Dijkstra: path cost = max edge, `nd = max(d, w)`." },
        { n: 1514, name: "Path with Maximum Probability", diff: "Medium", insight: "Max-heap on probability; products of values ≤ 1 never increase." },
        { n: 1976, name: "Number of Ways to Arrive at Destination", diff: "Medium", insight: "Dijkstra + `ways[]`: reset on strictly shorter, add on equal; mod $10^9+7$." },
        { n: 778, name: "Swim in Rising Water", diff: "Hard", insight: "Minimax over cell heights: Dijkstra with `max`, or DSU adding cells by height." },
        { n: 2290, name: "Minimum Obstacle Removal to Reach Corner", diff: "Hard", insight: "Entering an obstacle costs 1, empty costs 0: 0-1 BFS." },
        { n: 1368, name: "Minimum Cost to Make at Least One Valid Path in a Grid", diff: "Hard", insight: "Following the arrow costs 0, any other direction costs 1: 0-1 BFS." },
        { n: 882, name: "Reachable Nodes In Subdivided Graph", diff: "Hard", insight: "Dijkstra on original nodes, then each edge contributes `min(cnt, left_u + left_v)` new nodes." },
      ],
      pitfalls: [
        "Marking a node visited when **pushed** instead of when popped gives wrong answers in Dijkstra (fine in plain BFS).",
        "Forgetting the stale check makes Dijkstra re-expand nodes: still correct, but can blow up to $O(E^2)$ on dense graphs.",
        "Negative weights: Dijkstra's answers are no longer guaranteed.",
      ],
    },
    {
      title: "Bellman-Ford and limited-edge / state-expanded paths",
      intuition: `Bellman-Ford relaxes **every edge** once per round. After round $r$, \`dist[v]\` is the cheapest cost using at most $r$ edges, so $V-1$ rounds give shortest paths even with negative weights, and an improvement in round $V$ proves a negative cycle.
For "at most $k$ stops" you just stop after $k+1$ rounds. The catch: within a round you must read **last round's** values (copy the array). Updating in place lets one round chain several edges and silently breaks the limit.`,
      visuals: ["bellman-ford-k", "floyd-warshall"],
      recognize: [
        "\"At most $k$ stops / edges / moves\" alongside a cost to minimise.",
        "Negative edge weights, or \"detect a negative cycle\" (arbitrage).",
        "Two resources at once (cost **and** time, cost **and** stops): put one into the state.",
        "BFS where the same cell can be revisited with different extra info (keys collected, obstacles left, colour of last edge).",
      ],
      keyIdeas: [
        "Round $r$ = paths with ≤ $r$ edges. Copy `prices` into `tmp` before each round and read only from `prices`.",
        "Alternative for limited stops: Dijkstra/BFS on state `(node, stops_used)`; prune when you reach a node with both more cost and more stops than a previous visit.",
        "**State-expanded BFS**: node = `(position, mask)` for keys, `(cell, k_left)` for obstacle eliminations, `(node, last_colour)` for alternating paths. BFS over states keeps $O(\\text{states} \\times \\text{moves})$.",
        "Visiting all nodes (847): BFS over `(node, visited_mask)` starting from **every** node at once.",
      ],
      templates: [
        {
          title: "Cheapest flights within k stops",
          code: `def find_cheapest_price(n, flights, src, dst, k):
    prices = [float('inf')] * n
    prices[src] = 0
    for _ in range(k + 1):
        tmp = prices[:]                  # read last round only
        for u, v, w in flights:
            if prices[u] + w < tmp[v]:
                tmp[v] = prices[u] + w
        prices = tmp
    return -1 if prices[dst] == float('inf') else prices[dst]`,
        },
        {
          title: "BFS over (cell, keys) states",
          code: `def shortest_path_all_keys(grid):
    R, C = len(grid), len(grid[0])
    keys = sum(ch.islower() for row in grid for ch in row)
    start = next((r, c) for r in range(R) for c in range(C) if grid[r][c] == '@')
    full = (1 << keys) - 1
    q = deque([(*start, 0, 0)])
    seen = {(*start, 0)}
    while q:
        r, c, mask, d = q.popleft()
        if mask == full:
            return d
        for nr, nc in ((r+1, c), (r-1, c), (r, c+1), (r, c-1)):
            if not (0 <= nr < R and 0 <= nc < C) or grid[nr][nc] == '#':
                continue
            ch, m = grid[nr][nc], mask
            if ch.isupper() and not mask >> (ord(ch) - 65) & 1:
                continue                 # locked door
            if ch.islower():
                m |= 1 << (ord(ch) - 97)
            if (nr, nc, m) not in seen:
                seen.add((nr, nc, m))
                q.append((nr, nc, m, d + 1))
    return -1`,
        },
      ],
      complexity: "Bellman-Ford $O(k \\cdot E)$ · state BFS $O(\\text{states} \\times \\text{degree})$",
      problems: [
        { n: 787, name: "Cheapest Flights Within K Stops", diff: "Medium", insight: "$k+1$ Bellman-Ford rounds with a copied array." },
        { n: 1129, name: "Shortest Path with Alternating Colors", diff: "Medium", insight: "BFS on `(node, colour of last edge)`." },
        { n: 1293, name: "Shortest Path in a Grid with Obstacles Elimination", diff: "Hard", insight: "BFS on `(r, c, eliminations left)`; if `k ≥ R + C - 2` the answer is the Manhattan distance." },
        { n: 864, name: "Shortest Path to Get All Keys", diff: "Hard", insight: "BFS on `(r, c, keymask)`; doors check the mask." },
        { n: 847, name: "Shortest Path Visiting All Nodes", diff: "Hard", insight: "Multi-source BFS on `(node, visited mask)`, $O(2^n n^2)$." },
        { n: 1928, name: "Minimum Cost to Reach Destination in Time", diff: "Hard", insight: "DP / Dijkstra on `(city, time used)`; time ≤ maxTime bounds the states." },
      ],
      pitfalls: [
        "In-place relaxation in limited-stop Bellman-Ford (see the bug toggle in the visual).",
        "\"k stops\" means $k+1$ edges.",
        "A `seen` set keyed only by position in a state-expanded BFS throws away valid states.",
      ],
    },
    {
      title: "Floyd–Warshall: all pairs",
      intuition: `Let $d_k[i][j]$ be the shortest $i \\to j$ distance using only nodes $0..k$ as midpoints. Either the best path avoids $k$ (keep $d_{k-1}[i][j]$) or it goes through $k$ once ($d_{k-1}[i][k] + d_{k-1}[k][j]$). Three nested loops with **k outermost** fill all pairs in $O(n^3)$.
With $n \\le 100$–$400$ and many pair queries, this is shorter and safer than running Dijkstra from every node.`,
      visuals: ["floyd-warshall"],
      recognize: [
        "$n \\le$ a few hundred and you need distances (or reachability) between **many pairs**.",
        "\"For each city, count cities within distance $T$\".",
        "Transitive closure: \"is `a` a (indirect) prerequisite of `b`?\" for many queries.",
        "Conversion costs between symbols / units (character `a` → `b` costs `w`, chains allowed).",
      ],
      keyIdeas: [
        "Loop order is `k`, `i`, `j`. Putting `k` inside is a classic wrong answer.",
        "Reachability version: `reach[i][j] |= reach[i][k] and reach[k][j]` (or bitset rows: `if reach[i] >> k & 1: reach[i] |= reach[k]`).",
        "Negative cycle ⇔ some `d[i][i] < 0` at the end.",
        "Ratio problems (Evaluate Division) use multiplication instead of addition: `d[i][j] = d[i][k] * d[k][j]`.",
      ],
      templates: [
        {
          title: "Floyd–Warshall",
          code: `def floyd_warshall(n, edges):
    INF = float('inf')
    d = [[INF] * n for _ in range(n)]
    for i in range(n):
        d[i][i] = 0
    for u, v, w in edges:
        d[u][v] = min(d[u][v], w)        # keep the cheaper parallel edge
        d[v][u] = min(d[v][u], w)        # drop for directed graphs
    for k in range(n):
        dk = d[k]
        for i in range(n):
            dik = d[i][k]
            if dik == INF:
                continue
            di = d[i]
            for j in range(n):
                if dik + dk[j] < di[j]:
                    di[j] = dik + dk[j]
    return d`,
        },
      ],
      complexity: "Time $O(n^3)$ · Space $O(n^2)$",
      problems: [
        { n: 1334, name: "Find the City With the Smallest Number of Neighbors at a Threshold Distance", diff: "Medium", insight: "Floyd–Warshall, count `d[i][j] <= threshold` per row, ties → larger index." },
        { n: 1462, name: "Course Schedule IV", diff: "Medium", insight: "Transitive closure with booleans, then answer each query in $O(1)$." },
        { n: 399, name: "Evaluate Division", diff: "Medium", insight: "Multiplicative Floyd–Warshall over variables (or DFS / weighted DSU)." },
        { n: 2976, name: "Minimum Cost to Convert String I", diff: "Medium", insight: "26×26 Floyd–Warshall on letter conversions, then sum per position." },
        { n: 2642, name: "Design Graph With Shortest Path Calculator", diff: "Hard", insight: "Keep the matrix; a new edge `u→v` updates all pairs via `d[i][u] + w + d[v][j]` in $O(n^2)$." },
      ],
      pitfalls: [
        "`k` as the inner loop.",
        "Overwriting a cheaper parallel edge with a more expensive one when filling the matrix.",
        "Using it for $n = 10^4$: $10^{12}$ operations.",
      ],
    },
  ],
};

const UNION_FIND: Topic = {
  id: "union-find",
  name: "Union-Find & minimum spanning trees",
  part: 3,
  color: "var(--t-vsp)",
  blurb: "Maintain connected components under edge insertions in near-constant time, and build minimum spanning trees with it.",
  bigPicture: `A **disjoint set union** (DSU) stores a forest: each component is a tree, identified by its root. \`find(x)\` walks to the root; \`union(a, b)\` hangs one root under the other. With **union by size** and **path compression**, a sequence of $m$ operations costs $O(m\\,\\alpha(n))$, and $\\alpha$ (inverse Ackermann) is ≤ 4 for any realistic $n$.
Use it when edges only ever get **added** and you keep asking "are these connected?" or "how many components?". BFS/DFS answers a single connectivity question; DSU answers many, interleaved with insertions.
- **Kruskal's MST**: sort edges, add each one that joins two different components.
- **Offline thresholds**: sort queries by a limit and add edges as the limit grows, so "connected using only edges below $L$" becomes incremental.`,
  sections: [
    {
      title: "DSU: union by size + path compression",
      intuition: `Without balancing, unions can build a long chain and \`find\` becomes $O(n)$. **Union by size** always hangs the smaller tree under the larger, so a node's depth increases only when its tree at least doubles: depth ≤ $\\log_2 n$. **Path compression** re-points every node on a \`find\` path directly at the root, so repeated finds become 1 hop.
\`union\` returning False is a feature: it means the edge connects two nodes that were already connected, which is how you detect cycles in undirected graphs and redundant edges.`,
      visuals: ["union-find"],
      recognize: [
        "\"Number of connected components / provinces / groups\" while edges arrive.",
        "\"Find the edge whose removal makes it a tree\", or detect a cycle in an **undirected** graph.",
        "Equivalence relations: equal-to constraints, similar strings, synonyms, accounts sharing an email.",
        "Grouping things that share an attribute (same row or column, a common factor): union each item with an attribute node.",
      ],
      keyIdeas: [
        "Keep a `components` counter: start at $n$, decrement on every successful union.",
        "Union by **attribute**: map each email / row / prime factor to an id and union the item with it, instead of all pairs of items.",
        "Equations problems: first union all `==`, then check every `!=` has different roots (order matters).",
        "Weighted DSU stores `ratio[x]` = value of `x` relative to its parent; update it during compression (Evaluate Division).",
        "DSU can't **delete** edges. If deletions are needed, reverse time (process deletions backwards as insertions).",
      ],
      templates: [
        {
          title: "DSU class",
          code: `class DSU:
    def __init__(self, n):
        self.parent = list(range(n))
        self.size = [1] * n
        self.count = n                   # number of components

    def find(self, x):
        while self.parent[x] != x:
            self.parent[x] = self.parent[self.parent[x]]  # path halving
            x = self.parent[x]
        return x

    def union(self, a, b):
        ra, rb = self.find(a), self.find(b)
        if ra == rb:
            return False
        if self.size[ra] < self.size[rb]:
            ra, rb = rb, ra
        self.parent[rb] = ra
        self.size[ra] += self.size[rb]
        self.count -= 1
        return True`,
        },
        {
          title: "Accounts Merge: union by shared email",
          code: `def accounts_merge(accounts):
    dsu = DSU(len(accounts))
    owner = {}                            # email -> first account index
    for i, (_, *emails) in enumerate(accounts):
        for e in emails:
            if e in owner:
                dsu.union(i, owner[e])
            else:
                owner[e] = i
    groups = defaultdict(list)
    for e, i in owner.items():
        groups[dsu.find(i)].append(e)
    return [[accounts[r][0]] + sorted(es) for r, es in groups.items()]`,
        },
      ],
      complexity: "Each operation $O(\\alpha(n))$ amortised · Space $O(n)$",
      problems: [
        { n: 547, name: "Number of Provinces", diff: "Medium", insight: "Union every connected pair; answer is the component counter." },
        { n: 684, name: "Redundant Connection", diff: "Medium", insight: "The first edge whose `union` returns False closes the cycle." },
        { n: 721, name: "Accounts Merge", diff: "Medium", insight: "Union accounts through the first owner of each email." },
        { n: 990, name: "Satisfiability of Equality Equations", diff: "Medium", insight: "Union all `==` first, then every `!=` must have different roots." },
        { n: 1319, name: "Number of Operations to Make Network Connected", diff: "Medium", insight: "Need `n-1` cables; answer = components − 1 if there are enough." },
        { n: 947, name: "Most Stones Removed with Same Row or Column", diff: "Medium", insight: "Union each stone's row with its column (offset the column ids); answer = stones − components." },
        { n: 1202, name: "Smallest String With Swaps", diff: "Medium", insight: "Swappable indices form components; sort the letters inside each component." },
        { n: 685, name: "Redundant Connection II", diff: "Hard", insight: "Directed: handle a node with two parents separately from the cycle case." },
        { n: 952, name: "Largest Component Size by Common Factor", diff: "Hard", insight: "Union each number with its prime factors, then count the biggest root." },
      ],
      pitfalls: [
        "Comparing `parent[a] == parent[b]` instead of `find(a) == find(b)`.",
        "Recursive `find` on $10^5$ nodes before compression kicks in can hit the recursion limit; use the iterative version.",
        "Row and column ids colliding when you union them in one DSU (offset columns by 10001 or use a dict).",
      ],
    },
    {
      title: "Minimum spanning trees: Kruskal and Prim",
      intuition: `**Cut property**: for any split of the nodes into two sides, the lightest edge crossing the split belongs to some MST. Kruskal applies it greedily: scan edges from light to heavy and keep an edge exactly when it joins two different components (DSU \`union\` returns True). Stop at $n-1$ edges.
**Prim** grows one tree from a start node, always adding the cheapest edge leaving it. On dense graphs (every pair of points is an edge) an $O(n^2)$ array version beats sorting $n^2$ edges.`,
      visuals: ["kruskal"],
      recognize: [
        "\"Connect all points / cities / houses with minimum total cost\".",
        "Any pair can be connected at a computed cost (distance between points): a complete graph.",
        "\"Which edges are in every MST / in some MST?\" (critical / pseudo-critical).",
        "A cost for building something at a node, plus edge costs: add a **virtual node** whose edges are the node costs.",
      ],
      keyIdeas: [
        "Kruskal = sort + DSU, $O(E \\log E)$. Best for sparse, explicit edge lists.",
        "Prim with an array: `best[v]` = cheapest edge from the tree to `v`; pick the min each round, $O(n^2)$ total. Best for complete graphs.",
        "Virtual node trick (Optimize Water Distribution): a well at house `i` = edge `(0, i, well[i])`.",
        "Critical edge test: MST weight increases (or the graph disconnects) without it. Pseudo-critical: forcing it in first still gives the MST weight.",
        "The MST also minimises the **maximum** edge on the path between any two nodes (minimax paths).",
      ],
      templates: [
        {
          title: "Kruskal",
          code: `def kruskal(n, edges):                 # edges: (u, v, w)
    dsu = DSU(n)
    cost = used = 0
    for u, v, w in sorted(edges, key=lambda e: e[2]):
        if dsu.union(u, v):
            cost += w
            used += 1
            if used == n - 1:
                break
    return cost if used == n - 1 else -1  # -1: graph is disconnected`,
        },
        {
          title: "Prim on a complete graph, O(n²) (Min Cost to Connect All Points)",
          code: `def min_cost_connect_points(points):
    n = len(points)
    best = [float('inf')] * n
    in_tree = [False] * n
    best[0], total = 0, 0
    for _ in range(n):
        u = min((i for i in range(n) if not in_tree[i]), key=best.__getitem__)
        in_tree[u] = True
        total += best[u]
        x, y = points[u]
        for v in range(n):
            if not in_tree[v]:
                d = abs(points[v][0] - x) + abs(points[v][1] - y)
                if d < best[v]:
                    best[v] = d
    return total`,
        },
      ],
      complexity: "Kruskal $O(E \\log E)$ · Prim $O(E \\log V)$ with a heap, $O(V^2)$ with an array",
      problems: [
        { n: 1584, name: "Min Cost to Connect All Points", diff: "Medium", insight: "Complete graph: $O(n^2)$ array Prim." },
        { n: 1135, name: "Connecting Cities With Minimum Cost", diff: "Medium", insight: "Plain Kruskal; -1 if fewer than $n-1$ edges were used." },
        { n: 1168, name: "Optimize Water Distribution in a Village", diff: "Hard", insight: "Virtual node 0 with edge cost `wells[i]` to each house, then MST." },
        { n: 1489, name: "Find Critical and Pseudo-Critical Edges in Minimum Spanning Tree", diff: "Hard", insight: "For each edge, rerun Kruskal once excluding it and once forcing it." },
        { n: 1579, name: "Remove Max Number of Edges to Keep Graph Fully Traversable", diff: "Hard", insight: "Add shared (type 3) edges first into both DSUs, then each person's own edges." },
      ],
      pitfalls: [
        "Generating all $n^2$ edges and sorting them for $n = 1000$: works, but Prim is simpler and faster.",
        "Not checking that the result spans all nodes (disconnected input).",
      ],
    },
    {
      title: "DSU tricks: offline thresholds and grids",
      intuition: `"Can \`p\` reach \`q\` using only edges lighter than $L$?" for many queries looks like many graph searches. But if you answer queries in **increasing** $L$, the allowed edge set only grows, which is exactly what DSU handles. Sort both edges and queries, sweep, and add edges as the limit passes them.
The same sweep answers "smallest time / height at which two cells connect": add cells (or edges) in increasing order and stop when the targets share a root.`,
      visuals: ["dsu-offline"],
      recognize: [
        "Many queries, each with a **threshold**, about connectivity using elements below or above it.",
        "\"Earliest time when everyone is connected / the top and bottom connect / the corners connect\".",
        "Grid cells turning on (land added, water rising): flatten cell `(r, c)` to `r * C + c` and union with active neighbours.",
        "Paths whose value is the max (or min) over the path: sort by that value and union in order.",
      ],
      keyIdeas: [
        "Offline = you know all queries up front, so you may answer them in any order and write results back by index.",
        "Sort query indices, not the queries, so you can store `ans[qi]`.",
        "Minimax path = the moment the endpoints connect when adding edges in increasing weight (it's the MST path).",
        "Number of Good Paths: process nodes by value; when adding value $v$, union with neighbours of value ≤ $v$ and count pairs of value-$v$ nodes per root.",
        "Virtual nodes (top row, bottom row, outside border) turn \"touches an edge\" into a single `find`.",
      ],
      templates: [
        {
          title: "Edge-length-limited paths (offline)",
          code: `def distance_limited_paths_exist(n, edges, queries):
    edges.sort(key=lambda e: e[2])
    order = sorted(range(len(queries)), key=lambda i: queries[i][2])
    dsu, ans, j = DSU(n), [False] * len(queries), 0
    for qi in order:
        p, q, limit = queries[qi]
        while j < len(edges) and edges[j][2] < limit:
            dsu.union(edges[j][0], edges[j][1])
            j += 1
        ans[qi] = dsu.find(p) == dsu.find(q)
    return ans`,
        },
        {
          title: "Swim in Rising Water: add cells by height",
          code: `def swim_in_water(grid):
    n = len(grid)
    cells = sorted((grid[r][c], r, c) for r in range(n) for c in range(n))
    dsu = DSU(n * n)
    on = [[False] * n for _ in range(n)]
    for h, r, c in cells:
        on[r][c] = True
        for nr, nc in ((r+1, c), (r-1, c), (r, c+1), (r, c-1)):
            if 0 <= nr < n and 0 <= nc < n and on[nr][nc]:
                dsu.union(r * n + c, nr * n + nc)
        if dsu.find(0) == dsu.find(n * n - 1):
            return h`,
        },
      ],
      complexity: "Sorting $O((E + Q) \\log (E + Q))$ + DSU $O((E + Q)\\,\\alpha(n))$",
      problems: [
        { n: 1697, name: "Checking Existence of Edge Length Limited Paths", diff: "Hard", insight: "Sort queries by limit; add edges with weight < limit; compare roots." },
        { n: 778, name: "Swim in Rising Water", diff: "Hard", insight: "Activate cells by height until the two corners share a root." },
        { n: 2421, name: "Number of Good Paths", diff: "Hard", insight: "Process nodes by value; per root, count same-value nodes $c$ and add $\\binom{c}{2}$." },
        { n: 2092, name: "Find All People With Secret", diff: "Hard", insight: "Group meetings by time; union within a time, then **reset** people not connected to 0." },
        { n: 839, name: "Similar String Groups", diff: "Hard", insight: "Union every pair of similar strings; count components." },
        { n: 1970, name: "Last Day Where You Can Still Cross", diff: "Hard", insight: "Reverse time: add land cells from the last day back; top and bottom virtual nodes." },
      ],
      pitfalls: [
        "Strict `<` vs `<=` on the limit.",
        "Answering in sorted order but returning results in sorted order too: store by original index.",
        "Unioning across a time group (2092) without undoing the people who never met person 0.",
      ],
    },
  ],
};

export const TOPICS: Topic[] = [TOPO_SORT, SHORTEST_PATHS, UNION_FIND];
