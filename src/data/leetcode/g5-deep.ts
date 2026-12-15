import type { Topic } from "@/lib/leetcode/types";

// Part 5 — deeper algorithms: bits, string matching, range-query structures, selection / counting sorts, math.

const BITS: Topic = {
  id: "bit-manipulation",
  name: "Bit manipulation",
  part: 5,
  color: "var(--t-mat)",
  blurb: "Treat integers as arrays of bits: O(1) tricks, XOR cancellation, and bitmasks as tiny sets for subset DP.",
  bigPicture: `An integer is a fixed array of bits that the CPU processes all at once. That gives you three families of tricks:
- **Single-bit tricks**: test / set / clear / toggle a bit, drop or isolate the lowest set bit (\`x & (x-1)\`, \`x & -x\`), count bits.
- **XOR algebra**: \`a ^ a = 0\`, \`a ^ 0 = a\`, order doesn't matter — so pairs cancel and prefix XORs behave like prefix sums.
- **Bitmasks as sets**: an $n$-bit integer is a subset of $n$ items. Union is \`|\`, intersection \`&\`, "is j in S" is \`S >> j & 1\`. With $n \\le 20$ you can afford $2^n$ states, which is the doorway to bitmask DP.
Python note: integers are unbounded and \`~x == -x - 1\`, so mask with \`& 0xFFFFFFFF\` when a problem assumes 32-bit behaviour.`,
  sections: [
    {
      title: "Core bit tricks",
      intuition: `Subtracting 1 flips the lowest set bit to 0 and every bit below it to 1, so \`x & (x-1)\` erases exactly the lowest 1. Negation in two's complement is \`~x + 1\`, which agrees with x only at the lowest set bit, so \`x & -x\` keeps exactly that bit.
These two identities give $O(\\text{popcount})$ bit counting, a one-line power-of-two test, and the index arithmetic inside Fenwick trees.`,
      visuals: ["bit-playground"],
      recognize: [
        "\"Without using + or −\", \"in $O(1)$\", or \"count the 1 bits\".",
        "Power of two / four checks, or \"the lowest / highest set bit\".",
        "A range of integers where you need the common prefix of their binary forms (Bitwise AND of Numbers Range).",
        "Counting bits for every number 0..n — a DP over `i >> 1` or `i & (i-1)`.",
      ],
      keyIdeas: [
        "Test bit j: `x >> j & 1`. Set: `x | 1 << j`. Clear: `x & ~(1 << j)`. Toggle: `x ^ 1 << j`.",
        "Power of two: `x > 0 and x & (x - 1) == 0`. Power of four additionally: `x & 0x55555555`.",
        "Kernighan popcount: `while x: x &= x - 1; c += 1` — loops once per set bit. Python: `x.bit_count()` (3.10+) or `bin(x).count('1')`.",
        "Counting Bits DP: `bits[i] = bits[i >> 1] + (i & 1)` or `bits[i] = bits[i & (i-1)] + 1`.",
        "AND over a range [l, r] = the common binary prefix of l and r: shift both right until equal, then shift back.",
        "Adding without `+`: sum without carry is `a ^ b`, carry is `(a & b) << 1`; repeat until carry is 0 (mask to 32 bits in Python).",
      ],
      templates: [
        {
          title: "Common one-liners",
          code: `def low_bit(x):        return x & -x          # value of lowest set bit
def drop_low(x):       return x & (x - 1)     # remove lowest set bit
def is_pow2(x):        return x > 0 and x & (x - 1) == 0
def bit(x, j):         return x >> j & 1
def popcount(x):
    c = 0
    while x:
        x &= x - 1
        c += 1
    return c`,
        },
        {
          title: "Bitwise AND of a range = common prefix",
          code: `def rangeBitwiseAnd(l, r):
    shift = 0
    while l != r:          # differing low bits all become 0 somewhere in [l, r]
        l >>= 1
        r >>= 1
        shift += 1
    return l << shift`,
        },
      ],
      complexity: "Time $O(1)$ per trick, $O(\\text{bits})$ for loops · Space $O(1)$",
      problems: [
        { n: 191, name: "Number of 1 Bits", diff: "Easy", insight: "Kernighan: `x &= x - 1` until zero." },
        { n: 231, name: "Power of Two", diff: "Easy", insight: "Exactly one bit set: `x > 0 and x & (x-1) == 0`." },
        { n: 338, name: "Counting Bits", diff: "Easy", insight: "DP: `bits[i] = bits[i >> 1] + (i & 1)`, $O(n)$." },
        { n: 190, name: "Reverse Bits", diff: "Easy", insight: "Pop the low bit of n, push it onto the result 32 times." },
        { n: 201, name: "Bitwise AND of Numbers Range", diff: "Medium", insight: "Answer is the common binary prefix of `left` and `right`." },
        { n: 371, name: "Sum of Two Integers", diff: "Medium", insight: "`a ^ b` + carry `(a & b) << 1`, loop; mask to 32 bits in Python." },
      ],
      pitfalls: [
        "Operator precedence: in Python `x & 1 == 0` parses as `x & (1 == 0)`. Parenthesise: `(x & 1) == 0`.",
        "Python ints never overflow; negative numbers have infinitely many leading 1s. Mask with `0xFFFFFFFF` and convert back for signed 32-bit answers.",
        "`x & (x-1) == 0` is also true for x = 0 — guard with `x > 0`.",
      ],
    },
    {
      title: "XOR tricks",
      intuition: `XOR is addition without carry, bit by bit. Every bit column just records the **parity** of how many 1s it has seen. So anything that appears an even number of times vanishes, and XOR is its own inverse: if \`p = a ^ b\` then \`a = p ^ b\`.
That makes prefix XOR work exactly like prefix sums: \`xor(l..r) = px[r+1] ^ px[l]\`.`,
      visuals: ["xor-single"],
      recognize: [
        "\"Every element appears twice (or k times) except one\" with $O(1)$ extra space.",
        "Find the missing / duplicated number in 0..n.",
        "Subarray XOR queries, or count subarrays with XOR equal to k (prefix XOR + hash map).",
        "Maximise `a ^ b` over pairs — greedy from the top bit, with a binary trie or a prefix set.",
        "Parity of character counts in a substring (vowels in even counts, \"wonderful\" substrings) — a parity bitmask.",
      ],
      keyIdeas: [
        "Single Number: XOR everything. Missing Number: XOR all indices 0..n and all values.",
        "Two singles (Single Number III): `d = a ^ b` is non-zero; `d & -d` is a bit where they differ — split the array by that bit and XOR each half.",
        "Appears three times except one: count each bit's 1s mod 3 (or the `ones` / `twos` state machine).",
        "Prefix XOR + hash map of seen prefixes counts subarrays with XOR k, exactly like Subarray Sum Equals K.",
        "Max XOR pair: build the answer bit by bit from the top, checking with a set of prefixes whether `candidate ^ prefix` exists.",
        "Parity masks: map each character to a bit, maintain `mask ^= 1 << c`; equal masks at two positions mean every count between them is even.",
      ],
      templates: [
        {
          title: "Single Number III: split by a differing bit",
          code: `def singleNumber(nums):
    d = 0
    for x in nums:
        d ^= x                 # d = a ^ b
    low = d & -d               # a bit where a and b differ
    a = 0
    for x in nums:
        if x & low:
            a ^= x
    return [a, d ^ a]`,
        },
        {
          title: "Count subarrays whose XOR equals k",
          code: `from collections import Counter
def count_xor(nums, k):
    seen = Counter({0: 1})
    px = res = 0
    for x in nums:
        px ^= x
        res += seen[px ^ k]    # earlier prefix p with p ^ px == k
        seen[px] += 1
    return res`,
        },
      ],
      complexity: "Time $O(n)$ · Space $O(1)$ (or $O(n)$ with a prefix map)",
      problems: [
        { n: 136, name: "Single Number", diff: "Easy", insight: "XOR all: pairs cancel." },
        { n: 268, name: "Missing Number", diff: "Easy", insight: "XOR of indices 0..n and values leaves the missing one." },
        { n: 137, name: "Single Number II", diff: "Medium", insight: "Per-bit count mod 3, or the `ones`/`twos` bit state machine." },
        { n: 260, name: "Single Number III", diff: "Medium", insight: "Split by `(a ^ b) & -(a ^ b)` and XOR each group." },
        { n: 1310, name: "XOR Queries of a Subarray", diff: "Medium", insight: "Prefix XOR: `px[r+1] ^ px[l]`." },
        { n: 1442, name: "Count Triplets That Can Form Two Arrays of Equal XOR", diff: "Medium", insight: "a == b ⇔ xor(i..k) == 0; every j in (i, k] works: add `k - i`." },
        { n: 421, name: "Maximum XOR of Two Numbers in an Array", diff: "Medium", insight: "Greedy from the top bit with a prefix set or binary trie." },
        { n: 1371, name: "Find the Longest Substring Containing Vowels in Even Counts", diff: "Medium", insight: "5-bit parity mask; store the first index of each mask." },
      ],
      pitfalls: [
        "Forgetting `seen[0] = 1` (the empty prefix) in prefix-XOR counting.",
        "Using XOR to swap `a[i], a[j]` when `i == j` zeroes the element — just use tuple swap in Python.",
      ],
    },
    {
      title: "Bitmasks as sets & subset enumeration",
      intuition: `With $n \\le 20$ items, a subset fits in one integer and all subsets are just the numbers $0..2^n - 1$. That turns "try every subset" into a for-loop, and makes a subset hashable, so it can be a **DP state** (which items are used so far).
To loop over only the subsets of a mask \`m\`, count down with \`s = (s - 1) & m\`: subtracting 1 borrows like normal binary, and \`& m\` throws away the bits that aren't allowed.`,
      visuals: ["submask-enum"],
      recognize: [
        "$n \\le 15$–$20$ and you need to choose / order / partition a subset (assign tasks, visit all nodes, split into k groups).",
        "\"Visit every node\" shortest path (BFS over `(node, visited_mask)`).",
        "Words or puzzles described by **which letters** they contain (26-bit masks).",
        "Generate all subsets or a Gray code sequence.",
      ],
      keyIdeas: [
        "All subsets: `for mask in range(1 << n)`, membership `mask >> j & 1`.",
        "Submasks of m in decreasing order: `s = m; while s: ...; s = (s - 1) & m` (then handle 0). Over all m this totals $3^n$.",
        "Bitmask DP: `dp[mask]` = best value having used exactly the items in mask; transition by adding one unused item (`mask | 1 << j`).",
        "TSP-style: `dp[mask][last]`, $O(2^n n^2)$ — fine for $n \\le 16$.",
        "Letter sets: `mask |= 1 << (ord(c) - 97)`; two words share no letters iff `m1 & m2 == 0`.",
        "Gray code: the i-th code is `i ^ (i >> 1)`; consecutive codes differ in one bit.",
      ],
      templates: [
        {
          title: "Bitmask DP: can we split into k equal-sum groups?",
          code: `def canPartitionKSubsets(nums, k):
    total = sum(nums)
    if total % k:
        return False
    side, n = total // k, len(nums)
    dp = [-1] * (1 << n)       # dp[mask] = fill of current group, -1 = unreachable
    dp[0] = 0
    for mask in range(1 << n):
        if dp[mask] < 0:
            continue
        for j in range(n):
            if not mask >> j & 1 and dp[mask] + nums[j] <= side:
                dp[mask | 1 << j] = (dp[mask] + nums[j]) % side
    return dp[-1] == 0`,
        },
        {
          title: "Iterate submasks",
          code: `def submasks(m):
    s = m
    while s:
        yield s
        s = (s - 1) & m
    yield 0`,
        },
      ],
      complexity: "Time $O(2^n \\cdot n)$ for subset DP, $O(3^n)$ when iterating submasks of every mask · Space $O(2^n)$",
      problems: [
        { n: 78, name: "Subsets", diff: "Medium", insight: "Every integer `0..2^n-1` is one subset." },
        { n: 89, name: "Gray Code", diff: "Medium", insight: "`i ^ (i >> 1)` for i in `range(1 << n)`." },
        { n: 318, name: "Maximum Product of Word Lengths", diff: "Medium", insight: "26-bit letter mask per word; disjoint iff AND is 0." },
        { n: 698, name: "Partition to K Equal Sum Subsets", diff: "Medium", insight: "`dp[mask]` = fill of the current bucket; buckets fill in order." },
        { n: 1986, name: "Minimum Number of Work Sessions to Finish the Tasks", diff: "Medium", insight: "`dp[mask] = (sessions, last session time)`; or precompute valid submasks." },
        { n: 847, name: "Shortest Path Visiting All Nodes", diff: "Hard", insight: "BFS over `(node, mask)` from every start at once." },
        { n: 1178, name: "Number of Valid Words for Each Puzzle", diff: "Hard", insight: "Count word masks; for each puzzle enumerate submasks of its 7 letters that contain the first letter." },
        { n: 1494, name: "Parallel Courses II", diff: "Hard", insight: "`dp[taken]`; from the available set enumerate submasks of size ≤ k." },
      ],
      pitfalls: [
        "$2^n$ states with $n = 30$ is a billion — bitmask DP needs $n \\lesssim 20$.",
        "The submask loop `while s` skips the empty set; add it separately if it matters.",
        "`1 << j & mask` parses as `1 << (j & mask)` in Python. Write `mask >> j & 1` or parenthesise.",
      ],
    },
  ],
};

const STRINGS: Topic = {
  id: "string-algorithms",
  name: "String algorithms",
  part: 5,
  color: "var(--t-vec)",
  blurb: "Linear-time matching with KMP and the Z-function, rolling hashes for substring comparison, and palindromes by centre expansion.",
  bigPicture: `Naive substring search re-reads text after every mismatch, costing $O(nm)$. The deeper string algorithms all avoid repeated work by **reusing what earlier comparisons proved**:
- **KMP prefix function** (\`lps\`): after a mismatch, slide the pattern by its longest border so the text pointer never moves back. $O(n + m)$.
- **Z-function**: \`z[i]\` = longest common prefix of \`s\` and \`s[i:]\`, computed by reusing a matched window. Same power as KMP, often simpler to apply.
- **Rolling hash**: compare any two substrings in $O(1)$ after $O(n)$ preprocessing; pairs naturally with binary search on the answer length.
- **Palindromes**: expand around $2n - 1$ centres in $O(n^2)$, or Manacher in $O(n)$ by mirroring radii inside the rightmost palindrome.`,
  sections: [
    {
      title: "KMP prefix function & Z-function",
      intuition: `When the pattern has matched \`j\` characters and then fails, those \`j\` characters are known to equal \`pat[:j]\`. The next alignment worth trying is the one where a **prefix of the pattern lines up with a suffix of what we just matched** — the longest such "border" is \`lps[j-1]\`. Jumping there skips every alignment that couldn't work, and the text pointer never goes backwards.
\`lps\` itself is built by running the same idea on the pattern against itself.
The trick for many problems is to search a cleverly glued string: \`pat + '#' + text\`, or \`s + '#' + reverse(s)\`.`,
      visuals: ["kmp"],
      recognize: [
        "Find a pattern in a text in linear time, or count / list all occurrences.",
        "\"Longest prefix which is also a suffix\" (happy prefix), or periodicity: is `s` a repetition of a smaller block?",
        "Shortest palindrome by adding characters in front — the longest palindromic **prefix** via `s + '#' + reverse(s)`.",
        "Matching against rotations: search in `s + s`.",
      ],
      keyIdeas: [
        "`lps[i]` = length of the longest proper prefix of `pat[:i+1]` that is also a suffix of it.",
        "On mismatch, `j = lps[j-1]`; on match `j += 1`. Each step either advances `i` or shrinks `j`, so the total work is $O(n + m)$.",
        "Repeated Substring Pattern: with `L = lps[-1]`, s is periodic iff `L > 0 and n % (n - L) == 0`.",
        "Z-function: maintain the rightmost window `[l, r)` that matches a prefix; start `z[i]` from `min(r - i, z[i - l])` and extend.",
        "Pattern search with Z: compute `z` of `pat + '$' + text`; every position with `z[i] == len(pat)` is a match.",
        "Sum of Scores of Built Strings is literally $n + \\sum z[i]$.",
      ],
      templates: [
        {
          title: "Prefix function (lps)",
          code: `def prefix_function(s):
    lps = [0] * len(s)
    k = 0
    for i in range(1, len(s)):
        while k and s[i] != s[k]:
            k = lps[k - 1]
        if s[i] == s[k]:
            k += 1
        lps[i] = k
    return lps

def shortestPalindrome(s):
    t = s + '#' + s[::-1]
    keep = prefix_function(t)[-1]     # longest palindromic prefix of s
    return s[keep:][::-1] + s`,
        },
        {
          title: "Z-function",
          code: `def z_function(s):
    n = len(s)
    z = [0] * n
    l = r = 0                          # s[l:r] matches s[0:r-l]
    for i in range(1, n):
        if i < r:
            z[i] = min(r - i, z[i - l])
        while i + z[i] < n and s[z[i]] == s[i + z[i]]:
            z[i] += 1
        if i + z[i] > r:
            l, r = i, i + z[i]
    return z`,
        },
      ],
      complexity: "Time $O(n + m)$ · Space $O(m)$ for `lps` ($O(n + m)$ for Z on the glued string)",
      problems: [
        { n: 28, name: "Find the Index of the First Occurrence in a String", diff: "Easy", insight: "Direct KMP (or Z on `needle + '#' + haystack`)." },
        { n: 459, name: "Repeated Substring Pattern", diff: "Easy", insight: "Periodic iff `lps[-1] > 0 and n % (n - lps[-1]) == 0` (or `s in (s+s)[1:-1]`)." },
        { n: 796, name: "Rotate String", diff: "Easy", insight: "`goal` must occur in `s + s` (equal lengths)." },
        { n: 686, name: "Repeated String Match", diff: "Medium", insight: "Repeat `a` until it's ≥ len(b), try once more; KMP the check." },
        { n: 1392, name: "Longest Happy Prefix", diff: "Hard", insight: "It's exactly `s[:lps[-1]]`." },
        { n: 214, name: "Shortest Palindrome", diff: "Hard", insight: "`lps` of `s + '#' + reverse(s)` gives the longest palindromic prefix." },
        { n: 2223, name: "Sum of Scores of Built Strings", diff: "Hard", insight: "Answer is $n + \\sum z[i]$." },
      ],
      pitfalls: [
        "Forgetting the separator (`#`) in a glued string lets matches run across the boundary.",
        "Resetting `j = 0` on mismatch instead of `j = lps[j-1]` misses overlapping occurrences (try text `aaab`, pattern `aab`).",
        "After a full match, continue with `j = lps[j-1]` to find overlapping occurrences.",
      ],
    },
    {
      title: "Rolling hash (Rabin–Karp)",
      intuition: `Read a string as a number in base $B$ modulo a large prime $M$. Sliding the window one step is arithmetic: subtract the leaving character times $B^{m-1}$, multiply by $B$, add the new character. So every window's hash costs $O(1)$, and two substrings are "probably equal" when their hashes are equal.
With prefix hashes \`h\`, any substring's hash is \`(h[r] - h[l] * B^(r-l)) mod M\`, so you can compare arbitrary substrings in $O(1)$ — which makes **binary search on the length** of a repeated substring practical.`,
      visuals: ["rolling-hash"],
      recognize: [
        "Longest substring that appears twice / in two strings, where the predicate \"a length-$L$ answer exists\" is monotone in $L$.",
        "Fixed-length substrings to dedupe or count (DNA sequences, distinct echo substrings).",
        "Compare many pairs of substrings quickly (palindrome checks, equality tests in DP).",
      ],
      keyIdeas: [
        "Binary search on $L$ + a set of window hashes: $O(n \\log n)$ for Longest Duplicate Substring.",
        "Use a large modulus (e.g. $2^{61} - 1$ or two independent mods) — small mods collide often; verify candidates if exactness matters.",
        "Fixed small alphabets can hash exactly: 10 DNA letters at 2 bits each fit in 20 bits — no collisions at all.",
        "Prefix hash: `h[i+1] = h[i] * B + val(s[i])`; substring `s[l:r]` = `h[r] - h[l] * pw[r-l]` (mod M).",
        "Arrays work too: Maximum Length of Repeated Subarray = binary search + hashing, as an alternative to $O(nm)$ DP.",
      ],
      templates: [
        {
          title: "Longest duplicate substring (binary search + rolling hash)",
          code: `def longestDupSubstring(s):
    B, M = 131, (1 << 61) - 1
    n = len(s)
    h, pw = [0] * (n + 1), [1] * (n + 1)
    for i, c in enumerate(s):
        h[i + 1] = (h[i] * B + ord(c)) % M
        pw[i + 1] = pw[i] * B % M

    def dup(L):                         # start of a repeated length-L substring, or -1
        seen = set()
        for i in range(n - L + 1):
            x = (h[i + L] - h[i] * pw[L]) % M
            if x in seen:
                return i
            seen.add(x)
        return -1

    lo, hi, best = 1, n - 1, ""
    while lo <= hi:
        mid = (lo + hi) // 2
        i = dup(mid)
        if i >= 0:
            best, lo = s[i:i + mid], mid + 1
        else:
            hi = mid - 1
    return best`,
        },
      ],
      complexity: "Time $O(n)$ per scan, $O(n \\log n)$ with binary search on length · Space $O(n)$",
      problems: [
        { n: 187, name: "Repeated DNA Sequences", diff: "Medium", insight: "2 bits per letter → exact 20-bit rolling hash of each 10-letter window." },
        { n: 718, name: "Maximum Length of Repeated Subarray", diff: "Medium", insight: "Binary search on length, intersect sets of window hashes (or 2-D DP)." },
        { n: 2156, name: "Find Substring With Given Hash Value", diff: "Hard", insight: "The hash weights the **left** character least: roll from the right end." },
        { n: 1316, name: "Distinct Echo Substrings", diff: "Hard", insight: "For each start and half-length compare two substring hashes in $O(1)$; store distinct ones." },
        { n: 1044, name: "Longest Duplicate Substring", diff: "Hard", insight: "Binary search on length + set of rolling hashes, $O(n \\log n)$." },
      ],
      pitfalls: [
        "Negative intermediate values: in Python `%` already returns non-negative, but in other languages add M before taking mod.",
        "A tiny modulus (like 101 in the visual) collides constantly; real solutions use $\\sim 2^{61}$ or double hashing.",
        "Forgetting that `pw` must use the same base and modulus as the prefix hashes.",
      ],
    },
    {
      title: "Palindromes: expand around centres (and Manacher)",
      intuition: `Every palindrome has a centre — a character (odd length) or a gap between two characters (even length). From each of the $2n - 1$ centres, expand outward while the two ends match. That enumerates **every** palindromic substring, so the same loop finds the longest one or counts them all.
Manacher's algorithm speeds this up to $O(n)$: inside the rightmost palindrome found so far, the radius at position i is at least the radius at its mirror position, so expansion starts from there instead of from 0.`,
      visuals: ["expand-center"],
      recognize: [
        "Longest palindromic **substring** (contiguous) or count of palindromic substrings.",
        "Precompute \"is `s[i..j]` a palindrome\" for a partitioning DP or backtracking.",
        "Strict $O(n)$ requirement or $n \\sim 10^5$ with palindromic substrings → Manacher.",
      ],
      keyIdeas: [
        "Iterate `c in range(2n - 1)` with `lo, hi = c // 2, (c + 1) // 2` to cover odd and even centres in one loop.",
        "Counting: every successful expansion step is one more palindrome.",
        "Palindrome table for DP: `pal[i][j] = s[i] == s[j] and (j - i < 2 or pal[i+1][j-1])`, fill by increasing length.",
        "Palindromic **subsequence** is a different problem: that's LPS = LCS(s, reverse(s)) DP.",
        "Manacher on `#a#b#a#`: keep the centre `c` and right edge `r` of the rightmost palindrome; `p[i] = min(r - i, p[2c - i])`, then expand.",
      ],
      templates: [
        {
          title: "Count palindromic substrings",
          code: `def countSubstrings(s):
    n, count = len(s), 0
    for c in range(2 * n - 1):
        lo, hi = c // 2, (c + 1) // 2
        while lo >= 0 and hi < n and s[lo] == s[hi]:
            count += 1
            lo -= 1
            hi += 1
    return count`,
        },
        {
          title: "Manacher (radii on the #-separated string)",
          code: `def manacher(s):
    t = '#' + '#'.join(s) + '#'
    p = [0] * len(t)               # p[i] = palindrome radius at i in t
    c = r = 0
    for i in range(len(t)):
        if i < r:
            p[i] = min(r - i, p[2 * c - i])
        while i - p[i] - 1 >= 0 and i + p[i] + 1 < len(t) and t[i - p[i] - 1] == t[i + p[i] + 1]:
            p[i] += 1
        if i + p[i] > r:
            c, r = i, i + p[i]
    return p                       # longest palindrome length = max(p)`,
        },
      ],
      complexity: "Expand: time $O(n^2)$, space $O(1)$ · Manacher: time $O(n)$, space $O(n)$",
      problems: [
        { n: 5, name: "Longest Palindromic Substring", diff: "Medium", insight: "Expand around 2n − 1 centres; keep the widest." },
        { n: 647, name: "Palindromic Substrings", diff: "Medium", insight: "Expand around every centre; count each successful expansion." },
        { n: 131, name: "Palindrome Partitioning", diff: "Medium", insight: "Precompute the palindrome table, then backtrack over cut points." },
        { n: 132, name: "Palindrome Partitioning II", diff: "Hard", insight: "Expand from each centre; each palindrome `s[lo..hi]` relaxes `cuts[hi+1] = min(cuts[hi+1], cuts[lo] + 1)`." },
        { n: 214, name: "Shortest Palindrome", diff: "Hard", insight: "Longest palindromic prefix: KMP on `s + '#' + rev(s)` or Manacher." },
        { n: 1960, name: "Maximum Product of the Length of Two Palindromic Substrings", diff: "Hard", insight: "Manacher for odd radii, then best-ending-before / best-starting-after arrays." },
      ],
      pitfalls: [
        "Only expanding around characters misses every even-length palindrome (`abba`).",
        "Off-by-one after the loop: the palindrome is `s[lo+1:hi]`, because the loop exits one step past it.",
        "Confusing substring (contiguous) with subsequence problems.",
      ],
    },
  ],
};

const RANGE: Topic = {
  id: "range-queries",
  name: "Fenwick & segment trees",
  part: 5,
  color: "var(--t-orth)",
  blurb: "When prefix sums break because the array changes: O(log n) point updates and range queries, plus O(1) static range-min.",
  bigPicture: `Prefix sums answer range-sum queries in $O(1)$ but cost $O(n)$ to update. Range structures split the array into blocks of power-of-two sizes so that **both** queries and updates touch only $O(\\log n)$ blocks:
- **Fenwick tree (BIT)**: tiny code, prefix sums with point updates. Great for counting ("how many earlier values are smaller?") after **coordinate compression**.
- **Segment tree**: any associative operation (sum, min, max, gcd), range queries, and with **lazy propagation** range updates. More code, much more flexible.
- **Sparse table**: static array, idempotent operation (min / max / gcd), $O(1)$ queries after $O(n \\log n)$ build.
A very common hard-problem shape: *process elements in some order, and for each one query a range of what you've inserted so far* — BIT over value ranks.`,
  sections: [
    {
      title: "Fenwick tree (binary indexed tree)",
      intuition: `Node \`t[i]\` stores the sum of a block of length \`lowbit(i) = i & -i\` ending at i. A prefix \`[1..i]\` splits into one block per set bit of i, found by repeatedly dropping the lowest bit (\`i -= i & -i\`). An update at i must fix every block that contains i, found by repeatedly **adding** the lowest bit (\`i += i & -i\`).
Both walks take at most $\\log_2 n$ steps.`,
      visuals: ["fenwick"],
      recognize: [
        "Range sums with interleaved point updates (Range Sum Query - Mutable).",
        "\"For each element, count elements to its left/right that are smaller / larger\" — inversions, smaller-after-self, good triplets.",
        "Values are huge but there are only $n$ of them → coordinate-compress to ranks 1..n and use a BIT over ranks.",
        "Counting pairs with a condition on sums of prefix values (Count of Range Sum).",
      ],
      keyIdeas: [
        "1-indexed! `t[0]` is unused, and `i & -i` breaks for i = 0 (infinite loop).",
        "Range sum `[l, r]` = `query(r) - query(l - 1)`.",
        "Counting pattern: iterate, `ans += query(rank - 1)` (how many smaller seen), then `update(rank, 1)`.",
        "Coordinate compression: `rank = {v: i + 1 for i, v in enumerate(sorted(set(vals)))}`; with `bisect` for thresholds like `2 * x`.",
        "Range update + point query: BIT over the **difference** array.",
        "$O(n)$ build: for each i, add `t[i]` into its parent `i + lowbit(i)`.",
      ],
      templates: [
        {
          title: "Fenwick tree",
          code: `class BIT:
    def __init__(self, n):
        self.t = [0] * (n + 1)
    def update(self, i, delta):    # 1-indexed
        while i < len(self.t):
            self.t[i] += delta
            i += i & -i
    def query(self, i):            # sum of [1..i]
        s = 0
        while i > 0:
            s += self.t[i]
            i -= i & -i
        return s`,
        },
        {
          title: "Count of smaller numbers after self",
          code: `def countSmaller(nums):
    rank = {v: i + 1 for i, v in enumerate(sorted(set(nums)))}
    bit, res = BIT(len(rank)), []
    for x in reversed(nums):
        res.append(bit.query(rank[x] - 1))   # smaller values already seen (to the right)
        bit.update(rank[x], 1)
    return res[::-1]`,
        },
      ],
      complexity: "Time $O(\\log n)$ per update / query, $O(n \\log n)$ overall · Space $O(n)$",
      problems: [
        { n: 307, name: "Range Sum Query - Mutable", diff: "Medium", insight: "BIT; store the old value so `update` adds the delta." },
        { n: 315, name: "Count of Smaller Numbers After Self", diff: "Hard", insight: "Right-to-left, BIT over compressed ranks (or merge sort)." },
        { n: 493, name: "Reverse Pairs", diff: "Hard", insight: "BIT over ranks of all `x` and `2x`; or merge-sort counting." },
        { n: 327, name: "Count of Range Sum", diff: "Hard", insight: "Prefix sums P; count earlier P in `[P - upper, P - lower]` with a BIT over compressed values." },
        { n: 1649, name: "Create Sorted Array through Instructions", diff: "Hard", insight: "Cost = min(count smaller, count larger) seen so far: one BIT." },
        { n: 2179, name: "Count Good Triplets in an Array", diff: "Hard", insight: "Map to positions in nums2; for each middle, (smaller before) × (larger after) via BIT." },
      ],
      pitfalls: [
        "Calling `update(0, …)` loops forever since `0 & -0 == 0`.",
        "Duplicates: `query(rank - 1)` counts strictly smaller; `query(rank)` includes equal values.",
        "Point **assignment** must be converted to a delta: keep the current array alongside the tree.",
      ],
    },
    {
      title: "Segment tree",
      intuition: `A segment tree is a binary tree over the array: each node stores the aggregate of its range, and its children split that range in half. A query \`[ql, qr]\` walks down from the root: nodes fully inside are used whole, nodes fully outside are ignored, and only **partial** overlaps recurse — at most two per level, so $O(\\log n)$ nodes.
Updates change a leaf and recompute its ancestors. For range updates, **lazy propagation** parks a pending "add v" / "set v" on a fully-covered node and pushes it to the children only when a later operation needs to go below.`,
      visuals: ["segment-tree"],
      recognize: [
        "Range queries for min / max / gcd / sum with updates (BIT can't do min with arbitrary updates).",
        "Range **updates** (add / assign over an interval) combined with range queries → lazy propagation.",
        "Coordinates up to $10^9$ with intervals being added (falling squares, calendars) → compress, or use a dynamic (sparse) segment tree.",
        "DP where `dp[i] = max(dp[j]) + …` over a **value range** of j (LIS II).",
      ],
      keyIdeas: [
        "Array size `4n` is always enough for the recursive layout; children of node i are `2i+1`, `2i+2` (0-indexed).",
        "Iterative bottom-up segment tree (size `2n`, leaves at `n..2n-1`) is short and fast for point update / range query.",
        "Lazy: each node holds `val` and `lazy`; `push(node)` applies `lazy` to both children before recursing.",
        "Merge function can be anything associative: `(max, count)`, `(sum, prefix-max)`, sorted lists (merge-sort tree).",
        "Sweep-line + segment tree over compressed x-coordinates solves area-of-union and skyline-style problems.",
      ],
      templates: [
        {
          title: "Iterative segment tree (point update, range max)",
          code: `class SegTree:
    def __init__(self, n):
        self.n = n
        self.t = [float('-inf')] * (2 * n)
    def update(self, i, v):            # a[i] = v
        i += self.n
        self.t[i] = v
        while i > 1:
            i //= 2
            self.t[i] = max(self.t[2 * i], self.t[2 * i + 1])
    def query(self, l, r):             # max of a[l..r]
        res = float('-inf')
        l += self.n; r += self.n + 1
        while l < r:
            if l & 1:
                res = max(res, self.t[l]); l += 1
            if r & 1:
                r -= 1; res = max(res, self.t[r])
            l //= 2; r //= 2
        return res`,
        },
        {
          title: "Lazy propagation: range add, range sum",
          code: `class LazySeg:
    def __init__(self, n):
        self.n, self.s, self.lz = n, [0] * 4 * n, [0] * 4 * n
    def _apply(self, node, l, r, v):
        self.s[node] += v * (r - l + 1)
        self.lz[node] += v
    def _push(self, node, l, r):
        if self.lz[node]:
            m = (l + r) // 2
            self._apply(2 * node + 1, l, m, self.lz[node])
            self._apply(2 * node + 2, m + 1, r, self.lz[node])
            self.lz[node] = 0
    def add(self, ql, qr, v, node=0, l=0, r=None):
        if r is None: r = self.n - 1
        if qr < l or r < ql: return
        if ql <= l and r <= qr:
            self._apply(node, l, r, v); return
        self._push(node, l, r)
        m = (l + r) // 2
        self.add(ql, qr, v, 2 * node + 1, l, m)
        self.add(ql, qr, v, 2 * node + 2, m + 1, r)
        self.s[node] = self.s[2 * node + 1] + self.s[2 * node + 2]
    def sum(self, ql, qr, node=0, l=0, r=None):
        if r is None: r = self.n - 1
        if qr < l or r < ql: return 0
        if ql <= l and r <= qr: return self.s[node]
        self._push(node, l, r)
        m = (l + r) // 2
        return self.sum(ql, qr, 2 * node + 1, l, m) + self.sum(ql, qr, 2 * node + 2, m + 1, r)`,
        },
      ],
      complexity: "Time $O(n)$ build, $O(\\log n)$ per query / update (also with lazy) · Space $O(n)$",
      problems: [
        { n: 307, name: "Range Sum Query - Mutable", diff: "Medium", insight: "Point update + range sum; the simplest segment tree." },
        { n: 2407, name: "Longest Increasing Subsequence II", diff: "Hard", insight: "Segment tree over values: `dp[v] = 1 + max(dp[v-k..v-1])`." },
        { n: 699, name: "Falling Squares", diff: "Hard", insight: "Compress x; range max query then range assign (lazy) for each square." },
        { n: 732, name: "My Calendar III", diff: "Hard", insight: "Range add +1 on each booking, global max — lazy tree (or sweep with a sorted map)." },
        { n: 715, name: "Range Module", diff: "Hard", insight: "Dynamic segment tree with range assign, or a sorted list of disjoint intervals." },
        { n: 218, name: "The Skyline Problem", diff: "Hard", insight: "Sweep x with a max-heap (or segment tree over compressed x); emit when the max height changes." },
      ],
      pitfalls: [
        "Forgetting to `push` lazy values before recursing into children gives stale answers.",
        "Using size `2n` for the recursive layout overflows; recursive needs `4n`.",
        "Python recursion on $10^5$ elements is fine (depth $\\log n$), but constant factors are high — prefer the iterative tree or a BIT when it suffices.",
      ],
    },
    {
      title: "Sparse tables, doubling & offline queries",
      intuition: `If the array never changes and the operation is **idempotent** (\`min(x, x) = x\`: min, max, gcd, and/or), precompute the answer for every block of length $2^j$. Any range is covered by two overlapping blocks of the largest power of two that fits, so a query is $O(1)$.
The same "answers for jumps of $2^j$" idea is **binary lifting** on trees. And when all queries are known up front, sorting queries (offline) often removes the need for a fancy structure: process queries in an order where the data you need grows monotonically.`,
      visuals: ["sparse-table"],
      recognize: [
        "Many range-min / range-max queries on a **static** array.",
        "\"k-th ancestor\" or lowest common ancestor queries on a fixed tree — binary lifting.",
        "All queries given at once with thresholds (\"using only elements ≤ m_i\", \"intervals containing q_i\") → sort queries and data together.",
      ],
      keyIdeas: [
        "`st[j][i] = op(st[j-1][i], st[j-1][i + 2^(j-1)])`; query uses `k = (r - l + 1).bit_length() - 1`.",
        "Not for sums — overlapping blocks would double-count. Use prefix sums instead.",
        "Binary lifting: `up[j][v] = up[j-1][up[j-1][v]]`; jump k by its set bits.",
        "Offline: sort queries by their threshold, insert data in sorted order with a pointer, answer each query against the current structure (trie, heap, BIT).",
        "Monotonic deque gives sliding-window min/max in $O(n)$ when windows move one way — no table needed.",
      ],
      templates: [
        {
          title: "Binary lifting: k-th ancestor",
          code: `class TreeAncestor:
    def __init__(self, n, parent):
        LOG = max(1, n.bit_length())
        self.up = [parent[:]]
        for j in range(1, LOG):
            prev = self.up[-1]
            self.up.append([prev[prev[v]] if prev[v] != -1 else -1 for v in range(n)])
    def getKthAncestor(self, node, k):
        j = 0
        while k and node != -1:
            if k & 1:
                node = self.up[j][node] if j < len(self.up) else -1
            k >>= 1
            j += 1
        return node`,
        },
        {
          title: "Offline: minimum interval containing each query",
          code: `import heapq
def minInterval(intervals, queries):
    intervals.sort()
    res, heap, i = {}, [], 0
    for q in sorted(set(queries)):
        while i < len(intervals) and intervals[i][0] <= q:
            l, r = intervals[i]
            heapq.heappush(heap, (r - l + 1, r))
            i += 1
        while heap and heap[0][1] < q:     # ended before q
            heapq.heappop(heap)
        res[q] = heap[0][0] if heap else -1
    return [res[q] for q in queries]`,
        },
      ],
      complexity: "Sparse table: build $O(n \\log n)$, query $O(1)$ · Binary lifting: $O(n \\log n)$ build, $O(\\log k)$ per query",
      problems: [
        { n: 239, name: "Sliding Window Maximum", diff: "Hard", insight: "Monotonic deque in $O(n)$; a sparse table also works for arbitrary windows." },
        { n: 1438, name: "Longest Continuous Subarray With Absolute Diff Less Than or Equal to Limit", diff: "Medium", insight: "Two pointers + window max and min (two deques, or RMQ)." },
        { n: 1483, name: "Kth Ancestor of a Tree Node", diff: "Hard", insight: "Binary lifting: jump by the set bits of k." },
        { n: 1851, name: "Minimum Interval to Include Each Query", diff: "Hard", insight: "Offline: sort queries and intervals, min-heap by size, lazily pop expired." },
        { n: 1707, name: "Maximum XOR With an Element From Array", diff: "Hard", insight: "Offline by `m_i`: insert numbers ≤ m into a binary trie, then greedy max XOR." },
      ],
      pitfalls: [
        "Sparse tables can't handle updates — any change means rebuilding $O(n \\log n)$.",
        "Offline processing must remember each query's original index to output answers in order.",
      ],
    },
  ],
};

const SORTING: Topic = {
  id: "sorting-selection",
  name: "Sorting, selection & divide-and-conquer",
  part: 5,
  color: "var(--t-eig)",
  blurb: "Partition to find the k-th element in O(n), piggy-back counting on merge sort, and beat O(n log n) with buckets and index-as-hash.",
  bigPicture: `Sorting is $O(n \\log n)$, but the **pieces** of sorting algorithms solve problems on their own:
- **Partition** (quicksort's step) puts one element in its final place with smaller ones left and larger right — repeat on one side only and you get **quickselect**, the k-th element in expected $O(n)$.
- **Merge** (merge sort's step) sees every cross pair (left element, right element) in sorted order — perfect for **counting** pairs like inversions in $O(n \\log n)$.
- **Buckets / counting** sort when keys are small integers or frequencies: $O(n)$.
- **Index as hash**: when values are in $1..n$, the array itself can store "have I seen v?" at index $v - 1$ — $O(n)$ time with $O(1)$ extra space.`,
  sections: [
    {
      title: "Partition & quickselect",
      intuition: `After one partition around a pivot, the pivot sits at the index it would have in the sorted array. If that index is the one we want, we're done; otherwise the answer is entirely on one side, so we recurse into **only that side**. With a random pivot the sizes shrink geometrically: $n + n/2 + n/4 + \\dots = O(n)$ expected.
A heap of size k gives $O(n \\log k)$ deterministically; quickselect is faster on average and also leaves the k smallest elements grouped together.`,
      visuals: ["quickselect"],
      recognize: [
        "\"k-th largest / smallest\", \"top k\", \"k closest\", or the median — and you don't need the rest sorted.",
        "Moving everything to the median minimises total distance (Minimum Moves II).",
        "Three-way grouping around a value (wiggle sort, Dutch flag).",
      ],
      keyIdeas: [
        "k-th largest = index `n - k` in ascending order.",
        "Always randomise the pivot (`swap a[randint(lo, hi)]` with `a[hi]`) — sorted inputs otherwise make it $O(n^2)$.",
        "Many equal values: use 3-way partition (Dutch flag) so equal-to-pivot elements are settled at once.",
        "After quickselect for index k, `a[:k]` holds the k smallest (unordered) — return those for \"k closest points\".",
        "Heap alternative: keep a min-heap of size k for the k largest: `heapq.nlargest(k, a)`.",
      ],
      templates: [
        {
          title: "Quickselect with random pivot (k smallest by key)",
          code: `import random
def k_smallest(a, k, key=lambda x: x):
    lo, hi = 0, len(a) - 1
    while lo < hi:
        p = random.randint(lo, hi)
        a[p], a[hi] = a[hi], a[p]
        pivot, store = key(a[hi]), lo
        for i in range(lo, hi):
            if key(a[i]) < pivot:
                a[i], a[store] = a[store], a[i]
                store += 1
        a[store], a[hi] = a[hi], a[store]
        if store == k:
            break
        if store < k:
            lo = store + 1
        else:
            hi = store - 1
    return a[:k]

# K Closest Points to Origin: k_smallest(points, k, key=lambda p: p[0]**2 + p[1]**2)`,
        },
      ],
      complexity: "Expected $O(n)$, worst $O(n^2)$ (random pivot makes it vanishingly unlikely) · Space $O(1)$",
      problems: [
        { n: 215, name: "Kth Largest Element in an Array", diff: "Medium", insight: "Quickselect for index `n - k`, or a size-k min-heap." },
        { n: 973, name: "K Closest Points to Origin", diff: "Medium", insight: "Quickselect by squared distance; return the first k." },
        { n: 347, name: "Top K Frequent Elements", diff: "Medium", insight: "Count, then quickselect on frequency — or bucket by frequency (below)." },
        { n: 462, name: "Minimum Moves to Equal Array Elements II", diff: "Medium", insight: "Meet at the median; quickselect it in $O(n)$." },
        { n: 324, name: "Wiggle Sort II", diff: "Medium", insight: "Median via quickselect, then 3-way partition with a virtual index mapping." },
      ],
      pitfalls: [
        "Fixed last-element pivot on sorted input: $O(n^2)$ (see the visual's sorted preset).",
        "Mixing up k-th largest and k-th smallest indices.",
        "Lomuto partition degrades with many duplicates — prefer 3-way partitioning.",
      ],
    },
    {
      title: "Merge sort as a counting tool",
      intuition: `During a merge, both halves are sorted. When the right half's element \`R[j]\` is taken before \`L[i]\`, it is smaller than **all** of \`L[i:]\` — that's \`len(L) - i\` inversions counted in one step. Every pair (i in left half, j in right half) is accounted for exactly once at some level of the recursion, so the whole count costs $O(n \\log n)$.
For conditions that don't match the merge order (like \`L[i] > 2·R[j]\`), run a separate two-pointer count over the two sorted halves **before** merging.`,
      visuals: ["merge-count"],
      recognize: [
        "Count pairs `i < j` with a condition comparing `a[i]` and `a[j]` (or prefix sums `P[i]`, `P[j]`).",
        "\"How many elements after me are smaller?\" for every index.",
        "Sort a linked list in $O(n \\log n)$ with $O(1)$ extra space (merge sort, no random access).",
        "A custom order defined by pairwise comparisons (largest number) → sort with a comparator.",
      ],
      keyIdeas: [
        "Inversions: when the right element wins, add `len(L) - i`.",
        "Smaller after self: sort **indices** by value and, when a left element is emitted, add the number of right elements already emitted (`j`) to its answer.",
        "Count of Range Sum: merge-sort the prefix sums; for each left `P[i]`, two pointers find right `P[j]` in `[P[i] + lower, P[i] + upper]`.",
        "BIT over compressed ranks solves the same family; merge sort needs no compression.",
        "Comparator sorting: `sorted(strs, key=cmp_to_key(lambda a, b: -1 if a + b > b + a else 1))` (Largest Number).",
      ],
      templates: [
        {
          title: "Reverse pairs: count before merging",
          code: `def reversePairs(nums):
    def sort(a):
        if len(a) <= 1:
            return a, 0
        mid = len(a) // 2
        L, x = sort(a[:mid])
        R, y = sort(a[mid:])
        cnt, j = x + y, 0
        for v in L:                      # both halves sorted: j only moves forward
            while j < len(R) and v > 2 * R[j]:
                j += 1
            cnt += j
        merged, i, j = [], 0, 0
        while i < len(L) and j < len(R):
            if L[i] <= R[j]:
                merged.append(L[i]); i += 1
            else:
                merged.append(R[j]); j += 1
        return merged + L[i:] + R[j:], cnt
    return sort(nums)[1]`,
        },
      ],
      complexity: "Time $O(n \\log n)$ · Space $O(n)$",
      problems: [
        { n: 912, name: "Sort an Array", diff: "Medium", insight: "Implement merge sort (stable, guaranteed $O(n \\log n)$)." },
        { n: 148, name: "Sort List", diff: "Medium", insight: "Split with slow/fast pointers, merge sorted lists." },
        { n: 179, name: "Largest Number", diff: "Medium", insight: "Comparator: put a before b if `a + b > b + a`." },
        { n: 775, name: "Global and Local Inversions", diff: "Medium", insight: "Equal iff every element is within 1 of its sorted position — or count inversions." },
        { n: 315, name: "Count of Smaller Numbers After Self", diff: "Hard", insight: "Merge sort on indices; add right elements already passed to each left element." },
        { n: 493, name: "Reverse Pairs", diff: "Hard", insight: "Separate two-pointer count of `L[i] > 2·R[j]` before the merge." },
        { n: 327, name: "Count of Range Sum", diff: "Hard", insight: "Merge sort prefix sums; sliding window over the right half for each left value." },
      ],
      pitfalls: [
        "Counting inside the merge with the wrong comparison (`<` vs `<=`) double-counts or misses equal values.",
        "Slicing in Python costs memory; fine for interviews, but in-place index ranges are faster.",
      ],
    },
    {
      title: "Bucket sort & cyclic sort (index as hash)",
      intuition: `When keys are bounded, you don't need comparisons at all. Frequencies are at most n, so **bucket by frequency** and read buckets from high to low for the top k in $O(n)$.
When values should be a permutation of $1..n$, put each value v at index $v - 1$ by swapping. Each swap fixes one value permanently, so it's $O(n)$ overall; afterwards any index i not holding $i + 1$ exposes a missing value (and whatever sits there is a duplicate). This uses the input array as its own hash set — $O(1)$ extra space.`,
      visuals: ["cyclic-sort"],
      recognize: [
        "Values in `1..n` (or `0..n`) and you need missing / duplicate numbers in $O(n)$ time, $O(1)$ space.",
        "Top k by frequency, or sort by frequency — frequencies are bounded by n.",
        "Maximum gap between sorted neighbours in linear time (pigeonhole buckets).",
        "\"Nearby almost-duplicate\": buckets of width t + 1 within a sliding window.",
      ],
      keyIdeas: [
        "Cyclic sort loop: `while 1 <= a[i] <= n and a[a[i]-1] != a[i]: swap`. The second condition stops on duplicates.",
        "Marking alternative: negate `a[abs(v) - 1]` to record that v was seen; a positive cell means its index + 1 is missing.",
        "Bucket by frequency: `buckets[f].append(x)`, scan `f` from n down.",
        "Maximum Gap: n − 1 buckets of width `ceil((max - min) / (n - 1))`; the gap is never inside a bucket, only between a bucket's max and the next bucket's min.",
        "Find the Duplicate Number without modifying the array: Floyd's cycle detection on `i → nums[i]`.",
      ],
      templates: [
        {
          title: "Top k frequent with buckets",
          code: `from collections import Counter
def topKFrequent(nums, k):
    buckets = [[] for _ in range(len(nums) + 1)]
    for x, f in Counter(nums).items():
        buckets[f].append(x)
    res = []
    for f in range(len(buckets) - 1, 0, -1):
        for x in buckets[f]:
            res.append(x)
            if len(res) == k:
                return res
    return res`,
        },
        {
          title: "Find all duplicates by sign marking",
          code: `def findDuplicates(a):
    res = []
    for v in a:
        j = abs(v) - 1
        if a[j] < 0:
            res.append(abs(v))      # index j was already marked
        else:
            a[j] = -a[j]
    return res`,
        },
      ],
      complexity: "Time $O(n)$ · Space $O(1)$ extra for cyclic sort / marking, $O(n)$ for buckets",
      problems: [
        { n: 448, name: "Find All Numbers Disappeared in an Array", diff: "Easy", insight: "Mark by negation; positive cells reveal missing values." },
        { n: 645, name: "Set Mismatch", diff: "Easy", insight: "Cyclic sort, then the misplaced index gives both the duplicate and the missing value." },
        { n: 442, name: "Find All Duplicates in an Array", diff: "Medium", insight: "Negation marking: hitting an already-negative cell means a duplicate." },
        { n: 451, name: "Sort Characters By Frequency", diff: "Medium", insight: "Count, bucket by frequency, emit high to low." },
        { n: 347, name: "Top K Frequent Elements", diff: "Medium", insight: "Bucket by frequency, $O(n)$." },
        { n: 164, name: "Maximum Gap", diff: "Medium", insight: "Pigeonhole buckets; compare neighbouring non-empty buckets." },
        { n: 220, name: "Contains Duplicate III", diff: "Hard", insight: "Buckets of width `valueDiff + 1` over a sliding window of size `indexDiff`." },
        { n: 41, name: "First Missing Positive", diff: "Hard", insight: "Cyclic sort values 1..n home; first `a[i] != i + 1` gives the answer." },
      ],
      pitfalls: [
        "Writing `a[i], a[a[i]-1] = a[a[i]-1], a[i]` in Python: the left side is assigned left-to-right, so `a[i]` changes before `a[a[i]-1]` is resolved. Compute `j = a[i] - 1` first.",
        "Forgetting the duplicate check `a[a[i]-1] != a[i]` makes the while loop spin forever.",
      ],
    },
  ],
};

const MATH: Topic = {
  id: "math-tricks",
  name: "Math & number theory",
  part: 5,
  color: "var(--t-ltr)",
  blurb: "GCD, fast modular exponentiation, sieves, combinatorics mod 1e9+7 and randomised sampling — the math that shows up in mediums and hards.",
  bigPicture: `A handful of number-theory tools cover most "math" LeetCode problems:
- **GCD / LCM** (Euclid, $O(\\log)$): reduce fractions and slopes, decide reachability (Bézout: $ax + by = c$ is solvable iff $\\gcd(a, b) \\mid c$).
- **Fast exponentiation**: $x^n$ in $O(\\log n)$ by squaring; the basis of modular inverses ($a^{M-2} \\bmod M$ for prime M).
- **Sieve of Eratosthenes**: all primes up to n in $O(n \\log \\log n)$; the smallest-prime-factor sieve factorises any number fast.
- **Combinatorics mod $10^9 + 7$**: precompute factorials and inverse factorials for $\\binom{n}{k}$ in $O(1)$.
- **Randomness**: reservoir sampling for unknown-length streams; prefix sums + binary search for weighted picks; Fisher–Yates shuffle.`,
  sections: [
    {
      title: "GCD & fast (modular) exponentiation",
      intuition: `Euclid: any common divisor of a and b also divides \`a mod b\`, so \`gcd(a, b) = gcd(b, a % b)\`, and the numbers shrink at least by half every two steps.
Fast power writes n in binary: $x^{13} = x^8 \\cdot x^4 \\cdot x^1$. Squaring gives $x, x^2, x^4, x^8, \\dots$ in $\\log n$ steps, and you multiply in exactly those whose bit is set. Taking \`% M\` after every multiplication keeps numbers small.`,
      visuals: ["fast-pow"],
      recognize: [
        "\"Return the answer modulo $10^9 + 7$\" with exponents up to $10^{15}$ or digits given as an array.",
        "Compute $x^n$ with negative n, or doubles.",
        "Fractions, slopes, or ratios that must be compared exactly → reduce by gcd.",
        "Can we measure / reach exactly c using steps of a and b? → $\\gcd(a, b) \\mid c$.",
      ],
      keyIdeas: [
        "Python: `math.gcd`, `math.lcm`, and `pow(x, n, M)` does modular fast power natively.",
        "Modular inverse (M prime): `pow(a, M - 2, M)`; Python 3.8+: `pow(a, -1, M)`.",
        "Negative exponent: $x^{-n} = (1/x)^n$.",
        "Slope keys: `(dy // g, dx // g)` with a normalised sign — never use floating-point slopes.",
        "Super Pow: $a^{[d_1 d_2 \\dots d_k]} = (a^{[d_1 \\dots d_{k-1}]})^{10} \\cdot a^{d_k}$, digit by digit.",
        "Matrix fast power computes linear recurrences (Fibonacci-like) in $O(\\log n)$.",
      ],
      templates: [
        {
          title: "Euclid and fast power",
          code: `def gcd(a, b):
    while b:
        a, b = b, a % b
    return a

def myPow(x, n):                 # Pow(x, n) with floats and negative n
    if n < 0:
        x, n = 1 / x, -n
    result = 1.0
    while n:
        if n & 1:
            result *= x
        x *= x
        n >>= 1
    return result`,
        },
        {
          title: "Max points on a line (gcd-normalised slopes)",
          code: `from collections import Counter
from math import gcd
def maxPoints(points):
    best = 1
    for i, (x1, y1) in enumerate(points):
        slopes = Counter()
        for x2, y2 in points[i + 1:]:
            dx, dy = x2 - x1, y2 - y1
            g = gcd(dx, dy)
            dx, dy = dx // g, dy // g
            if dx < 0 or (dx == 0 and dy < 0):
                dx, dy = -dx, -dy          # one canonical direction
            slopes[(dx, dy)] += 1
        best = max(best, 1 + max(slopes.values(), default=0))
    return best`,
        },
      ],
      complexity: "GCD $O(\\log \\min(a, b))$ · fast power $O(\\log n)$ multiplications",
      problems: [
        { n: 1071, name: "Greatest Common Divisor of Strings", diff: "Easy", insight: "If `s + t == t + s`, the answer is the prefix of length `gcd(len(s), len(t))`." },
        { n: 50, name: "Pow(x, n)", diff: "Medium", insight: "Binary exponentiation; flip x for negative n." },
        { n: 372, name: "Super Pow", diff: "Medium", insight: "Process exponent digits: `res = pow(res, 10, M) * pow(a, d, M)`." },
        { n: 1922, name: "Count Good Numbers", diff: "Medium", insight: "$5^{\\lceil n/2 \\rceil} \\cdot 4^{\\lfloor n/2 \\rfloor} \\bmod M$ with fast power." },
        { n: 365, name: "Water and Jug Problem", diff: "Medium", insight: "Bézout: reachable iff `target <= x + y` and `target % gcd(x, y) == 0`." },
        { n: 1969, name: "Minimum Non-Zero Product of the Array Elements", diff: "Medium", insight: "Pair values into $(2^p - 2) \\cdot 1$; answer is $(2^p-1)(2^p-2)^{2^{p-1}-1}$ mod M." },
        { n: 149, name: "Max Points on a Line", diff: "Hard", insight: "For each anchor, count gcd-normalised direction vectors." },
      ],
      pitfalls: [
        "Applying `% M` only at the end — intermediate values explode (Python survives but slowly; other languages overflow).",
        "Floating-point slopes: `0.1 + 0.2 != 0.3`; use reduced integer pairs.",
        "Dividing under a modulus: you must multiply by the modular inverse, not use `/`.",
      ],
    },
    {
      title: "Primes & sieves",
      intuition: `A composite number m has a prime factor $\\le \\sqrt m$. So to find all primes below n, cross out multiples of each prime p, starting at $p^2$ (smaller multiples were already crossed by smaller primes), and stop once $p^2 \\ge n$. Whatever survives is prime.
Store **which** prime crossed each number first (the smallest prime factor) and you can factorise any number up to n by repeated division in $O(\\log m)$.`,
      visuals: ["sieve"],
      recognize: [
        "Count / list primes below n, with n up to $10^6$–$10^7$.",
        "Many numbers to factorise, or \"connect numbers sharing a common factor\".",
        "Primality of a single number: trial division up to $\\sqrt n$ is enough.",
      ],
      keyIdeas: [
        "Sieve: `for m in range(p*p, n, p)`; Python slice assignment `is_p[p*p::p] = [False] * len(range(p*p, n, p))` is much faster.",
        "SPF sieve: `spf[m] = p` the first time m is crossed; factorise with `while x > 1: p = spf[x]; x //= p`.",
        "Union numbers with their prime factors (DSU) to group numbers that share any factor.",
        "Trailing zeros of n! = number of factors 5 = $\\lfloor n/5 \\rfloor + \\lfloor n/25 \\rfloor + \\dots$",
      ],
      templates: [
        {
          title: "Sieve with slice assignment",
          code: `def primes_below(n):
    if n < 3:
        return []
    is_p = [True] * n
    is_p[0] = is_p[1] = False
    for p in range(2, int(n ** 0.5) + 1):
        if is_p[p]:
            is_p[p * p::p] = [False] * len(range(p * p, n, p))
    return [i for i, b in enumerate(is_p) if b]`,
        },
        {
          title: "Smallest prime factor sieve + factorisation",
          code: `def spf_sieve(n):
    spf = list(range(n + 1))
    for p in range(2, int(n ** 0.5) + 1):
        if spf[p] == p:                 # p is prime
            for m in range(p * p, n + 1, p):
                if spf[m] == m:
                    spf[m] = p
    return spf

def factorise(x, spf):
    fs = set()
    while x > 1:
        fs.add(spf[x])
        x //= spf[x]
    return fs`,
        },
      ],
      complexity: "Time $O(n \\log \\log n)$ · Space $O(n)$ · factorisation with SPF $O(\\log x)$",
      problems: [
        { n: 204, name: "Count Primes", diff: "Medium", insight: "Sieve up to n − 1 starting crossings at $p^2$." },
        { n: 172, name: "Factorial Trailing Zeroes", diff: "Medium", insight: "Count factors of 5: `n // 5 + n // 25 + ...`." },
        { n: 1175, name: "Prime Arrangements", diff: "Easy", insight: "Count primes p ≤ n; answer is $p! \\cdot (n-p)! \\bmod M$." },
        { n: 2523, name: "Closest Prime Numbers in Range", diff: "Medium", insight: "Sieve to `right`, scan consecutive primes in range." },
        { n: 952, name: "Largest Component Size by Common Factor", diff: "Hard", insight: "SPF factorise each number, union it with its prime factors (DSU)." },
      ],
      pitfalls: [
        "Off-by-one: \"primes **less than** n\" means the array has size n, not n + 1.",
        "Starting the inner loop at `2p` is correct but wastes work; starting at `p` would cross out p itself.",
      ],
    },
    {
      title: "Combinatorics & randomised algorithms",
      intuition: `Counting problems usually reduce to $\\binom{n}{k}$: "choose which k of n steps go down" (Unique Paths is $\\binom{m+n-2}{m-1}$). Under a prime modulus, precompute factorials and their inverses once, then each $\\binom{n}{k}$ is three multiplications.
For randomness, the key is proving uniformity. **Reservoir sampling** keeps the i-th item with probability $1/i$; it then survives every later step t with probability $(t-1)/t$, and the product telescopes to $1/n$ for every item — without knowing n in advance.`,
      visuals: ["reservoir"],
      recognize: [
        "\"Number of ways … modulo $10^9 + 7$\" with a closed form in factorials.",
        "Grid paths, arrangements with repeated items, distributing items into boxes (stars and bars).",
        "Pick uniformly from a stream / linked list of unknown length, or with weights.",
        "Shuffle uniformly, or build a fair generator from another (rand10 from rand7).",
      ],
      keyIdeas: [
        "Pascal: `C[n][k] = C[n-1][k-1] + C[n-1][k]` for small n; factorials + inverse factorials for large n.",
        "`inv_fact[n] = pow(fact[n], M - 2, M)`, then go down: `inv_fact[i-1] = inv_fact[i] * i % M`.",
        "Python has `math.comb(n, k)` (exact big integers) — fine when n is small or no modulus is needed.",
        "Weighted pick: prefix sums of weights, draw `r` in `[0, total)`, `bisect_right(prefix, r)`.",
        "Fisher–Yates: for i from n−1 down to 1, swap `a[i]` with `a[randint(0, i)]` — every permutation equally likely.",
        "Rejection sampling: combine two rand7 calls into a uniform 1..49, reject 41..49, map the rest to 1..10.",
      ],
      templates: [
        {
          title: "nCr mod p with precomputed factorials",
          code: `M = 10**9 + 7
N = 2 * 10**5
fact = [1] * (N + 1)
for i in range(1, N + 1):
    fact[i] = fact[i - 1] * i % M
inv_fact = [1] * (N + 1)
inv_fact[N] = pow(fact[N], M - 2, M)
for i in range(N, 0, -1):
    inv_fact[i - 1] = inv_fact[i] * i % M

def nCr(n, r):
    if r < 0 or r > n:
        return 0
    return fact[n] * inv_fact[r] % M * inv_fact[n - r] % M`,
        },
        {
          title: "Random pick with weight",
          code: `import random
from bisect import bisect_right
from itertools import accumulate
class Solution:
    def __init__(self, w):
        self.prefix = list(accumulate(w))
    def pickIndex(self):
        r = random.random() * self.prefix[-1]
        return bisect_right(self.prefix, r)`,
        },
      ],
      complexity: "Factorial table $O(N)$ once, each $\\binom{n}{k}$ $O(1)$ · reservoir $O(n)$ time, $O(1)$ space · weighted pick $O(\\log n)$",
      problems: [
        { n: 62, name: "Unique Paths", diff: "Medium", insight: "$\\binom{m+n-2}{m-1}$ — choose which moves go down." },
        { n: 118, name: "Pascal's Triangle", diff: "Easy", insight: "Each entry is the sum of the two above." },
        { n: 382, name: "Linked List Random Node", diff: "Medium", insight: "Reservoir sampling with k = 1." },
        { n: 398, name: "Random Pick Index", diff: "Medium", insight: "Reservoir over indices whose value equals target." },
        { n: 528, name: "Random Pick with Weight", diff: "Medium", insight: "Prefix sums + `bisect_right`." },
        { n: 384, name: "Shuffle an Array", diff: "Medium", insight: "Fisher–Yates from the back." },
        { n: 470, name: "Implement Rand10() Using Rand7()", diff: "Medium", insight: "Two calls → uniform 1..49; reject above 40." },
        { n: 1569, name: "Number of Ways to Reorder Array to Get Same BST", diff: "Hard", insight: "ways(tree) = C(L+R, L) · ways(left) · ways(right), minus 1 for the original." },
      ],
      pitfalls: [
        "`random.randint(a, b)` includes b, unlike `randrange`.",
        "Shuffling by swapping each i with a random index in the **whole** array is biased; the range must shrink.",
        "Mod after each multiplication in `fact[n] * inv_fact[r] * inv_fact[n-r]`, not once at the end, in fixed-width languages.",
      ],
    },
  ],
};

export const TOPICS: Topic[] = [BITS, STRINGS, RANGE, SORTING, MATH];
