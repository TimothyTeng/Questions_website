import type { Topic } from "@/lib/leetcode/types";

const BACKTRACKING: Topic = {
  id: "backtracking",
  name: "Backtracking",
  part: 4,
  color: "var(--t-eig)",
  blurb: "Depth-first search over partial solutions: choose, explore, un-choose, and prune every branch that can't lead to an answer.",
  bigPicture: `Backtracking builds an answer **one decision at a time** and walks the tree of all decision sequences depth-first. At each node you **choose** an option, **explore** the rest recursively, then **un-choose** it so the shared state (\`path\`, a \`used\` array, a board) is exactly as it was before.
The cost is (number of tree nodes) × (work per node), so learn the three standard tree sizes:
- **Subsets / combinations**: $2^n$ nodes (or $\\binom{n}{k}$ leaves) — use a \`start\` index so each element is only considered after the previous one.
- **Permutations**: $n!$ leaves — loop over all indices and skip the ones marked \`used\`.
- **Constraint search** (N-Queens, Sudoku): exponential in theory, fast in practice because **pruning** cuts whole subtrees the moment a constraint breaks.
A constraint like $n \\le 10$–$20$ is the problem setter telling you exponential search is expected. If the same sub-problem keeps reappearing (the state is small, e.g. an index or a bitmask), cache it — that's the bridge to dynamic programming.`,
  sections: [
    {
      title: "Choose → explore → un-choose",
      intuition: `Picture every way of making decisions as a tree. The root is "nothing chosen yet"; each edge adds one element. A DFS over this tree with **one shared, mutable \`path\`** visits every candidate while keeping memory at $O(\\text{depth})$: append before recursing, pop after returning.
Two loop shapes cover almost everything. **Subsets / combinations** loop from \`start\` so elements only appear in index order, which makes \`[1,2]\` and \`[2,1]\` the same branch. **Permutations** loop over every index but skip ones already in the path (\`used[i]\`), because order matters.
Duplicates in the input? **Sort**, then skip \`nums[i]\` when it equals \`nums[i-1]\` *at the same level* — the second copy would grow an identical subtree.`,
      visuals: ["subsets-tree"],
      recognize: [
        "\"Return **all** subsets / combinations / permutations / partitions / valid strings\".",
        "Output size itself is exponential ($2^n$, $n!$) — no polynomial algorithm can even print it.",
        "Small limits: $n \\le 10$ for permutations, $n \\le 20$ for subsets.",
        "Generate strings under a rule: balanced parentheses, phone-keypad letters, IP addresses, palindrome partitions.",
      ],
      keyIdeas: [
        "Record `path[:]` (a **copy**) — appending `path` itself stores a reference that ends up empty.",
        "Subsets record at **every** node; combinations of size $k$ and permutations record only when the path is complete.",
        "Combinations of size $k$: prune with `if len(path) + (n - i) < k: break` — not enough elements left.",
        "Duplicate skipping: for subsets/combinations use `i > start and a[i] == a[i-1]`; for permutations use `i > 0 and a[i] == a[i-1] and not used[i-1]`.",
        "Generate Parentheses: track `open` and `close` counts; add `(` while `open < n`, add `)` while `close < open`. The constraints *are* the pruning.",
        "Partitioning a string = choosing where the next cut goes: loop `end` from `start + 1` to `n`, recurse on `s[end:]` if `s[start:end]` is valid.",
      ],
      templates: [
        {
          title: "Subsets / combinations (start index)",
          code: `def subsets(nums):
    res, path = [], []
    def dfs(start):
        res.append(path[:])            # for combinations of size k: only when len(path) == k
        for i in range(start, len(nums)):
            path.append(nums[i])       # choose
            dfs(i + 1)                 # explore (i, not i + 1, if reuse is allowed)
            path.pop()                 # un-choose
    dfs(0)
    return res`,
        },
        {
          title: "Permutations with duplicates (used[] + sorted skip)",
          code: `def permuteUnique(nums):
    nums.sort()
    res, path, used = [], [], [False] * len(nums)
    def dfs():
        if len(path) == len(nums):
            res.append(path[:])
            return
        for i in range(len(nums)):
            if used[i]:
                continue
            # an equal value whose earlier copy isn't on the path: same subtree again
            if i > 0 and nums[i] == nums[i - 1] and not used[i - 1]:
                continue
            used[i] = True; path.append(nums[i])
            dfs()
            path.pop(); used[i] = False
    dfs()
    return res`,
        },
        {
          title: "Generate Parentheses (constraints as pruning)",
          code: `def generateParenthesis(n):
    res = []
    def dfs(path, open_, close):
        if len(path) == 2 * n:
            res.append("".join(path))
            return
        if open_ < n:
            path.append("("); dfs(path, open_ + 1, close); path.pop()
        if close < open_:
            path.append(")"); dfs(path, open_, close + 1); path.pop()
    dfs([], 0, 0)
    return res`,
        },
      ],
      complexity: "Subsets $O(n \\cdot 2^n)$ · Permutations $O(n \\cdot n!)$ · Space $O(n)$ recursion + output",
      problems: [
        { n: 78, name: "Subsets", diff: "Medium", insight: "Record at every node; loop from `start`." },
        { n: 90, name: "Subsets II", diff: "Medium", insight: "Sort; skip `nums[i] == nums[i-1]` when `i > start`." },
        { n: 46, name: "Permutations", diff: "Medium", insight: "Loop over all indices, skip `used[i]`; record at full length." },
        { n: 47, name: "Permutations II", diff: "Medium", insight: "Sort; skip a duplicate whose earlier copy is **not** used." },
        { n: 77, name: "Combinations", diff: "Medium", insight: "Start index + prune when too few elements remain." },
        { n: 17, name: "Letter Combinations of a Phone Number", diff: "Medium", insight: "One level per digit; branch over its 3–4 letters." },
        { n: 22, name: "Generate Parentheses", diff: "Medium", insight: "Add `(` while `open < n`, `)` while `close < open` — never build an invalid prefix." },
        { n: 131, name: "Palindrome Partitioning", diff: "Medium", insight: "Choose the next cut; precompute `isPal[i][j]` with DP to make each check $O(1)$." },
      ],
      pitfalls: [
        "`res.append(path)` without copying → every result is the same (eventually empty) list.",
        "Forgetting to undo state (`pop`, `used[i] = False`, restoring a board cell) corrupts sibling branches.",
        "Using `i > 0` instead of `i > start` in Subsets II skips valid subsets like `[2,2]`.",
        "Passing `path + [x]` everywhere is correct but copies $O(n)$ per call; mutate-and-undo is the standard.",
      ],
    },
    {
      title: "Pruning with constraints (Combination Sum, N-Queens, Sudoku)",
      intuition: `Most of the tree is garbage: a partial solution that already breaks a rule can never become valid by adding more. **Check constraints as early as possible** and return immediately — one check at depth 2 deletes an entire subtree below it.
Make those checks $O(1)$ by keeping the right bookkeeping. N-Queens places one queen per row, so a conflict can only be a shared column, a shared ↘ diagonal (same $r-c$) or a shared ↙ diagonal (same $r+c$) — three sets. Sudoku keeps a set per row, column and 3×3 box. Combination Sum sorts candidates so that once one is too big, **every later one is too** — \`break\`, not \`continue\`.`,
      visuals: ["n-queens"],
      recognize: [
        "Place items on a board/grid so that no two conflict (queens, sudoku digits, colours).",
        "Choose numbers that hit an exact target sum, with or without reuse.",
        "\"Return all valid configurations\" where validity can be checked incrementally.",
        "Count solutions for small $n$ (N-Queens II): same search, return a count instead of boards.",
      ],
      keyIdeas: [
        "Order decisions so constraints bite early: fill rows top-down, try the most constrained sudoku cell first.",
        "Sorted candidates + `if c > remain: break` prunes the whole tail of the loop.",
        "Reuse allowed (Combination Sum) → recurse with `i`; each used once (Combination Sum II) → recurse with `i + 1` and skip same-level duplicates.",
        "Represent constraints as sets or bitmasks: `cols | diag1 | diag2` as integers makes N-Queens very fast.",
        "Restore IP Addresses: at most 4 parts of 1–3 digits, no leading zeros, ≤ 255 — prune if remaining characters can't fit the remaining parts.",
        "When you only need **one** solution (Sudoku), have the recursion return `True` and stop unwinding the search immediately.",
      ],
      templates: [
        {
          title: "Combination Sum (reuse allowed, sorted + break)",
          code: `def combinationSum(candidates, target):
    candidates.sort()
    res, path = [], []
    def dfs(start, remain):
        if remain == 0:
            res.append(path[:])
            return
        for i in range(start, len(candidates)):
            c = candidates[i]
            if c > remain:
                break                  # sorted: every later c is too big as well
            path.append(c)
            dfs(i, remain - c)         # i: the same number may be reused
            path.pop()
    dfs(0, target)
    return res`,
        },
        {
          title: "Sudoku solver (stop at the first solution)",
          code: `def solveSudoku(board):
    rows = [set() for _ in range(9)]
    cols = [set() for _ in range(9)]
    boxes = [set() for _ in range(9)]
    empty = []
    for r in range(9):
        for c in range(9):
            d = board[r][c]
            if d == ".":
                empty.append((r, c))
            else:
                rows[r].add(d); cols[c].add(d); boxes[r // 3 * 3 + c // 3].add(d)
    def solve(k):
        if k == len(empty):
            return True
        r, c = empty[k]
        b = r // 3 * 3 + c // 3
        for d in "123456789":
            if d in rows[r] or d in cols[c] or d in boxes[b]:
                continue
            board[r][c] = d
            rows[r].add(d); cols[c].add(d); boxes[b].add(d)
            if solve(k + 1):
                return True            # keep the filled board
            rows[r].remove(d); cols[c].remove(d); boxes[b].remove(d)
        board[r][c] = "."
        return False
    solve(0)`,
        },
      ],
      complexity: "Exponential worst case; N-Queens ≈ $O(n!)$ · Space $O(n)$ for the sets and recursion",
      problems: [
        { n: 39, name: "Combination Sum", diff: "Medium", insight: "Recurse with `i` (reuse); sort and `break` when a candidate exceeds the remainder." },
        { n: 40, name: "Combination Sum II", diff: "Medium", insight: "Recurse with `i + 1`; skip same-level duplicates after sorting." },
        { n: 216, name: "Combination Sum III", diff: "Medium", insight: "Digits 1–9, exactly `k` of them: prune on both length and remaining sum." },
        { n: 51, name: "N-Queens", diff: "Hard", insight: "One queen per row; sets for column, $r-c$ and $r+c$." },
        { n: 52, name: "N-Queens II", diff: "Hard", insight: "N-Queens backtracking returning a count; bitmasks for columns/diagonals make it very fast." },
        { n: 37, name: "Sudoku Solver", diff: "Hard", insight: "Row/col/box sets; return `True` up the stack as soon as the board is full." },
        { n: 93, name: "Restore IP Addresses", diff: "Medium", insight: "4 parts × 1–3 digits; reject leading zeros and values > 255; prune on remaining length." },
        { n: 301, name: "Remove Invalid Parentheses", diff: "Hard", insight: "Count the minimum `(` and `)` to remove first, then backtrack removing exactly that many (or BFS by level)." },
      ],
      pitfalls: [
        "`continue` instead of `break` after sorting wastes the pruning (still correct, just slow).",
        "Checking validity only at the leaf turns a fast search into full enumeration.",
        "Sudoku: forgetting to reset `board[r][c] = '.'` when every digit fails leaves stale digits behind.",
      ],
    },
    {
      title: "Grid backtracking (mark, explore 4 ways, unmark)",
      intuition: `On a grid, a path must not revisit a cell, so the "state" includes which cells are on the current path. Instead of a separate visited set, **overwrite the cell** with a sentinel like \`#\` before exploring and **restore** it afterwards. The restore is what makes it backtracking rather than flood fill: a cell that failed on one path may still be needed by another.
Prune hard: stop the moment the next letter doesn't match. For many words at once (Word Search II), walk a **trie** alongside the grid so one DFS checks every word sharing that prefix.`,
      visuals: ["word-search-grid"],
      recognize: [
        "Find a path in a grid that spells a word / visits every cell / collects maximum value, **without reusing cells**.",
        "Grid is small (≤ 6×6 or a handful of non-zero cells) — exponential path search is expected.",
        "\"Visit every empty square exactly once\" (Unique Paths III) → count paths with a remaining-cells counter.",
      ],
      keyIdeas: [
        "Mark in place (`board[r][c] = '#'`), recurse, then restore — $O(1)$ extra space beyond recursion.",
        "Check bounds and the letter **at the top** of `dfs`, so callers can blindly try 4 directions.",
        "Branching after the first step is at most 3 (you can't go back), giving $O(R \\cdot C \\cdot 3^L)$.",
        "Cheap global prunes: if the board lacks enough of some letter, return `False` immediately; if the last letter is rarer than the first, search the reversed word.",
        "Word Search II: insert all words in a trie, DFS with the trie node, and delete found words / empty branches so later searches skip them.",
      ],
      templates: [
        {
          title: "Word Search",
          code: `def exist(board, word):
    R, C = len(board), len(board[0])
    def dfs(r, c, k):
        if k == len(word):
            return True
        if not (0 <= r < R and 0 <= c < C) or board[r][c] != word[k]:
            return False
        board[r][c] = "#"                       # mark
        found = any(dfs(r + dr, c + dc, k + 1) for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)))
        board[r][c] = word[k]                   # unmark
        return found
    return any(dfs(r, c, 0) for r in range(R) for c in range(C))`,
        },
        {
          title: "Path with maximum collected value (backtrack over cells)",
          code: `def getMaximumGold(grid):
    R, C = len(grid), len(grid[0])
    def dfs(r, c):
        if not (0 <= r < R and 0 <= c < C) or grid[r][c] == 0:
            return 0
        gold, grid[r][c] = grid[r][c], 0        # mark by zeroing
        best = max(dfs(r + 1, c), dfs(r - 1, c), dfs(r, c + 1), dfs(r, c - 1))
        grid[r][c] = gold                       # restore
        return gold + best
    return max(dfs(r, c) for r in range(R) for c in range(C))`,
        },
      ],
      complexity: "Time $O(R \\cdot C \\cdot 3^{L})$ · Space $O(L)$ recursion",
      problems: [
        { n: 79, name: "Word Search", diff: "Medium", insight: "Mark with `#`, try 4 directions, restore on the way back." },
        { n: 212, name: "Word Search II", diff: "Hard", insight: "DFS the grid together with a trie of all words; prune found words." },
        { n: 980, name: "Unique Paths III", diff: "Hard", insight: "Count empty cells; a path succeeds only if it reaches the end with zero left." },
        { n: 1219, name: "Path with Maximum Gold", diff: "Medium", insight: "Start from every gold cell; zero the cell while it's on the path." },
        { n: 1240, name: "Tiling a Rectangle with the Fewest Squares", diff: "Hard", insight: "Fill the top-left-most empty cell with each square size, largest first; prune when count ≥ best." },
      ],
      pitfalls: [
        "Using a global visited set without removing cells on the way back — that's flood fill, and it misses valid paths.",
        "Restoring the wrong character (restore `word[k]`, or save the old value first).",
        "Word Search II without a trie: running Word Search once per word times out.",
      ],
    },
    {
      title: "When backtracking should become DP",
      intuition: `Backtracking is slow when **different paths reach the same sub-problem**. In Word Break, \`can(5)\` ("can the suffix starting at 5 be split?") is reached through \`a+aa+aa\`, \`aa+a+aa\`, \`aaa+aa\`, … and plain recursion solves it from scratch each time.
If the answer for the rest of the search depends only on a **small state** — an index, (index, remaining sum), a bitmask of used items — cache it. The same recursive code with \`@cache\` becomes top-down DP, and the running time drops from exponential to (number of states) × (work per state).
Rule of thumb: you need the **list of all solutions** → backtracking (output may be exponential anyway). You need **whether / how many / the best** → memoise on the state.`,
      visuals: ["word-break-memo"],
      recognize: [
        "Question asks *can we*, *how many ways* or *minimum/maximum* — not *list them all*.",
        "Your recursion's future depends only on a few parameters (index, remaining target, mask) and not on the exact path taken.",
        "$n \\le 16$–$20$ with \"assign items to groups / visit all\" → bitmask state, $O(2^n \\cdot n)$.",
        "Word Break II / list all partitions: memoise the **list of sentences per suffix** to avoid recomputation.",
      ],
      keyIdeas: [
        "Identify the state = everything the rest of the search needs. If it includes `path` itself, you can't memoise.",
        "`@functools.cache` on a nested function is the fastest way to turn search into DP in an interview.",
        "Partition to K Equal Sum Subsets: state = (mask of used numbers); the current bucket's fill is `sum(mask) % target`, so the mask alone suffices.",
        "Target Sum: state (i, running sum) → $O(n \\cdot S)$; or transform to a subset-sum count.",
        "Order heuristics still matter with memo: sorting descending in partition problems fails fast.",
      ],
      templates: [
        {
          title: "Word Break (memoised search = top-down DP)",
          code: `from functools import cache

def wordBreak(s, wordDict):
    words = set(wordDict)
    lens = {len(w) for w in words}
    @cache
    def can(i):
        if i == len(s):
            return True
        return any(s[i:i + L] in words and can(i + L) for L in lens)
    return can(0)`,
        },
        {
          title: "Partition to K Equal Sum Subsets (bitmask memo)",
          code: `from functools import cache

def canPartitionKSubsets(nums, k):
    total = sum(nums)
    if total % k:
        return False
    target = total // k
    nums.sort(reverse=True)
    if nums[0] > target:
        return False
    n = len(nums)
    @cache
    def dfs(mask, fill):               # fill = sum in the current bucket
        if mask == (1 << n) - 1:
            return True
        for i in range(n):
            if not mask & (1 << i) and fill + nums[i] <= target:
                if dfs(mask | (1 << i), (fill + nums[i]) % target):
                    return True
        return False
    return dfs(0, 0)`,
        },
      ],
      complexity: "States × transitions: Word Break $O(n \\cdot |lens|)$ calls; bitmask $O(2^n \\cdot n)$",
      problems: [
        { n: 139, name: "Word Break", diff: "Medium", insight: "State = start index; memoise `can(i)`." },
        { n: 140, name: "Word Break II", diff: "Hard", insight: "Memoise the list of sentences for each suffix start." },
        { n: 698, name: "Partition to K Equal Sum Subsets", diff: "Medium", insight: "Bitmask of used numbers; bucket fill = running sum mod target." },
        { n: 473, name: "Matchsticks to Square", diff: "Medium", insight: "K = 4 version of the above; sort descending to fail fast." },
        { n: 494, name: "Target Sum", diff: "Medium", insight: "Memo on (i, sum), or count subsets with sum `(total + target) / 2`." },
        { n: 241, name: "Different Ways to Add Parentheses", diff: "Medium", insight: "Split at each operator, combine left/right results; memoise by substring." },
        { n: 10, name: "Regular Expression Matching", diff: "Hard", insight: "Recursive matcher on (i, j) — exponential with `*` unless memoised." },
      ],
      pitfalls: [
        "Memoising on a mutable or path-dependent value (a list, the current path) — wrong answers or unhashable errors.",
        "`@cache` on a function that reads outer variables which change between calls (e.g. a shared `path`).",
        "Deep recursion in Python: raise `sys.setrecursionlimit` or convert to bottom-up for $n$ in the thousands.",
      ],
    },
  ],
};

const GREEDY: Topic = {
  id: "greedy",
  name: "Greedy",
  part: 4,
  color: "var(--t-sys)",
  blurb: "Make the locally best choice and never look back — fast and simple, but only correct when you can prove it.",
  bigPicture: `A greedy algorithm commits to one choice per step using a simple rule (largest, earliest-ending, furthest-reaching) and never revisits it. It's usually $O(n)$ or $O(n \\log n)$ after a sort.
The hard part is **knowing it's right**. Two standard proofs:
- **Exchange argument**: take any optimal solution that differs from greedy at the first step; swap in greedy's choice and show it's no worse. Repeat → greedy is optimal.
- **Greedy stays ahead**: after every step, greedy's partial solution is at least as good as any other's (e.g. it has reached at least as far).
If you can't find either, try a tiny counterexample — coin change with coins \`1, 3, 4\` and amount 6 breaks "largest coin first". When greedy fails, the problem usually needs DP.
The recurring greedy shapes: **sort then sweep**, **track the furthest reach**, **running balance with reset**, and **two passes** (left-to-right then right-to-left).`,
  sections: [
    {
      title: "Can you trust a greedy? (exchange arguments & counterexamples)",
      intuition: `Before coding a greedy, spend 60 seconds trying to break it on a tiny input. "Always take the largest coin" looks obvious, but for coins \`1, 3, 4\` and amount 6 it picks \`4, 1, 1\` while \`3, 3\` is better: committing to 4 blocked the better combination, and greedy can't take it back.
When greedy is right, an **exchange argument** explains why. Assign Cookies: give the smallest sufficient cookie to the least greedy child. If an optimal solution gives that child a bigger cookie, swapping the two cookies keeps everyone satisfied — so greedy's choice is never worse. Two City Scheduling: sort by \`costA - costB\`; any optimal assignment that sends a higher-difference person to A can be swapped without increasing cost.`,
      visuals: ["coin-greedy"],
      recognize: [
        "An obvious \"take the biggest / smallest / earliest first\" rule exists and $n$ is up to $10^5$ (DP would be too slow).",
        "Choices are **interchangeable** in an exchange argument: swapping two decisions can only help.",
        "Problem asks for a minimum count or maximum profit with items that don't interact beyond a sort order.",
        "Red flag for greedy: items have *two* conflicting attributes (weight and value) → probably DP (knapsack).",
      ],
      keyIdeas: [
        "Test the greedy rule against brute force on tiny random inputs if you're unsure — a 10-line checker beats a wrong submission.",
        "Sort key is the whole algorithm: by end time (interval scheduling), by difference (two-city), by ratio (fractional knapsack), by deadline.",
        "Queue Reconstruction by Height: sort tallest first (ties by `k` ascending) and insert each person at index `k` — shorter people inserted later never affect taller people's counts.",
        "Task Scheduler: the most frequent task dictates the frame: `max(len(tasks), (maxf - 1) * (n + 1) + count_of_maxf)`.",
        "Coin Change with arbitrary coins is **not** greedy — use DP; greedy only works for canonical coin systems.",
      ],
      templates: [
        {
          title: "Assign Cookies (sort both, match smallest sufficient)",
          code: `def findContentChildren(greed, cookies):
    greed.sort(); cookies.sort()
    child = 0
    for c in cookies:
        if child < len(greed) and c >= greed[child]:
            child += 1                # smallest cookie that satisfies this child
    return child`,
        },
        {
          title: "Two City Scheduling (sort by cost difference)",
          code: `def twoCitySchedCost(costs):
    costs.sort(key=lambda c: c[0] - c[1])   # most to gain by going to A first
    n = len(costs) // 2
    return sum(c[0] for c in costs[:n]) + sum(c[1] for c in costs[n:])`,
        },
        {
          title: "Brute-force checker for a greedy rule",
          code: `import random, itertools

def brute(coins, amount):            # smallest number of coins, exhaustive
    for k in range(1, amount + 1):
        for combo in itertools.combinations_with_replacement(coins, k):
            if sum(combo) == amount:
                return k
    return None

for _ in range(1000):
    coins = sorted(random.sample(range(1, 10), 3))
    if 1 not in coins: coins = [1] + coins
    amt = random.randint(1, 20)
    # compare greedy(coins, amt) with brute(coins, amt) and print the first mismatch`,
        },
      ],
      complexity: "Typically $O(n \\log n)$ for the sort + $O(n)$ sweep · Space $O(1)$–$O(n)$",
      problems: [
        { n: 455, name: "Assign Cookies", diff: "Easy", insight: "Sort both; the smallest cookie that fits goes to the least greedy child." },
        { n: 1029, name: "Two City Scheduling", diff: "Medium", insight: "Sort by `costA - costB`; first half to A." },
        { n: 406, name: "Queue Reconstruction by Height", diff: "Medium", insight: "Tallest first, insert at index `k`." },
        { n: 621, name: "Task Scheduler", diff: "Medium", insight: "Frame built around the most frequent task; idle only if the frame isn't filled." },
        { n: 870, name: "Advantage Shuffle", diff: "Medium", insight: "Beat each opponent card with the smallest card that wins; otherwise sacrifice the smallest card." },
        { n: 322, name: "Coin Change", diff: "Medium", insight: "The counterexample: greedy fails for arbitrary coins → DP over amounts." },
      ],
      pitfalls: [
        "Trusting a greedy because it passes the sample tests — samples are often chosen so greedy works.",
        "Sorting by the wrong key (start time instead of end time in interval scheduling).",
        "Greedy on Coin Change, 0/1 Knapsack or Longest Path — classic DP problems.",
      ],
    },
    {
      title: "Reach-based greedy (jump games, partition labels, covering)",
      intuition: `Many problems are really BFS on a line. In Jump Game II, every index reachable with $k$ jumps forms a **contiguous range** (a level). Scan the current level and keep \`far\` = the furthest index any of them reaches; when you hit the level's \`end\`, you must jump once more and the next level ends at \`far\`.
The "greedy stays ahead" argument: after $k$ jumps, nothing can reach further than \`far\`, so the first $k$ at which the end is covered is optimal. The same "extend coverage as far as possible before committing" rule solves Video Stitching, watering a garden with taps, and Partition Labels (a part can only close once you pass the **last occurrence** of every letter in it).`,
      visuals: ["jump-game"],
      recognize: [
        "Array of jump lengths / ranges / intervals and \"minimum number of jumps / clips / taps to cover\" a line.",
        "\"Can you reach the end?\" → track the maximum reachable index; fail if `i > far`.",
        "Split a string so each letter appears in one part → last-occurrence map + running max.",
        "Patching Array: keep `miss` = smallest sum you can't make; a number ≤ `miss` extends coverage to `miss + x`, otherwise patch with `miss`.",
      ],
      keyIdeas: [
        "Jump Game I: `far = max(far, i + nums[i])`; if `i > far` you're stuck.",
        "Jump Game II: count a jump only when `i == end` — that's the BFS level boundary.",
        "Interval covering (Video Stitching, taps): convert each source to \"from position x you can reach y\", take `reach[x] = max`, then run Jump Game II.",
        "Partition Labels: `end = max(end, last[c])`; when `i == end`, close the part.",
      ],
      templates: [
        {
          title: "Jump Game II (BFS levels without a queue)",
          code: `def jump(nums):
    jumps = end = far = 0
    for i in range(len(nums) - 1):
        far = max(far, i + nums[i])
        if i == end:                 # finished scanning this level
            jumps += 1
            end = far
    return jumps`,
        },
        {
          title: "Partition Labels (last occurrence)",
          code: `def partitionLabels(s):
    last = {c: i for i, c in enumerate(s)}
    res, start, end = [], 0, 0
    for i, c in enumerate(s):
        end = max(end, last[c])      # this part must reach c's last copy
        if i == end:
            res.append(end - start + 1)
            start = i + 1
    return res`,
        },
        {
          title: "Minimum taps / clips to cover [0, n] (reduce to Jump Game II)",
          code: `def minTaps(n, ranges):
    reach = [0] * (n + 1)
    for i, r in enumerate(ranges):
        lo, hi = max(0, i - r), min(n, i + r)
        reach[lo] = max(reach[lo], hi)
    taps = end = far = 0
    for i in range(n):
        far = max(far, reach[i])
        if i == end:
            if far <= i:
                return -1            # gap nobody covers
            taps += 1
            end = far
    return taps`,
        },
      ],
      complexity: "Time $O(n)$ · Space $O(1)$ (or $O(n)$ for a reach array)",
      problems: [
        { n: 55, name: "Jump Game", diff: "Medium", insight: "Track `far`; fail when `i > far`." },
        { n: 45, name: "Jump Game II", diff: "Medium", insight: "BFS levels: jump when `i` reaches the current level's `end`." },
        { n: 763, name: "Partition Labels", diff: "Medium", insight: "Extend `end` to each letter's last occurrence; cut when `i == end`." },
        { n: 1024, name: "Video Stitching", diff: "Medium", insight: "Best reach from each start time, then Jump Game II." },
        { n: 1326, name: "Minimum Number of Taps to Open to Water a Garden", diff: "Hard", insight: "Each tap → interval → reach array → Jump Game II." },
        { n: 330, name: "Patching Array", diff: "Hard", insight: "Maintain `miss`; use `nums[i]` if ≤ `miss`, else patch with `miss` (doubles coverage)." },
      ],
      pitfalls: [
        "Looping to `len(nums)` instead of `len(nums) - 1` in Jump Game II adds an extra jump when `end` lands exactly on the last index.",
        "Not checking `far <= i` in covering problems → infinite loop or wrong count when there's a gap.",
      ],
    },
    {
      title: "Running balance with reset (Gas Station, Kadane)",
      intuition: `Walk left to right keeping a running sum since a candidate start. The moment it goes **negative**, that start — and every start between it and here — is dead: each of them begins with a non-negative prefix removed, so it arrives with *even less*. Jump the candidate past the current index and reset to zero.
Gas Station adds one global fact: if the total gain is ≥ 0, a valid start exists, and the reset logic has eliminated every other candidate, so the survivor is it. Geometrically, the start is right after the **lowest point** of the running sum.
Kadane's maximum subarray is the same idea: a negative running sum can only hurt whatever comes next, so drop it.`,
      visuals: ["gas-station"],
      recognize: [
        "Circular route / array and \"find a start index such that the running total never drops below 0\".",
        "Maximum (or minimum) sum of a contiguous subarray in $O(n)$.",
        "Circular max subarray: answer is `max(maxSub, total - minSub)` (unless all numbers are negative).",
        "Products instead of sums: keep both the max and min ending here, since a negative flips them.",
      ],
      keyIdeas: [
        "Gas Station: one pass with `tank` (resettable) and `total` (never reset).",
        "Kadane: `cur = max(x, cur + x)`; `best = max(best, cur)`.",
        "Max Product Subarray: track `hi` and `lo`; on a negative `x`, swap them before updating.",
        "Best Sightseeing Pair: maximise `(a[i] + i) + (a[j] - j)` — keep the best `a[i] + i` seen so far.",
        "Prefix-sum view: max subarray = max over `j` of `prefix[j] - min(prefix[:j])` — the same as buying low and selling high.",
      ],
      templates: [
        {
          title: "Gas Station",
          code: `def canCompleteCircuit(gas, cost):
    total = tank = start = 0
    for i in range(len(gas)):
        gain = gas[i] - cost[i]
        total += gain
        tank += gain
        if tank < 0:                 # no start in [start, i] works
            start, tank = i + 1, 0
    return start if total >= 0 else -1`,
        },
        {
          title: "Kadane + circular variant",
          code: `def maxSubarraySumCircular(a):
    cur_max = cur_min = 0
    best_max, best_min = -float("inf"), float("inf")
    for x in a:
        cur_max = max(x, cur_max + x); best_max = max(best_max, cur_max)
        cur_min = min(x, cur_min + x); best_min = min(best_min, cur_min)
    total = sum(a)
    return best_max if best_max < 0 else max(best_max, total - best_min)`,
        },
        {
          title: "Maximum Product Subarray",
          code: `def maxProduct(nums):
    hi = lo = best = nums[0]
    for x in nums[1:]:
        if x < 0:
            hi, lo = lo, hi          # a negative turns the smallest into the largest
        hi = max(x, hi * x)
        lo = min(x, lo * x)
        best = max(best, hi)
    return best`,
        },
      ],
      complexity: "Time $O(n)$ · Space $O(1)$",
      problems: [
        { n: 134, name: "Gas Station", diff: "Medium", insight: "Reset start when tank < 0; `total >= 0` decides existence." },
        { n: 53, name: "Maximum Subarray", diff: "Medium", insight: "Kadane: drop a negative running sum." },
        { n: 918, name: "Maximum Sum Circular Subarray", diff: "Medium", insight: "`max(maxSub, total - minSub)`, guarding the all-negative case." },
        { n: 152, name: "Maximum Product Subarray", diff: "Medium", insight: "Track max and min product ending here; swap on negatives." },
        { n: 1014, name: "Best Sightseeing Pair", diff: "Medium", insight: "Split the score into an `i` part and a `j` part; keep the best `i` part so far." },
      ],
      pitfalls: [
        "Gas Station without the `total` check returns a start even when the trip is impossible.",
        "Kadane initialised with `best = 0` returns 0 for an all-negative array (should be the largest element).",
        "Circular max with all-negative input: `total - minSub` is 0 (empty subarray) — return `best_max` instead.",
      ],
    },
    {
      title: "Two passes & sort-then-sweep",
      intuition: `Some constraints point in two directions: in Candy, a child must beat a higher-rated **left** neighbour and a higher-rated **right** neighbour. One left-to-right pass can satisfy every left rule, and one right-to-left pass every right rule. The second pass uses \`max(current, neighbour + 1)\` so it never breaks what the first pass fixed — the same trick as Trapping Rain Water's left-max/right-max arrays.
For intervals, **sort by end time** and sweep: the interval that ends first leaves the most room for the rest (exchange argument). That one idea gives the maximum number of non-overlapping intervals, the minimum number to remove, and the minimum arrows to burst balloons.
Monotonic-stack greedy (Remove K Digits) is a sweep too: a smaller digit should replace a bigger one before it while you still have removals left.`,
      visuals: ["candy"],
      recognize: [
        "Each element must satisfy a rule with respect to **both** neighbours → two passes.",
        "Intervals: \"remove the fewest so none overlap\", \"minimum arrows / points to hit all\" → sort by end.",
        "\"Smallest number after removing k digits\" / \"lexicographically smallest subsequence\" → greedy with a monotonic stack.",
        "Tasks with requirements and costs (minimum initial energy, bloom days) → sort by the right difference, then simulate.",
      ],
      keyIdeas: [
        "Candy: pass 1 `c[i] = c[i-1] + 1` on increases; pass 2 `c[i] = max(c[i], c[i+1] + 1)` on decreases.",
        "Non-overlapping Intervals: keep the earliest end; count overlaps as removals. Answer = `n - max_kept`.",
        "Arrows: sort by end; shoot at the current end; skip every balloon starting ≤ that point.",
        "Remove K Digits: pop the stack while the top is bigger than the incoming digit and `k > 0`; strip leading zeros.",
        "Minimum Initial Energy: sort by `minimum - actual` descending (tasks that need the most slack first).",
        "Earliest Full Bloom: plant seeds with the longest grow time first — plant time is fixed, grow time overlaps.",
      ],
      templates: [
        {
          title: "Candy (two passes)",
          code: `def candy(ratings):
    n = len(ratings)
    c = [1] * n
    for i in range(1, n):
        if ratings[i] > ratings[i - 1]:
            c[i] = c[i - 1] + 1
    for i in range(n - 2, -1, -1):
        if ratings[i] > ratings[i + 1]:
            c[i] = max(c[i], c[i + 1] + 1)
    return sum(c)`,
        },
        {
          title: "Minimum arrows / max non-overlapping (sort by end)",
          code: `def findMinArrowShots(points):
    points.sort(key=lambda p: p[1])
    arrows, shot = 0, float("-inf")
    for start, end in points:
        if start > shot:             # not burst by the last arrow
            arrows += 1
            shot = end               # shoot as far right as still hits this one
    return arrows`,
        },
        {
          title: "Remove K Digits (monotonic stack greedy)",
          code: `def removeKdigits(num, k):
    st = []
    for d in num:
        while k and st and st[-1] > d:
            st.pop(); k -= 1         # a bigger digit earlier is always worse
        st.append(d)
    st = st[:len(st) - k] if k else st
    return "".join(st).lstrip("0") or "0"`,
        },
      ],
      complexity: "Two passes $O(n)$ · Sort-then-sweep $O(n \\log n)$ · Space $O(n)$",
      problems: [
        { n: 135, name: "Candy", diff: "Hard", insight: "Left pass for left rules, right pass with `max` for right rules." },
        { n: 452, name: "Minimum Number of Arrows to Burst Balloons", diff: "Medium", insight: "Sort by end; one arrow per group that starts after the last shot." },
        { n: 435, name: "Non-overlapping Intervals", diff: "Medium", insight: "Keep earliest-ending intervals; removals = overlaps encountered." },
        { n: 402, name: "Remove K Digits", diff: "Medium", insight: "Monotonic increasing stack; pop bigger digits while `k > 0`." },
        { n: 316, name: "Remove Duplicate Letters", diff: "Medium", insight: "Monotonic stack; pop a bigger letter only if it appears again later." },
        { n: 1665, name: "Minimum Initial Energy to Finish Tasks", diff: "Hard", insight: "Sort by `minimum - actual` descending, then simulate (or binary search the start)." },
        { n: 2136, name: "Earliest Possible Day of Full Bloom", diff: "Hard", insight: "Plant longest-growing seeds first; exchange argument on adjacent seeds." },
      ],
      pitfalls: [
        "Candy pass 2 assigning `c[i+1] + 1` without `max` breaks a left rule from pass 1.",
        "Sorting intervals by start for arrows/removals — sort by **end**.",
        "Remove K Digits: forgetting leftover `k` (drop from the end) and leading zeros.",
      ],
    },
  ],
};

export const TOPICS: Topic[] = [BACKTRACKING, GREEDY];
