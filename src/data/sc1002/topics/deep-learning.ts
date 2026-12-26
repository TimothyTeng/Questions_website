import { mcq, output, type TopicData } from "@/lib/sc1002/types";

export const deepLearning: TopicData = {
  id: "deep-learning",
  big: "A neural network is a lot of very simple units wired in layers. Each unit multiplies, adds and applies a bend. Training repeats four steps: predict, measure the loss, work out how each weight affected it, and nudge every weight downhill.",
  sections: [
    {
      title: "One neuron",
      points: [
        { term: "Weights", text: "One number per input saying how strongly, and in which direction, that input counts." },
        { term: "Bias", text: "A number added after the weighted sum. It shifts the point at which the neuron switches on." },
        { term: "Weighted sum", text: "z = w₁x₁ + w₂x₂ + … + b." },
        { term: "Activation function", text: "A non-linear function applied to z to give the neuron's output." },
      ],
      table: [
        ["Activation", "Rule", "Typical use"],
        ["ReLU", "max(0, z)", "Hidden layers"],
        ["Sigmoid", "1 / (1 + e^-z), between 0 and 1", "Yes/no output"],
        ["Softmax", "Scores to probabilities that sum to 1", "Choosing one of many classes"],
      ],
      cells: [
        {
          id: "dl-neuron",
          title: "Your turn: build a neuron",
          intro: "Return ReLU of the weighted sum plus the bias.",
          code: `def neuron(x, w, b):
    # TODO: weighted sum, add b, then ReLU
    return None

print(neuron([1, 2], [3, -1], 0.5))
print(neuron([1, 2], [-3, 1], 0.5))`,
          expected: `1.5
0`,
          hint: "ReLU is `max(0, z)`. Get z from `sum(wi * xi for wi, xi in zip(w, x)) + b`.",
          solution: `def neuron(x, w, b):
    z = sum(wi * xi for wi, xi in zip(w, x)) + b
    return max(0, z)

print(neuron([1, 2], [3, -1], 0.5))
print(neuron([1, 2], [-3, 1], 0.5))`,
        },
      ],
    },
    {
      title: "Layers, and why they need a bend",
      points: [
        { term: "Input, hidden and output layers", text: "Data enters the input layer, is transformed by hidden layers, and leaves as a prediction from the output layer." },
        { term: "Forward pass", text: "Computing the output from the input, one layer after another." },
        { term: "Why non-linearity matters", text: "Stacking linear layers gives just another linear function, so depth would add nothing. The activation lets layers build curves and corners." },
        { term: "XOR", text: "True when exactly one input is 1. No single straight line separates its cases, so one linear neuron cannot learn it. One hidden layer can." },
        { term: "Learned features", text: "Early layers tend to pick up simple patterns, and later layers combine them." },
      ],
      cells: [
        {
          id: "dl-xor-forward",
          title: "XOR with two hidden neurons",
          intro: "These weights were chosen by hand. The first hidden unit counts the inputs; the second notices when both are on.",
          code: `def relu(z):
    return max(0, z)

def network(x1, x2):
    h1 = relu(x1 + x2)          # how many inputs are on
    h2 = relu(x1 + x2 - 1)      # 1 only when both are on
    return h1 - 2 * h2

for a in (0, 1):
    for b in (0, 1):
        print(a, b, "->", network(a, b))`,
          tryIt: ["Make `relu` return `z` unchanged. XOR breaks: this is what “linear layers collapse” means.", "Change the output weights to make AND instead."],
        },
      ],
    },
    {
      title: "Learning by going downhill",
      points: [
        { term: "Gradient", text: "How the loss changes when a weight changes a little. Its sign says which way is uphill." },
        { term: "Gradient descent", text: "Move each weight a small step against its gradient: w ← w − η × gradient." },
        { term: "Learning rate (η)", text: "The step size. Too small and training crawls; too large and it overshoots or blows up." },
        { term: "Local minimum", text: "A low point that is not necessarily the lowest overall." },
      ],
      cells: [
        {
          id: "dl-descent",
          title: "Gradient descent on one weight",
          intro: "The loss is `(w - 3) ** 2`, so the best weight is 3. Its gradient is `2 * (w - 3)`.",
          code: `w = 0.0
rate = 0.1

for step in range(1, 21):
    gradient = 2 * (w - 3)
    w = w - rate * gradient
    if step % 5 == 0:
        print(f"step {step:2}  w = {w:.4f}  loss = {(w - 3) ** 2:.6f}")`,
          tryIt: ["Set `rate = 0.01`. How far does it get?", "Set `rate = 1.1` and watch it diverge.", "Set `rate = 1.0`. Can you explain the bouncing?"],
        },
        {
          id: "dl-fit-line",
          title: "Your turn: write the update step",
          intro: "Fit `y = w * x`. The gradient of the mean squared error is already computed. Write the one line that updates `w`.",
          code: `data = [(1, 2), (2, 4), (3, 6)]
w = 0.0
rate = 0.05

for epoch in range(50):
    grad = sum(2 * (w * x - y) * x for x, y in data) / len(data)
    # TODO: update w

print(f"{w:.3f}")`,
          expected: "2.000",
          hint: "Step against the gradient: subtract `rate * grad`.",
          solution: `data = [(1, 2), (2, 4), (3, 6)]
w = 0.0
rate = 0.05

for epoch in range(50):
    grad = sum(2 * (w * x - y) * x for x, y in data) / len(data)
    w -= rate * grad

print(f"{w:.3f}")`,
        },
      ],
    },
    {
      title: "Backpropagation and the training loop",
      points: [
        { term: "Backpropagation", text: "Uses the chain rule to send the error backwards through the layers, giving the gradient for every weight in one sweep. Popularised by Rumelhart, Hinton and Williams in 1986." },
        { term: "Backprop versus gradient descent", text: "Backpropagation computes the gradients. Gradient descent uses them to change the weights." },
        { term: "Batch", text: "The group of examples used for one weight update." },
        { term: "Epoch", text: "One full pass through the training data." },
        { term: "Dropout", text: "Randomly switching off units during training so the network cannot lean on any one of them. It reduces overfitting." },
        { term: "Inference", text: "Using the trained network to predict. The weights no longer change." },
      ],
      sources: ["backprop"],
      cells: [
        {
          id: "dl-xor-train",
          title: "Train a real network on XOR",
          intro: "A complete neural network with backpropagation in plain Python: 2 inputs, 3 hidden units, 1 output. Match each comment to the ideas above.",
          code: `import math, random
random.seed(1)

def sig(z):
    return 1 / (1 + math.exp(-z))

data = [((0, 0), 0), ((0, 1), 1), ((1, 0), 1), ((1, 1), 0)]
H = 3
W = [[random.uniform(-1, 1) for _ in range(3)] for _ in range(H)]  # 2 weights + bias
V = [random.uniform(-1, 1) for _ in range(H + 1)]                  # H weights + bias
rate = 1.0

def forward(x):
    h = [sig(w[0] * x[0] + w[1] * x[1] + w[2]) for w in W]
    y = sig(sum(v * a for v, a in zip(V, h)) + V[H])
    return h, y

for epoch in range(5001):
    loss = 0
    for x, t in data:
        h, y = forward(x)                      # forward pass
        loss += (y - t) ** 2
        dy = 2 * (y - t) * y * (1 - y)         # error at the output
        dh = [dy * V[i] * h[i] * (1 - h[i]) for i in range(H)]  # sent backwards
        for i in range(H):                     # gradient descent
            V[i] -= rate * dy * h[i]
            W[i][0] -= rate * dh[i] * x[0]
            W[i][1] -= rate * dh[i] * x[1]
            W[i][2] -= rate * dh[i]
        V[H] -= rate * dy
    if epoch % 1000 == 0:
        print(f"epoch {epoch}: loss {loss:.4f}")

for x, t in data:
    print(x, "target", t, "output", round(forward(x)[1], 2))`,
          tryIt: ["Set `H = 1`. Can it still learn XOR?", "Try other seeds. Does training always succeed?", "Lower `rate` to 0.1 and compare the loss at epoch 5000."],
        },
      ],
    },
    {
      title: "Why deep learning took off",
      points: [
        { term: "Data", text: "Large labelled datasets such as ImageNet gave networks enough examples to learn from." },
        { term: "Compute", text: "Networks are mostly matrix arithmetic, which GPUs do in parallel. AlexNet's paper highlights its efficient GPU implementation." },
        { term: "Methods", text: "ReLU, dropout and better architectures made deep networks trainable." },
        { term: "The turning point", text: "AlexNet's 2012 ImageNet result, covered in the vision topic." },
      ],
      sources: ["alexnet"],
    },
  ],
  cards: [
    { front: "max(0, z)", back: "ReLU", why: "Negative values become 0; positive values pass through." },
    { front: "The activation that squeezes any number to between 0 and 1.", back: "Sigmoid", why: "Often used for a yes/no output." },
    { front: "Turns a list of scores into probabilities that add to 1.", back: "Softmax", why: "Used to choose one of many classes, including the next token." },
    { front: "Uses the chain rule to find how every weight affected the loss.", back: "Backpropagation", why: "It computes gradients. The update itself is gradient descent." },
    { front: "w ← w − η × gradient", back: "Gradient descent", why: "Each weight steps against its gradient." },
    { front: "The step size in gradient descent.", back: "Learning rate", why: "Too large diverges, too small crawls." },
    { front: "One full pass through the training data.", back: "Epoch", why: "A batch is only the group used for one update." },
    { front: "Randomly switching off units while training.", back: "Dropout", why: "It reduces overfitting." },
    { front: "The simple logic function that one linear neuron cannot learn.", back: "XOR", why: "No single straight line separates its cases." },
    { front: "Using a trained network to make predictions without changing its weights.", back: "Inference", why: "Contrast with training." },
    { front: "The number added to a neuron's weighted sum.", back: "Bias", why: "It shifts when the neuron activates. It is unrelated to unfair bias in data." },
  ],
  questions: [
    mcq("Neuron", "A ReLU neuron has weights [2, −1], bias −1 and input [1, 3]. What is its output?", ["0", "−2", "2", "−1"], "z = 2×1 − 1×3 − 1 = −2, and ReLU turns negatives into 0."),
    mcq("Layers", "Ten layers are stacked with no activation functions. What can this network represent?", ["Only what a single linear layer can", "Any function, because ten layers is deep", "Only functions with ten inputs", "Nothing, because its output is always zero"], "A linear function of a linear function is linear. The non-linearity is what makes depth useful."),
    mcq("Layers", "Why can't one linear neuron learn XOR?", ["No single straight line separates the 1 cases from the 0 cases", "XOR has more outputs than a neuron can produce", "XOR needs more than four training examples", "A neuron cannot take inputs that are exactly 0"], "The two 1 cases sit on opposite corners of a square, so one line cannot split them off."),
    mcq("Training", "The loss jumps around and grows with each step. What should you try first?", ["Lower the learning rate", "Raise the learning rate", "Remove the bias terms", "Train for more epochs"], "Growing loss is the sign of overshooting. More epochs would only continue the divergence."),
    mcq("Training", "Which pairing is correct?", ["Backpropagation finds gradients; gradient descent updates weights", "Backpropagation updates weights; gradient descent finds gradients", "Backpropagation makes predictions; gradient descent measures loss", "Backpropagation splits data; gradient descent shuffles it"], "They are two different steps of the same loop."),
    mcq("Training", "There are 1,000 examples and the batch size is 100. How many updates happen in 3 epochs?", ["30", "10", "300", "3"], "One epoch is 1000/100 = 10 updates, so three epochs give 30."),
    mcq("Training", "The gradient of the loss with respect to a weight is +4. Which way does gradient descent move that weight?", ["Down, because the loss rises as the weight rises", "Up, because the gradient is positive", "It stays, because positive gradients are ignored", "Up or down at random, depending on the batch"], "You step against the gradient."),
    mcq("Regularisation", "What is dropout for?", ["Reducing overfitting by randomly switching off units in training", "Speeding up inference by deleting small weights for good", "Removing mislabelled examples from the training set", "Stopping training once the loss reaches zero"], "At inference the full network is used."),
    output("Gradient descent", "What does this print?", `w = 10
for _ in range(2):
    grad = 2 * w
    w = w - 0.25 * grad
print(w)`, "2.5", "Each step computes w − 0.5w, so w halves: 10, 5.0, 2.5."),
    output("Activation", "What does this print?", `print([max(0, z) for z in [-2, 0, 3]])`, "[0, 0, 3]", "This is ReLU applied to each value."),
    mcq("History", "Which set of factors best explains why deep learning took off around 2012?", ["Large labelled data, GPU computing and better training methods", "The invention of backpropagation that year", "A proof that deep networks cannot overfit", "The public release of ChatGPT"], "Backpropagation was popularised in 1986. Data, compute and methods came together later."),
  ],
};
