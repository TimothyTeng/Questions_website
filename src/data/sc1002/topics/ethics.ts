import { mcq, output, type TopicData } from "@/lib/sc1002/types";

export const ethics: TopicData = {
  id: "ethics",
  big: "Responsible use has two halves: what AI systems do to people, and what using them does to your own learning and honesty. The course description names both, including a protocol for AI use in AI-ON assessments.",
  sections: [
    {
      title: "Bias and fairness",
      points: [
        { term: "Where bias comes from", text: "Data that under-represents some people, labels that record past unfair decisions, or a goal that measures the wrong thing." },
        { term: "Gender Shades (2018)", text: "Buolamwini and Gebru tested three commercial gender classifiers. Darker-skinned women were misclassified at rates of up to 34.7%; for lighter-skinned men the maximum was 0.8%." },
        { term: "Averages hide harm", text: "A good overall accuracy can hide a very poor result for one group. Always break results down by group." },
        { term: "Proxy", text: "A feature that stands in for a sensitive one. Deleting the sensitive column does not remove the bias.", eg: "a postcode that reveals income or ethnicity" },
        { term: "Selection rate", text: "The share of a group that gets the good outcome. Comparing it across groups is a simple first fairness check. A gap is a reason to investigate, not proof of the cause." },
      ],
      sources: ["shades"],
      cells: [
        {
          id: "eth-audit",
          title: "Your turn: audit by group",
          intro: "Print the overall accuracy, then each group's accuracy, to 2 decimal places. See what the average hides.",
          code: `# (group, truth, prediction)
rows = [("A", 1, 1), ("A", 0, 0), ("A", 1, 1), ("A", 0, 0), ("A", 1, 1), ("A", 0, 0),
        ("B", 1, 0), ("B", 0, 0)]

def accuracy(rows):
    # TODO: share of rows where truth equals prediction
    return 0

print(f"all {accuracy(rows):.2f}")
for g in ["A", "B"]:
    # TODO: keep only this group's rows
    group = rows
    print(f"{g} {accuracy(group):.2f}")`,
          expected: `all 0.88
A 1.00
B 0.50`,
          hint: "`sum(t == p for _, t, p in rows)` counts the correct rows, because True counts as 1.",
          solution: `# (group, truth, prediction)
rows = [("A", 1, 1), ("A", 0, 0), ("A", 1, 1), ("A", 0, 0), ("A", 1, 1), ("A", 0, 0),
        ("B", 1, 0), ("B", 0, 0)]

def accuracy(rows):
    return sum(t == p for _, t, p in rows) / len(rows)

print(f"all {accuracy(rows):.2f}")
for g in ["A", "B"]:
    group = [r for r in rows if r[0] == g]
    print(f"{g} {accuracy(group):.2f}")`,
        },
      ],
    },
    {
      title: "Privacy, truth and accountability",
      points: [
        { term: "Privacy", text: "Anything typed into an online tool leaves your control. NTU Library's guidance says not to upload confidential data or copyrighted materials to AI tools that do not ensure data protection." },
        { term: "Verification", text: "The same guidance warns that AI output may contain inaccuracies and biases. Check claims against a reliable source." },
        { term: "Transparency", text: "People should be able to know when AI was used and, where it affects them, how a decision was reached." },
        { term: "Accountability", text: "A person or organisation must answer for the outcome. “The AI did it” is not an answer." },
        { term: "Misinformation", text: "Generated text, images and voices make convincing fakes cheap to produce." },
      ],
      sources: ["libdos", "libguide"],
      cells: [
        {
          id: "eth-redact",
          title: "Remove personal data before you paste",
          intro: "A simple filter that masks email addresses and 8-digit phone numbers.",
          code: `import re

def redact(text):
    text = re.sub(r"[\\w.+-]+@[\\w-]+\\.[\\w.]+", "[EMAIL]", text)
    text = re.sub(r"\\b\\d{8}\\b", "[PHONE]", text)
    return text

message = "Hi, I'm Alex Tan (alex@example.com, 91234567). My matric card is lost."
print(redact(message))`,
          tryIt: ["What personal detail is still there?", "Try a phone number written as `9123 4567`. What does this tell you about relying on a filter alone?"],
        },
      ],
    },
    {
      title: "AI-ON and AI-OFF assessments",
      intro: "These definitions come from NTU's College of Computing and Data Science (CCDS).",
      points: [
        { term: "AI-ON assessment", text: "You show that you can work competently with AI tools." },
        { term: "AI-OFF assessment", text: "You show that you can work competently without AI tools." },
        { term: "Declaration", text: "CCDS says students must declare how AI tools were used and what they contributed." },
        { term: "Why have both", text: "Together they show that you can use AI well and still understand the subject on your own." },
        { term: "Not yet published", text: "The course description mentions a protocol for AI use in AI-ON assessments, but the protocol itself was not public when this page was written. Follow the version your instructor gives you." },
      ],
      table: [
        ["", "AI-ON", "AI-OFF"],
        ["AI tools", "Allowed, within the assessment's rules", "Not allowed"],
        ["What is shown", "Directing and checking AI", "Your own understanding"],
        ["How to prepare", "Practise the plan–generate–read–test routine", "Practise with no assistance at all"],
      ],
      sources: ["ntuAi", "ntuNews", "ntumods"],
    },
    {
      title: "Using AI honestly at NTU",
      intro: "Based on NTU Library's guidelines.",
      points: [
        { term: "Ask first", text: "Expectations vary by course, so check with your instructor before using AI." },
        { term: "Document and disclose", text: "Keep a record of the tool, what you asked for and how you used the result. Include the disclosure where it is required." },
        { term: "Cite", text: "Credit ideas that came from AI." },
        { term: "Disclosure is not a free pass", text: "Presenting AI output as your work can still be plagiarism, even with an acknowledgement." },
        { term: "Protect your own learning", text: "If you could not redo the work without the tool, you have not learned it yet." },
      ],
      sources: ["libguide", "libdos"],
      cells: [
        {
          id: "eth-declare",
          title: "Your turn: keep an AI-use log",
          intro: "Turn a log into declaration lines in the form `tool: purpose (what you did with it)`. Skip entries that were not used in the final work.",
          code: `log = [
    {"tool": "Chatbot", "purpose": "explain backpropagation", "action": "rewrote in my own words", "used": True},
    {"tool": "Chatbot", "purpose": "draft a title", "action": "rejected", "used": False},
    {"tool": "Code assistant", "purpose": "suggest test cases", "action": "checked and kept two", "used": True},
]

def declaration(log):
    # TODO: return a list of strings
    return []

for line in declaration(log):
    print(line)`,
          expected: `Chatbot: explain backpropagation (rewrote in my own words)
Code assistant: suggest test cases (checked and kept two)`,
          hint: "Loop over the log, test `entry[\"used\"]`, and build each line with an f-string.",
          solution: `log = [
    {"tool": "Chatbot", "purpose": "explain backpropagation", "action": "rewrote in my own words", "used": True},
    {"tool": "Chatbot", "purpose": "draft a title", "action": "rejected", "used": False},
    {"tool": "Code assistant", "purpose": "suggest test cases", "action": "checked and kept two", "used": True},
]

def declaration(log):
    return [f"{e['tool']}: {e['purpose']} ({e['action']})" for e in log if e["used"]]

for line in declaration(log):
    print(line)`,
        },
      ],
    },
  ],
  cards: [
    { front: "An assessment where you show competence working with AI tools.", back: "AI-ON", why: "This is CCDS's term. The opposite is AI-OFF." },
    { front: "An assessment where you show competence working without AI tools.", back: "AI-OFF", why: "It checks your independent understanding." },
    { front: "The 2018 study that found large error gaps between groups in commercial gender classifiers.", back: "Gender Shades", why: "Up to 34.7% error for darker-skinned women; at most 0.8% for lighter-skinned men." },
    { front: "A postcode that quietly reveals a sensitive attribute.", back: "Proxy", why: "Removing the sensitive column is not enough." },
    { front: "The share of a group that receives the good outcome.", back: "Selection rate", why: "Compare it across groups as a first fairness check." },
    { front: "Stating which AI tools you used and what they contributed.", back: "Declaration / Disclosure", why: "CCDS requires it. It does not excuse plagiarism." },
    { front: "The principle that a person or organisation must answer for an AI system's outcome.", back: "Accountability", why: "Responsibility cannot be passed to the tool." },
    { front: "People can know when AI was used and how a decision was reached.", back: "Transparency", why: "Without it, those affected cannot question the decision." },
    { front: "What should you do before using AI in a new course?", back: "Ask your instructor", why: "Expectations vary by course." },
  ],
  questions: [
    mcq("Bias", "A face system is 97% accurate overall. Why is that not enough to call it fair?", ["The average can hide a much higher error rate for one group", "Accuracy cannot be calculated for images", "97% is below the legal minimum for any system", "A fair system would need to be 100% accurate"], "Gender Shades found gaps of this kind. Break the results down by group."),
    mcq("Bias", "A company deletes “gender” from its hiring data and says the model is now unbiased. What is the flaw?", ["Other features can act as proxies for gender", "Deleting a column always lowers recall to zero", "Models cannot train on data with missing columns", "Bias only comes from the choice of activation function"], "Features such as past clubs or career gaps can carry the same information."),
    mcq("Bias", "A model learns from 10 years of past hiring decisions that favoured one group. What is likely?", ["It learns to repeat the same preference", "It corrects the preference automatically", "It ignores the labels and learns from merit", "It refuses to train on unfair labels"], "The labels record the past decisions, and the model is rewarded for matching them."),
    mcq("Gender Shades", "Which group did Gender Shades find was misclassified most?", ["Darker-skinned women", "Darker-skinned men", "Lighter-skinned women", "Lighter-skinned men"], "Error rates for darker-skinned women reached 34.7%."),
    mcq("Privacy", "You want AI help analysing interview transcripts that name your participants. What should you do first?", ["Check it is permitted, and remove identifying details", "Paste them in, since the tool is password-protected", "Ask the chatbot whether it will keep them private", "Upload half so that no single file is complete"], "NTU Library's guidance is not to upload confidential data to tools that do not ensure data protection."),
    mcq("AI-ON / AI-OFF", "What does an AI-ON assessment aim to show?", ["That you can work competently with AI tools", "That the AI can complete the course without you", "That you can detect text written by AI", "That you have never relied on AI in the course"], "CCDS defines AI-ON as demonstrating competence working with AI tools."),
    mcq("AI-ON / AI-OFF", "In an AI-ON assessment you use a chatbot to restructure your code. What does CCDS expect?", ["That you declare how it was used and what it contributed", "Nothing, because AI-ON means no declaration is needed", "That you hide it, so that the marker is not influenced", "That you declare it only if the code fails"], "AI being allowed does not remove the need to declare it. Follow the course's own protocol for details."),
    mcq("Integrity", "A student submits a chatbot's essay unchanged and adds “written with AI”. Which statement fits NTU Library's guidance?", ["It may still be plagiarism despite the acknowledgement", "It is always acceptable once AI is acknowledged", "It is acceptable if the essay has no factual errors", "It is only a problem if two students do the same"], "Acknowledgement does not turn someone else's output into your own work."),
    mcq("Accountability", "A hospital's AI misses a diagnosis. Which response reflects accountability?", ["The hospital answers for how the tool was chosen, checked and used", "Nobody is responsible, because the software made the decision", "The patient is responsible for not asking about the software", "The training data is responsible, so no action is needed"], "People and organisations answer for outcomes; tools do not."),
    output("Fairness check", "What does this print?", `hired = {"A": [1, 1, 0, 1], "B": [0, 1, 0, 0]}
rates = {g: sum(v) / len(v) for g, v in hired.items()}
print(rates["A"] - rates["B"])`, "0.5", "The selection rates are 0.75 and 0.25. The gap is a reason to investigate."),
  ],
};
