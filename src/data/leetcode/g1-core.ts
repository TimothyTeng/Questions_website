import type { Topic } from "@/lib/leetcode/types";

export const COMPLEXITY: Topic = {
  id: "complexity",
  name: "Reading constraints & Big-O",
  part: 1,
  color: "var(--t-orth)",
  blurb: "Before choosing a pattern, read n. The input size tells you which complexity the intended solution has.",
  bigPicture: `LeetCode judges allow roughly **$10^7$–$10^8$ simple operations per second** (closer to $10^7$ for Python). Since the constraints are chosen so that only the intended solution passes, you can work backwards from them:
- $n \\le 10$–$12$ → $O(n!)$ or $O(n \\cdot 2^n)$: permutations, brute-force backtracking.
- $n \\le 20$ → $O(2^n \\cdot n)$: subsets, **bitmask DP**, meet-in-the-middle for $n \\le 40$.
- $n \\le 500$ → $O(n^3)$: interval DP, Floyd–Warshall, triple loops.
- $n \\le 5000$ → $O(n^2)$: 2-D DP, all pairs.
- $n \\le 10^5$–$10^6$ → $O(n \\log n)$ or $O(n)$: sorting, heaps, binary search, two pointers, sliding window, hashing, monotonic stacks.
- $n \\le 10^9$ or larger (and no array of that size) → $O(\\log n)$ or $O(\\sqrt n)$: binary search on the answer, maths, fast exponentiation.`,
  sections: [
    {
      title: "From constraints to the intended complexity",
      intuition: `Big-O counts how work grows with input. What matters in an interview is the **dominant term** times a sensible constant: $10^5$ elements with $O(n^2)$ is $10^{10}$ steps — minutes, not milliseconds. The same input with $O(n \\log n)$ is about $1.7 \\times 10^6$ — instant.
Use the slider to feel how quickly the exponential bars explode. Small $n$ is a gift: it tells you exhaustive search is expected.`,
      visuals: ["complexity-budget"],
      recognize: [
        "Always: read the **Constraints** block before thinking about an approach.",
        "Very small $n$ (≤ 20) with a combinatorial question → exhaustive search / bitmask.",
        "Values up to $10^9$ but a small array → think about the values as an answer space (binary search) or coordinate compression.",
        "Multiple queries ($q \\le 10^5$) over a big array → precompute (prefix sums, sparse table, Fenwick tree) so each query is $O(1)$ or $O(\\log n)$.",
      ],
      keyIdeas: [
        "Amortised analysis: an inner `while` loop is still $O(n)$ overall if each element is pushed/popped or passed by a pointer **at most once** (sliding window, monotonic stack).",
        "Hash map operations are $O(1)$ on average; sorting is $O(n \\log n)$; `heapq` push/pop is $O(\\log n)$; `bisect` is $O(\\log n)$ but `list.insert` is $O(n)$.",
        "Python gotchas: `x in list` is $O(n)$; string `+=` in a loop is $O(n^2)$ (use `''.join`); slicing copies ($O(k)$); recursion depth is limited (~1000) — raise it or go iterative.",
        "Space counts too: an $n \\times n$ DP table at $n = 10^5$ is $10^{10}$ cells. Roll it to $O(n)$.",
        "Memoised recursion costs (number of states) × (work per state). Count states first.",
      ],
      templates: [
        {
          title: "Python speed kit",
          code: `import sys
from functools import cache
from collections import Counter, defaultdict, deque
from heapq import heappush, heappop, heapify
from bisect import bisect_left, bisect_right
sys.setrecursionlimit(10**6)   # deep DFS / memoised recursion

parts = []
for x in data:
    parts.append(str(x))
s = "".join(parts)             # O(n), not repeated +=`,
        },
      ],
      complexity: "Rule of thumb: ~$10^7$ Python ops / ~$10^8$ C++ ops per second",
      problems: [
        { n: 1, name: "Two Sum", diff: "Easy", insight: "$O(n^2)$ pairs → $O(n)$ with a hash map of seen values: the canonical constraint-driven upgrade." },
        { n: 217, name: "Contains Duplicate", diff: "Easy", insight: "Set membership is $O(1)$; sorting is $O(n \\log n)$; nested loops are $O(n^2)$." },
        { n: 2, name: "Add Two Numbers", diff: "Medium", insight: "Simulation with carry; linear in the longer list." },
        { n: 50, name: "Pow(x, n)", diff: "Medium", insight: "$n$ up to $2^{31}$ forces $O(\\log n)$ fast exponentiation." },
        { n: 69, name: "Sqrt(x)", diff: "Easy", slug: "sqrtx", insight: "$x \\le 2^{31}$: binary search the answer instead of counting up." },
        { n: 1879, name: "Minimum XOR Sum of Two Arrays", diff: "Hard", insight: "$n \\le 14$ is the giveaway for bitmask DP over which elements are used." },
      ],
      pitfalls: [
        "Ignoring hidden factors: an $O(n)$ loop that calls `list.pop(0)` or `s[i:]` each iteration is really $O(n^2)$.",
        "Assuming worst-case hashing; fine on LeetCode, but mention it if asked.",
      ],
    },
  ],
};

export const HASHING: Topic = {
  id: "hashing-prefix",
  name: "Hash maps & prefix sums",
  part: 1,
  color: "var(--t-ls)",
  blurb: "Trade memory for time: remember what you've seen so each new element is answered in O(1).",
  bigPicture: `A huge share of mediums are "for each element, find a matching earlier element". A hash map answers that in $O(1)$, turning $O(n^2)$ into $O(n)$.
**Prefix sums** turn "sum of any subarray" into a subtraction: $\\text{sum}(i..j) = P[j+1] - P[i]$. Combined with a hash map of prefix values seen so far, you can count or find subarrays with a target sum, an equal number of 0s and 1s, or a sum divisible by $k$ — **even with negative numbers**, where sliding windows fail.
The same idea extends to 2-D (sub-matrix sums), to XOR (prefix XOR), and in reverse to **difference arrays** for range updates.`,
  sections: [
    {
      title: "Hash maps for lookups, counting and grouping",
      intuition: `Ask, for each new element, "what partner would make this work?" — then check a dictionary of everything seen so far. Grouping problems use a **canonical key** (sorted word, character-count tuple, slope as a reduced fraction) so that equivalent items collide on purpose.
For sequences, a set can also tell you where a run starts: only start counting from \`x\` when \`x - 1\` is missing, which keeps the total work linear.`,
      visuals: ["longest-consecutive"],
      recognize: [
        "\"Find two elements / an earlier index such that …\" in an **unsorted** array.",
        "\"Group items that are equivalent\" (anagrams, same pattern, same slope).",
        "Frequency questions: top-k frequent, majority, first unique, can you build X from Y.",
        "You need $O(n)$ and sorting ($O(n \\log n)$) is either too slow or destroys index information.",
      ],
      keyIdeas: [
        "Store **value → index** (Two Sum), **value → count** (Counter), or **key → list** (grouping).",
        "Canonical keys: `tuple(sorted(w))` or a 26-count tuple for anagrams; `(dy//g, dx//g)` with sign normalised for slopes.",
        "Check-then-insert order matters: look up the partner **before** inserting the current element to avoid pairing an element with itself.",
        "`Counter` supports `+`, `-`, `&`, `|` and `most_common(k)`.",
        "Sets give $O(1)$ membership; use them to avoid revisits and to find run starts.",
      ],
      templates: [
        {
          title: "Seen-map lookup",
          code: `def two_sum(nums, target):
    seen = {}                       # value -> index
    for i, x in enumerate(nums):
        if target - x in seen:
            return [seen[target - x], i]
        seen[x] = i                 # insert AFTER the lookup`,
        },
        {
          title: "Group by canonical key",
          code: `def group_anagrams(words):
    groups = defaultdict(list)
    for w in words:
        key = [0] * 26
        for c in w:
            key[ord(c) - 97] += 1
        groups[tuple(key)].append(w)
    return list(groups.values())`,
        },
      ],
      complexity: "Time $O(n)$ average · Space $O(n)$",
      problems: [
        { n: 49, name: "Group Anagrams", diff: "Medium", insight: "Key = sorted word or 26-count tuple." },
        { n: 128, name: "Longest Consecutive Sequence", diff: "Medium", insight: "Only start walking at `x` when `x-1` isn't in the set." },
        { n: 347, name: "Top K Frequent Elements", diff: "Medium", insight: "Counter + bucket by frequency for $O(n)$ (or a size-k heap)." },
        { n: 380, name: "Insert Delete GetRandom O(1)", diff: "Medium", insight: "List for random access + dict value→index; delete by swapping with the last element." },
        { n: 149, name: "Max Points on a Line", diff: "Hard", insight: "For each anchor, count reduced slopes `(dy/g, dx/g)` in a dict." },
        { n: 36, name: "Valid Sudoku", diff: "Medium", insight: "Sets per row, column and box index `(r//3, c//3)`." },
        { n: 454, name: "4Sum II", diff: "Medium", insight: "Count all `a+b` sums in a dict, then look up `-(c+d)`: $O(n^2)$." },
      ],
      pitfalls: [
        "Using a list as a dict key — convert to a tuple.",
        "Inserting before looking up, so `x + x == target` matches the same index.",
      ],
    },
    {
      title: "Prefix sums + hash map (subarray sums)",
      intuition: `Let $P[j]$ be the sum of the first $j$ numbers. A subarray $i..j$ sums to $k$ exactly when $P[j+1] - P[i] = k$, i.e. when an **earlier prefix equals the current prefix minus $k$**. So walk once, keep a count of prefix values seen, and add \`count[pre - k]\` at each step.
This is the same "look for a partner" idea as Two Sum, applied to prefix values. It works with negative numbers because it never assumes the window sum grows as it widens.`,
      visuals: ["prefix-sum-k"],
      recognize: [
        "\"Count / find **subarrays** whose sum equals / is divisible by / has equal counts of …\".",
        "The array contains **negative numbers** (so sliding window's monotonic sum breaks).",
        "Many range-sum queries on a static array.",
        "\"Equal number of 0s and 1s\" → map 0 to −1 and look for prefix sum 0.",
      ],
      keyIdeas: [
        "Seed with `{0: 1}` (counting) or `{0: -1}` (longest length, storing **first** index).",
        "Divisible by $k$: key on `pre % k` (Python's `%` is already non-negative).",
        "Longest subarray: store the **first** index each prefix appears; shortest: store the **last**.",
        "2-D: $P[r][c]$ = sum of the rectangle above-left; any sub-rectangle is 4 lookups (inclusion–exclusion).",
        "Prefix XOR: subarray XOR $= X[j+1] \\oplus X[i]$; same hash-map trick.",
        "Difference array (the inverse): to add $v$ on $[l, r]$, do `d[l] += v; d[r+1] -= v`, then prefix-sum once.",
      ],
      templates: [
        {
          title: "Count subarrays with sum k",
          code: `def subarray_sum(nums, k):
    count = defaultdict(int)
    count[0] = 1
    pre = ans = 0
    for x in nums:
        pre += x
        ans += count[pre - k]
        count[pre] += 1
    return ans`,
        },
        {
          title: "Longest subarray with sum k (first occurrence)",
          code: `def longest_sum_k(nums, k):
    first = {0: -1}
    pre = best = 0
    for i, x in enumerate(nums):
        pre += x
        if pre - k in first:
            best = max(best, i - first[pre - k])
        first.setdefault(pre, i)    # keep the EARLIEST index
    return best`,
        },
        {
          title: "2-D prefix sums",
          code: `P = [[0] * (n + 1) for _ in range(m + 1)]
for r in range(m):
    for c in range(n):
        P[r+1][c+1] = g[r][c] + P[r][c+1] + P[r+1][c] - P[r][c]

def rect(r1, c1, r2, c2):       # inclusive corners
    return P[r2+1][c2+1] - P[r1][c2+1] - P[r2+1][c1] + P[r1][c1]`,
        },
      ],
      complexity: "Time $O(n)$ · Space $O(n)$ (2-D: $O(mn)$ build, $O(1)$ per query)",
      problems: [
        { n: 560, name: "Subarray Sum Equals K", diff: "Medium", insight: "`ans += count[pre - k]`, seed `{0: 1}`." },
        { n: 974, name: "Subarray Sums Divisible by K", diff: "Medium", insight: "Key on `pre % k`; pairs of equal remainders." },
        { n: 525, name: "Contiguous Array", diff: "Medium", insight: "0 → −1, longest subarray with sum 0, store first index." },
        { n: 523, name: "Continuous Subarray Sum", diff: "Medium", insight: "Prefix sum mod k: the same remainder seen at least 2 indices earlier." },
        { n: 238, name: "Product of Array Except Self", diff: "Medium", insight: "Prefix products from the left × suffix products from the right." },
        { n: 304, name: "Range Sum Query 2D - Immutable", diff: "Medium", insight: "2-D prefix sums with inclusion–exclusion." },
        { n: 1074, name: "Number of Submatrices That Sum to Target", diff: "Hard", insight: "Fix a pair of rows, compress columns to a 1-D array, run Subarray Sum Equals K: $O(m^2 n)$." },
        { n: 1371, name: "Find the Longest Substring Containing Vowels in Even Counts", diff: "Medium", insight: "Prefix **parity bitmask** of vowels; earliest index per mask." },
      ],
      pitfalls: [
        "Forgetting the empty-prefix seed misses subarrays that start at index 0.",
        "Inserting the current prefix before the lookup lets $k = 0$ count empty subarrays.",
      ],
    },
  ],
};

export const SLIDING_WINDOW: Topic = {
  id: "sliding-window",
  name: "Sliding window",
  part: 1,
  color: "var(--t-dft)",
  blurb: "A contiguous range that grows on the right and shrinks on the left, so every element enters and leaves once.",
  bigPicture: `Sliding window is two pointers specialised to **contiguous subarrays/substrings**. Keep a window \`[l, r]\` plus a summary of its contents (counts, sum, distinct count). Move \`r\` to include a new element; move \`l\` to restore the window's condition. Because both pointers only move right, the total work is $O(n)$.
It works when the condition is **monotone in the window**: if a window is invalid, every larger window containing it is also invalid (too many distinct chars, sum too big with non-negative numbers). That is exactly what lets you shrink from the left without missing answers.
- **Fixed size** $k$: add \`a[r]\`, remove \`a[r-k]\`.
- **Longest valid**: expand; shrink **while invalid**; record after shrinking.
- **Shortest valid**: expand; **while valid**, record then shrink.
- **Count subarrays**: "exactly $K$" = "at most $K$" − "at most $K-1$"; with at-most windows, each \`r\` contributes \`r - l + 1\` subarrays.`,
  sections: [
    {
      title: "Longest valid window (shrink while invalid)",
      intuition: `Grow the window one character at a time. The moment it breaks the rule (a repeated character, more than $k$ distinct, more than $k$ replacements needed), move \`l\` right until it's valid again. Every window you record is the longest valid one **ending at r**, and the best of those is the answer.
Watch the counts: each character is added once (by \`r\`) and removed at most once (by \`l\`), which is why the nested \`while\` is still linear.`,
      visuals: ["sliding-longest"],
      recognize: [
        "\"Longest / maximum **substring / subarray** such that …\" with a condition that only gets **harder** as the window grows.",
        "At most $k$ distinct / at most $k$ zeros flipped / at most $k$ replacements.",
        "All values non-negative and a sum bound (\"sum ≤ target\").",
      ],
      keyIdeas: [
        "State the invariant explicitly: \"after the inner loop, `s[l..r]` is valid\".",
        "Keep the window summary incrementally (Counter, sum, number of distinct, max frequency) so each step is $O(1)$.",
        "Longest Repeating Character Replacement: valid iff `len - maxfreq <= k`; `maxfreq` never needs to decrease (the answer only grows when it grows).",
        "Count subarrays with at most $K$ of something: `ans += r - l + 1` per `r`.",
        "Exactly $K$ = atMost($K$) − atMost($K-1$).",
      ],
      templates: [
        {
          title: "Longest window with a condition",
          code: `def longest(s, k):
    cnt = Counter()
    l = best = 0
    for r, ch in enumerate(s):
        cnt[ch] += 1                      # expand
        while len(cnt) > k:               # invalid → shrink
            cnt[s[l]] -= 1
            if cnt[s[l]] == 0:
                del cnt[s[l]]
            l += 1
        best = max(best, r - l + 1)       # s[l..r] valid
    return best`,
        },
        {
          title: "Count subarrays with exactly K distinct",
          code: `def at_most(nums, k):
    cnt, l, ans = Counter(), 0, 0
    for r, x in enumerate(nums):
        cnt[x] += 1
        while len(cnt) > k:
            cnt[nums[l]] -= 1
            if cnt[nums[l]] == 0:
                del cnt[nums[l]]
            l += 1
        ans += r - l + 1                  # windows ending at r
    return ans

def exactly(nums, k):
    return at_most(nums, k) - at_most(nums, k - 1)`,
        },
      ],
      complexity: "Time $O(n)$ · Space $O(\\Sigma)$ for the alphabet / distinct values",
      problems: [
        { n: 3, name: "Longest Substring Without Repeating Characters", diff: "Medium", insight: "Shrink while the new char is in the window (or jump with last-index)." },
        { n: 424, name: "Longest Repeating Character Replacement", diff: "Medium", insight: "Valid iff `window - maxfreq <= k`." },
        { n: 1004, name: "Max Consecutive Ones III", diff: "Medium", insight: "Longest window with at most k zeros." },
        { n: 904, name: "Fruit Into Baskets", diff: "Medium", insight: "Longest window with at most 2 distinct values." },
        { n: 992, name: "Subarrays with K Different Integers", diff: "Hard", insight: "atMost(K) − atMost(K−1)." },
        { n: 1358, name: "Number of Substrings Containing All Three Characters", diff: "Medium", insight: "For each `r`, once valid, every start ≤ `l` works: count `l` after shrinking." },
        { n: 2958, name: "Length of Longest Subarray With at Most K Frequency", diff: "Medium", insight: "Shrink while `cnt[x] > k`." },
      ],
      pitfalls: [
        "Using a sliding window when values can be **negative** and the condition is about the sum — use prefix sums instead.",
        "Recording the answer **before** shrinking (records an invalid window).",
      ],
    },
    {
      title: "Shortest valid window (shrink while valid)",
      intuition: `For "minimum length" problems, flip the loop: expand \`r\` until the window becomes valid, then shrink \`l\` **as long as it stays valid**, recording the length each time. When a removal breaks validity, go back to expanding.
Minimum Window Substring is the classic hard: \`need\` holds how many of each required character are still missing, and a single \`missing\` counter tells you in $O(1)$ whether the window covers \`t\`.`,
      visuals: ["min-window"],
      recognize: [
        "\"Minimum length / smallest substring that contains / has sum ≥ …\".",
        "\"Cover all characters of t\" / \"contains a permutation of p\" (that one's a fixed window of size |p|).",
      ],
      keyIdeas: [
        "Track validity with an $O(1)$ counter (`missing`, `formed`) rather than comparing whole maps.",
        "Negative counts in `need` mean surplus — fine to drop when shrinking.",
        "Fixed-size anagram windows (Find All Anagrams, Permutation in String): slide a size-|p| window and compare counts incrementally.",
        "Minimum Size Subarray Sum works only because values are positive.",
      ],
      templates: [
        {
          title: "Shortest window with sum ≥ target (positive values)",
          code: `def min_sub_array_len(target, nums):
    l, s, best = 0, 0, inf
    for r, x in enumerate(nums):
        s += x
        while s >= target:              # valid → record, shrink
            best = min(best, r - l + 1)
            s -= nums[l]
            l += 1
    return 0 if best == inf else best`,
        },
      ],
      complexity: "Time $O(n)$ · Space $O(\\Sigma)$",
      problems: [
        { n: 76, name: "Minimum Window Substring", diff: "Hard", insight: "`need` Counter + `missing` counter; shrink while `missing == 0`." },
        { n: 209, name: "Minimum Size Subarray Sum", diff: "Medium", insight: "Positive values → shrink while sum ≥ target." },
        { n: 438, name: "Find All Anagrams in a String", diff: "Medium", insight: "Fixed window of size |p| with incremental counts." },
        { n: 567, name: "Permutation in String", diff: "Medium", insight: "Fixed window of size |s1| with incremental counts; return on the first match." },
        { n: 239, name: "Sliding Window Maximum", diff: "Hard", insight: "Fixed window + **monotonic deque** (see Stacks & queues)." },
        { n: 862, name: "Shortest Subarray with Sum at Least K", diff: "Hard", insight: "Negatives allowed → prefix sums + monotonic deque of increasing prefixes." },
        { n: 30, name: "Substring with Concatenation of All Words", diff: "Hard", insight: "Run `len(word)` separate windows stepping by word length, counting words." },
      ],
      pitfalls: [
        "Minimum Size Subarray Sum with negatives: the two-pointer version is wrong; use prefix sums + deque (LC 862).",
        "Returning `inf` instead of 0 / '' when no window exists.",
      ],
    },
  ],
};

export const BINARY_SEARCH: Topic = {
  id: "binary-search",
  name: "Binary search",
  part: 1,
  color: "var(--t-eig)",
  blurb: "Halve the candidates each step — on a sorted array, or on any yes/no question that flips exactly once.",
  bigPicture: `Binary search isn't really about sorted arrays. It finds the **boundary of a monotone predicate**: a function \`ok(x)\` that is false, false, …, false, true, true, … over an ordered range. Sorted arrays are one source of such predicates (\`a[i] >= x\`); "can we do it with capacity / speed / time X?" is another — that's **binary search on the answer**, behind many "minimise the maximum" hards.
Use one template and stick to it: the half-open \`[lo, hi)\` search for the **first true**. Everything else (last false, upper bound, insert position, peak) is a different predicate, not a different loop.`,
  sections: [
    {
      title: "Bounds on sorted data",
      intuition: `Maintain a range \`[lo, hi)\` that is guaranteed to contain the answer. Look at the middle: if \`a[mid] < x\`, mid and everything left of it are too small, so the answer is in \`[mid+1, hi)\`; otherwise mid itself might be the answer, so keep \`[lo, mid)\` … plus mid, i.e. \`hi = mid\`. The range halves each time, and when \`lo == hi\` it has collapsed to the answer.`,
      visuals: ["lower-bound"],
      recognize: [
        "Sorted input and you need a position: first/last occurrence, insert position, count of values in a range.",
        "$O(\\log n)$ required, or $O(n \\log n)$ total with a search per element.",
        "Matrix sorted by rows/columns (treat as 1-D, or staircase search from a corner).",
      ],
      keyIdeas: [
        "Lower bound (first ≥ x): `if a[mid] < x: lo = mid + 1 else: hi = mid`. Upper bound (first > x): change `<` to `<=`.",
        "`bisect_left(a, x)` / `bisect_right(a, x)` are exactly these; `count = bisect_right − bisect_left`.",
        "Last index with `a[i] <= x` = `bisect_right(a, x) - 1`.",
        "With `while lo < hi` and `hi = mid`, `mid = (lo + hi) // 2` always shrinks the range — no infinite loop.",
        "Peak finding: predicate `a[mid] > a[mid+1]` is monotone along any slope, so binary search works on unsorted data.",
      ],
      templates: [
        {
          title: "First index where ok(i) is True (the only template you need)",
          code: `def first_true(lo, hi, ok):     # search in [lo, hi)
    while lo < hi:
        mid = (lo + hi) // 2
        if ok(mid):
            hi = mid
        else:
            lo = mid + 1
    return lo                       # == hi if never True

lower = first_true(0, len(a), lambda i: a[i] >= x)
upper = first_true(0, len(a), lambda i: a[i] > x)`,
        },
      ],
      complexity: "Time $O(\\log n)$ · Space $O(1)$",
      problems: [
        { n: 34, name: "Find First and Last Position of Element in Sorted Array", diff: "Medium", insight: "Lower bound and upper bound − 1." },
        { n: 35, name: "Search Insert Position", diff: "Easy", insight: "Exactly lower bound." },
        { n: 74, name: "Search a 2D Matrix", diff: "Medium", insight: "Index `i` ↦ `matrix[i // n][i % n]`." },
        { n: 162, name: "Find Peak Element", diff: "Medium", insight: "Go towards the larger neighbour: predicate `a[mid] > a[mid+1]`." },
        { n: 658, name: "Find K Closest Elements", diff: "Medium", insight: "Binary search the left edge of the window: compare `x - a[mid]` with `a[mid+k] - x`." },
        { n: 981, name: "Time Based Key-Value Store", diff: "Medium", insight: "Per key, timestamps are increasing: `bisect_right(ts, t) - 1`." },
        { n: 300, name: "Longest Increasing Subsequence", diff: "Medium", insight: "Patience sorting: `bisect_left` into the tails array (see DP I)." },
      ],
      pitfalls: [
        "Mixing templates (`lo <= hi` with `hi = mid`) → infinite loops or off-by-one.",
        "Forgetting that the answer can be `len(a)` (nothing qualifies).",
      ],
    },
    {
      title: "Binary search on the answer",
      intuition: `When a problem asks for the **smallest X that works** (or largest), and checking "does X work?" is easy, binary search over X itself. Feasibility must be monotone: if speed $k$ finishes in time, any faster speed does too.
The cost is $O(\\log(\\text{range}) \\times \\text{cost of check})$ — usually $O(n \\log M)$. The hard part is noticing it: the problem rarely mentions searching.`,
      visuals: ["koko-answer"],
      recognize: [
        "\"Minimise the **maximum** …\" or \"maximise the **minimum** …\" (largest sum of a part, smallest max distance).",
        "\"Minimum capacity / speed / days / time such that …\".",
        "A greedy check is easy once X is fixed, but choosing X directly is hard.",
        "Answer range is huge ($10^9$) but the array is small enough for an $O(n)$ check.",
      ],
      keyIdeas: [
        "Pick `lo` = smallest possible answer, `hi` = one that surely works (e.g. `max(nums)`, `sum(nums)`).",
        "Write `ok(x)` as a greedy simulation: pack items into parts of capacity x and count parts; place items at least x apart and count placements.",
        "\"Maximise the minimum\" = find the **last** true: search for the first x where `ok` becomes **false**, minus 1.",
        "k-th smallest in a sorted matrix / multiplication table: binary search the **value** and count how many are ≤ it.",
        "Real-valued answers: loop a fixed 60–100 times instead of `while lo < hi`.",
      ],
      templates: [
        {
          title: "Split Array Largest Sum",
          code: `def splitArray(nums, k):
    def parts_needed(cap):          # greedy: fill each part up to cap
        parts, cur = 1, 0
        for x in nums:
            if cur + x > cap:
                parts, cur = parts + 1, 0
            cur += x
        return parts
    lo, hi = max(nums), sum(nums)
    while lo < hi:
        mid = (lo + hi) // 2
        if parts_needed(mid) <= k:  # cap works → try smaller
            hi = mid
        else:
            lo = mid + 1
    return lo`,
        },
      ],
      complexity: "Time $O(n \\log M)$ where $M$ is the answer range · Space $O(1)$",
      problems: [
        { n: 875, name: "Koko Eating Bananas", diff: "Medium", insight: "Speed k: hours = Σ ceil(p/k) ≤ h." },
        { n: 1011, name: "Capacity To Ship Packages Within D Days", diff: "Medium", insight: "Greedy days for a capacity; `lo = max`, `hi = sum`." },
        { n: 410, name: "Split Array Largest Sum", diff: "Hard", insight: "Binary search the largest part sum; greedy count of parts ≤ k." },
        { n: 1482, name: "Minimum Number of Days to Make m Bouquets", diff: "Medium", insight: "Fix day d, count runs of bloomed flowers." },
        { n: 1552, name: "Magnetic Force Between Two Balls", diff: "Medium", insight: "Maximise the minimum gap: greedy placement with gap ≥ d." },
        { n: 378, name: "Kth Smallest Element in a Sorted Matrix", diff: "Medium", insight: "Binary search the value; count ≤ mid with a staircase walk." },
        { n: 2187, name: "Minimum Time to Complete Trips", diff: "Medium", insight: "Trips by time t = Σ t // time[i]." },
        { n: 719, name: "Find K-th Smallest Pair Distance", diff: "Hard", insight: "Sort; binary search distance d; count pairs ≤ d with two pointers." },
      ],
      pitfalls: [
        "Choosing `lo` too low (e.g. 0 when a part must hold the largest element) breaks the check.",
        "Non-monotone checks: make sure a bigger X can never turn a yes into a no.",
      ],
    },
    {
      title: "Rotated arrays and harder searches",
      intuition: `When the array isn't fully sorted, look for **some** comparison at \`mid\` that still tells you which half to discard. In a rotated sorted array one half around \`mid\` is always sorted, and you can test whether the target lies inside that sorted half's range.
For Median of Two Sorted Arrays, binary search the **partition** of the shorter array: the left halves of both must together hold half the elements, with every left element ≤ every right element.`,
      visuals: ["rotated-search"],
      recognize: [
        "\"Sorted then rotated\", \"mountain array\", \"bitonic\".",
        "Two sorted arrays and an order statistic (median, k-th element) in $O(\\log)$.",
        "An unknown-size / interactive array (exponential search to find `hi` first).",
      ],
      keyIdeas: [
        "Rotated: `a[lo] <= a[mid]` ⇒ left half sorted. Check `a[lo] <= x < a[mid]` to choose a side.",
        "Minimum of rotated: compare `a[mid]` with `a[hi]`; if `a[mid] > a[hi]`, min is right of mid.",
        "Duplicates (`a[lo] == a[mid] == a[hi]`): shrink `lo += 1; hi -= 1`; worst case $O(n)$.",
        "Mountain array: find the peak first, then binary search each side (descending side reversed comparison).",
        "Median of two arrays: partition `i` in A, `j = (m+n+1)//2 - i` in B; valid when `A[i-1] <= B[j]` and `B[j-1] <= A[i]`.",
      ],
      templates: [
        {
          title: "Minimum in a rotated sorted array",
          code: `def find_min(a):
    lo, hi = 0, len(a) - 1
    while lo < hi:
        mid = (lo + hi) // 2
        if a[mid] > a[hi]:
            lo = mid + 1      # drop is right of mid
        else:
            hi = mid          # mid..hi sorted; min at or left of mid
    return a[lo]`,
        },
        {
          title: "Median of two sorted arrays (partition search)",
          code: `def findMedianSortedArrays(A, B):
    if len(A) > len(B):
        A, B = B, A
    m, n = len(A), len(B)
    half = (m + n + 1) // 2
    lo, hi = 0, m
    while lo <= hi:
        i = (lo + hi) // 2            # take i from A
        j = half - i                  # and j from B
        Al = A[i-1] if i > 0 else -inf
        Ar = A[i] if i < m else inf
        Bl = B[j-1] if j > 0 else -inf
        Br = B[j] if j < n else inf
        if Al <= Br and Bl <= Ar:
            if (m + n) % 2:
                return max(Al, Bl)
            return (max(Al, Bl) + min(Ar, Br)) / 2
        if Al > Br:
            hi = i - 1
        else:
            lo = i + 1`,
        },
      ],
      complexity: "Time $O(\\log n)$ (median: $O(\\log \\min(m, n))$) · Space $O(1)$",
      problems: [
        { n: 33, name: "Search in Rotated Sorted Array", diff: "Medium", insight: "One half is sorted; test whether x is inside it." },
        { n: 153, name: "Find Minimum in Rotated Sorted Array", diff: "Medium", insight: "Compare `a[mid]` with `a[hi]`." },
        { n: 81, name: "Search in Rotated Sorted Array II", diff: "Medium", insight: "With duplicates, shrink both ends when undecidable." },
        { n: 154, name: "Find Minimum in Rotated Sorted Array II", diff: "Hard", insight: "If `a[mid] == a[hi]`, `hi -= 1`." },
        { n: 1095, name: "Find in Mountain Array", diff: "Hard", insight: "Peak search, then two monotone searches." },
        { n: 4, name: "Median of Two Sorted Arrays", diff: "Hard", insight: "Binary search the partition of the shorter array." },
        { n: 540, name: "Single Element in a Sorted Array", diff: "Medium", insight: "Pairs start at even indices before the single, odd after: search on `mid ^ 1`." },
      ],
      pitfalls: [
        "Using `<` where `<=` is needed in `a[lo] <= a[mid]` (fails when `lo == mid`).",
        "Median: binary searching the longer array lets `j` go negative.",
      ],
    },
  ],
};
