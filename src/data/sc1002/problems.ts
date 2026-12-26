import type { AiProblem } from "@/lib/sc1002/types";

// Original problems in HackerEarth stdin/stdout format. `npm run check:sc1002` runs every reference solution.
export const PROBLEMS: AiProblem[] = [
  {
    slug: "ai-next-word",
    title: "Predict the next word",
    difficulty: "easy",
    topic: "chatgpt-agi",
    statement: "Build the smallest possible language model. Given a text and a query word, print the word that most often comes straight after the query word.\nIf several words are tied, print the one that comes first alphabetically. If the query word is never followed by anything, print `NONE`.",
    inputFormat: "Line 1: the text, lowercase words separated by spaces.\nLine 2: the query word.",
    outputFormat: "One word, or `NONE`.",
    constraints: "1 to 1000 words.",
    samples: [{ input: "the cat sat on the mat the cat ran\nthe", output: "cat", explanation: "“the” is followed by cat, mat, cat. “cat” wins with 2." }],
    tests: [
      { input: "a b a c a b\na", output: "b" },
      { input: "x y x z\nx", output: "y" },
      { input: "one two three\nthree", output: "NONE" },
      { input: "one two three\nsix", output: "NONE" },
      { input: "go go go stop\ngo", output: "go" },
      { input: "b z b a b z b a\nb", output: "a" },
    ],
    starter: `text = input().split()
query = input().strip()
# count the words that follow query
`,
    reference: `from collections import Counter
text = input().split()
query = input().strip()
follows = Counter(b for a, b in zip(text, text[1:]) if a == query)
if not follows:
    print("NONE")
else:
    print(min(follows, key=lambda w: (-follows[w], w)))
`,
  },
  {
    slug: "ai-softmax",
    title: "Softmax with temperature",
    difficulty: "easy",
    topic: "chatgpt-agi",
    statement: "A language model gives each candidate token a score. Convert the scores into probabilities: divide each score by the temperature `T`, take e to that power, then divide by the total.",
    inputFormat: "Line 1: the temperature T.\nLine 2: the scores, separated by spaces.",
    outputFormat: "The probabilities in order, each with 3 decimal places, separated by spaces.",
    constraints: "T > 0. 1 to 50 scores between -20 and 20.",
    samples: [{ input: "1\n0 0", output: "0.500 0.500", explanation: "Equal scores give equal probabilities." }],
    tests: [
      { input: "1\n2 1 0.1", output: "0.659 0.242 0.099" },
      { input: "0.5\n2 1 0.1", output: "0.864 0.117 0.019" },
      { input: "10\n2 1 0.1", output: "0.366 0.331 0.303" },
      { input: "1\n5", output: "1.000" },
      { input: "2\n-1 0 1 2", output: "0.102 0.167 0.276 0.455" },
      { input: "0.2\n1 1 2", output: "0.007 0.007 0.987" },
    ],
    starter: `import math
T = float(input())
scores = list(map(float, input().split()))
# print the probabilities
`,
    reference: `import math
T = float(input())
scores = list(map(float, input().split()))
exps = [math.exp(s / T) for s in scores]
total = sum(exps)
print(" ".join(f"{e / total:.3f}" for e in exps))
`,
  },
  {
    slug: "ai-knn",
    title: "k-nearest neighbours",
    difficulty: "medium",
    topic: "ml-basics",
    statement: "Classify a point by a vote of its `k` nearest training points, using straight-line distance.\nIf two training points are equally far away, the one given earlier in the input counts as nearer. If the vote is tied, print the label that comes first alphabetically.",
    inputFormat: "Line 1: n and k.\nNext n lines: x y label.\nLast line: the x and y to classify.",
    outputFormat: "The predicted label.",
    constraints: "1 ≤ k ≤ n ≤ 1000. Coordinates are integers. Labels have no spaces.",
    samples: [{ input: "3 1\n0 0 red\n5 5 blue\n9 9 blue\n1 1", output: "red", explanation: "The nearest point to (1, 1) is (0, 0)." }],
    tests: [
      { input: "5 3\n1 1 a\n2 2 a\n8 8 b\n9 9 b\n7 7 b\n6 6", output: "b" },
      { input: "4 4\n0 0 z\n1 0 z\n5 5 m\n6 5 m\n3 3", output: "m" },
      { input: "3 1\n0 0 left\n4 0 right\n9 9 far\n2 0", output: "left" },
      { input: "1 1\n5 5 only\n0 0", output: "only" },
      { input: "6 3\n-1 -1 cold\n-2 -2 cold\n-3 -1 cold\n4 4 hot\n5 5 hot\n6 4 hot\n0 0", output: "cold" },
      { input: "5 5\n0 0 p\n1 1 q\n2 2 q\n3 3 p\n4 4 q\n9 9", output: "q" },
    ],
    starter: `n, k = map(int, input().split())
points = []
for _ in range(n):
    x, y, label = input().split()
    points.append((int(x), int(y), label))
px, py = map(int, input().split())
# find the k nearest and vote
`,
    reference: `from collections import Counter
n, k = map(int, input().split())
points = []
for _ in range(n):
    x, y, label = input().split()
    points.append((int(x), int(y), label))
px, py = map(int, input().split())
points.sort(key=lambda p: (p[0] - px) ** 2 + (p[1] - py) ** 2)
votes = Counter(p[2] for p in points[:k])
print(min(votes, key=lambda l: (-votes[l], l)))
`,
  },
  {
    slug: "ai-classifier-report",
    title: "Classifier report",
    difficulty: "easy",
    topic: "ml-basics",
    statement: "Given the true labels and a model's predictions (1 is positive), print its accuracy, precision and recall.\nIf a division would be by zero, that value is 0.",
    inputFormat: "Line 1: the true labels.\nLine 2: the predicted labels.",
    outputFormat: "Three lines: `accuracy A`, `precision P`, `recall R`, each to 2 decimal places.",
    constraints: "1 to 1000 labels, each 0 or 1.",
    samples: [{ input: "1 1 0 0\n1 0 0 0", output: "accuracy 0.75\nprecision 1.00\nrecall 0.50", explanation: "TP = 1, FP = 0, FN = 1." }],
    tests: [
      { input: "1 1 1 0 0 0\n1 1 0 1 0 0", output: "accuracy 0.67\nprecision 0.67\nrecall 0.67" },
      { input: "0 0 0 0 1\n0 0 0 0 0", output: "accuracy 0.80\nprecision 0.00\nrecall 0.00" },
      { input: "0 0 0\n0 0 0", output: "accuracy 1.00\nprecision 0.00\nrecall 0.00" },
      { input: "1 1 1\n1 1 1", output: "accuracy 1.00\nprecision 1.00\nrecall 1.00" },
      { input: "1 0 1 0\n0 1 0 1", output: "accuracy 0.00\nprecision 0.00\nrecall 0.00" },
      { input: "1 1 1 1 1 0 0 0\n1 1 1 1 0 1 1 0", output: "accuracy 0.62\nprecision 0.67\nrecall 0.80" },
    ],
    starter: `truth = list(map(int, input().split()))
pred = list(map(int, input().split()))
# count TP, FP, FN
`,
    reference: `truth = list(map(int, input().split()))
pred = list(map(int, input().split()))
pairs = list(zip(truth, pred))
tp = pairs.count((1, 1))
fp = pairs.count((0, 1))
fn = pairs.count((1, 0))
right = sum(t == p for t, p in pairs)
def div(a, b):
    return a / b if b else 0
print(f"accuracy {right / len(pairs):.2f}")
print(f"precision {div(tp, tp + fp):.2f}")
print(f"recall {div(tp, tp + fn):.2f}")
`,
  },
  {
    slug: "ai-gradient-descent",
    title: "Fit a line by gradient descent",
    difficulty: "medium",
    topic: "deep-learning",
    statement: "Fit `y = w * x + b` with full-batch gradient descent. Start with w = 0 and b = 0.\nIn each step, find the error `e = w * x + b - y` for every point. The gradients of the mean squared error are the averages of `2 * e * x` (for w) and `2 * e` (for b). Work out both gradients first, then update both.",
    inputFormat: "Line 1: the number of steps and the learning rate.\nLine 2: the x values.\nLine 3: the y values.",
    outputFormat: "w and b, each to 3 decimal places, separated by a space.",
    constraints: "0 to 2000 steps. 1 to 100 points.",
    samples: [{ input: "1 0.1\n1\n2", output: "0.400 0.400", explanation: "e = -2, so both gradients are -4, and each value rises by 0.1 × 4." }],
    tests: [
      { input: "0 0.1\n1 2\n3 4", output: "0.000 0.000" },
      { input: "1 0.1\n1 2 3\n2 4 6", output: "1.867 0.800" },
      { input: "2 0.1\n1 2\n3 5", output: "1.710 1.050" },
      { input: "1000 0.1\n0 1 2\n1 3 5", output: "2.000 1.000" },
      { input: "2000 0.05\n1 2 3 4\n5 7 9 11", output: "2.000 3.000" },
      { input: "50 0.01\n2 4 6\n1 2 3", output: "0.481 0.090" },
    ],
    starter: `steps, rate = input().split()
steps, rate = int(steps), float(rate)
xs = list(map(float, input().split()))
ys = list(map(float, input().split()))
w = b = 0.0
# repeat: errors, both gradients, both updates
print(f"{w:.3f} {b:.3f}")
`,
    reference: `steps, rate = input().split()
steps, rate = int(steps), float(rate)
xs = list(map(float, input().split()))
ys = list(map(float, input().split()))
w = b = 0.0
n = len(xs)
for _ in range(steps):
    errors = [w * x + b - y for x, y in zip(xs, ys)]
    gw = sum(2 * e * x for e, x in zip(errors, xs)) / n
    gb = sum(2 * e for e in errors) / n
    w -= rate * gw
    b -= rate * gb
print(f"{w:.3f} {b:.3f}")
`,
  },
  {
    slug: "ai-dense-layer",
    title: "A layer of neurons",
    difficulty: "easy",
    topic: "deep-learning",
    statement: "Compute the output of one layer of ReLU neurons. For each neuron, take the weighted sum of the inputs, add its bias, and replace a negative result with 0.",
    inputFormat: "Line 1: the input values (integers).\nLine 2: m, the number of neurons.\nNext m lines: the neuron's weights followed by its bias (integers).",
    outputFormat: "The m outputs, separated by spaces.",
    constraints: "1 to 50 inputs, 1 to 50 neurons.",
    samples: [{ input: "1 2\n2\n3 -1 1\n-1 -1 0", output: "2 0", explanation: "3 - 2 + 1 = 2. The second neuron gives -3, so 0." }],
    tests: [
      { input: "1 1 1\n1\n1 1 1 -2", output: "1" },
      { input: "0 0\n3\n5 5 4\n5 5 -4\n5 5 0", output: "4 0 0" },
      { input: "-2\n2\n-3 0\n3 0", output: "6 0" },
      { input: "2 3\n2\n0 0 0\n10 -5 1", output: "0 6" },
      { input: "4\n4\n1 0\n-1 5\n2 -8\n1 -5", output: "4 1 0 0" },
      { input: "1 2 3 4\n2\n1 -1 1 -1 2\n1 0 0 1 -1", output: "0 4" },
    ],
    starter: `x = list(map(int, input().split()))
m = int(input())
# read each neuron and compute its output
`,
    reference: `x = list(map(int, input().split()))
m = int(input())
out = []
for _ in range(m):
    *w, b = map(int, input().split())
    out.append(max(0, sum(wi * xi for wi, xi in zip(w, x)) + b))
print(*out)
`,
  },
  {
    slug: "ai-perceptron",
    title: "Train a perceptron",
    difficulty: "medium",
    topic: "deep-learning",
    statement: "A perceptron outputs 1 when `w1*x1 + w2*x2 + b > 0`, and 0 otherwise. Start with every value at 0.\nGo through the examples in order. For each one, let `d = target - output`, then add `d*x1` to w1, `d*x2` to w2 and `d` to b. Repeat for the given number of epochs.",
    inputFormat: "Line 1: n and the number of epochs.\nNext n lines: x1 x2 target.",
    outputFormat: "w1, w2 and b, separated by spaces.",
    constraints: "1 ≤ n ≤ 100, up to 100 epochs. All values are integers and targets are 0 or 1.",
    samples: [{ input: "1 1\n2 3 1", output: "2 3 1", explanation: "The output is 0 because 0 is not above 0. So d = 1." }],
    tests: [
      { input: "4 10\n0 0 0\n0 1 0\n1 0 0\n1 1 1", output: "2 1 -2" },
      { input: "4 10\n0 0 0\n0 1 1\n1 0 1\n1 1 1", output: "1 1 0" },
      { input: "2 5\n1 1 0\n2 2 0", output: "0 0 0" },
      { input: "4 6\n0 0 0\n0 1 1\n1 0 1\n1 1 0", output: "-1 0 1" },
      { input: "3 3\n-1 2 1\n3 -1 0\n-2 -2 1", output: "-3 0 2" },
      { input: "2 0\n1 1 1\n2 2 1", output: "0 0 0" },
    ],
    starter: `n, epochs = map(int, input().split())
rows = [tuple(map(int, input().split())) for _ in range(n)]
w1 = w2 = b = 0
# train
print(w1, w2, b)
`,
    reference: `n, epochs = map(int, input().split())
rows = [tuple(map(int, input().split())) for _ in range(n)]
w1 = w2 = b = 0
for _ in range(epochs):
    for x1, x2, target in rows:
        out = 1 if w1 * x1 + w2 * x2 + b > 0 else 0
        d = target - out
        w1 += d * x1
        w2 += d * x2
        b += d
print(w1, w2, b)
`,
  },
  {
    slug: "ai-convolution",
    title: "2D convolution",
    difficulty: "medium",
    topic: "vision",
    statement: "Slide a k × k filter over an n × m image, with no padding and a step of 1. At each position, multiply matching cells and add them up (do not flip the filter). Print the feature map.",
    inputFormat: "Line 1: n, m and k.\nNext n lines: the image.\nNext k lines: the filter.",
    outputFormat: "The feature map, one row per line, values separated by spaces.",
    constraints: "1 ≤ k ≤ n, m ≤ 40. All values are integers.",
    samples: [{ input: "2 3 2\n1 2 3\n4 5 6\n1 0\n0 1", output: "6 8", explanation: "1 + 5 = 6 and 2 + 6 = 8." }],
    tests: [
      { input: "3 4 2\n0 0 9 9\n0 0 9 9\n0 0 9 9\n-1 1\n-1 1", output: "0 18 0\n0 18 0" },
      { input: "3 3 3\n1 1 1\n1 1 1\n1 1 1\n1 2 3\n4 5 6\n7 8 9", output: "45" },
      { input: "2 2 1\n1 2\n3 4\n-2", output: "-2 -4\n-6 -8" },
      { input: "4 4 3\n1 2 3 4\n5 6 7 8\n9 1 2 3\n4 5 6 7\n0 1 0\n1 -4 1\n0 1 0", output: "-9 -9\n18 9" },
      { input: "1 1 1\n7\n3", output: "21" },
      { input: "4 2 2\n1 0\n0 1\n1 1\n0 0\n1 1\n1 1", output: "2\n3\n2" },
    ],
    starter: `n, m, k = map(int, input().split())
img = [list(map(int, input().split())) for _ in range(n)]
ker = [list(map(int, input().split())) for _ in range(k)]
# print the feature map
`,
    reference: `n, m, k = map(int, input().split())
img = [list(map(int, input().split())) for _ in range(n)]
ker = [list(map(int, input().split())) for _ in range(k)]
for r in range(n - k + 1):
    print(*[sum(img[r + i][c + j] * ker[i][j] for i in range(k) for j in range(k)) for c in range(m - k + 1)])
`,
  },
  {
    slug: "ai-max-pool",
    title: "Max pooling",
    difficulty: "easy",
    topic: "vision",
    statement: "Shrink a feature map by replacing each p × p block with its largest value. The blocks do not overlap.",
    inputFormat: "Line 1: n, m and p. Both n and m are multiples of p.\nNext n lines: the feature map.",
    outputFormat: "The pooled map, one row per line, values separated by spaces.",
    constraints: "1 ≤ n, m ≤ 60. All values are integers.",
    samples: [{ input: "2 4 2\n1 3 0 2\n4 2 1 1", output: "4 2", explanation: "The left block's largest value is 4 and the right block's is 2." }],
    tests: [
      { input: "4 4 2\n1 3 0 2\n4 2 1 1\n0 0 5 6\n1 2 7 0", output: "4 2\n2 7" },
      { input: "3 3 3\n1 2 3\n4 9 6\n7 8 5", output: "9" },
      { input: "2 2 1\n1 2\n3 4", output: "1 2\n3 4" },
      { input: "2 2 2\n-5 -2\n-9 -4", output: "-2" },
      { input: "2 6 2\n1 1 2 2 3 3\n1 1 2 2 3 4", output: "1 2 4" },
      { input: "4 2 2\n0 0\n0 0\n5 6\n7 8", output: "0\n8" },
    ],
    starter: `n, m, p = map(int, input().split())
grid = [list(map(int, input().split())) for _ in range(n)]
# print the pooled map
`,
    reference: `n, m, p = map(int, input().split())
grid = [list(map(int, input().split())) for _ in range(n)]
for r in range(0, n, p):
    print(*[max(grid[r + i][c + j] for i in range(p) for j in range(p)) for c in range(0, m, p)])
`,
  },
  {
    slug: "ai-word-search",
    title: "Search by meaning",
    difficulty: "medium",
    topic: "language",
    statement: "Each word has an embedding. Find the word whose vector has the highest cosine similarity to the query word's vector, not counting the query word itself.\nNo two words are tied.",
    inputFormat: "Line 1: n.\nNext n lines: a word followed by its vector.\nLast line: the query word.",
    outputFormat: "The most similar word and its similarity to 3 decimal places, separated by a space.",
    constraints: "2 ≤ n ≤ 200. No vector is all zeros.",
    samples: [{ input: "3\ncat 1 0\ndog 2 0\ncar 0 1\ncat", output: "dog 1.000", explanation: "cat and dog point in exactly the same direction." }],
    tests: [
      { input: "3\nking 9 1 0\nqueen 8 1 1\ndog 0 9 1\nking", output: "queen 0.992" },
      { input: "3\nking 9 1 0\nqueen 8 1 1\ndog 0 9 1\ndog", output: "queen 0.136" },
      { input: "2\na 1 1\nb 3 4\na", output: "b 0.990" },
      { input: "4\nn 0 1\ne 1 0\nne 1 1\nnne 1 3\nn", output: "nne 0.949" },
      { input: "3\nup 1 2\ndown -1 -2\nside 2 -1.5\nup", output: "side -0.179" },
      { input: "3\nbig 100 1\ntiny 0.01 0.02\nmid 3 5\ntiny", output: "mid 0.997" },
    ],
    starter: `import math
n = int(input())
vec = {}
for _ in range(n):
    word, *nums = input().split()
    vec[word] = list(map(float, nums))
query = input().strip()
# find the most similar other word
`,
    reference: `import math
n = int(input())
vec = {}
for _ in range(n):
    word, *nums = input().split()
    vec[word] = list(map(float, nums))
query = input().strip()
def cosine(a, b):
    return sum(x * y for x, y in zip(a, b)) / (math.hypot(*a) * math.hypot(*b))
best = max((w for w in vec if w != query), key=lambda w: cosine(vec[w], vec[query]))
print(best, f"{cosine(vec[best], vec[query]):.3f}")
`,
  },
  {
    slug: "ai-attention",
    title: "Attention for one query",
    difficulty: "medium",
    topic: "language",
    statement: "Compute attention for one query over n tokens. Each token's score is the dot product of the query and its key, divided by the square root of d. Apply softmax to the scores, then print the weighted average of the values.\nEach value is a single number.",
    inputFormat: "Line 1: n and d.\nLine 2: the query (d numbers).\nNext n lines: a key (d numbers) followed by its value.",
    outputFormat: "The result to 3 decimal places.",
    constraints: "1 ≤ n ≤ 100, 1 ≤ d ≤ 16. Scores are between -50 and 50.",
    samples: [{ input: "2 1\n0\n5 10\n9 20", output: "15.000", explanation: "A zero query scores every key 0, so both values count equally." }],
    tests: [
      { input: "3 2\n1 0\n2 0 10\n1 1 5\n0 1 0", output: "7.180" },
      { input: "1 2\n3 4\n1 1 7", output: "7.000" },
      { input: "2 1\n10\n5 1\n1 100", output: "1.000" },
      { input: "2 4\n1 1 1 1\n1 0 0 0 8\n0 0 0 1 4", output: "6.000" },
      { input: "3 1\n1\n1 3\n2 6\n3 9", output: "7.726" },
      { input: "2 2\n2 -1\n1 2 5\n1 1 9", output: "7.679" },
    ],
    starter: `import math
n, d = map(int, input().split())
query = list(map(float, input().split()))
# read keys and values, then compute the weighted average
`,
    reference: `import math
n, d = map(int, input().split())
query = list(map(float, input().split()))
scores, values = [], []
for _ in range(n):
    *key, value = map(float, input().split())
    scores.append(sum(q * k for q, k in zip(query, key)) / math.sqrt(d))
    values.append(value)
exps = [math.exp(s) for s in scores]
total = sum(exps)
print(f"{sum(e / total * v for e, v in zip(exps, values)):.3f}")
`,
  },
  {
    slug: "ai-agent-loop",
    title: "Run an agent's tool calls",
    difficulty: "medium",
    topic: "agents",
    statement: "Carry out the actions an agent asks for. Start with memory equal to 0.\n- `ADD x`: add x to memory\n- `MUL x`: multiply memory by x\n- `FINISH`: print `DONE` and the memory, then stop\n- Any other action: print `ERROR` and the action's name, and carry on\nEvery action except FINISH uses one step, including errors. If the step limit is already used up when another action arrives, print `LIMIT` and stop, even if that action is FINISH. If the actions run out first, print `NO ANSWER`.",
    inputFormat: "Line 1: the step limit.\nLine 2: n, the number of actions.\nNext n lines: one action each.",
    outputFormat: "The lines described above.",
    constraints: "0 to 1000 actions. All numbers are integers.",
    samples: [{ input: "5\n3\nADD 4\nMUL 3\nFINISH", output: "DONE 12", explanation: "(0 + 4) × 3 = 12, using 2 of the 5 steps." }],
    tests: [
      { input: "2\n3\nADD 1\nADD 1\nFINISH", output: "LIMIT" },
      { input: "3\n3\nADD 1\nADD 1\nFINISH", output: "DONE 2" },
      { input: "9\n4\nADD 5\nDELETE all\nMUL 2\nFINISH", output: "ERROR DELETE\nDONE 10" },
      { input: "9\n2\nADD 5\nMUL 2", output: "NO ANSWER" },
      { input: "1\n3\nSEND mail\nADD 1\nFINISH", output: "ERROR SEND\nLIMIT" },
      { input: "4\n0", output: "NO ANSWER" },
      { input: "5\n3\nADD -3\nMUL -4\nFINISH", output: "DONE 12" },
      { input: "5\n2\nFINISH\nADD 1", output: "DONE 0" },
    ],
    starter: `limit = int(input())
n = int(input())
actions = [input().split() for _ in range(n)]
memory = 0
# run the loop
`,
    reference: `limit = int(input())
n = int(input())
actions = [input().split() for _ in range(n)]
memory = 0
steps = 0
for name, *args in actions:
    if steps == limit:
        print("LIMIT")
        break
    if name == "FINISH":
        print("DONE", memory)
        break
    steps += 1
    if name == "ADD":
        memory += int(args[0])
    elif name == "MUL":
        memory *= int(args[0])
    else:
        print("ERROR", name)
else:
    print("NO ANSWER")
`,
  },
  {
    slug: "ai-verify-code",
    title: "Second largest, done properly",
    difficulty: "easy",
    topic: "coding",
    statement: "An AI wrote the starter code for this request: “print the second largest distinct value, or NONE if there isn't one”. It passes the sample and it is wrong. Find the cases it misses and fix it.",
    inputFormat: "One line of integers separated by spaces. The line may be empty.",
    outputFormat: "The second largest distinct value, or `NONE`.",
    constraints: "0 to 1000 integers.",
    samples: [{ input: "3 1 2", output: "2", explanation: "The distinct values are 3, 2 and 1." }],
    tests: [
      { input: "5 5 4", output: "4" },
      { input: "7", output: "NONE" },
      { input: "\n", output: "NONE" },
      { input: "4 4 4", output: "NONE" },
      { input: "-1 -5 -3", output: "-3" },
      { input: "10 9 10 9 8", output: "9" },
    ],
    starter: `xs = list(map(int, input().split()))
xs.sort()
print(xs[-2])
`,
    reference: `xs = sorted(set(map(int, input().split())))
print(xs[-2] if len(xs) >= 2 else "NONE")
`,
  },
  {
    slug: "ai-fairness",
    title: "Selection-rate audit",
    difficulty: "easy",
    topic: "ethics",
    statement: "For each group, work out the selection rate: the share of its people who were selected. Print the groups alphabetically, then the gap between the highest and lowest rates.",
    inputFormat: "Line 1: n.\nNext n lines: a group name and 1 (selected) or 0 (not selected).",
    outputFormat: "One line per group: the name and its rate to 2 decimal places.\nLast line: `gap` and the gap to 2 decimal places.",
    constraints: "1 ≤ n ≤ 1000. Group names have no spaces.",
    samples: [{ input: "4\nB 0\nA 1\nB 1\nA 1", output: "A 1.00\nB 0.50\ngap 0.50", explanation: "Both people in A were selected, and one of the two in B." }],
    tests: [
      { input: "3\nX 1\nX 0\nX 0", output: "X 0.33\ngap 0.00" },
      { input: "6\nnorth 1\nsouth 0\nnorth 1\nsouth 0\neast 1\neast 0", output: "east 0.50\nnorth 1.00\nsouth 0.00\ngap 1.00" },
      { input: "2\nA 0\nB 0", output: "A 0.00\nB 0.00\ngap 0.00" },
      { input: "5\nq 1\nq 1\nq 0\np 1\np 0", output: "p 0.50\nq 0.67\ngap 0.17" },
      { input: "8\na 1\na 1\na 1\na 0\nb 0\nb 0\nb 0\nb 1", output: "a 0.75\nb 0.25\ngap 0.50" },
    ],
    starter: `n = int(input())
# collect the outcomes for each group
`,
    reference: `n = int(input())
groups = {}
for _ in range(n):
    g, s = input().split()
    groups.setdefault(g, []).append(int(s))
rates = {g: sum(v) / len(v) for g, v in groups.items()}
for g in sorted(rates):
    print(f"{g} {rates[g]:.2f}")
print(f"gap {max(rates.values()) - min(rates.values()):.2f}")
`,
  },
  {
    slug: "ai-redact",
    title: "Redact before you paste",
    difficulty: "easy",
    topic: "ethics",
    statement: "Before sending text to an AI tool, hide the personal details. Replace every word that contains `@` with `[EMAIL]`, and every word made of exactly 8 digits with `[PHONE]`. Leave the other words alone.",
    inputFormat: "One line of text, with words separated by single spaces.",
    outputFormat: "The redacted text.",
    constraints: "1 to 1000 words.",
    samples: [{ input: "mail alex@example.com or call 91234567", output: "mail [EMAIL] or call [PHONE]", explanation: "One word contains @ and one is exactly 8 digits." }],
    tests: [
      { input: "nothing to hide here", output: "nothing to hide here" },
      { input: "12345678 1234567 123456789", output: "[PHONE] 1234567 123456789" },
      { input: "a@b c@d", output: "[EMAIL] [EMAIL]" },
      { input: "room 12 at 87654321 today", output: "room 12 at [PHONE] today" },
      { input: "9123456a stays", output: "9123456a stays" },
      { input: "id 00000000", output: "id [PHONE]" },
    ],
    starter: `words = input().split(" ")
# replace the private words, then print the line
`,
    reference: `words = input().split(" ")
out = []
for w in words:
    if "@" in w:
        out.append("[EMAIL]")
    elif len(w) == 8 and w.isdigit():
        out.append("[PHONE]")
    else:
        out.append(w)
print(" ".join(out))
`,
  },
];
