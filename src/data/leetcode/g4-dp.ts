import type { Topic } from "@/lib/leetcode/types";

const DP_1D: Topic = {
  id: "dp-1d",
  name: "Dynamic programming I: 1-D",
  part: 4,
  color: "var(--t-ls)",
  blurb: "Turn exponential recursion into a linear table: define the state, write the transition, fill in dependency order.",
  bigPicture: `DP applies when a problem has **optimal substructure** (the best answer is built from best answers to smaller versions) and **overlapping subproblems** (the same smaller versions come up again and again). Plain recursion recomputes them, so it's exponential. Storing each answer once makes it polynomial.
Every DP solution answers five questions. Write them down before coding:
- **State**: what does \`dp[i]\` mean, in words? ("most loot from houses \`0..i\`", "fewest coins summing to \`a\`".)
- **Transition**: how does \`dp[i]\` follow from smaller states? Usually "try every possible **last move**".
- **Base cases**: the smallest states, answered directly.
- **Order**: fill so every state is ready before something reads it. (Top-down memo gets this for free.)
- **Answer**: which state (or max over states) is the final result.
The usual path is: brute-force recursion → add \`@cache\` (top-down) → turn it into a loop (bottom-up) → keep only the last few values (rolling variables).`,
  sections: [
    {
      title: "The framework: recursion → memo → table → rolling variables",
      intuition: `Write the brute-force recursion first: it states the transition. Its call tree repeats the same subtrees over and over (f(3) is computed twice inside f(5), f(2) three times). Caching each result turns the tree into a chain: each state is solved once, so the cost is (number of states) × (work per state).
A bottom-up table is the same computation done in the order the cache would fill. When \`dp[i]\` reads only the last one or two entries, those are all you need to keep.
Most 1-D problems over a sequence are **linear DP**: \`dp[i]\` = best answer for the prefix ending at (or up to) index \`i\`, built from \`dp[i-1]\`, \`dp[i-2]\`, …`,
      visuals: ["dp-recursion-tree", "dp-house-robber"],
      recognize: [
        "\"Count the number of ways…\", \"minimum / maximum cost to…\", \"is it possible to…\" over a sequence.",
        "Choices at each step (take / skip, 1 step / 2 steps) whose effect only depends on a small amount of history.",
        "Greedy looks tempting but you can build a counterexample (House Robber: `2, 1, 1, 2`).",
        "$n$ up to $10^4$–$10^5$ with an obvious exponential recursion.",
      ],
      keyIdeas: [
        "Define `dp[i]` in **one English sentence**. Most wrong DPs come from a vague state.",
        "Linear DP shapes: `dp[i]` over the **prefix** `0..i` (House Robber), or over subarrays **ending exactly at** `i` (Kadane, LIS) — then the answer is `max(dp)`, not `dp[-1]`.",
        "Kadane is DP: `best_ending_here = max(x, best_ending_here + x)` — extend the previous subarray or start fresh.",
        "Maximum Product Subarray: keep **both** max and min ending here, since a negative flips them.",
        "Decode Ways: `dp[i] = dp[i-1]` (if `s[i-1]` is 1–9) `+ dp[i-2]` (if `s[i-2:i]` is 10–26). Zeros are the trap.",
        "Circular arrays (House Robber II): solve two linear cases — without the first element and without the last.",
        "Top-down is easier to write and only visits reachable states; bottom-up avoids recursion limits and allows rolling arrays.",
      ],
      templates: [
        {
          title: "Top-down (memoised recursion)",
          code: `from functools import cache

def rob(nums):
    @cache
    def best(i):                    # most loot from houses i..n-1
        if i >= len(nums):
            return 0
        return max(best(i + 1),            # skip i
                   nums[i] + best(i + 2))  # rob i, skip i+1
    return best(0)`,
        },
        {
          title: "Bottom-up with rolling variables, O(1) space",
          code: `def rob(nums):
    prev2, prev1 = 0, 0             # dp[i-2], dp[i-1]
    for x in nums:
        prev2, prev1 = prev1, max(prev1, prev2 + x)
    return prev1`,
        },
        {
          title: "Kadane (best subarray ending here)",
          code: `def maxSubArray(nums):
    cur = best = nums[0]
    for x in nums[1:]:
        cur = max(x, cur + x)       # extend or restart
        best = max(best, cur)
    return best`,
        },
      ],
      complexity: "Time $O(\\text{states} \\times \\text{transitions})$ — here $O(n)$ · Space $O(n)$, or $O(1)$ with rolling variables",
      problems: [
        { n: 70, name: "Climbing Stairs", diff: "Easy", insight: "`dp[i] = dp[i-1] + dp[i-2]`: the last move was 1 or 2 steps." },
        { n: 198, name: "House Robber", diff: "Medium", insight: "Rob `i` (+ `dp[i-2]`) or skip it (`dp[i-1]`)." },
        { n: 213, name: "House Robber II", diff: "Medium", insight: "Circle → max of two linear runs: `nums[1:]` and `nums[:-1]`." },
        { n: 740, name: "Delete and Earn", diff: "Medium", insight: "Bucket points by value, then it's House Robber over the values." },
        { n: 91, name: "Decode Ways", diff: "Medium", insight: "Last chunk is one digit (1–9) or two digits (10–26); zeros can only be the second digit." },
        { n: 53, name: "Maximum Subarray", diff: "Medium", insight: "Kadane: best subarray **ending at** `i` extends or restarts." },
        { n: 152, name: "Maximum Product Subarray", diff: "Medium", insight: "Track both max and min ending here; swap them on a negative." },
        { n: 32, name: "Longest Valid Parentheses", diff: "Hard", insight: "`dp[i]` = longest valid ending at `i`; on `)` look back past the matching block at `i - dp[i-1] - 1`." },
      ],
      pitfalls: [
        "Answer is `max(dp)` when `dp[i]` means \"ending exactly at `i`\" — returning `dp[-1]` is a classic bug.",
        "Python recursion limit (~1000) with `@cache` on $n = 10^5$: go bottom-up or raise `sys.setrecursionlimit`.",
        "Mutable/unhashable arguments (lists) can't be cached — pass indices instead.",
      ],
    },
    {
      title: "Unbounded choices: coin change, word break",
      intuition: `Some problems pick the **last piece** from a menu that can be reused: the last coin, the last word, the last perfect square. Then \`dp[a]\` tries every menu item \`c\` and reads \`dp[a - c]\`.
For **minimum / feasibility**, the order of the two loops doesn't matter. For **counting**, it does: putting coins in the **outer** loop builds each multiset in one fixed coin order, so 1+2 and 2+1 are counted once (combinations). Putting amounts outer counts every ordering (permutations, as in Combination Sum IV).
Coin Change is also a shortest path: amounts are nodes, each coin is an edge of weight 1, so BFS from 0 works too.`,
      visuals: ["coin-change"],
      recognize: [
        "A target number/string must be built from pieces that can be **reused** any number of times.",
        "\"Fewest pieces\", \"number of ways\", or \"can it be done\" to reach a total.",
        "Greedy (biggest piece first) fails on some input like coins `1, 3, 4` and amount 6.",
      ],
      keyIdeas: [
        "Min coins: `dp[a] = min(dp[a - c] + 1)`, initialise with ∞ and `dp[0] = 0`.",
        "Count combinations (Coin Change II): `for c in coins: for a in range(c, amount+1): dp[a] += dp[a-c]`.",
        "Count ordered sequences (Combination Sum IV): swap the loops — amounts outer, coins inner.",
        "Word Break: `dp[i]` = can `s[:i]` be segmented; try every word `w` ending at `i`: `dp[i - len(w)] and s[i-len(w):i] == w`.",
        "Perfect Squares: coins are `1, 4, 9, …` up to $n$; $O(n\\sqrt n)$.",
        "Word Break II (list all sentences) needs memoised recursion returning lists — beware exponential output.",
      ],
      templates: [
        {
          title: "Coin Change II — number of combinations",
          code: `def change(amount, coins):
    dp = [1] + [0] * amount         # one way to make 0: no coins
    for c in coins:                 # coins OUTER → each combination once
        for a in range(c, amount + 1):
            dp[a] += dp[a - c]
    return dp[amount]`,
        },
        {
          title: "Word Break",
          code: `def wordBreak(s, wordDict):
    words = set(wordDict)
    lens = {len(w) for w in words}
    dp = [True] + [False] * len(s)  # dp[i]: s[:i] can be segmented
    for i in range(1, len(s) + 1):
        dp[i] = any(L <= i and dp[i - L] and s[i - L:i] in words for L in lens)
    return dp[len(s)]`,
        },
      ],
      complexity: "Time $O(\\text{amount} \\times |\\text{coins}|)$ · Space $O(\\text{amount})$",
      problems: [
        { n: 322, name: "Coin Change", diff: "Medium", insight: "`dp[a] = 1 + min(dp[a-c])`; ∞ means unreachable." },
        { n: 518, name: "Coin Change II", diff: "Medium", insight: "Coins in the **outer** loop to count combinations, not orderings." },
        { n: 377, name: "Combination Sum IV", diff: "Medium", insight: "Despite the name, it counts **orderings**: amounts outer." },
        { n: 279, name: "Perfect Squares", diff: "Medium", insight: "Coin change with square coins (or BFS by levels)." },
        { n: 139, name: "Word Break", diff: "Medium", insight: "`dp[i]` true if some dictionary word ends at `i` after a true `dp[j]`." },
        { n: 983, name: "Minimum Cost For Tickets", diff: "Medium", insight: "`dp[day]` = min over the 1/7/30-day pass that covers it." },
        { n: 140, name: "Word Break II", diff: "Hard", insight: "Memoise `suffix → list of sentences`; prune with the boolean Word Break first." },
      ],
      pitfalls: [
        "Initialising `dp` with 0 instead of ∞ for a **min** problem makes every amount look free.",
        "Wrong loop order in counting problems silently over-counts.",
        "Returning ∞ instead of -1 for impossible amounts.",
      ],
    },
    {
      title: "Longest increasing subsequence: O(n²) DP and O(n log n) patience",
      intuition: `The direct DP: \`dp[i]\` = length of the longest increasing subsequence **ending at** \`i\` = 1 + max \`dp[j]\` over \`j < i\` with \`nums[j] < nums[i]\`. That's $O(n^2)$.
The faster view keeps, for each length $L$, the **smallest possible last value** of an increasing subsequence of length $L$ (\`tails[L-1]\`). A smaller tail is always at least as good, because it leaves more room to extend. \`tails\` is sorted, so each new number finds its place by binary search: past the end means a longer subsequence; otherwise it lowers an existing tail.`,
      visuals: ["lis-patience"],
      recognize: [
        "\"Longest increasing / non-decreasing subsequence\" (not subarray — elements may be skipped).",
        "Nesting or chaining objects (envelopes, boxes, pairs) after a clever sort.",
        "$n$ up to $10^5$ rules out $O(n^2)$ → you need the binary-search version.",
      ],
      keyIdeas: [
        "Strictly increasing → `bisect_left`; non-decreasing → `bisect_right`.",
        "`tails` gives the **length**, not a valid subsequence. To rebuild one, store each element's predecessor index.",
        "Russian Doll Envelopes: sort by width ascending, **height descending** for equal widths (so equal widths can't chain), then LIS on heights.",
        "Number of LIS: keep `(length, count)` per index in the $O(n^2)$ DP.",
        "Minimum deletions to make a sequence sorted = $n$ − LIS.",
        "Largest Divisible Subset is the same $O(n^2)$ shape after sorting, with `nums[i] % nums[j] == 0`.",
      ],
      templates: [
        {
          title: "O(n²) DP (also gives counts / reconstruction)",
          code: `def lengthOfLIS(nums):
    dp = [1] * len(nums)            # dp[i]: LIS ending at i
    for i in range(len(nums)):
        for j in range(i):
            if nums[j] < nums[i]:
                dp[i] = max(dp[i], dp[j] + 1)
    return max(dp)`,
        },
        {
          title: "O(n log n) patience tails",
          code: `from bisect import bisect_left

def lengthOfLIS(nums):
    tails = []
    for x in nums:
        k = bisect_left(tails, x)
        if k == len(tails):
            tails.append(x)
        else:
            tails[k] = x
    return len(tails)`,
        },
        {
          title: "Russian Doll Envelopes",
          code: `def maxEnvelopes(envs):
    envs.sort(key=lambda e: (e[0], -e[1]))   # equal widths: tallest first
    return lengthOfLIS([h for _, h in envs])`,
        },
      ],
      complexity: "Time $O(n^2)$ or $O(n \\log n)$ · Space $O(n)$",
      problems: [
        { n: 300, name: "Longest Increasing Subsequence", diff: "Medium", insight: "Patience tails + `bisect_left`." },
        { n: 673, name: "Number of Longest Increasing Subsequence", diff: "Medium", insight: "$O(n^2)$ DP with `(length, count)`; add counts on ties." },
        { n: 368, name: "Largest Divisible Subset", diff: "Medium", insight: "Sort; LIS-style DP on divisibility; keep parent pointers." },
        { n: 354, name: "Russian Doll Envelopes", diff: "Hard", insight: "Sort (w asc, h desc) then LIS on heights." },
        { n: 1964, name: "Find the Longest Valid Obstacle Course at Each Position", diff: "Hard", insight: "Non-decreasing tails with `bisect_right`; answer at `i` is the insert position + 1." },
        { n: 1671, name: "Minimum Number of Removals to Make Mountain Array", diff: "Hard", insight: "LIS ending at `i` from the left and from the right; peak needs both ≥ 2." },
      ],
      pitfalls: [
        "Using `bisect_right` for strictly increasing lets equal values extend the sequence.",
        "Reporting `tails` as the subsequence itself.",
        "Envelopes sorted by height ascending for equal widths allows `(3,3) → (3,4)`, which isn't a valid nesting.",
      ],
    },
  ],
};

const DP_2D: Topic = {
  id: "dp-2d",
  name: "Dynamic programming II: 2-D",
  part: 4,
  color: "var(--t-alg)",
  blurb: "Grids, two strings, knapsacks and state machines: two indices of state, filled row by row and often squeezed to one row.",
  bigPicture: `When one index isn't enough to describe a subproblem, use two: a cell \`(r, c)\` in a grid, a prefix pair \`(i, j)\` of two strings, an item count and a capacity \`(i, cap)\`, or a day and a "mode" \`(day, holding?)\`.
The method doesn't change: define the cell in words, find which **neighbouring cells** it reads, fill in an order where those are ready. Draw the table for a tiny example — the arrows between cells *are* the recurrence.
Most 2-D tables only read the previous row, so they shrink to $O(\\text{cols})$ memory. The one trap is the loop direction when you overwrite in place.`,
  sections: [
    {
      title: "Grid paths",
      intuition: `If you can only move right or down, the cell \`(r, c)\` can only be entered from \`(r-1, c)\` or \`(r, c-1)\`. So the best (or the count) at a cell is a combination of those two, and filling row by row, left to right, guarantees both are ready.
Count paths → add; cheapest path → min + cost; largest square of 1s → 1 + min of the three neighbours (up, left, diagonal), because a square is limited by its smallest neighbouring square.`,
      visuals: ["min-path-sum"],
      recognize: [
        "A grid where movement is restricted to right/down (or down/diagonal, as in a triangle).",
        "\"Number of unique paths\", \"minimum path sum\", \"largest square / rectangle\" in a matrix.",
        "Obstacles that zero out cells.",
      ],
      keyIdeas: [
        "First row and first column are special (only one way in) — or pad with a sentinel row/column of ∞ / 0.",
        "One row of memory is enough: `dp[c] = min(dp[c], dp[c-1]) + grid[r][c]` (old `dp[c]` = above, new `dp[c-1]` = left).",
        "Maximal Square: `dp[r][c] = 1 + min(up, left, diag)` if the cell is `'1'`.",
        "Dungeon Game must be filled from the **bottom-right** backwards: the needed health depends on the future, not the past.",
        "Cherry Pickup: two walkers moving together → state `(step, r1, r2)`; going back and forth equals two forward trips.",
        "If moves can go in all four directions, it's no longer DP (cycles) — use BFS / Dijkstra.",
      ],
      templates: [
        {
          title: "Unique paths with obstacles, one row",
          code: `def uniquePathsWithObstacles(g):
    n = len(g[0])
    dp = [0] * n
    dp[0] = 1
    for row in g:
        for c in range(n):
            if row[c] == 1:
                dp[c] = 0               # blocked
            elif c > 0:
                dp[c] += dp[c - 1]      # above (old dp[c]) + left
    return dp[-1]`,
        },
        {
          title: "Maximal Square",
          code: `def maximalSquare(M):
    m, n = len(M), len(M[0])
    dp = [[0] * (n + 1) for _ in range(m + 1)]   # padded
    best = 0
    for r in range(1, m + 1):
        for c in range(1, n + 1):
            if M[r - 1][c - 1] == "1":
                dp[r][c] = 1 + min(dp[r - 1][c], dp[r][c - 1], dp[r - 1][c - 1])
                best = max(best, dp[r][c])
    return best * best`,
        },
      ],
      complexity: "Time $O(mn)$ · Space $O(n)$ with one row",
      problems: [
        { n: 62, name: "Unique Paths", diff: "Medium", insight: "`dp = up + left` (or the closed form $\\binom{m+n-2}{m-1}$)." },
        { n: 63, name: "Unique Paths II", diff: "Medium", insight: "`dp[r][c] = dp[r-1][c] + dp[r][c-1]`, with obstacle cells forced to 0." },
        { n: 64, name: "Minimum Path Sum", diff: "Medium", insight: "`min(up, left) + cost`." },
        { n: 120, name: "Triangle", diff: "Medium", insight: "Go bottom-up: `dp[c] = row[c] + min(dp[c], dp[c+1])`." },
        { n: 221, name: "Maximal Square", diff: "Medium", insight: "`1 + min(up, left, diag)`." },
        { n: 931, name: "Minimum Falling Path Sum", diff: "Medium", insight: "Each cell reads the three cells above it." },
        { n: 174, name: "Dungeon Game", diff: "Hard", insight: "Fill from the princess backwards: need = `max(1, min(right, down) - cell)`." },
        { n: 741, name: "Cherry Pickup", diff: "Hard", insight: "Two walkers in lockstep: state `(r1, c1, r2)`, count a shared cell once." },
      ],
      pitfalls: [
        "Forgetting obstacles on the first row/column block everything after them.",
        "Using a forward fill for Dungeon Game: the minimum-health constraint flows backwards.",
      ],
    },
    {
      title: "Two strings: LCS, edit distance and friends",
      intuition: `Let \`dp[i][j]\` describe the **prefixes** \`a[:i]\` and \`b[:j]\`. Then the cell only has to decide what happens to the **last characters** \`a[i-1]\` and \`b[j-1]\`:
- they're used together (match / replace) → read the **diagonal** \`dp[i-1][j-1]\`,
- \`a[i-1]\` is dropped (deleted) → read **up** \`dp[i-1][j]\`,
- \`b[j-1]\` is dropped (inserted) → read **left** \`dp[i][j-1]\`.
Row 0 and column 0 are the empty prefixes. Almost every two-sequence problem is this table with a different rule per arrow. Walking back from the corner along the arrows you used rebuilds the actual answer.`,
      visuals: ["dp-two-strings"],
      recognize: [
        "Two strings/arrays compared: common subsequence, edits to transform, interleaving, matching with wildcards.",
        "\"Minimum operations (insert / delete / replace) to make…\"",
        "Lengths up to ~1000–2000 each → $O(mn)$ is the intended solution.",
      ],
      keyIdeas: [
        "LCS: match → `diag + 1`; else `max(up, left)`.",
        "Edit distance: match → `diag`; else `1 + min(up, left, diag)`. Base: `dp[i][0] = i`, `dp[0][j] = j`.",
        "Distinct Subsequences (count `t` in `s`): `dp[i][j] = dp[i-1][j] + (s[i-1]==t[j-1]) * dp[i-1][j-1]`.",
        "Delete-only problems are LCS in disguise: deletions = `m + n - 2·LCS`.",
        "Regex / wildcard matching: `*` reads **left** (matches empty) or **up** (eats one more char).",
        "Longest Palindromic Subsequence = LCS of `s` and `reversed(s)` (or interval DP, next topic).",
        "Space: keep two rows (`prev`, `cur`); the diagonal needs the old value, so save it before overwriting in a single row.",
      ],
      templates: [
        {
          title: "Top-down LCS",
          code: `from functools import cache

def longestCommonSubsequence(a, b):
    @cache
    def go(i, j):                   # LCS of a[i:] and b[j:]
        if i == len(a) or j == len(b):
            return 0
        if a[i] == b[j]:
            return 1 + go(i + 1, j + 1)
        return max(go(i + 1, j), go(i, j + 1))
    return go(0, 0)`,
        },
        {
          title: "Edit distance with two rows",
          code: `def minDistance(a, b):
    prev = list(range(len(b) + 1))           # row i-1
    for i in range(1, len(a) + 1):
        cur = [i] + [0] * len(b)
        for j in range(1, len(b) + 1):
            if a[i - 1] == b[j - 1]:
                cur[j] = prev[j - 1]
            else:
                cur[j] = 1 + min(prev[j], cur[j - 1], prev[j - 1])
        prev = cur
    return prev[-1]`,
        },
      ],
      complexity: "Time $O(mn)$ · Space $O(mn)$, or $O(\\min(m, n))$ with two rows (if you don't need the traceback)",
      problems: [
        { n: 1143, name: "Longest Common Subsequence", diff: "Medium", insight: "Match → diag + 1, else max(up, left)." },
        { n: 583, name: "Delete Operation for Two Strings", diff: "Medium", insight: "`m + n - 2·LCS`." },
        { n: 712, name: "Minimum ASCII Delete Sum for Two Strings", diff: "Medium", insight: "Edit-distance table where each deletion costs `ord(ch)`." },
        { n: 72, name: "Edit Distance", diff: "Medium", insight: "`1 + min(delete ↑, insert ←, replace ↖)`." },
        { n: 97, name: "Interleaving String", diff: "Medium", insight: "`dp[i][j]`: can `a[:i]` and `b[:j]` form `s3[:i+j]`; last char came from `a` or `b`." },
        { n: 115, name: "Distinct Subsequences", diff: "Hard", insight: "Count: skip `s[i-1]` always; also use it when it matches `t[j-1]`." },
        { n: 10, name: "Regular Expression Matching", diff: "Hard", insight: "`x*` = zero copies (`dp[i][j-2]`) or one more (`dp[i-1][j]` if `x` matches)." },
        { n: 44, name: "Wildcard Matching", diff: "Hard", insight: "`*` = empty (left) or swallow one char (up)." },
        { n: 1092, name: "Shortest Common Supersequence", diff: "Hard", insight: "Build the LCS table, then walk back emitting shared chars once and the rest from each side." },
      ],
      pitfalls: [
        "Off-by-one: `dp` has size `(m+1) × (n+1)` and compares `a[i-1]`, `b[j-1]`.",
        "In a 1-row version, overwriting `dp[j-1]` before reading it as the diagonal for `dp[j]`.",
        "Subsequence (skips allowed) vs substring (contiguous): for longest common **substring** reset to 0 on mismatch.",
      ],
    },
    {
      title: "0/1 knapsack and subset sums",
      intuition: `Items are considered one at a time; each is either taken once or not at all. \`dp[i][c]\` = best value using the first \`i\` items within capacity \`c\`: skip item \`i\` (read the cell **above**) or take it (read the row above, \`w\` columns to the **left**, plus its value).
Because row \`i\` only reads row \`i-1\`, one array suffices — but you must sweep capacity **downward**, so \`dp[c - w]\` still holds the previous row's value. Sweeping upward would let the same item be taken again, which is the **unbounded** knapsack (coin change).
Many problems are knapsacks in disguise: choose a subset whose sum hits a target, or split into two groups with a given difference.`,
      visuals: ["knapsack"],
      recognize: [
        "Choose a **subset** (each element at most once) subject to a budget / exact sum.",
        "\"Partition into two subsets with equal sum / minimum difference\", \"assign + or − to each number\".",
        "Sum of values is small (≤ ~$10^4$) even if $n$ is a few hundred: the sum is the second dimension.",
        "Two budgets at once (count of 0s and 1s) → a 2-D capacity, still the same idea.",
      ],
      keyIdeas: [
        "1-D 0/1 knapsack: `for w, v in items: for c in range(W, w - 1, -1): dp[c] = max(dp[c], dp[c-w] + v)`.",
        "Unbounded: same line with `range(w, W + 1)` (upward).",
        "Partition Equal Subset Sum: boolean `dp[s]`, target `sum/2`; a bitset `bits |= bits << x` is a fast trick in Python.",
        "Target Sum: `P - N = target`, `P + N = total` ⇒ count subsets with sum `(total + target) / 2`.",
        "Last Stone Weight II: minimise `total - 2·S` over reachable subset sums `S ≤ total/2`.",
        "Ones and Zeroes: two capacities `(zeros, ones)`, both swept downward.",
        "Greedy by value/weight ratio is only correct for the **fractional** knapsack.",
      ],
      templates: [
        {
          title: "0/1 knapsack, one array (capacity sweeps DOWN)",
          code: `def knapsack(items, W):
    dp = [0] * (W + 1)
    for w, v in items:
        for c in range(W, w - 1, -1):      # downward: each item once
            dp[c] = max(dp[c], dp[c - w] + v)
    return dp[W]`,
        },
        {
          title: "Count subsets with a given sum (Target Sum)",
          code: `def findTargetSumWays(nums, target):
    total = sum(nums)
    if (total + target) % 2 or abs(target) > total:
        return 0
    goal = (total + target) // 2
    dp = [1] + [0] * goal                  # dp[s]: subsets summing to s
    for x in nums:
        for s in range(goal, x - 1, -1):
            dp[s] += dp[s - x]
    return dp[goal]`,
        },
      ],
      complexity: "Time $O(n \\cdot W)$ · Space $O(W)$ — pseudo-polynomial: fine when $W$ is small",
      problems: [
        { n: 416, name: "Partition Equal Subset Sum", diff: "Medium", insight: "Can a subset hit `sum/2`? Boolean knapsack." },
        { n: 494, name: "Target Sum", diff: "Medium", insight: "Count subsets with sum `(total + target)/2`." },
        { n: 1049, name: "Last Stone Weight II", diff: "Medium", insight: "Split into two piles; minimise the difference via reachable sums." },
        { n: 474, name: "Ones and Zeroes", diff: "Medium", insight: "Knapsack with two capacities, both looped downward." },
        { n: 879, name: "Profitable Schemes", diff: "Hard", insight: "Count over `(members used, profit capped at minProfit)`." },
        { n: 956, name: "Tallest Billboard", diff: "Hard", insight: "State = height **difference** → max taller side; each rod goes left, right or unused." },
      ],
      pitfalls: [
        "Looping capacity upward in the 1-D version reuses items.",
        "Target Sum: forgetting the parity / range check, or zeros in `nums` (they double the count — the formula handles it).",
        "A knapsack with huge $W$ (like $10^9$) is not this — look for meet-in-the-middle or a different state.",
      ],
    },
    {
      title: "State-machine DP: stock problems",
      intuition: `Sometimes the index alone doesn't say what you're allowed to do next — you also need a **mode**: holding a share or not, in cooldown or not, how many transactions are left. Draw the modes as states and the actions as edges (buy, sell, wait). Then keep one DP value per state per day; each new value is the max over its **incoming edges**.
The whole Best Time to Buy and Sell Stock family is the same machine with small changes: a fee on the sell edge, a cooldown state after selling, or a transaction counter in the state.`,
      visuals: ["stock-state-machine"],
      recognize: [
        "Rules that depend on what you did before: \"can't buy the day after selling\", \"at most k transactions\", \"pay a fee per trade\".",
        "Problems where each step has a small set of modes (on/off, holding/not, last letter used).",
        "Counting strings with adjacency rules (Count Vowels Permutation) — the modes are the last character.",
      ],
      keyIdeas: [
        "One variable per state; update from **yesterday's** values (save them first if they get overwritten).",
        "Unlimited trades: `hold = max(hold, free - p)`, `free = max(free, hold + p)`.",
        "With fee: subtract it on the sell edge: `free = max(free, hold + p - fee)`.",
        "At most `k` trades: arrays `buy[j]`, `sell[j]` for `j = 1..k`; `buy[j] = max(buy[j], sell[j-1] - p)`. If `k ≥ n/2`, it's the unlimited case.",
        "Answer is the best **not-holding** state on the last day.",
      ],
      templates: [
        {
          title: "At most k transactions",
          code: `def maxProfit(k, prices):
    buy = [float('-inf')] * (k + 1)    # buy[j]: holding, j-th trade open
    sell = [0] * (k + 1)               # sell[j]: j trades completed
    for p in prices:
        for j in range(1, k + 1):
            buy[j] = max(buy[j], sell[j - 1] - p)
            sell[j] = max(sell[j], buy[j] + p)
    return sell[k]`,
        },
        {
          title: "With transaction fee",
          code: `def maxProfit(prices, fee):
    hold, free = -prices[0], 0
    for p in prices[1:]:
        hold, free = max(hold, free - p), max(free, hold + p - fee)
    return free`,
        },
      ],
      complexity: "Time $O(n \\cdot \\text{states})$ ($O(nk)$ for k trades) · Space $O(\\text{states})$",
      problems: [
        { n: 122, name: "Best Time to Buy and Sell Stock II", diff: "Medium", insight: "Two states `hold`/`free` (or just sum every rise)." },
        { n: 309, name: "Best Time to Buy and Sell Stock with Cooldown", diff: "Medium", insight: "Three states: `hold`, `sold`, `rest`; buy only from `rest`." },
        { n: 714, name: "Best Time to Buy and Sell Stock with Transaction Fee", diff: "Medium", insight: "Charge the fee on the sell edge." },
        { n: 123, name: "Best Time to Buy and Sell Stock III", diff: "Hard", insight: "`k = 2`: four variables buy1, sell1, buy2, sell2." },
        { n: 188, name: "Best Time to Buy and Sell Stock IV", diff: "Hard", insight: "`buy[j]`, `sell[j]` arrays; unlimited if `k ≥ n/2`." },
        { n: 1220, name: "Count Vowels Permutation", diff: "Hard", insight: "Five states (last vowel); counts flow along allowed edges each step." },
      ],
      pitfalls: [
        "Updating `hold` with today's already-updated `free` (or vice versa) can let you buy and sell on the same day with a cooldown rule — keep yesterday's values.",
        "Initialising `hold = 0` instead of `-prices[0]` (or −∞) pretends you own a free share.",
      ],
    },
  ],
};

const DP_ADV: Topic = {
  id: "dp-advanced",
  name: "Dynamic programming III: advanced",
  part: 4,
  color: "var(--t-det)",
  blurb: "Interval, bitmask and tree DP, plus the data-structure tricks that cut a DP's transition cost.",
  bigPicture: `Hard DP problems usually aren't harder recurrences — they use a less obvious **state**:
- **Intervals** \`(i, j)\`: the answer for a contiguous piece, built from shorter pieces. Filled by increasing length.
- **Subsets** as bitmasks: \`dp[mask]\` over $2^n$ subsets when $n \\le 20$.
- **Subtrees**: each node returns a small tuple of answers for its subtree (post-order).
- **Digits** of a number: count numbers ≤ N with some property, one digit at a time with a "still tight" flag.
And when a transition scans a window or a sorted list, a **deque**, **heap** or **binary search** cuts it from $O(n)$ to $O(1)$ or $O(\\log n)$.`,
  sections: [
    {
      title: "Interval DP",
      intuition: `When the answer for a segment \`[i, j]\` depends on how you **split** it, or on what happens at its **ends**, use \`dp[i][j]\`. Every cell reads only strictly shorter intervals, so fill by length: all intervals of length 1, then 2, and so on (the table fills diagonal by diagonal toward the top-right corner).
Two flavours:
- **End-shrinking**: look at \`s[i]\` and \`s[j]\` and drop one end (palindromes).
- **Split point**: try every \`k\` in the interval. The trick is choosing *which* event \`k\` represents so that the two sides become independent. In Burst Balloons, \`k\` is the balloon popped **last** — then its neighbours are fixed as \`i\` and \`j\`.`,
      visuals: ["interval-dp"],
      recognize: [
        "Operations that merge or remove **adjacent** elements and change their neighbours (balloons, stones, cuts).",
        "Palindromes over subsequences/substrings.",
        "$n$ up to ~300–500 → $O(n^3)$ interval DP is likely intended.",
        "\"Cost depends on the segment being split\" (cutting sticks, matrix-chain multiplication, polygon triangulation).",
      ],
      keyIdeas: [
        "Loop order: `for length in range(2, n+1): for i ...: j = i + length - 1` — never plain `for i: for j:` with `i` increasing.",
        "Alternative order: `i` from `n-1` **down** to 0, `j` from `i+1` up — also guarantees shorter intervals are ready.",
        "Burst Balloons: pad with 1s, `dp[i][j]` over the **open** interval, `k` = last popped: `dp[i][k] + a[i]·a[k]·a[j] + dp[k][j]`.",
        "Minimum Cost to Cut a Stick: sort cuts, add the ends 0 and n, `dp[i][j] = cuts[j] - cuts[i] + min(dp[i][k] + dp[k][j])`.",
        "Palindromic Substrings (count): `pal[i][j] = s[i]==s[j] and pal[i+1][j-1]`, or expand around each of the $2n-1$ centres in $O(1)$ space.",
        "Top-down with `@cache` on `(i, j)` is usually the least error-prone way to write it.",
      ],
      templates: [
        {
          title: "Burst Balloons (top-down)",
          code: `from functools import cache

def maxCoins(nums):
    a = [1] + nums + [1]
    @cache
    def best(i, j):                 # pop everything strictly between i and j
        return max((best(i, k) + a[i] * a[k] * a[j] + best(k, j)
                    for k in range(i + 1, j)), default=0)
    return best(0, len(a) - 1)`,
        },
        {
          title: "Minimum Cost to Cut a Stick (bottom-up by length)",
          code: `def minCost(n, cuts):
    c = [0] + sorted(cuts) + [n]
    m = len(c)
    dp = [[0] * m for _ in range(m)]
    for length in range(2, m):
        for i in range(m - length):
            j = i + length
            dp[i][j] = c[j] - c[i] + min(dp[i][k] + dp[k][j] for k in range(i + 1, j))
    return dp[0][m - 1]`,
        },
      ],
      complexity: "Time $O(n^3)$ for split-point DP, $O(n^2)$ for end-shrinking · Space $O(n^2)$",
      problems: [
        { n: 647, name: "Palindromic Substrings", diff: "Medium", insight: "Expand around $2n-1$ centres, or `pal[i][j]` by length." },
        { n: 5, name: "Longest Palindromic Substring", diff: "Medium", insight: "Expand around each of the $2n-1$ centres; Manacher gives $O(n)$." },
        { n: 516, name: "Longest Palindromic Subsequence", diff: "Medium", insight: "Ends match → inside + 2, else drop an end." },
        { n: 1039, name: "Minimum Score Triangulation of Polygon", diff: "Medium", insight: "Edge `(i, j)` forms a triangle with some `k`: split there." },
        { n: 375, name: "Guess Number Higher or Lower II", diff: "Medium", insight: "Minimax: `min over k of k + max(dp[i][k-1], dp[k+1][j])`." },
        { n: 312, name: "Burst Balloons", diff: "Hard", insight: "Choose the **last** balloon in the interval so both sides are independent." },
        { n: 1547, name: "Minimum Cost to Cut a Stick", diff: "Hard", insight: "Interval over sorted cut positions; cost = current piece length." },
        { n: 664, name: "Strange Printer", diff: "Hard", insight: "If `s[k] == s[i]`, print them in one stroke: `dp[i][k-1] + dp[k+1][j]`." },
        { n: 1000, name: "Minimum Cost to Merge Stones", diff: "Hard", insight: "Interval DP with merges of exactly K piles; only feasible if `(n-1) % (K-1) == 0`." },
      ],
      pitfalls: [
        "Filling row by row with `i` increasing reads `dp[i+1][…]` before it exists.",
        "Choosing the **first** balloon to burst: the neighbours of the later balloons keep changing, so the subproblems aren't independent.",
      ],
    },
    {
      title: "Bitmask DP over subsets",
      intuition: `When the state must remember **which** items are already used (not just how many), encode the set as an integer: bit \`i\` is 1 if item \`i\` is used. With $n \\le 20$ there are at most about a million masks, small enough to give each one a DP cell.
Transitions add one unused item: \`mask | (1 << i)\`. Since adding a bit always makes the number larger, looping masks in increasing order processes every subset before its supersets.
Often the state needs one more piece: the **last** item (for paths, as in a travelling-salesman tour) or the fill level of the current group.`,
      visuals: ["bitmask-dp"],
      recognize: [
        "$n \\le 15$–$20$ — far too small for a normal DP, which is the hint.",
        "\"Visit all nodes\", \"assign every task / person exactly once\", \"split into k groups\".",
        "A permutation-style brute force ($n!$) where only the **set** so far and maybe the last element matter ($2^n \\cdot n$).",
      ],
      keyIdeas: [
        "Bit tricks: test `mask >> i & 1`, set `mask | 1 << i`, clear `mask & ~(1 << i)`, count `mask.bit_count()`.",
        "Travelling-salesman shape: `dp[mask][last]` = cheapest path visiting `mask` ending at `last` — $O(2^n n^2)$.",
        "Shortest Path Visiting All Nodes: BFS over states `(node, mask)` (unweighted edges, so BFS instead of DP).",
        "Enumerate submasks of `m`: `s = m; while s: …; s = (s - 1) & m` — all pairs (mask, submask) cost $O(3^n)$.",
        "Assignment (hats → people, tasks → workers): put the **smaller** side in the mask.",
        "Smallest Sufficient Team: `dp[skillMask]` = smallest team covering it; each person ORs in their skills.",
      ],
      templates: [
        {
          title: "Travelling-salesman style: dp[mask][last]",
          code: `def shortest_tour(dist):            # dist[i][j], start at node 0
    n = len(dist)
    INF = float('inf')
    dp = [[INF] * n for _ in range(1 << n)]
    dp[1][0] = 0
    for mask in range(1 << n):
        for last in range(n):
            if dp[mask][last] == INF:
                continue
            for nxt in range(n):
                if not mask >> nxt & 1:
                    nm = mask | 1 << nxt
                    dp[nm][nxt] = min(dp[nm][nxt], dp[mask][last] + dist[last][nxt])
    full = (1 << n) - 1
    return min(dp[full][i] + dist[i][0] for i in range(n))`,
        },
        {
          title: "Top-down over masks (Partition to K Equal Sum Subsets)",
          code: `from functools import cache

def canPartitionKSubsets(nums, k):
    total = sum(nums)
    if total % k: return False
    target, n = total // k, len(nums)
    nums.sort(reverse=True)
    @cache
    def ok(mask, fill):             # fill = sum in the open bucket
        if mask == (1 << n) - 1:
            return fill == 0
        for i in range(n):
            if not mask >> i & 1 and fill + nums[i] <= target:
                if ok(mask | 1 << i, (fill + nums[i]) % target):
                    return True
        return False
    return ok(0, 0)`,
        },
      ],
      complexity: "Time $O(2^n \\cdot n)$ to $O(2^n \\cdot n^2)$ · Space $O(2^n)$ or $O(2^n n)$",
      problems: [
        { n: 526, name: "Beautiful Arrangement", diff: "Medium", insight: "`dp[mask]` = ways to fill the first `popcount(mask)` positions." },
        { n: 698, name: "Partition to K Equal Sum Subsets", diff: "Medium", insight: "`dp[mask]` = open bucket's fill; it's determined by the mask's sum." },
        { n: 1986, name: "Minimum Number of Work Sessions to Finish the Tasks", diff: "Medium", insight: "`dp[mask] = (sessions, time used in last)`; minimise lexicographically." },
        { n: 847, name: "Shortest Path Visiting All Nodes", diff: "Hard", insight: "Multi-source BFS over `(node, visited mask)`." },
        { n: 1125, name: "Smallest Sufficient Team", diff: "Hard", insight: "Mask over **skills** (≤ 16), not people." },
        { n: 1434, name: "Number of Ways to Wear Different Hats to Each Other", diff: "Hard", insight: "Iterate hats; mask over the ≤ 10 **people**." },
        { n: 943, name: "Find the Shortest Superstring", diff: "Hard", insight: "TSP: edge weight = non-overlapping part of the next word." },
        { n: 1723, name: "Find Minimum Time to Finish All Jobs", diff: "Hard", insight: "Precompute each subset's sum; `dp[w][mask]` over submasks, or binary search + backtracking." },
      ],
      pitfalls: [
        "Bitmask DP with $n = 40$ is too big ($2^{40}$) — split in halves (meet in the middle) instead.",
        "Operator precedence: in Python `mask >> i & 1` is `(mask >> i) & 1`, fine; but `1 << i + 1` is `1 << (i+1)`.",
      ],
    },
    {
      title: "Tree DP",
      intuition: `On a tree, the natural subproblem is "the best answer **inside this subtree**". Solve the children first (post-order), then combine. Often one number isn't enough, because the parent's choice depends on the child's choice: in House Robber III, a parent can be robbed only if its children aren't. So each node returns a **tuple** — (best if I'm robbed, best if I'm not) — and the parent picks what it needs.
A second common pattern is the "path through this node" answer: each call **returns** the best path going down one side, and **updates a global** with the best path that bends through the node (diameter, maximum path sum).`,
      visuals: ["tree-dp-rob"],
      recognize: [
        "A tree (binary or general) and an optimisation where adjacent nodes interact (can't both be chosen, must be covered).",
        "\"Maximum path sum\", \"diameter\", \"longest path with property\" in a tree.",
        "Answers needed for **every** node as root → rerooting DP (two passes).",
      ],
      keyIdeas: [
        "Return what the **parent** needs, not the final answer; keep the final answer in a nonlocal variable when they differ.",
        "House Robber III: `rob = val + L.skip + R.skip`, `skip = max(L) + max(R)`.",
        "Binary Tree Cameras: three states — has camera, covered without one, not covered; a leaf's parent must get a camera.",
        "Max path sum: return `val + max(0, left, right)` upward; update the answer with `val + max(0,left) + max(0,right)`.",
        "Rerooting (Sum of Distances in Tree): first pass computes subtree sizes/sums, second pass moves the root to each child: `ans[child] = ans[parent] - size[child] + (n - size[child])`.",
        "General trees: iterate over `children`; for very deep trees use an iterative post-order to avoid recursion limits.",
      ],
      templates: [
        {
          title: "House Robber III",
          code: `def rob(root):
    def dfs(node):                  # (rob this node, skip this node)
        if not node:
            return 0, 0
        lr, ls = dfs(node.left)
        rr, rs = dfs(node.right)
        return node.val + ls + rs, max(lr, ls) + max(rr, rs)
    return max(dfs(root))`,
        },
        {
          title: "Path through a node: Binary Tree Maximum Path Sum",
          code: `def maxPathSum(root):
    best = float('-inf')
    def down(node):                 # best path going DOWN from node
        nonlocal best
        if not node:
            return 0
        l = max(0, down(node.left))
        r = max(0, down(node.right))
        best = max(best, node.val + l + r)    # path bending here
        return node.val + max(l, r)
    down(root)
    return best`,
        },
      ],
      complexity: "Time $O(n)$ · Space $O(h)$ recursion",
      problems: [
        { n: 543, name: "Diameter of Binary Tree", diff: "Easy", insight: "Return height; update answer with `left + right`." },
        { n: 337, name: "House Robber III", diff: "Medium", insight: "Return `(rob, skip)` per node." },
        { n: 124, name: "Binary Tree Maximum Path Sum", diff: "Hard", insight: "Return the best downward branch, clamp negatives to 0, update the bent path globally." },
        { n: 968, name: "Binary Tree Cameras", diff: "Hard", insight: "Three states per node; greedy from leaves up is equivalent." },
        { n: 2246, name: "Longest Path With Different Adjacent Characters", diff: "Hard", insight: "General tree: keep the top two child chains with a different char." },
        { n: 834, name: "Sum of Distances in Tree", diff: "Hard", insight: "Rerooting: one DFS for subtree sizes, one to shift the root." },
      ],
      pitfalls: [
        "Returning the global answer from the recursion instead of the one-sided branch the parent can extend.",
        "Forgetting that path sums may be negative: clamp the branch with `max(0, …)`.",
      ],
    },
    {
      title: "Speeding up transitions: deques, binary search, digit DP",
      intuition: `Write the plain DP first and look at its transition. If \`dp[i]\` is a max over a **sliding window** of previous states (\`dp[i-k..i-1]\`), a monotonic deque gives that max in $O(1)$ amortised: drop indices that left the window from the front, and drop dominated ones (older **and** no better) from the back.
If \`dp[i]\` needs "the best state that ends before time \`t\`", sort by time and **binary search** for the last compatible index: weighted interval scheduling in $O(n \\log n)$.
**Digit DP** counts numbers ≤ N with a property by fixing digits left to right with a flag \`tight\` (are we still equal to N's prefix?); the state is \`(position, tight, whatever the property needs)\`.`,
      visuals: ["jump-game-vi"],
      recognize: [
        "Recurrence `dp[i] = f(i) + max/min(dp[j] for j in a window)` with $n, k$ up to $10^5$.",
        "Weighted jobs/events with start and end times: pick non-overlapping ones to maximise profit.",
        "\"Count integers in `[1, N]` such that…\" with $N$ up to $10^9$ or more.",
      ],
      keyIdeas: [
        "Sliding-window max over dp → monotonic deque of indices with decreasing dp.",
        "Constrained Subsequence Sum: `dp[i] = nums[i] + max(0, window max)` (you may start fresh).",
        "Job scheduling: sort by end; `dp[i] = max(dp[i-1], profit[i] + dp[j])` where `j` = last job ending ≤ start (bisect).",
        "Choosing at most `k` events: add `k` to the state — `dp[i][k]`.",
        "Digit DP template: `go(pos, tight, started, extra)`; limit digit = `int(N[pos]) if tight else 9`.",
        "Other optimisations to know exist: convex hull trick, divide-and-conquer DP, Knuth (rare on LeetCode).",
      ],
      templates: [
        {
          title: "Weighted interval scheduling (Maximum Profit in Job Scheduling)",
          code: `from bisect import bisect_right

def jobScheduling(start, end, profit):
    jobs = sorted(zip(end, start, profit))
    ends = [e for e, _, _ in jobs]
    dp = [0] * (len(jobs) + 1)          # dp[i]: best using the first i jobs
    for i, (e, s, p) in enumerate(jobs, 1):
        j = bisect_right(ends, s, 0, i - 1)  # jobs ending <= s
        dp[i] = max(dp[i - 1], dp[j] + p)
    return dp[-1]`,
        },
        {
          title: "Digit DP skeleton (count numbers ≤ N with no two equal adjacent digits)",
          code: `from functools import cache

def count(N):
    D = str(N)
    @cache
    def go(pos, tight, prev, started):
        if pos == len(D):
            return int(started)
        hi = int(D[pos]) if tight else 9
        total = 0
        for d in range(hi + 1):
            if started and d == prev:
                continue
            total += go(pos + 1, tight and d == hi, d, started or d > 0)
        return total
    return go(0, True, -1, False)`,
        },
      ],
      complexity: "Deque: $O(n)$ · Job scheduling: $O(n \\log n)$ · Digit DP: $O(\\text{digits} \\times \\text{states} \\times 10)$",
      problems: [
        { n: 1696, name: "Jump Game VI", diff: "Medium", insight: "`dp[i] = nums[i] + window max`, window kept in a monotonic deque." },
        { n: 2008, name: "Maximum Earnings From Taxi", diff: "Medium", insight: "Weighted interval scheduling on rides." },
        { n: 1425, name: "Constrained Subsequence Sum", diff: "Hard", insight: "`dp[i] = nums[i] + max(0, max of dp in the last k)`, max kept in a monotonic deque." },
        { n: 1235, name: "Maximum Profit in Job Scheduling", diff: "Hard", insight: "Sort by end, binary search the last compatible job." },
        { n: 1751, name: "Maximum Number of Events That Can Be Attended II", diff: "Hard", insight: "Job scheduling with a count dimension `k`." },
        { n: 902, name: "Numbers At Most N Given Digit Set", diff: "Hard", insight: "Digit DP: shorter lengths are free, then walk N's digits while tight." },
        { n: 233, name: "Number of Digit One", diff: "Hard", insight: "Digit DP (or per-position counting) carrying the count of 1s." },
        { n: 600, name: "Non-negative Integers without Consecutive Ones", diff: "Hard", insight: "Digit DP on binary digits with the previous bit in the state." },
      ],
      pitfalls: [
        "Deque stores **indices**, not values — you need them to expire old entries.",
        "In job scheduling, `bisect_right` vs `bisect_left` decides whether a job ending exactly at `start` is compatible (it is: use `bisect_right`).",
        "Digit DP: forgetting the `started` flag counts leading zeros as digits.",
      ],
    },
  ],
};

export const TOPICS: Topic[] = [DP_1D, DP_2D, DP_ADV];
