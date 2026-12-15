import type { PatternClue } from "@/lib/leetcode/types";

// "If the problem says X, reach for Y." Grouped by what you notice first.

export const CLUE_GROUPS: { name: string; clues: PatternClue[] }[] = [
  {
    name: "Look at the constraints",
    clues: [
      { clue: "$n \\le 12$, asks for all arrangements / orderings", technique: "Backtracking over permutations, $O(n!)$", topic: "backtracking", examples: [46, 47, 51] },
      { clue: "$n \\le 20$ (or $\\le 16$), choose a subset / assign items", technique: "Bitmask DP or subset enumeration, $O(2^n n)$", topic: "dp-advanced", examples: [847, 698, 1125] },
      { clue: "$n \\le 500$, ranges / splitting / merging neighbours", technique: "Interval DP $O(n^3)$, or Floyd–Warshall on graphs", topic: "dp-advanced", examples: [312, 1000, 1334] },
      { clue: "$n \\le 5000$, two sequences or pairs", technique: "$O(n^2)$ DP or all-pairs scan", topic: "dp-2d", examples: [1143, 72, 516] },
      { clue: "$n \\le 10^5$", technique: "$O(n \\log n)$ or $O(n)$: sort, heap, binary search, two pointers, hashing, monotonic stack", topic: "complexity", examples: [56, 215, 739] },
      { clue: "Answer up to $10^9$ but only $10^5$ inputs", technique: "Binary search on the answer with an $O(n)$ check", topic: "binary-search", examples: [875, 410, 1011] },
      { clue: "Many range queries with updates in between", technique: "Fenwick tree or segment tree, $O(\\log n)$ each", topic: "range-queries", examples: [307, 315, 699] },
    ],
  },
  {
    name: "Arrays & strings",
    clues: [
      { clue: "Sorted array, find a pair / triple with a target sum", technique: "Opposite-end two pointers (fix one for 3Sum)", topic: "two-pointers", examples: [167, 15, 16] },
      { clue: "Find a pair in an **unsorted** array", technique: "Hash map of seen values (check, then insert)", topic: "hashing-prefix", examples: [1, 454] },
      { clue: "Longest / shortest **contiguous** substring or subarray with a condition that gets harder as it grows", technique: "Sliding window", topic: "sliding-window", examples: [3, 424, 76] },
      { clue: "Count subarrays with **exactly** K of something", technique: "atMost(K) − atMost(K−1) sliding window", topic: "sliding-window", examples: [992, 1248] },
      { clue: "Subarray sum = k / divisible by k, values may be **negative**", technique: "Prefix sums + hash map of prefix counts", topic: "hashing-prefix", examples: [560, 974, 525] },
      { clue: "In-place, $O(1)$ extra space, remove / dedupe / partition", technique: "Same-direction read/write pointers", topic: "two-pointers", examples: [75, 80, 283] },
      { clue: "Numbers in range $[1, n]$, find missing / duplicate in $O(1)$ space", technique: "Cyclic sort / index as hash (negate marks)", topic: "sorting-selection", examples: [41, 442, 448] },
      { clue: "Many range additions, then read the array", technique: "Difference array", topic: "intervals", examples: [1094, 1109] },
      { clue: "Pattern matching in a string, repeated substrings", technique: "KMP prefix function, Z-function or rolling hash", topic: "string-algorithms", examples: [28, 214, 1044] },
      { clue: "Palindromic substrings", technique: "Expand around centre ($O(n^2)$) or Manacher ($O(n)$); interval DP for subsequences", topic: "string-algorithms", examples: [5, 647, 516] },
    ],
  },
  {
    name: "Order, ranks & extremes",
    clues: [
      { clue: "k-th largest / top k / k closest", technique: "Size-k heap ($O(n \\log k)$) or quickselect ($O(n)$ average)", topic: "heaps", examples: [215, 347, 973] },
      { clue: "Running median / balance two halves of a stream", technique: "Two heaps (max-heap low half, min-heap high half)", topic: "heaps", examples: [295, 480] },
      { clue: "Merge k sorted lists / arrays, smallest range covering k lists", technique: "K-way merge with a heap of heads", topic: "heaps", examples: [23, 632, 373] },
      { clue: "Next greater / smaller element, span, \"how far until warmer\"", technique: "Monotonic stack", topic: "stacks-queues", examples: [739, 496, 901] },
      { clue: "Largest rectangle, contribution of each element as the min/max of subarrays", technique: "Monotonic stack giving previous/next smaller boundaries", topic: "stacks-queues", examples: [84, 85, 907] },
      { clue: "Max / min of every window of size k", technique: "Monotonic deque", topic: "stacks-queues", examples: [239, 1438, 862] },
      { clue: "Count pairs `i < j` with an order condition (inversions, smaller after self)", technique: "Merge-sort counting or Fenwick tree over compressed values", topic: "sorting-selection", examples: [315, 493, 327] },
      { clue: "Sorted array with a twist (rotated, mountain, peak)", technique: "Binary search on which side is monotone", topic: "binary-search", examples: [33, 153, 162] },
    ],
  },
  {
    name: "Intervals & scheduling",
    clues: [
      { clue: "Overlapping intervals: merge, insert, total covered", technique: "Sort by start and sweep", topic: "intervals", examples: [56, 57] },
      { clue: "Max overlap at any time / rooms needed", technique: "Sweep line over +1/−1 events or a min-heap of end times", topic: "intervals", examples: [253, 1094, 732] },
      { clue: "Remove fewest intervals / max non-overlapping set", technique: "Greedy: sort by **end**, keep the earliest finisher", topic: "intervals", examples: [435, 452] },
      { clue: "Tasks with deadlines / profits / cooldowns", technique: "Sort + heap greedy, or DP + binary search over end times", topic: "greedy", examples: [621, 502, 1235] },
    ],
  },
  {
    name: "Linked structures",
    clues: [
      { clue: "Linked list cycle, middle, k-th from end", technique: "Fast and slow pointers (Floyd)", topic: "linked-lists", examples: [141, 142, 876] },
      { clue: "Reverse a list / sublist / every k nodes", technique: "Dummy node + iterative pointer rewiring", topic: "linked-lists", examples: [206, 92, 25] },
      { clue: "O(1) get/put with eviction order", technique: "Hash map + doubly linked list (LRU), or freq buckets (LFU)", topic: "linked-lists", examples: [146, 460] },
      { clue: "Matching brackets, nested structure, undo", technique: "Stack", topic: "stacks-queues", examples: [20, 394, 224] },
    ],
  },
  {
    name: "Trees",
    clues: [
      { clue: "Answer for a node depends on its subtrees (height, diameter, path sum)", technique: "Post-order DFS returning a value; update a global with the combined answer", topic: "trees", examples: [543, 124, 110] },
      { clue: "Level by level, left/right view, minimum depth", technique: "BFS with a queue, processing one level at a time", topic: "trees", examples: [102, 199, 103] },
      { clue: "Binary **search** tree", technique: "In-order traversal is sorted; pass `(lo, hi)` bounds down", topic: "trees", examples: [98, 230, 450] },
      { clue: "Prefix lookups, autocomplete, many words searched in a grid", technique: "Trie (+ DFS)", topic: "tries", examples: [208, 212, 211] },
      { clue: "Maximum XOR of a pair", technique: "Bitwise trie, greedily take the opposite bit", topic: "tries", examples: [421, 1707] },
      { clue: "DP where choices are per node (rob / don't rob, cameras)", technique: "Tree DP returning a tuple of states", topic: "dp-advanced", examples: [337, 968] },
    ],
  },
  {
    name: "Graphs & grids",
    clues: [
      { clue: "Count connected regions / islands in a grid", technique: "DFS/BFS flood fill (or union-find)", topic: "graph-traversal", examples: [200, 695, 130] },
      { clue: "Shortest path, **unweighted** (min steps / moves / transformations)", technique: "BFS; multi-source BFS if there are many starts", topic: "graph-traversal", examples: [127, 994, 542] },
      { clue: "Shortest path, **non-negative weights**", technique: "Dijkstra with a heap", topic: "shortest-paths", examples: [743, 1631, 1514] },
      { clue: "Shortest path with at most k edges / negative weights", technique: "Bellman–Ford rounds (copy the previous round)", topic: "shortest-paths", examples: [787] },
      { clue: "Weights are only 0 or 1", technique: "0-1 BFS with a deque", topic: "shortest-paths", examples: [1368, 2290] },
      { clue: "Prerequisites, ordering with dependencies, detect a cycle in a directed graph", technique: "Topological sort (Kahn's indegrees or DFS colours)", topic: "topo-sort", examples: [207, 210, 269] },
      { clue: "Dynamic connectivity: are these connected? merge groups, redundant edge", technique: "Union-Find with path compression", topic: "union-find", examples: [547, 684, 721] },
      { clue: "Connect everything at minimum total cost", technique: "Minimum spanning tree (Kruskal or Prim)", topic: "union-find", examples: [1584, 1135] },
      { clue: "Two-colourable? split into two groups with conflicts", technique: "BFS/DFS bipartite colouring", topic: "graph-traversal", examples: [785, 886] },
      { clue: "Visit all nodes, $n \\le 12$", technique: "BFS over (node, visited-mask) states", topic: "dp-advanced", examples: [847] },
    ],
  },
  {
    name: "Choices & optimisation",
    clues: [
      { clue: "Generate **all** subsets / combinations / permutations / valid boards", technique: "Backtracking: choose → explore → un-choose", topic: "backtracking", examples: [78, 39, 51] },
      { clue: "Count ways / min cost / max value with overlapping subproblems", technique: "Dynamic programming (define the state first)", topic: "dp-1d", examples: [70, 198, 322] },
      { clue: "Two strings: edit, match, common subsequence", technique: "2-D DP over prefixes `dp[i][j]`", topic: "dp-2d", examples: [72, 1143, 115] },
      { clue: "Pick items under a capacity, each at most once", technique: "0/1 knapsack (1-D rolling, loop capacity downwards)", topic: "dp-2d", examples: [416, 494, 474] },
      { clue: "Unlimited copies of items (coins)", technique: "Unbounded knapsack (loop capacity upwards)", topic: "dp-1d", examples: [322, 518, 279] },
      { clue: "Buy/sell with states (holding, cooldown, k transactions)", technique: "State-machine DP", topic: "dp-2d", examples: [309, 714, 188] },
      { clue: "Longest increasing subsequence / nesting envelopes", technique: "Patience sorting with binary search, $O(n \\log n)$", topic: "dp-1d", examples: [300, 354] },
      { clue: "A locally best choice seems to always be safe", technique: "Greedy — prove it with an exchange argument or find a counterexample", topic: "greedy", examples: [55, 45, 134] },
      { clue: "Burst / merge / cut where the order of operations matters", technique: "Interval DP: pick the **last** operation in a range", topic: "dp-advanced", examples: [312, 1547] },
    ],
  },
  {
    name: "Bits & maths",
    clues: [
      { clue: "Every element appears twice except one", technique: "XOR everything", topic: "bit-manipulation", examples: [136, 137, 260] },
      { clue: "Power of two, lowest set bit, count bits", technique: "`x & (x-1)`, `x & -x`, `dp[i] = dp[i >> 1] + (i & 1)`", topic: "bit-manipulation", examples: [231, 338, 191] },
      { clue: "\"Return the answer modulo $10^9+7$\"", technique: "Counting DP or combinatorics with modular arithmetic", topic: "math-tricks", examples: [62, 1922] },
      { clue: "Huge exponent", technique: "Fast exponentiation by squaring", topic: "math-tricks", examples: [50, 372] },
      { clue: "Primes up to n, gcd of many numbers", technique: "Sieve of Eratosthenes; Euclid's gcd", topic: "math-tricks", examples: [204, 1979] },
      { clue: "Random sampling from a stream / weighted pick", technique: "Reservoir sampling; prefix sums + binary search", topic: "math-tricks", examples: [382, 528] },
    ],
  },
];

/** The loop to run on every unseen problem. */
export const SOLVING_LOOP: { step: string; detail: string }[] = [
  { step: "Restate & read constraints", detail: "Say the problem in one sentence. Note $n$, value ranges, sortedness, negatives, duplicates — they pick the complexity for you." },
  { step: "Work 2 examples by hand", detail: "One normal, one edge case (empty, single element, all equal, negatives). Watch what you do — that's often the algorithm." },
  { step: "Brute force first", detail: "State it and its complexity out loud. It gives a correctness baseline and shows what's repeated." },
  { step: "Find the waste", detail: "What does brute force recompute? Repeated lookups → hash map. Repeated sums → prefix sums. Repeated subproblems → DP. Pairs ruled out by order → two pointers / binary search." },
  { step: "Match the pattern", detail: "Use the clues below. If two fit, pick the one the constraints allow." },
  { step: "Plan the invariant", detail: "What is always true about your pointers / window / stack / DP table after each step? Write it as a comment." },
  { step: "Code the template, then the twist", detail: "Start from the standard skeleton; add the problem-specific part last." },
  { step: "Test & analyse", detail: "Dry-run the edge cases. State time and space. Mention trade-offs." },
];
