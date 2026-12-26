import { mcq, output, type TopicData } from "@/lib/sc1002/types";

export const mlBasics: TopicData = {
  id: "ml-basics",
  big: "In ordinary programming you write the rules. In machine learning you supply examples and a way to measure error, and the computer searches for rules that make the error small. The real test is always how well those rules work on data the model has never seen.",
  sections: [
    {
      title: "Learning from examples",
      points: [
        { term: "Features", text: "The inputs that describe one example.", eg: "hours studied and lectures attended" },
        { term: "Label", text: "The answer you want predicted for an example.", eg: "pass or fail" },
        { term: "Model", text: "A function with adjustable numbers that maps features to a prediction." },
        { term: "Parameters", text: "The adjustable numbers inside the model. Training sets them." },
        { term: "Hyperparameters", text: "Choices you make before training that training does not set.", eg: "the k in k-nearest neighbours, or the learning rate" },
      ],
      table: [
        ["Kind of learning", "What it is given", "Example"],
        ["Supervised", "Inputs with labels", "Predict a flat's price from past sales"],
        ["Unsupervised", "Inputs without labels", "Group shoppers with similar habits"],
        ["Reinforcement", "Rewards for actions taken", "Learn a game by playing it"],
      ],
      cells: [
        {
          id: "ml-knn",
          title: "k-nearest neighbours",
          intro: "One of the simplest learning methods: find the `k` most similar known examples and let them vote.",
          code: `from collections import Counter

# (hours studied, lectures attended) -> result
data = [((1, 2), "fail"), ((2, 1), "fail"), ((3, 3), "fail"),
        ((6, 8), "pass"), ((7, 7), "pass"), ((8, 9), "pass")]

def predict(point, k):
    def distance(item):
        (x, y), _ = item
        return ((x - point[0]) ** 2 + (y - point[1]) ** 2) ** 0.5
    nearest = sorted(data, key=distance)[:k]
    votes = Counter(label for _, label in nearest)
    return votes.most_common(1)[0][0]

print(predict((2, 2), 3))
print(predict((7, 8), 3))
print(predict((5, 5), 1), predict((5, 5), 3))`,
          tryIt: ["Set `k` to 6. Every vote is now a tie: what does the model return, and why is an odd `k` common?", "Add a mislabelled point near `(7, 8)` and compare `k=1` with `k=3`."],
        },
      ],
    },
    {
      title: "Two kinds of prediction",
      points: [
        { term: "Classification", text: "The answer is a category.", eg: "spam or not spam" },
        { term: "Regression", text: "The answer is a number.", eg: "tomorrow's temperature" },
        { term: "Loss function", text: "A number that says how wrong the predictions are. Training tries to make it small." },
        { term: "Mean squared error (MSE)", text: "A common regression loss: average the squared gaps between prediction and truth. Squaring makes large misses count much more." },
      ],
      cells: [
        {
          id: "ml-mse",
          title: "Your turn: mean squared error",
          intro: "Complete `mse`. It should average `(prediction - truth) ** 2` over all pairs.",
          code: `def mse(truth, pred):
    # TODO
    return 0

truth = [3, 5, 7]
print(mse(truth, [3, 5, 7]))
print(mse(truth, [4, 5, 5]))`,
          expected: `0.0
1.6666666666666667`,
          hint: "Use `zip(truth, pred)` inside `sum(...)`, then divide by `len(truth)`.",
          solution: `def mse(truth, pred):
    return sum((p - t) ** 2 for t, p in zip(truth, pred)) / len(truth)

truth = [3, 5, 7]
print(mse(truth, [3, 5, 7]))
print(mse(truth, [4, 5, 5]))`,
        },
      ],
    },
    {
      title: "Generalisation: the point of the exercise",
      points: [
        { term: "Generalisation", text: "Doing well on new data, not just on the examples used for training." },
        { term: "Training set", text: "The data used to fit the parameters." },
        { term: "Validation set", text: "Held-out data used to choose hyperparameters and compare models." },
        { term: "Test set", text: "Held-out data used once at the end to estimate real performance." },
        { term: "Overfitting", text: "The model memorises details of the training data. Training error is low and test error is high." },
        { term: "Underfitting", text: "The model is too simple to capture the pattern. Both errors are high." },
        { term: "Data leakage", text: "Information from the test set reaches training, so the score looks better than it really is.", eg: "the same patient's scans appear in both sets" },
      ],
      cells: [
        {
          id: "ml-overfit",
          title: "Watch a model memorise",
          intro: "The true pattern is `y = 2x` plus noise. One model memorises the training points; the other fits a single slope.",
          code: `train = [(1, 2.3), (2, 3.6), (3, 6.4), (4, 7.7)]
test  = [(1.5, 3.1), (2.5, 4.9), (3.5, 7.0)]

def memoriser(x):
    # answer of the closest training point
    return min(train, key=lambda p: abs(p[0] - x))[1]

slope = sum(x * y for x, y in train) / sum(x * x for x, _ in train)
def line(x):
    return slope * x

def mse(model, data):
    return sum((model(x) - y) ** 2 for x, y in data) / len(data)

for name, model in [("memoriser", memoriser), ("line", line)]:
    print(f"{name:10} train {mse(model, train):.3f}   test {mse(model, test):.3f}")`,
          tryIt: ["Which model would you pick if you only saw the training column?", "Make the noise in `train` larger and compare the test errors again."],
        },
      ],
    },
    {
      title: "Measuring a classifier",
      intro: "Compare predictions with the truth, counting four cases. “Positive” is the class you are looking for.",
      points: [
        { term: "Accuracy", text: "Correct predictions divided by all predictions. Misleading when one class is rare." },
        { term: "Precision", text: "Of everything flagged positive, how much really was? TP ÷ (TP + FP)." },
        { term: "Recall", text: "Of everything really positive, how much was found? TP ÷ (TP + FN)." },
        { term: "F1 score", text: "One number balancing the two: 2PR ÷ (P + R)." },
        { term: "The accuracy trap", text: "If 1% of transactions are fraud, a model that always says “not fraud” is 99% accurate and catches nothing. Its recall is 0." },
      ],
      table: [
        ["", "Predicted positive", "Predicted negative"],
        ["Really positive", "True positive (TP)", "False negative (FN)"],
        ["Really negative", "False positive (FP)", "True negative (TN)"],
      ],
      cells: [
        {
          id: "ml-metrics",
          title: "Your turn: precision and recall",
          intro: "1 means positive. Count TP, FP and FN, then print precision and recall to 2 decimal places.",
          code: `truth = [1, 1, 1, 1, 0, 0, 0, 0, 0, 0]
pred  = [1, 1, 0, 0, 1, 0, 0, 0, 0, 0]

tp = fp = fn = 0
# TODO: loop over the pairs and count

# TODO: work these out
precision = 0
recall = 0
print(f"precision {precision:.2f}")
print(f"recall {recall:.2f}")`,
          expected: `precision 0.67
recall 0.50`,
          hint: "TP is truth 1 and pred 1. FP is truth 0 and pred 1. FN is truth 1 and pred 0.",
          solution: `truth = [1, 1, 1, 1, 0, 0, 0, 0, 0, 0]
pred  = [1, 1, 0, 0, 1, 0, 0, 0, 0, 0]

tp = fp = fn = 0
for t, p in zip(truth, pred):
    if t == 1 and p == 1:
        tp += 1
    elif t == 0 and p == 1:
        fp += 1
    elif t == 1 and p == 0:
        fn += 1

precision = tp / (tp + fp)
recall = tp / (tp + fn)
print(f"precision {precision:.2f}")
print(f"recall {recall:.2f}")`,
        },
      ],
    },
  ],
  cards: [
    { front: "Learning from inputs that come with the right answers.", back: "Supervised learning", why: "The labels supervise the learning." },
    { front: "Grouping customers when nobody has said what the groups are.", back: "Unsupervised learning", why: "There are no labels, only inputs." },
    { front: "Learning by acting and receiving rewards.", back: "Reinforcement learning", why: "Feedback is a reward for actions rather than a correct label for each input." },
    { front: "Training error is tiny, test error is large.", back: "Overfitting", why: "The model has memorised the training data instead of a general pattern." },
    { front: "Both training error and test error are high.", back: "Underfitting", why: "The model is too simple for the pattern." },
    { front: "Of everything the model flagged, the fraction that was really positive.", back: "Precision", why: "TP ÷ (TP + FP). It drops when there are false alarms." },
    { front: "Of everything really positive, the fraction the model found.", back: "Recall", why: "TP ÷ (TP + FN). It drops when cases are missed." },
    { front: "A number, such as k or the learning rate, chosen before training.", back: "Hyperparameter", why: "Parameters are set by training; hyperparameters are set by you." },
    { front: "The held-out data used to choose between models before the final check.", back: "Validation set", why: "The test set is kept for one final estimate." },
    { front: "Test information sneaks into training and inflates the score.", back: "Data leakage", why: "The model has effectively seen the exam paper." },
    { front: "Predicting a number rather than a category.", back: "Regression", why: "Predicting a category is classification." },
  ],
  questions: [
    mcq("Kinds of learning", "A bank has past loans marked “repaid” or “defaulted” and wants to predict new ones. What is this?", ["Supervised classification", "Supervised regression", "Unsupervised clustering", "Reinforcement learning"], "The past loans carry labels, so it is supervised. The answer is a category, so it is classification."),
    mcq("Kinds of learning", "Which task is regression?", ["Predicting how many minutes a bus will be late", "Deciding if a bus will be late or on time", "Grouping bus stops with similar passenger patterns", "Naming the bus company from a photo"], "Minutes late is a number. The others give a category or a grouping."),
    mcq("Parameters", "Which of these is a hyperparameter?", ["The value of k in k-nearest neighbours", "A weight that training has adjusted", "The label of a training example", "The loss measured on the test set"], "You choose k before the model is used. Weights are parameters set by training."),
    mcq("Generalisation", "A model scores 99% on training data and 62% on test data. What is the best diagnosis?", ["It is overfitting", "It is underfitting", "Its test set is too easy", "Its learning rate must be zero"], "A large gap between training and test performance is the sign of overfitting."),
    mcq("Generalisation", "You try 50 settings and keep the one with the best test score. Why is that score too optimistic?", ["The test set was used to make a choice, so it is no longer unseen", "Trying 50 settings always makes a model underfit", "Test scores are only valid for classification", "The training set becomes smaller with each setting tried"], "Choosing on the test set tunes to its quirks. Use a validation set for choices."),
    mcq("Metrics", "A disease affects 1 in 100 people. A model that always answers “healthy” has:", ["99% accuracy and 0% recall for the disease", "99% accuracy and 99% recall for the disease", "1% accuracy and 100% recall for the disease", "50% accuracy and 0% recall for the disease"], "It is right for the 99 healthy people and misses every ill person, so TP = 0."),
    mcq("Metrics", "A cancer screening tool must miss as few real cases as possible. Which metric matters most?", ["Recall", "Precision", "Accuracy", "Training loss"], "Missed cases are false negatives, and recall is the metric that false negatives lower."),
    mcq("Metrics", "TP = 30, FP = 10, FN = 20. What are precision and recall?", ["Precision 0.75, recall 0.60", "Precision 0.60, recall 0.75", "Precision 0.75, recall 0.75", "Precision 0.50, recall 0.60"], "Precision = 30/40 = 0.75. Recall = 30/50 = 0.60."),
    output("Loss", "What does this print?", `truth = [1, 2, 3]
pred = [1, 4, 3]
print(sum((t - p) ** 2 for t, p in zip(truth, pred)))`, "4", "Only the middle pair differs, by 2, and 2 squared is 4. This is the sum of squares; MSE would also divide by 3."),
    output("k-nearest neighbours", "What does this print?", `data = [(1, "A"), (2, "A"), (6, "B"), (7, "B"), (8, "B")]
near = sorted(data, key=lambda d: abs(d[0] - 4))[:3]
print([label for _, label in near])`, "['A', 'B', 'A']", "The distances from 4 are 3, 2, 2, 3, 4. Python's sort is stable, so ties keep their original order: 2 (A), 6 (B), then 1 (A)."),
    mcq("Data leakage", "You predict exam results and include the feature “sent congratulation email”. Accuracy jumps to 100%. What went wrong?", ["The feature is only known after the result, so it leaks the label", "The feature is text, which models cannot use", "The model is underfitting because it has one more feature", "The email feature lowers recall while raising accuracy"], "The email depends on the outcome. It will not be available when a real prediction is needed."),
  ],
};
