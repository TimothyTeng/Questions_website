import { mcq, output, type TopicData } from "@/lib/sc1002/types";

export const chatgptAgi: TopicData = {
  id: "chatgpt-agi",
  big: "AI is a 70-year-old field that most people met in one week of late 2022. This topic sorts out the vocabulary, shows what kind of machine ChatGPT is, and separates what today's systems do from the much bigger claim of artificial general intelligence.",
  sections: [
    {
      title: "Sorting out the words",
      intro: "Each term sits inside the one before it.",
      points: [
        { term: "Artificial intelligence (AI)", text: "Any technique that makes a machine do tasks we associate with intelligence. It includes hand-written rules as well as learning." },
        { term: "Machine learning (ML)", text: "AI that finds its rules from data instead of having a programmer write them.", eg: "learning what spam looks like from thousands of labelled emails" },
        { term: "Deep learning (DL)", text: "Machine learning with neural networks that have many layers." },
        { term: "Generative AI", text: "Models that produce new content such as text, images or code, rather than only a label or a number." },
        { term: "Large language model (LLM)", text: "A very large neural network trained on text to predict what comes next. ChatGPT is a chat product built on one." },
      ],
      table: [
        ["System", "AI?", "Learns from data?", "Generates content?"],
        ["Chess program with hand-written rules", "Yes", "No", "No"],
        ["Spam filter trained on labelled email", "Yes", "Yes", "No"],
        ["ChatGPT", "Yes", "Yes", "Yes"],
      ],
    },
    {
      title: "How we got here",
      points: [
        { term: "1950: Turing's question", text: "Alan Turing's paper asks whether machines can think, and replaces the question with an imitation game: can a machine's conversation pass for a human's?" },
        { term: "1956: Dartmouth workshop", text: "Widely considered the founding event of AI as a field." },
        { term: "1966: ELIZA", text: "A chatbot that simulated conversation by pattern matching and substitution. It had no understanding of what was said." },
        { term: "1997: Deep Blue", text: "IBM's chess computer beat world champion Garry Kasparov 3½–2½ in their rematch." },
        { term: "2016: AlphaGo", text: "Beat Lee Sedol, one of the world's top Go players, 4–1." },
        { term: "2022: ChatGPT", text: "Released on 30 November 2022 as a free research preview." },
      ],
      sources: ["turing", "dartmouth", "eliza", "deepblue", "alphago", "chatgpt"],
      cells: [
        {
          id: "gpt-eliza",
          title: "A 1960s-style chatbot",
          intro: "This bot matches a pattern and fills in a template. It sounds responsive and understands nothing.",
          code: `rules = [
    ("i feel ", "Why do you feel {}?"),
    ("i want ", "What would it mean to you to get {}?"),
    ("my ", "Tell me more about your {}."),
]

def reply(message):
    text = message.lower().strip(".!?")
    for pattern, template in rules:
        if text.startswith(pattern):
            return template.format(text[len(pattern):])
    return "Please go on."

for line in ["I feel tired.", "My project is late.", "The sky is blue."]:
    print("You:", line)
    print("Bot:", reply(line))`,
          tryIt: ["Add a rule for messages starting with `i am `.", "Send `I feel your answer was wrong` and see where the trick breaks."],
        },
      ],
    },
    {
      title: "How an LLM writes: one token at a time",
      points: [
        { term: "Token", text: "The unit of text a model reads and writes: a word, part of a word, or punctuation." },
        { term: "Next-token prediction", text: "Given the text so far, the model gives every possible next token a probability, one is picked and added, and the process repeats." },
        { term: "Autoregressive", text: "Each output becomes part of the input for the next step. GPT-3 is described in its paper as an autoregressive language model." },
        { term: "Temperature", text: "A setting that divides the scores before they become probabilities. Low temperature sharpens the choice towards the top token; high temperature spreads it out." },
        { term: "Hallucination", text: "Fluent output that is false. The training goal rewards likely text, and likely is not the same as true. OpenAI's launch post itself warned that ChatGPT sometimes writes plausible-sounding but incorrect answers." },
      ],
      sources: ["gpt3", "chatgpt"],
      cells: [
        {
          id: "gpt-bigram",
          title: "The smallest language model",
          intro: "Count which word follows which, then generate by always taking the most common follower. An LLM does the same job with a huge neural network and a much longer context.",
          code: `from collections import Counter, defaultdict

text = "the cat sat on the mat . the cat ate the fish . the dog sat on the cat ."
words = text.split()

follows = defaultdict(Counter)
for a, b in zip(words, words[1:]):
    follows[a][b] += 1

print("After 'the':", dict(follows["the"]))

word = "the"
out = [word]
for _ in range(6):
    word = follows[word].most_common(1)[0][0]
    out.append(word)
print(" ".join(out))`,
          tryIt: ["Start from `dog` instead of `the`.", "Add sentences to `text` until the generated sentence changes.", "Why does it start looping? What would a longer context fix?"],
        },
        {
          id: "gpt-temperature",
          title: "Your turn: softmax with temperature",
          intro: "Turn raw scores into probabilities. Divide each score by `T`, take `math.exp` of each, then divide by the total. Round to 2 decimal places.",
          code: `import math

def softmax(scores, T):
    # TODO: return a list of probabilities rounded to 2 d.p.
    return []

scores = [2.0, 1.0, 0.1]
print(softmax(scores, 1.0))
print(softmax(scores, 0.5))`,
          expected: `[0.66, 0.24, 0.1]
[0.86, 0.12, 0.02]`,
          hint: "Build `exps = [math.exp(s / T) for s in scores]` first, then divide each one by `sum(exps)`.",
          solution: `import math

def softmax(scores, T):
    exps = [math.exp(s / T) for s in scores]
    total = sum(exps)
    return [round(e / total, 2) for e in exps]

scores = [2.0, 1.0, 0.1]
print(softmax(scores, 1.0))
print(softmax(scores, 0.5))`,
        },
      ],
    },
    {
      title: "Why it was a “moment”",
      points: [
        { term: "Pre-training", text: "The model first learns general language patterns by predicting text at very large scale. GPT-3 had 175 billion parameters." },
        { term: "Fine-tuning", text: "Further training on a narrower goal. ChatGPT was fine-tuned from a model in the GPT-3.5 series." },
        { term: "RLHF", text: "Reinforcement learning from human feedback: people rank model answers, and the model is trained towards the preferred ones. This is how ChatGPT was made to follow instructions in conversation." },
        { term: "Few-shot learning", text: "GPT-3 could pick up a task from a few examples in the prompt, without retraining." },
        { term: "The interface", text: "The underlying ideas already existed. A free chat box let anyone try them in plain language, with no code." },
      ],
      sources: ["chatgpt", "gpt3"],
    },
    {
      title: "The race to AGI",
      points: [
        { term: "Narrow AI", text: "Good at one task or family of tasks.", eg: "AlphaGo plays Go and cannot book a flight" },
        { term: "Artificial general intelligence (AGI)", text: "A hypothetical system that matches people across a wide range of intellectual tasks, including ones it was not built for. There is no single agreed definition or test, so treat any claim about it by asking which definition is meant." },
        { term: "Why it is contested", text: "Fluent language can look like understanding. ELIZA already gave that impression in 1966 using only patterns. Good performance on a benchmark also does not prove general ability." },
        { term: "A fair way to argue", text: "State the definition, give evidence across different tasks, and say where the system still fails." },
      ],
      sources: ["eliza", "alphago"],
    },
  ],
  cards: [
    { front: "AI that finds its rules from data rather than having them written by a programmer.", back: "Machine learning", why: "The rules come from examples. That is the line between ML and hand-written rule systems." },
    { front: "Machine learning that uses neural networks with many layers.", back: "Deep learning", why: "“Deep” refers to the number of layers." },
    { front: "The unit of text that a language model reads and writes.", back: "Token", why: "It may be a word, a piece of a word or punctuation." },
    { front: "A chatbot cites a journal article that does not exist, in perfect academic style. What is this called?", back: "Hallucination", why: "The output is fluent but false: the model was trained for likely text, not verified text." },
    { front: "People rank model answers and the model is trained towards the preferred ones.", back: "RLHF (Reinforcement learning from human feedback)", why: "OpenAI used it to train ChatGPT." },
    { front: "The setting that makes a language model's choices sharper or more varied.", back: "Temperature", why: "Scores are divided by it before softmax. Low is sharper, high is flatter." },
    { front: "A hypothetical system that matches people across a wide range of intellectual tasks.", back: "AGI (Artificial general intelligence)", why: "Contrast with narrow AI. There is no single agreed test for it." },
    { front: "The 1966 chatbot that worked by pattern matching and substitution.", back: "ELIZA", why: "It shows that seeming to understand does not need understanding." },
    { front: "The 1956 event widely considered the founding of AI as a field.", back: "Dartmouth workshop", why: "Turing's paper came earlier, in 1950." },
    { front: "Training a pre-trained model further on a narrower goal.", back: "Fine-tuning", why: "ChatGPT was fine-tuned from a GPT-3.5 series model." },
  ],
  questions: [
    mcq("Vocabulary", "Which statement about AI, ML and deep learning is correct?", ["Deep learning is a kind of machine learning, which is a kind of AI", "Machine learning is a kind of deep learning, which is a kind of AI", "AI and machine learning are two names for the same set of methods", "Deep learning is separate from machine learning because it uses networks"], "The terms are nested: AI contains ML, which contains DL."),
    mcq("Vocabulary", "A thermostat maker writes 40 if-statements to control heating. Why is this not machine learning?", ["Its rules were written by a person rather than learned from data", "It does not use a neural network with several layers", "It controls hardware rather than producing text", "Forty rules are too few to count as a trained model"], "ML is defined by learning rules from data. ML does not have to use neural networks."),
    mcq("History", "Put these in order, earliest first: ELIZA, AlphaGo beats Lee Sedol, Deep Blue beats Kasparov, ChatGPT.", ["ELIZA, Deep Blue, AlphaGo, ChatGPT", "Deep Blue, ELIZA, AlphaGo, ChatGPT", "ELIZA, AlphaGo, Deep Blue, ChatGPT", "ELIZA, Deep Blue, ChatGPT, AlphaGo"], "The years are 1966, 1997, 2016 and 2022."),
    mcq("LLMs", "What does a language model like GPT-3 compute at each step of writing?", ["A probability for each possible next token, given the text so far", "The most relevant web page, which it then rewrites in its own words", "A full draft of the answer, which it then edits word by word", "Whether each statement in the text so far is true or false"], "It is autoregressive next-token prediction. Search or fact checking must be added separately."),
    mcq("LLMs", "Why can an LLM state something false with complete fluency?", ["It is trained to produce likely text, which is not always true text", "Its temperature has been set to zero, so it cannot vary its answer", "It copies whole pages from its training data, errors included", "Its tokens are too short to hold a complete fact"], "Likely and true are different goals. Low temperature reduces variety, but it does not make the top answer correct."),
    mcq("LLMs", "You lower the temperature from 1.0 to 0.2. What happens to the output distribution?", ["More probability goes to the highest-scoring token", "Probability is spread more evenly over all tokens", "The highest-scoring token changes to a different one", "All low-scoring tokens are removed from the vocabulary"], "Dividing by a small T stretches the gaps between scores, so softmax gets sharper. The ranking stays the same."),
    mcq("ChatGPT", "Which description of how ChatGPT was trained matches OpenAI's launch post?", ["Fine-tuned from a GPT-3.5 series model using human feedback", "Trained from nothing on chat logs written by its users", "Programmed with a large set of conversation rules", "Fine-tuned from BERT to rank possible answers"], "The post describes fine-tuning a GPT-3.5 series model with RLHF."),
    mcq("AGI", "AlphaGo is far better than any human at Go. Why is it still called narrow AI?", ["Its skill covers one task and does not carry over to unrelated ones", "It lost one of its five games against Lee Sedol", "It learned from data rather than reasoning from rules", "It runs on specialised hardware instead of a normal computer"], "Narrow versus general is about breadth, not about how strong the system is at its own task."),
    mcq("AGI", "A company says its chatbot “has reached AGI”. What should you ask first?", ["Which definition of AGI is used, and what evidence covers varied tasks", "How many parameters it has compared with GPT-3", "Whether it was released before or after ChatGPT", "Whether its answers sound natural to most readers"], "There is no agreed test, so the definition and breadth of evidence decide what the claim means. Fluency and size do not settle it."),
    output("Bigram model", "What does this print?", `from collections import Counter
words = "to be or not to be".split()
pairs = Counter(zip(words, words[1:]))
print(pairs[("to", "be")], len(pairs))`, "2 4", "The five pairs are to-be, be-or, or-not, not-to, to-be. That is four distinct pairs, with to-be counted twice."),
  ],
};
