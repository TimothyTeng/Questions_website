import type { Topic } from "@/lib/leetcode/types";

const TREES: Topic = {
  id: "trees",
  name: "Binary trees & BSTs",
  part: 3,
  color: "var(--t-ltr)",
  blurb: "Almost every tree problem is one recursive function: decide what each call returns to its parent, and what it records globally.",
  bigPicture: `A binary tree is a recursive structure, so the natural solution is recursive: **solve the left subtree, solve the right subtree, combine at the node**. The hard part is never the traversal — it is choosing the right **contract** for the recursive call.
- **What do I return to my parent?** (height, gain, "did I find p?", a (min, max) pair…)
- **What do I record on the side?** (a global best, a list of answers)
- **What do I pass down?** (bounds for a BST, the running path sum, the depth)
Choose the order by when you need information: **preorder** when the node needs what its ancestors know (pass it down), **postorder** when the node needs its children's answers (return it up), **inorder** for BST sorted order, **BFS** when the question is about levels or the nearest something.
Cost is almost always $O(n)$ time and $O(h)$ stack, where $h$ is the height — $O(\\log n)$ when balanced, $O(n)$ for a chain (watch Python's recursion limit near $10^4$).`,
  sections: [
    {
      title: "Traversals: DFS orders and BFS levels",
      intuition: `All three DFS orders take the **same walk** around the tree; they differ only in **when** you write down the node: before its children (pre), between them (in) or after them (post). The call stack holds the path from the root to the current node, so memory is $O(h)$.
BFS uses a queue instead of a stack, so nodes come out in order of depth. Snapshotting \`len(q)\` at the start of each round gives you exactly one level at a time — the trick behind every "per level" problem.`,
      visuals: ["tree-traversals"],
      recognize: [
        "\"Level by level\", \"each row\", \"rightmost / leftmost per level\", \"minimum depth\", \"width\" → **BFS** with the `len(q)` level loop.",
        "Anything about **sorted order in a BST** (k-th smallest, recover swapped nodes, iterator) → **inorder**.",
        "Copying, serialising, or passing information from parent to child → **preorder**.",
        "Needing both children's answers first (height, deleting, aggregating) → **postorder**.",
      ],
      keyIdeas: [
        "Iterative inorder: push the whole left spine, pop, visit, then move to the right child — this is also the BST Iterator ($O(h)$ memory, amortised $O(1)$ next).",
        "Iterative preorder: stack, push **right before left** so left is processed first.",
        "Postorder iteratively = reverse of a (node, right, left) preorder.",
        "Max width: give nodes heap indices (`2i`, `2i+1`) and take `last - first + 1` per level; normalise per level to avoid huge numbers.",
        "Zigzag: collect each level normally and reverse every other one (or append to a deque from alternating ends).",
        "Morris traversal gets $O(1)$ extra space by temporarily threading predecessors' right pointers — rarely needed, but a known follow-up.",
      ],
      templates: [
        {
          title: "BFS level by level",
          code: `from collections import deque

def levels(root):
    if not root:
        return []
    q, out = deque([root]), []
    while q:
        level = []
        for _ in range(len(q)):
            node = q.popleft()
            level.append(node.val)
            if node.left:
                q.append(node.left)
            if node.right:
                q.append(node.right)
        out.append(level)
    return out`,
        },
        {
          title: "Iterative inorder (also the BST iterator)",
          code: `def inorder(root):
    out, stack, node = [], [], root
    while stack or node:
        while node:                 # push the left spine
            stack.append(node)
            node = node.left
        node = stack.pop()
        out.append(node.val)        # visit
        node = node.right
    return out`,
        },
      ],
      complexity: "Time $O(n)$ · Space $O(h)$ for DFS, $O(w)$ (max level width) for BFS",
      problems: [
        { n: 102, name: "Binary Tree Level Order Traversal", diff: "Medium", insight: "Snapshot `len(q)` to process exactly one level per round." },
        { n: 199, name: "Binary Tree Right Side View", diff: "Medium", insight: "Last node of each BFS level (or DFS right-first, recording the first node seen at each depth)." },
        { n: 103, name: "Binary Tree Zigzag Level Order Traversal", diff: "Medium", insight: "Normal BFS, reverse every other level." },
        { n: 662, name: "Maximum Width of Binary Tree", diff: "Medium", insight: "Heap indices per node; width = last − first + 1 on each level." },
        { n: 173, name: "Binary Search Tree Iterator", diff: "Medium", insight: "Iterative inorder paused between `next()` calls: stack of the left spine." },
        { n: 958, name: "Check Completeness of a Binary Tree", diff: "Medium", insight: "BFS including Nones: once you see a None, every later node must be None." },
        { n: 114, name: "Flatten Binary Tree to Linked List", diff: "Medium", insight: "Reverse preorder (right, left, node) with a `prev` pointer, or Morris-style rewiring." },
      ],
      pitfalls: [
        "Using `q.pop(0)` on a list is $O(n)$ per pop — use `collections.deque`.",
        "Forgetting the empty-tree case before `deque([root])`.",
        "Deep chains (n ≈ $10^5$) overflow Python recursion: use iteration or `sys.setrecursionlimit`.",
      ],
    },
    {
      title: "DFS that returns values: height, diameter, max path sum",
      intuition: `The core move for medium/hard tree problems: **return one thing to the parent, update a global with another**.
In Maximum Path Sum, a path that continues upward can't fork, so a node returns its best **one-sided** chain (\`val + max(l, r)\`). But the best path might **bend** at this node, using both sides — so we record \`val + l + r\` in a global. Diameter is the same shape with lengths instead of sums, and House Robber III returns a pair (rob this node, skip it).`,
      visuals: ["max-path-sum"],
      recognize: [
        "The answer is a **path between any two nodes** (not necessarily through the root): diameter, max path sum, longest univalue path.",
        "\"Balanced?\", \"height\", \"subtree sum\", \"count nodes satisfying…\" — anything aggregated from children.",
        "Tree DP: choose/skip each node with constraints between parent and child (House Robber III, Binary Tree Cameras).",
      ],
      keyIdeas: [
        "Write the contract as a sentence: \"`gain(node)` = best downward path sum starting at node\". If you can't, you'll mix up what's returned and what's recorded.",
        "Clamp negative branches with `max(child, 0)` when you're allowed to stop early.",
        "Return a **tuple** when the parent needs several facts (e.g. `(is_bst, lo, hi, size)` for Largest BST Subtree, `(rob, skip)` for House Robber III).",
        "Use a sentinel return (like -1) to short-circuit: Balanced Binary Tree returns -1 for \"unbalanced\" so no extra pass is needed.",
        "Distribute Coins: each subtree returns its **excess** coins; moves += `abs(excess)` across every edge.",
      ],
      templates: [
        {
          title: "Return one thing, record another (diameter)",
          code: `def diameterOfBinaryTree(root):
    best = 0
    def depth(node):
        nonlocal best
        if not node:
            return 0
        l, r = depth(node.left), depth(node.right)
        best = max(best, l + r)          # path bending here
        return 1 + max(l, r)             # one side to the parent
    depth(root)
    return best`,
        },
        {
          title: "Tree DP returning a pair (House Robber III)",
          code: `def rob(root):
    def dfs(node):                       # -> (rob node, skip node)
        if not node:
            return 0, 0
        lr, ls = dfs(node.left)
        rr, rs = dfs(node.right)
        take = node.val + ls + rs        # children must be skipped
        skip = max(lr, ls) + max(rr, rs)
        return take, skip
    return max(dfs(root))`,
        },
      ],
      complexity: "Time $O(n)$ · Space $O(h)$",
      problems: [
        { n: 543, name: "Diameter of Binary Tree", diff: "Easy", insight: "Return depth, record `l + r`." },
        { n: 110, name: "Balanced Binary Tree", diff: "Easy", insight: "Return height or -1 for unbalanced to stop early." },
        { n: 124, name: "Binary Tree Maximum Path Sum", diff: "Hard", insight: "Return `val + max(l, r, 0)`-style gain; record `val + l + r`." },
        { n: 1448, name: "Count Good Nodes in Binary Tree", diff: "Medium", insight: "Pass the max seen so far **down** (preorder)." },
        { n: 337, name: "House Robber III", diff: "Medium", insight: "Return `(take, skip)` from each subtree." },
        { n: 979, name: "Distribute Coins in Binary Tree", diff: "Medium", insight: "Return excess = coins − nodes; add `abs(excess)` per edge." },
        { n: 968, name: "Binary Tree Cameras", diff: "Hard", insight: "Postorder states: covered-no-camera / has-camera / not-covered; greedy from the leaves up." },
      ],
      pitfalls: [
        "Returning the two-sided value to the parent — a forked path can't extend upward.",
        "Initialising the global best to 0 when all values may be negative (use $-\\infty$).",
        "Counting edges vs nodes in diameter: LC 543 wants **edges**.",
      ],
    },
    {
      title: "BST properties: bounds, inorder, search and delete",
      intuition: `A BST's invariant is **global**: every node in the left subtree is smaller than the node, not just the left child. So validating by comparing with the parent alone fails — pass a window \`(lo, hi)\` down that narrows at each step.
The same invariant gives you binary search on a tree: at each node you know which half to discard, so search / insert / delete cost $O(h)$. And an inorder walk of a BST is the sorted order, which turns "k-th smallest" or "two sum in a BST" into array problems.`,
      visuals: ["bst-validate"],
      recognize: [
        "Input is a **BST** → think $O(h)$ search paths and sorted inorder before anything else.",
        "\"k-th smallest\", \"closest value\", \"floor / ceiling\", \"range sum\" in a BST.",
        "\"Two nodes were swapped by mistake\" → find inversions in the inorder sequence.",
        "\"Build a height-balanced BST from sorted data\" → pick the middle as root, recurse.",
      ],
      keyIdeas: [
        "Validate: `ok(node, lo, hi)` with `lo < val < hi`; children get `(lo, val)` and `(val, hi)`. Or check that inorder is strictly increasing.",
        "k-th smallest: iterative inorder, stop after k pops — $O(h + k)$.",
        "Delete: 0 or 1 child → splice it out; 2 children → copy the inorder **successor** (leftmost of the right subtree) and delete that instead.",
        "Range Sum of BST / trimming: prune whole subtrees whose values fall outside `[lo, hi]`.",
        "Recover BST: in inorder, the first dip's left element and the last dip's right element are the swapped pair.",
        "Sorted array → BST: `mid = (lo + hi) // 2` as root; this is also how balanced trees are rebuilt.",
      ],
      templates: [
        {
          title: "Delete a node in a BST",
          code: `def deleteNode(root, key):
    if not root:
        return None
    if key < root.val:
        root.left = deleteNode(root.left, key)
    elif key > root.val:
        root.right = deleteNode(root.right, key)
    else:
        if not root.left:
            return root.right
        if not root.right:
            return root.left
        succ = root.right
        while succ.left:                 # inorder successor
            succ = succ.left
        root.val = succ.val
        root.right = deleteNode(root.right, succ.val)
    return root`,
        },
        {
          title: "k-th smallest (stop the inorder early)",
          code: `def kthSmallest(root, k):
    stack, node = [], root
    while True:
        while node:
            stack.append(node)
            node = node.left
        node = stack.pop()
        k -= 1
        if k == 0:
            return node.val
        node = node.right`,
        },
      ],
      complexity: "Search / insert / delete $O(h)$ · validate & traversals $O(n)$ · Space $O(h)$",
      problems: [
        { n: 98, name: "Validate Binary Search Tree", diff: "Medium", insight: "Narrowing `(lo, hi)` window, or strictly increasing inorder." },
        { n: 230, name: "Kth Smallest Element in a BST", diff: "Medium", insight: "Iterative inorder, stop at the k-th pop. Follow-up: store subtree sizes." },
        { n: 450, name: "Delete Node in a BST", diff: "Medium", insight: "Two children → replace with inorder successor, delete it from the right subtree." },
        { n: 701, name: "Insert into a Binary Search Tree", diff: "Medium", insight: "Walk down to the empty spot where the value belongs." },
        { n: 108, name: "Convert Sorted Array to Binary Search Tree", diff: "Easy", insight: "Middle element as root, recurse on halves." },
        { n: 99, name: "Recover Binary Search Tree", diff: "Medium", insight: "Inorder; first dip's left + last dip's right are the swapped nodes." },
        { n: 1373, name: "Maximum Sum BST in Binary Tree", diff: "Hard", insight: "Postorder returns `(is_bst, min, max, sum)` for each subtree." },
      ],
      pitfalls: [
        "Comparing only with the parent: `[5,4,6,null,null,3,7]` passes local checks but isn't a BST.",
        "Using `float('-inf')` vs `None` bounds inconsistently when node values can be ±2³¹.",
        "Strict vs non-strict inequality — LC 98 forbids duplicates.",
      ],
    },
    {
      title: "Lowest common ancestor and root-to-node paths",
      intuition: `Ask every subtree one question: "did you find p or q?" A node whose **left and right** subtrees both answer yes is where the two paths split — the LCA. If only one side answers, pass that answer up. If the node itself is p or q, return it immediately: either the other target is below it (so it's the LCA) or elsewhere (and a higher node will see both sides).
Path problems carry the **current root-to-node path** down the recursion. For "any downward path summing to k", keep a hash map of prefix sums along that path — the subarray-sum trick on a tree — and undo your entry on the way back up.`,
      visuals: ["lca"],
      recognize: [
        "\"Lowest common ancestor\", \"distance between two nodes\", \"where do two paths meet\".",
        "\"Number of paths that sum to target\" where paths go downward but needn't start at the root → prefix sums on the root path.",
        "\"All nodes at distance k from a target\" → record parent pointers, then BFS outward from the target.",
      ],
      keyIdeas: [
        "Binary tree LCA: $O(n)$ postorder as in the visual. BST LCA: $O(h)$ — go left if both are smaller, right if both larger, else stop.",
        "Distance(p, q) = depth(p) + depth(q) − 2·depth(LCA).",
        "Path Sum III: `count += seen[cur - target]`, then `seen[cur] += 1`, recurse, then `seen[cur] -= 1` (backtrack).",
        "Many queries on a static tree → binary lifting (`up[k][v]` = $2^k$-th ancestor) gives $O(\\log n)$ LCA.",
        "Turning a tree into a graph (parent map) unlocks BFS in all directions (All Nodes Distance K, Amount of Time for Binary Tree to Be Infected).",
      ],
      templates: [
        {
          title: "Path Sum III (prefix sums on the root path)",
          code: `from collections import defaultdict

def pathSum(root, target):
    seen = defaultdict(int)
    seen[0] = 1                         # empty prefix
    def dfs(node, cur):
        if not node:
            return 0
        cur += node.val
        count = seen[cur - target]      # paths ending here
        seen[cur] += 1
        count += dfs(node.left, cur) + dfs(node.right, cur)
        seen[cur] -= 1                  # leave this branch
        return count
    return dfs(root, 0)`,
        },
        {
          title: "LCA in a BST",
          code: `def lcaBST(root, p, q):
    node = root
    while node:
        if p.val < node.val and q.val < node.val:
            node = node.left
        elif p.val > node.val and q.val > node.val:
            node = node.right
        else:
            return node`,
        },
      ],
      complexity: "Binary tree LCA $O(n)$ · BST LCA $O(h)$ · Path Sum III $O(n)$ time, $O(h)$ map",
      problems: [
        { n: 236, name: "Lowest Common Ancestor of a Binary Tree", diff: "Medium", insight: "Node with hits on both sides is the LCA; otherwise pass up the hit." },
        { n: 235, name: "Lowest Common Ancestor of a Binary Search Tree", diff: "Medium", insight: "Walk down until p and q fall on different sides." },
        { n: 437, name: "Path Sum III", diff: "Medium", insight: "Prefix-sum counts along the current root path, with backtracking." },
        { n: 113, name: "Path Sum II", diff: "Medium", insight: "Backtracking with a path list: append, recurse, pop." },
        { n: 863, name: "All Nodes Distance K in Binary Tree", diff: "Medium", insight: "Build parent pointers, BFS k steps from the target." },
        { n: 1644, name: "Lowest Common Ancestor of a Binary Tree II", diff: "Medium", insight: "Targets may be missing: search the whole tree and count how many were found." },
        { n: 2096, name: "Step-By-Step Directions From a Binary Tree Node to Another", diff: "Medium", insight: "Root paths to both, strip the common prefix: 'U' × rest of start path + rest of dest path." },
      ],
      pitfalls: [
        "Returning early when you find p without considering that q may be absent (only safe when both are guaranteed to exist).",
        "Forgetting to decrement the prefix-sum count when backtracking → paths that jump between branches are counted.",
        "Comparing node values instead of node identities when values repeat.",
      ],
    },
    {
      title: "Construction and serialisation",
      intuition: `Preorder tells you **who the root is** (the first value). Inorder tells you **how many nodes are on each side** (everything left of the root's position). Recurse on both halves, consuming preorder left-to-right, and the tree rebuilds itself in $O(n)$ with a value→index map.
Serialisation is the same idea made self-describing: write a preorder that includes \`#\` for every null child. Because the nulls are explicit, the string alone pins down the shape, and deserialising is a preorder that reads tokens one at a time.`,
      visuals: ["build-tree"],
      recognize: [
        "\"Construct the tree from traversal(s)\" — find which traversal reveals the root and which reveals subtree sizes.",
        "\"Serialize / encode a tree\", \"find duplicate subtrees\", \"is t a subtree of s?\" → canonical string per subtree.",
        "Building a tree from a description list (parent, child, isLeft) → hash map of nodes + set of children to find the root.",
      ],
      keyIdeas: [
        "Preorder + inorder: root from preorder's front; build **left before right**.",
        "Postorder + inorder: root from postorder's **back**; build **right before left**.",
        "Preorder + postorder determine the tree only if every node has 0 or 2 children (LC 889 returns any valid one).",
        "Find Duplicate Subtrees: serialise each subtree in postorder, count strings in a map (or map them to integer ids for $O(n)$).",
        "BST from preorder alone: pass an upper bound down; each value is consumed while it fits — $O(n)$.",
      ],
      templates: [
        {
          title: "Serialize / deserialize with explicit nulls (preorder)",
          code: `class Codec:
    def serialize(self, root):
        out = []
        def dfs(node):
            if not node:
                out.append("#")
                return
            out.append(str(node.val))
            dfs(node.left)
            dfs(node.right)
        dfs(root)
        return ",".join(out)

    def deserialize(self, data):
        tokens = iter(data.split(","))
        def build():
            t = next(tokens)
            if t == "#":
                return None
            node = TreeNode(int(t))
            node.left = build()
            node.right = build()
            return node
        return build()`,
        },
      ],
      complexity: "Time $O(n)$ with a value→index map ($O(n^2)$ if you search inorder each time) · Space $O(n)$",
      problems: [
        { n: 105, name: "Construct Binary Tree from Preorder and Inorder Traversal", diff: "Medium", insight: "Preorder gives roots; inorder index splits left/right." },
        { n: 106, name: "Construct Binary Tree from Inorder and Postorder Traversal", diff: "Medium", insight: "Roots from the back of postorder; build right first." },
        { n: 1008, name: "Construct Binary Search Tree from Preorder Traversal", diff: "Medium", insight: "Pass an upper bound; consume values while they fit." },
        { n: 297, name: "Serialize and Deserialize Binary Tree", diff: "Hard", insight: "Preorder with `#` for nulls; deserialize with an iterator." },
        { n: 652, name: "Find Duplicate Subtrees", diff: "Medium", insight: "Postorder serialisation per subtree, count in a hash map." },
        { n: 572, name: "Subtree of Another Tree", diff: "Easy", insight: "Compare serialisations (with null markers and delimiters) or check `same(s, t)` at each node." },
      ],
      pitfalls: [
        "Serialising without null markers → different trees give the same string.",
        "Without delimiters, `1,23` and `12,3` collide in subtree matching — always separate tokens.",
        "Searching inorder with `.index()` inside the recursion makes it $O(n^2)$.",
      ],
    },
  ],
};

const TRIES: Topic = {
  id: "tries",
  name: "Tries",
  part: 3,
  color: "var(--t-cx)",
  blurb: "A tree keyed by characters (or bits): shared prefixes are stored once, and prefix queries cost the length of the query, not the number of words.",
  bigPicture: `A **trie** stores strings as paths from the root: each edge is one character, and a node marks whether a word ends there. Words that share a prefix share the path.
That gives three superpowers a hash set lacks:
- **Prefix queries** (\`startsWith\`, autocomplete, "replace with shortest root") in $O(L)$.
- **Pruned searches**: when a DFS over a grid or a pattern leaves the trie, every word with that prefix is ruled out at once (Word Search II).
- **Bitwise tries**: store numbers bit by bit (MSB first) to answer "maximum XOR with x" greedily in $O(\\text{bits})$.
In Python a node is usually a \`dict\` of children plus an end marker (\`"$"\` key or a stored word); for lowercase letters an array of 26 also works.`,
  sections: [
    {
      title: "Trie basics: insert, search, startsWith",
      intuition: `Insert walks the word one character at a time, creating any missing child, then marks the last node as a word end. Search walks the same way and fails the moment an edge is missing.
The end mark is essential: after inserting "cart", the path c→a→r exists, but "car" is only a word if its node is marked. That one bit separates \`search\` from \`startsWith\`.`,
      visuals: ["trie-build"],
      recognize: [
        "Many queries of the form \"does any word start with…\", \"autocomplete\", \"shortest root that prefixes this word\".",
        "A dictionary of words is matched against **positions in a text** (every suffix walks the trie).",
        "Hash-set solutions would need to hash every prefix separately ($O(L^2)$ per word).",
      ],
      keyIdeas: [
        "Store the whole word at its end node (`node['$'] = word`) — saves rebuilding strings during DFS.",
        "Store counts on nodes (`node['#'] += 1`) to answer \"how many words have this prefix\" in $O(L)$.",
        "Search Suggestions: walk the prefix, then DFS children in lexicographic order collecting up to 3 words (or keep the top-3 list on each node).",
        "Replace Words: for each word, walk the trie and stop at the **first** end mark.",
        "Space is $O(\\text{total characters})$ nodes; with `dict` children it's sparse and fine for LeetCode limits.",
      ],
      templates: [
        {
          title: "Dict-of-dicts trie",
          code: `class Trie:
    def __init__(self):
        self.root = {}

    def insert(self, word):
        node = self.root
        for ch in word:
            node = node.setdefault(ch, {})
        node["$"] = word

    def _walk(self, s):
        node = self.root
        for ch in s:
            if ch not in node:
                return None
            node = node[ch]
        return node

    def search(self, word):
        node = self._walk(word)
        return node is not None and "$" in node

    def startsWith(self, prefix):
        return self._walk(prefix) is not None`,
        },
      ],
      complexity: "Insert / search $O(L)$ · Space $O(\\Sigma L)$ over all words",
      problems: [
        { n: 208, name: "Implement Trie (Prefix Tree)", diff: "Medium", insight: "Children map + end flag; `startsWith` ignores the flag." },
        { n: 648, name: "Replace Words", diff: "Medium", insight: "Walk each word, stop at the first end mark." },
        { n: 1268, name: "Search Suggestions System", diff: "Medium", insight: "Walk prefix; DFS in sorted order for 3 words (or sort + binary search)." },
        { n: 720, name: "Longest Word in Dictionary", diff: "Medium", insight: "DFS only through nodes that are word ends." },
        { n: 677, name: "Map Sum Pairs", diff: "Medium", insight: "Keep a running sum on every node of the path (adjust by the delta on overwrite)." },
        { n: 745, name: "Prefix and Suffix Search", diff: "Hard", insight: "Insert `suffix + '#' + word` for every suffix; query `suf + '#' + pre`." },
      ],
      pitfalls: [
        "Forgetting the end marker — prefixes are then reported as words.",
        "Using the end-marker key as a child (e.g. iterating `node.items()` without skipping `\"$\"`).",
      ],
    },
    {
      title: "Trie + DFS: wildcards and Word Search II",
      intuition: `A wildcard \`.\` means "any child": the search becomes a DFS that branches at dots and backtracks on dead ends. Fixed letters still follow exactly one edge, so the trie prunes almost everything.
Word Search II flips it around: run a DFS on the **grid**, and move through the trie in lockstep. The moment the current grid path isn't a prefix of any word, stop — one check prunes every dictionary word at once, instead of searching the grid separately for each word.`,
      visuals: ["trie-wildcard"],
      recognize: [
        "\"Find all dictionary words in a grid / board\".",
        "Patterns with wildcards (`.`, `?`) against a fixed dictionary.",
        "\"Concatenated words\", \"word break with a dictionary\" where prefixes of the remaining string must be checked repeatedly.",
      ],
      keyIdeas: [
        "Word Search II: carry the trie node in the DFS; on reaching `node['$']`, record the word and **delete the mark** to avoid duplicates.",
        "Prune: after exploring a child, if it has become empty, remove it from its parent — later DFS paths stop even sooner.",
        "Mark grid cells visited in place (`board[r][c] = '#'`) and restore them on the way back.",
        "Wildcard search worst case is the whole trie; that's why LC 211 limits the number of dots.",
        "Concatenated Words: DP over each word where `dp[i]` = prefix `w[:i]` splits into dictionary words, walking the trie from each `i`.",
      ],
      templates: [
        {
          title: "Word Search II",
          code: `def findWords(board, words):
    root = {}
    for w in words:
        node = root
        for ch in w:
            node = node.setdefault(ch, {})
        node["$"] = w
    R, C, found = len(board), len(board[0]), []

    def dfs(r, c, parent):
        ch = board[r][c]
        node = parent[ch]
        if "$" in node:
            found.append(node.pop("$"))      # record once
        board[r][c] = "#"
        for nr, nc in ((r+1, c), (r-1, c), (r, c+1), (r, c-1)):
            if 0 <= nr < R and 0 <= nc < C and board[nr][nc] in node:
                dfs(nr, nc, node)
        board[r][c] = ch
        if not node:                         # prune empty branch
            parent.pop(ch)

    for r in range(R):
        for c in range(C):
            if board[r][c] in root:
                dfs(r, c, root)
    return found`,
        },
      ],
      complexity: "Word Search II: roughly $O(R \\cdot C \\cdot 4 \\cdot 3^{L-1})$ worst case, far less with pruning · Space $O(\\Sigma L)$",
      problems: [
        { n: 211, name: "Design Add and Search Words Data Structure", diff: "Medium", insight: "DFS branching on `.`; fixed letters follow one edge." },
        { n: 212, name: "Word Search II", diff: "Hard", insight: "Grid DFS walking the trie; pop end marks and prune empty nodes." },
        { n: 472, name: "Concatenated Words", diff: "Hard", insight: "Word-break DP per word, using the trie (or a set) of shorter words." },
        { n: 336, name: "Palindrome Pairs", diff: "Hard", insight: "Trie of reversed words; at each split check the remaining part is a palindrome." },
        { n: 1032, name: "Stream of Characters", diff: "Hard", insight: "Trie of **reversed** words; walk the recent stream backwards." },
      ],
      pitfalls: [
        "Not restoring the board cell after DFS → later searches see `#`.",
        "Recording the same word twice in Word Search II (found via two paths) — remove the mark when found.",
      ],
    },
    {
      title: "Bitwise tries for XOR problems",
      intuition: `Write each number in binary, most significant bit first, and insert it into a trie with two children per node (0 and 1). To maximise \`x XOR y\`, walk the trie choosing the **opposite** bit of \`x\` whenever that child exists: a 1 in bit $b$ is worth more than all lower bits together ($2^b > 2^{b-1} + \\dots + 1$), so greedy is optimal.
Each query costs one step per bit, so all pairs are handled in $O(n \\cdot B)$ instead of $O(n^2)$.`,
      visuals: ["xor-trie"],
      recognize: [
        "\"Maximum XOR\" of a pair, of a number with an array element, or of subarrays (via prefix XORs).",
        "Queries with an extra constraint (element ≤ m) → sort queries and numbers, insert offline.",
        "Counting pairs with XOR < k → store counts on nodes and sum whole subtrees at each step.",
      ],
      keyIdeas: [
        "Fix the bit width (e.g. 31 or 32 for LeetCode ints) so every number has the same depth.",
        "Max subarray XOR: insert prefix XORs; query each prefix against earlier ones (`p[j] ^ p[i]` = XOR of `a[i:j]`).",
        "Offline queries (LC 1707): sort by limit, insert numbers ≤ limit as you go, then query.",
        "Counts on nodes allow deletion (decrement) for sliding-window variants.",
      ],
      templates: [
        {
          title: "Maximum XOR of two numbers",
          code: `def findMaximumXOR(nums):
    B = max(nums).bit_length()
    root, best = {}, 0
    for x in nums:
        node = root
        for b in range(B - 1, -1, -1):
            node = node.setdefault((x >> b) & 1, {})
    for x in nums:
        node, cur = root, 0
        for b in range(B - 1, -1, -1):
            bit = (x >> b) & 1
            if 1 - bit in node:
                cur |= 1 << b
                node = node[1 - bit]
            else:
                node = node[bit]
        best = max(best, cur)
    return best`,
        },
      ],
      complexity: "Time $O(n \\cdot B)$ · Space $O(n \\cdot B)$",
      problems: [
        { n: 421, name: "Maximum XOR of Two Numbers in an Array", diff: "Medium", insight: "Greedy opposite-bit walk in a bitwise trie." },
        { n: 1707, name: "Maximum XOR With an Element From Array", diff: "Hard", insight: "Sort queries by limit; insert numbers offline as the limit grows." },
        { n: 1803, name: "Count Pairs With XOR in a Range", diff: "Hard", insight: "count(< high+1) − count(< low) using subtree counts on trie nodes." },
        { n: 2935, name: "Maximum Strong Pair XOR II", diff: "Hard", insight: "Sort; sliding window with insert/delete counts in the trie." },
      ],
      pitfalls: [
        "Inconsistent bit widths between numbers → paths of different lengths.",
        "Querying before anything is inserted (empty root) — insert first or guard the walk.",
      ],
    },
  ],
};

const GRAPH_TRAVERSAL: Topic = {
  id: "graph-traversal",
  name: "Graph BFS & DFS",
  part: 3,
  color: "var(--t-orth)",
  blurb: "Grids, word ladders, social networks: build the neighbour function, keep a visited set, and choose DFS for reachability or BFS for fewest steps.",
  bigPicture: `A graph problem becomes routine once you can answer three questions:
- **What are the nodes and edges?** Explicit (edge list → adjacency list), implicit (grid cells with 4 neighbours, words differing by one letter, lock combinations), or **states** (cell + keys held, cell + obstacles removed).
- **Do I need fewest steps?** Then **BFS** — it explores in order of distance, so the first time you reach a node is the shortest path (when every edge costs 1). Otherwise DFS or BFS both work for reachability and components.
- **How do I avoid revisiting?** A \`visited\` set (or mutate the grid), marked **when you enqueue/push**, not when you pop.
Both run in $O(V + E)$; for a grid that is $O(R \\cdot C)$.`,
  sections: [
    {
      title: "Representations, visited sets and grid DFS (flood fill)",
      intuition: `Flood fill is DFS on an implicit graph: from a land cell, visit every land neighbour, and theirs, until the whole connected piece is marked. Counting how many times you have to **start** a new flood gives the number of components (islands).
Some problems are easier backwards: instead of asking "can this cell reach the border/ocean?" for every cell, flood **from** the border once and see what it touches (Surrounded Regions, Pacific Atlantic, Number of Enclaves).`,
      visuals: ["grid-islands"],
      recognize: [
        "Grids of 0/1 or characters with \"connected\", \"region\", \"island\", \"enclosed\", \"flows to\".",
        "\"How many groups / components\" in an explicit graph (provinces, friend circles).",
        "\"Copy this graph\" → DFS/BFS with a map old → new node.",
        "Conditions that depend on reaching a border → **reverse**: start from the border.",
      ],
      keyIdeas: [
        "Adjacency list from edges: `g = defaultdict(list); for u, v in edges: g[u].append(v); g[v].append(u)`.",
        "Direction arrays `((1,0),(-1,0),(0,1),(0,-1))` keep grid code short; add diagonals when the problem says 8-connected.",
        "Mark visited **before** recursing/enqueueing to avoid duplicates.",
        "Recursion depth can reach $R \\cdot C$; Python's limit is ~1000 by default — prefer an explicit stack or BFS for big grids.",
        "Pacific Atlantic: two floods from the two coasts moving **uphill**; the answer is the intersection.",
        "Union-Find is an alternative for components, and the right tool when edges arrive over time (see Union-Find).",
      ],
      templates: [
        {
          title: "Iterative grid DFS (no recursion limit)",
          code: `def flood(grid, sr, sc):
    R, C = len(grid), len(grid[0])
    stack, size = [(sr, sc)], 0
    grid[sr][sc] = "#"                       # mark on push
    while stack:
        r, c = stack.pop()
        size += 1
        for nr, nc in ((r+1, c), (r-1, c), (r, c+1), (r, c-1)):
            if 0 <= nr < R and 0 <= nc < C and grid[nr][nc] == "1":
                grid[nr][nc] = "#"
                stack.append((nr, nc))
    return size`,
        },
        {
          title: "Clone Graph (map old → new)",
          code: `def cloneGraph(node):
    if not node:
        return None
    copy = {node: Node(node.val)}
    stack = [node]
    while stack:
        cur = stack.pop()
        for nb in cur.neighbors:
            if nb not in copy:
                copy[nb] = Node(nb.val)
                stack.append(nb)
            copy[cur].neighbors.append(copy[nb])
    return copy[node]`,
        },
      ],
      complexity: "Time $O(V + E)$, grids $O(R \\cdot C)$ · Space $O(V)$",
      problems: [
        { n: 200, name: "Number of Islands", diff: "Medium", insight: "Count how many floods you start." },
        { n: 695, name: "Max Area of Island", diff: "Medium", insight: "Flood returns the size of the component." },
        { n: 130, name: "Surrounded Regions", diff: "Medium", insight: "Flood from border `O`s first; flip the rest." },
        { n: 417, name: "Pacific Atlantic Water Flow", diff: "Medium", insight: "Two reverse floods (uphill) from each ocean; intersect." },
        { n: 1020, name: "Number of Enclaves", diff: "Medium", insight: "Sink border-connected land, count what's left." },
        { n: 547, name: "Number of Provinces", diff: "Medium", insight: "Components in an adjacency matrix: DFS or Union-Find." },
        { n: 133, name: "Clone Graph", diff: "Medium", insight: "Hash map old → clone doubles as the visited set." },
        { n: 934, name: "Shortest Bridge", diff: "Medium", insight: "DFS to mark one island, then multi-source BFS from it to the other." },
      ],
      pitfalls: [
        "Marking visited on pop instead of push → the same cell enters the stack many times.",
        "Mixing up `r < R` and `c < C` on non-square grids.",
        "Character vs integer grids: `'1'` is not `1`.",
      ],
    },
    {
      title: "BFS for fewest steps: multi-source and state-space BFS",
      intuition: `BFS processes nodes in waves: everything at distance 0, then 1, then 2… so the first time a node is reached, that's its shortest distance (unit weights). Running the \`for _ in range(len(q))\` loop makes each wave explicit, which is how you count minutes, levels or moves.
**Multi-source BFS** puts every source in the queue at distance 0 — as if one super-source connected to all of them. It answers "distance to the **nearest** source" for every cell in one pass.
When the problem has extra memory (keys collected, walls you may still break), the **node is the state** \`(r, c, extra)\` and the visited set is over states.`,
      visuals: ["multi-source-bfs"],
      recognize: [
        "\"Minimum number of steps / moves / minutes / transformations\" with equal-cost moves.",
        "\"Distance to the nearest X\" for every cell → multi-source BFS from all X.",
        "Transformations of a string or lock code by one small change per step (Word Ladder, Open the Lock).",
        "A constraint you must remember along the path (keys, eliminations) → BFS over `(position, state)`.",
      ],
      keyIdeas: [
        "Store distance in the queue `(node, d)` or process level by level and count waves.",
        "Word Ladder: neighbours via wildcard buckets (`h*t` → hot, hit…) avoid comparing all pairs; bidirectional BFS halves the depth.",
        "Grid with weights 0 and 1 → **0-1 BFS** with a deque (push-front for 0, push-back for 1); general weights → Dijkstra (see Shortest paths).",
        "Visited over states: `seen = set((r, c, mask))` — the state space size is the real complexity.",
        "Shortest path in a binary matrix uses 8 directions; check the start and end cells first.",
      ],
      templates: [
        {
          title: "Multi-source BFS distances (01 Matrix)",
          code: `from collections import deque

def updateMatrix(mat):
    R, C = len(mat), len(mat[0])
    dist = [[-1] * C for _ in range(R)]
    q = deque()
    for r in range(R):
        for c in range(C):
            if mat[r][c] == 0:
                dist[r][c] = 0
                q.append((r, c))
    while q:
        r, c = q.popleft()
        for nr, nc in ((r+1, c), (r-1, c), (r, c+1), (r, c-1)):
            if 0 <= nr < R and 0 <= nc < C and dist[nr][nc] == -1:
                dist[nr][nc] = dist[r][c] + 1
                q.append((nr, nc))
    return dist`,
        },
        {
          title: "BFS over states (grid + obstacles you may remove)",
          code: `def shortestPath(grid, k):
    R, C = len(grid), len(grid[0])
    q = deque([(0, 0, k, 0)])               # r, c, removals left, steps
    seen = {(0, 0, k)}
    while q:
        r, c, left, d = q.popleft()
        if (r, c) == (R - 1, C - 1):
            return d
        for nr, nc in ((r+1, c), (r-1, c), (r, c+1), (r, c-1)):
            if 0 <= nr < R and 0 <= nc < C:
                nl = left - grid[nr][nc]
                if nl >= 0 and (nr, nc, nl) not in seen:
                    seen.add((nr, nc, nl))
                    q.append((nr, nc, nl, d + 1))
    return -1`,
        },
      ],
      complexity: "Time $O(V + E)$ — over states: $O(\\#\\text{states} \\times \\text{moves})$ · Space $O(\\#\\text{states})$",
      problems: [
        { n: 994, name: "Rotting Oranges", diff: "Medium", insight: "All rotten oranges start the queue; count BFS waves." },
        { n: 542, name: "01 Matrix", diff: "Medium", insight: "Multi-source BFS from every 0." },
        { n: 1091, name: "Shortest Path in Binary Matrix", diff: "Medium", insight: "8-direction BFS; blocked start or end → -1." },
        { n: 752, name: "Open the Lock", diff: "Medium", insight: "Nodes are 4-digit strings; 8 neighbours each; deadends pre-marked as visited." },
        { n: 127, name: "Word Ladder", diff: "Hard", insight: "Wildcard buckets for neighbours; bidirectional BFS for speed." },
        { n: 1293, name: "Shortest Path in a Grid with Obstacles Elimination", diff: "Hard", insight: "State = (r, c, eliminations left)." },
        { n: 864, name: "Shortest Path to Get All Keys", diff: "Hard", insight: "State = (r, c, keys bitmask); goal when mask is full." },
      ],
      pitfalls: [
        "Running DFS and taking the min over paths — exponential and often wrong with a visited set.",
        "Marking visited on pop → nodes enqueued many times, TLE on big grids.",
        "Visited keyed on position only when the state includes more (keys, eliminations) → misses valid paths.",
      ],
    },
    {
      title: "Cycle detection and bipartite (2-colouring)",
      intuition: `A graph is **bipartite** if you can colour nodes with two colours so every edge joins different colours. BFS/DFS colours each newly seen neighbour with the opposite colour; if an edge ever joins two same-coloured nodes, there's an **odd cycle** and it's impossible.
For **directed** cycles, colour nodes white (unseen), grey (on the current DFS path) and black (finished). Reaching a grey node means you walked back into your own path — a cycle. Black nodes are safe to skip forever. (Topological sort is the BFS alternative — see its own topic.)`,
      visuals: ["bipartite-color"],
      recognize: [
        "\"Split into two groups so that no conflicting pair is in the same group\" → bipartite check.",
        "\"Can all courses / tasks be finished?\", \"is there a deadlock / infinite loop?\" → directed cycle detection.",
        "\"Which nodes are safe (never reach a cycle)?\" → 3-colour DFS, safe = black.",
        "Undirected cycle: an edge to a visited node that isn't your parent (or Union-Find finding an edge inside one set).",
      ],
      keyIdeas: [
        "Run the colouring from **every** uncoloured node — the graph may be disconnected.",
        "Bipartite ⇔ no odd-length cycle; trees and even cycles are bipartite.",
        "Directed 3-colour DFS: `state[u] = 1` on entry, `2` on exit; edge to a `1` node → cycle.",
        "Undirected DFS: pass the parent so the edge you came along isn't mistaken for a cycle.",
        "Keys and Rooms / reachability questions are a single DFS from node 0, then check `len(seen) == n`.",
      ],
      templates: [
        {
          title: "Directed cycle detection / safe nodes (3 colours)",
          code: `def eventualSafeNodes(graph):
    n = len(graph)
    state = [0] * n          # 0 unseen, 1 on path, 2 safe
    def safe(u):
        if state[u]:
            return state[u] == 2
        state[u] = 1
        for v in graph[u]:
            if not safe(v):
                return False  # leaves u grey = on a cycle
        state[u] = 2
        return True
    return [u for u in range(n) if safe(u)]`,
        },
        {
          title: "Bipartite with DFS colouring",
          code: `def isBipartite(graph):
    color = {}
    def dfs(u, c):
        color[u] = c
        for v in graph[u]:
            if v in color:
                if color[v] == c:
                    return False
            elif not dfs(v, 1 - c):
                return False
        return True
    return all(u in color or dfs(u, 0) for u in range(len(graph)))`,
        },
      ],
      complexity: "Time $O(V + E)$ · Space $O(V)$",
      problems: [
        { n: 785, name: "Is Graph Bipartite?", diff: "Medium", insight: "2-colour with BFS/DFS from every uncoloured node." },
        { n: 886, name: "Possible Bipartition", diff: "Medium", insight: "Build the dislike graph, then the bipartite check." },
        { n: 802, name: "Find Eventual Safe States", diff: "Medium", insight: "3-colour DFS; nodes that finish black are safe." },
        { n: 841, name: "Keys and Rooms", diff: "Medium", insight: "One DFS from room 0; all visited?" },
        { n: 1971, name: "Find if Path Exists in Graph", diff: "Easy", insight: "Plain BFS/DFS reachability (or Union-Find)." },
        { n: 261, name: "Graph Valid Tree", diff: "Medium", insight: "Exactly n−1 edges and connected (no cycle).", slug: "graph-valid-tree" },
      ],
      pitfalls: [
        "Treating the edge back to the parent as a cycle in undirected DFS.",
        "Using a single visited set for directed cycle detection — you need \"on current path\" vs \"finished\".",
        "Checking only the component containing node 0.",
      ],
    },
  ],
};

export const TOPICS: Topic[] = [TREES, TRIES, GRAPH_TRAVERSAL];
