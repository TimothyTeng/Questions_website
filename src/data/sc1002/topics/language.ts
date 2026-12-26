import { mcq, output, type TopicData } from "@/lib/sc1002/types";

export const language: TopicData = {
  id: "language",
  big: "Computers work with numbers, so natural language processing (NLP) is largely the story of better ways to turn words into numbers: first counts, then vectors that capture meaning, then vectors that change with context. Attention is the step that made today's models possible.",
  sections: [
    {
      title: "From text to counts",
      points: [
        { term: "Tokenisation", text: "Splitting text into tokens and giving each an ID number." },
        { term: "Vocabulary", text: "The full set of tokens a model knows." },
        { term: "Bag of words", text: "Represent a text by how often each word appears, ignoring order.", eg: "“dog bites man” and “man bites dog” look identical" },
        { term: "Subword tokens", text: "Splitting rare words into common pieces, so that a new word can still be represented." },
      ],
      cells: [
        {
          id: "nlp-bow",
          title: "Bag of words",
          intro: "Two sentences become two rows of counts over a shared vocabulary.",
          code: `docs = ["the dog bites the man", "the man bites the dog", "a cat sleeps"]
vocab = sorted({w for d in docs for w in d.split()})
print(vocab)
for d in docs:
    words = d.split()
    print([words.count(v) for v in vocab], d)`,
          tryIt: ["The first two rows are identical. What information was lost?", "Add a sentence with a new word. What happens to every row?"],
        },
      ],
    },
    {
      title: "Meaning as a direction: embeddings",
      points: [
        { term: "Embedding", text: "A list of numbers representing a token, learned so that words used in similar ways get similar vectors." },
        { term: "word2vec (2013)", text: "Mikolov and colleagues showed how to learn such vectors efficiently from very large amounts of text." },
        { term: "Cosine similarity", text: "Compares the direction of two vectors: dot product ÷ (length × length). 1 means the same direction, 0 means unrelated, −1 means opposite." },
        { term: "Limit of static embeddings", text: "Each word has one vector, whatever the sentence.", eg: "“bank” in “river bank” and “bank loan”" },
      ],
      sources: ["word2vec"],
      cells: [
        {
          id: "nlp-cosine",
          title: "Your turn: cosine similarity",
          intro: "Complete `cosine`. The toy vectors measure [royal, animal, food].",
          code: `import math

vectors = {
    "king":  [0.9, 0.1, 0.0],
    "queen": [0.8, 0.1, 0.1],
    "dog":   [0.0, 0.9, 0.1],
}

def cosine(a, b):
    # TODO: dot product divided by the product of the lengths
    return 0

print(f"{cosine(vectors['king'], vectors['queen']):.2f}")
print(f"{cosine(vectors['king'], vectors['dog']):.2f}")`,
          expected: `0.99
0.11`,
          hint: "`math.sqrt(sum(x * x for x in a))` is the length of `a`.",
          solution: `import math

vectors = {
    "king":  [0.9, 0.1, 0.0],
    "queen": [0.8, 0.1, 0.1],
    "dog":   [0.0, 0.9, 0.1],
}

def cosine(a, b):
    dot = sum(x * y for x, y in zip(a, b))
    return dot / (math.sqrt(sum(x * x for x in a)) * math.sqrt(sum(y * y for y in b)))

print(f"{cosine(vectors['king'], vectors['queen']):.2f}")
print(f"{cosine(vectors['king'], vectors['dog']):.2f}")`,
        },
      ],
    },
    {
      title: "Attention: looking at the right words",
      intro: "In “the trophy did not fit in the case because it was too big”, what is “it”? The answer depends on other words. Attention lets each token gather information from the others.",
      points: [
        { term: "Query, key, value", text: "Each token makes three vectors. The query says what it is looking for, the key says what it offers, and the value is the information it passes on." },
        { term: "Attention weights", text: "Dot each query with every key, scale, then apply softmax. The weights for one token sum to 1." },
        { term: "Output", text: "The weighted average of the values. Each token's vector now depends on its context." },
        { term: "Self-attention", text: "The tokens attend to other tokens in the same sequence." },
        { term: "Multi-head attention", text: "Several attention calculations run side by side, so different heads can track different relationships." },
      ],
      sources: ["attention"],
      cells: [
        {
          id: "nlp-attention",
          title: "Attention in a few lines",
          intro: "One query looks at three keys. The best match gets most of the weight, so its value dominates the result.",
          code: `import math

query  = [1.0, 0.0]
keys   = {"trophy": [2.0, 0.0], "case": [1.0, 1.0], "because": [0.0, 1.0]}
values = {"trophy": [10, 0],    "case": [0, 10],    "because": [0, 0]}

scale = math.sqrt(len(query))
scores = {w: sum(q * k for q, k in zip(query, key)) / scale for w, key in keys.items()}
total = sum(math.exp(s) for s in scores.values())
weights = {w: math.exp(s) / total for w, s in scores.items()}

for w, a in weights.items():
    print(f"{w:8} {a:.2f}", "#" * round(a * 40))

result = [sum(weights[w] * values[w][i] for w in values) for i in range(2)]
print("result:", [round(r, 2) for r in result])`,
          tryIt: ["Change the query to `[0.0, 1.0]`. Which word wins now?", "Multiply the query by 5. The weights sharpen, just as they do at low temperature."],
        },
      ],
    },
    {
      title: "The transformer and its descendants",
      points: [
        { term: "Before: recurrent networks", text: "They read one token at a time and carried a memory forward. That is slow, because steps must wait for each other, and early words fade." },
        { term: "Transformer (2017)", text: "Introduced in “Attention Is All You Need”. It is based solely on attention, with no recurrence or convolution, so all tokens can be processed in parallel." },
        { term: "Positional information", text: "Attention alone ignores order, so the position of each token is added to its vector." },
        { term: "BERT (2018)", text: "Pre-trained using context on both the left and the right. Well suited to understanding tasks such as classification." },
        { term: "GPT-3 (2020)", text: "175 billion parameters, reading left to right and predicting the next token. Well suited to generation, and able to learn a task from a few examples in the prompt." },
        { term: "Context window", text: "The maximum number of tokens a model can consider at once. Anything outside it is invisible to the model." },
      ],
      table: [
        ["", "BERT", "GPT"],
        ["Sees context", "Both sides", "Only what came before"],
        ["Pre-training task", "Fill in hidden words", "Predict the next token"],
        ["Natural use", "Understanding text", "Generating text"],
      ],
      sources: ["attention", "bert", "gpt3"],
      cells: [
        {
          id: "nlp-mask",
          title: "Your turn: the causal mask",
          intro: "GPT may only look at the current and earlier positions. Build an `n × n` grid with 1 where row `i` may see column `j`, and 0 elsewhere.",
          code: `def causal_mask(n):
    # TODO: return a list of n rows
    return []

for row in causal_mask(4):
    print(row)`,
          expected: `[1, 0, 0, 0]
[1, 1, 0, 0]
[1, 1, 1, 0]
[1, 1, 1, 1]`,
          hint: "Position `i` may see position `j` when `j <= i`.",
          solution: `def causal_mask(n):
    return [[1 if j <= i else 0 for j in range(n)] for i in range(n)]

for row in causal_mask(4):
    print(row)`,
        },
      ],
    },
  ],
  cards: [
    { front: "Representing a text by its word counts and ignoring order.", back: "Bag of words", why: "“dog bites man” and “man bites dog” become the same." },
    { front: "A learned list of numbers that represents a word's meaning.", back: "Embedding", why: "Similar words get similar vectors." },
    { front: "The 2013 method for learning word vectors efficiently from huge text collections.", back: "word2vec", why: "It gives each word a single fixed vector." },
    { front: "Compares the direction of two vectors and ignores their length.", back: "Cosine similarity", why: "1 is the same direction, 0 is unrelated." },
    { front: "Lets each token gather information from the other tokens in its sequence.", back: "Self-attention", why: "Weights come from query–key matches and are applied to the values." },
    { front: "The 2017 architecture based solely on attention.", back: "Transformer", why: "It drops recurrence, so tokens can be processed in parallel." },
    { front: "The transformer pre-trained on both left and right context.", back: "BERT", why: "The B stands for Bidirectional." },
    { front: "The most tokens a model can take into account at once.", back: "Context window", why: "Text outside it does not affect the answer." },
    { front: "In attention: what a token is looking for.", back: "Query", why: "The key is what a token offers, and the value is what it passes on." },
    { front: "Stops a GPT-style model from seeing later tokens.", back: "Causal mask", why: "Otherwise it could copy the token it is meant to predict." },
  ],
  questions: [
    mcq("Bag of words", "Why does a bag-of-words model confuse “not good, bad” with “not bad, good”?", ["It keeps word counts and discards word order", "It removes negative words such as “not”", "It gives each sentence a random vector", "It can only store one word per sentence"], "Both contain exactly the same words the same number of times."),
    mcq("Embeddings", "Two word vectors have a cosine similarity of 0.97. What does that suggest?", ["The words are used in similar ways", "The words have almost the same spelling", "The words always appear next to each other", "The words are opposites in meaning"], "Embeddings capture usage. Spelling plays no part in word-level vectors."),
    mcq("Embeddings", "Which problem of static word vectors does attention help solve?", ["One word can mean different things in different sentences", "Word vectors contain decimals instead of whole numbers", "Large vocabularies contain rare words", "Vectors must be compared using cosine similarity"], "Attention mixes in context, so “bank” gets a different vector in different sentences."),
    mcq("Attention", "In attention, what are the softmax weights applied to?", ["The values", "The queries", "The keys", "The token IDs"], "Queries and keys produce the weights. The output is the weighted average of the values."),
    mcq("Transformers", "What did “Attention Is All You Need” remove from earlier sequence models?", ["Recurrence and convolution", "Embeddings and softmax", "Training and backpropagation", "Tokens and vocabulary"], "The abstract says the transformer is based solely on attention, dispensing with recurrence and convolutions."),
    mcq("Transformers", "Why do transformers train faster on GPUs than recurrent networks?", ["All tokens in a sequence can be processed in parallel", "They have fewer parameters than any recurrent network", "They skip the backward pass for most tokens", "They only read the first and last token"], "A recurrent step must wait for the one before it."),
    mcq("Transformers", "Why does a transformer need positional information?", ["Attention by itself does not know the order of the tokens", "Tokens would otherwise have no meaning", "Softmax only works on numbered inputs", "The context window would otherwise be unlimited"], "Without it, a shuffled sentence would look the same."),
    mcq("BERT and GPT", "Which task suits BERT's design better than GPT's?", ["Classifying a review using the whole sentence", "Continuing a story from its first line", "Writing an email from a short prompt", "Generating code from a comment"], "BERT sees both sides of each word but is not built to write left to right."),
    mcq("BERT and GPT", "You paste a long report and the chatbot ignores the first chapter. What is a likely cause?", ["The start fell outside the context window", "The temperature was set too low", "The report used too many common words", "The model was trained with a causal mask"], "Text beyond the window cannot affect the answer. A causal mask hides later tokens, not earlier ones."),
    output("Bag of words", "What does this print?", `text = "ai is not magic ai is maths"
words = text.split()
print(words.count("ai"), len(set(words)))`, "2 5", "The distinct words are ai, is, not, magic and maths."),
    output("Similarity", "What does this print?", `a = [1, 0, 2]
b = [3, 5, 1]
print(sum(x * y for x, y in zip(a, b)))`, "5", "The dot product is 3 + 0 + 2 = 5."),
  ],
};
