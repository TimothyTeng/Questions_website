import { mcq, output, type TopicData } from "@/lib/sc1002/types";

export const coding: TopicData = {
  id: "coding",
  big: "When an AI can write code in seconds, the scarce skills move to either side of the typing: saying precisely what you want, and telling whether what you got is right. You need to read code well enough to be the one who decides.",
  sections: [
    {
      title: "Why call it a literacy?",
      points: [
        { term: "Reading comes first", text: "You can now get code without writing it. You cannot judge it, fix it or trust it without reading it." },
        { term: "Precise thinking", text: "Code forces you to state steps, cases and limits exactly. Those same details make a good prompt." },
        { term: "Computational thinking", text: "Decomposition, pattern recognition, abstraction and algorithms, as covered in SC1001. They matter just as much when an AI does the typing." },
        { term: "Owning your thinking", text: "NTU's computing college says AI cannot replace careful reasoning, rigorous checking and deliberate practice." },
      ],
      sources: ["ntuAi"],
    },
    {
      title: "Specify before you generate",
      points: [
        { term: "Specification", text: "What goes in, what comes out, the rules, and what happens in unusual cases." },
        { term: "Edge case", text: "An input at the limits: empty, one item, ties, negative numbers, very large values." },
        { term: "Example in, example out", text: "One or two concrete examples remove more ambiguity than a paragraph of description." },
        { term: "Vague versus precise", text: "“Find the average” leaves a question open: what is the average of an empty list?" },
      ],
      table: [
        ["Vague", "Precise"],
        ["Sort the students", "Sort by mark, highest first; break ties by name, A to Z"],
        ["Clean the data", "Drop rows with no age; strip spaces from names; keep the original order"],
        ["Make it fast", "Handle 100,000 numbers in under 1 second"],
      ],
      cells: [
        {
          id: "code-spec",
          title: "Your turn: code to a precise spec",
          intro: "Sort by mark, highest first, and break ties by name A to Z. Print one `name mark` per line.",
          code: `students = [("Mei", 72), ("Arun", 85), ("Ben", 72), ("Siti", 90)]

# TODO: sort to the specification
ranked = students

for name, mark in ranked:
    print(name, mark)`,
          expected: `Siti 90
Arun 85
Ben 72
Mei 72`,
          hint: "A key of `(-mark, name)` sorts marks downwards and names upwards.",
          solution: `students = [("Mei", 72), ("Arun", 85), ("Ben", 72), ("Siti", 90)]

ranked = sorted(students, key=lambda s: (-s[1], s[0]))

for name, mark in ranked:
    print(name, mark)`,
        },
      ],
    },
    {
      title: "Check what you were given",
      points: [
        { term: "Code that runs is not code that is right", text: "AI code usually looks tidy and runs. The bugs hide in the cases nobody mentioned." },
        { term: "Test", text: "A known input with a known correct output, worked out without running the code being tested." },
        { term: "Trace", text: "Follow the variables by hand, line by line, on a small input." },
        { term: "Common faults", text: "Off-by-one ranges, missing empty-input handling, functions or libraries that do not exist, and solving a slightly different problem." },
        { term: "Do not let it mark its own work", text: "If the AI writes both the code and the tests from the same misunderstanding, both will agree and both will be wrong." },
      ],
      cells: [
        {
          id: "code-hunt",
          title: "Find the bugs in this AI-written code",
          intro: "The request was “return the second largest distinct value, or None if there isn't one”. The code looks reasonable. The tests disagree.",
          code: `def second_largest(xs):
    xs = sorted(xs)
    return xs[-2]

tests = [
    ([3, 1, 2], 2),
    ([5, 5, 4], 4),
    ([7], None),
    ([], None),
]

for xs, want in tests:
    try:
        got = second_largest(xs)
    except Exception as e:
        got = type(e).__name__
    print("ok  " if got == want else "FAIL", xs, "want", want, "got", got)`,
          tryIt: ["Which word in the request did the code ignore?", "Fix the function until every line says `ok`.", "Would you have found this with only the first test?"],
        },
        {
          id: "code-fix",
          title: "Your turn: fix the off-by-one",
          intro: "This should print the average of each run of 3 neighbouring values. It misses the last run.",
          code: `def moving_average(xs, k):
    out = []
    for i in range(len(xs) - k):
        out.append(sum(xs[i:i + k]) / k)
    return out

print(moving_average([1, 2, 3, 4, 5], 3))`,
          expected: "[2.0, 3.0, 4.0]",
          hint: "How many windows of 3 fit in 5 values? Compare that with how many times the loop runs.",
          solution: `def moving_average(xs, k):
    out = []
    for i in range(len(xs) - k + 1):
        out.append(sum(xs[i:i + k]) / k)
    return out

print(moving_average([1, 2, 3, 4, 5], 3))`,
        },
      ],
    },
    {
      title: "A working routine",
      intro: "Use this whenever AI assistance is allowed.",
      points: [
        { term: "1. Plan", text: "Write the specification and a few test cases yourself, first." },
        { term: "2. Try", text: "Attempt it, or at least sketch the steps, so you have something to compare against." },
        { term: "3. Generate", text: "Ask for one small piece at a time." },
        { term: "4. Read", text: "Explain each line. Ask about any line you cannot explain, or remove it." },
        { term: "5. Test", text: "Run your own cases, including edge cases." },
        { term: "6. Record", text: "Note what the AI contributed, ready for your declaration." },
      ],
      sources: ["ntuAi", "libguide"],
    },
  ],
  cards: [
    { front: "States inputs, outputs, rules and unusual cases before any code is written.", back: "Specification", why: "A good specification doubles as a good prompt." },
    { front: "An empty list, a tie or a single item, used to test a function.", back: "Edge case", why: "This is where bugs in tidy-looking code usually hide." },
    { front: "A known input paired with an independently worked-out answer.", back: "Test case", why: "If you get the expected value by running the code, you test nothing." },
    { front: "Following the variables by hand, line by line.", back: "Tracing", why: "It shows what code really does, not what it appears to do." },
    { front: "The loop runs one time too few and misses the last item.", back: "Off-by-one error", why: "Check `range` limits by counting on a small example." },
    { front: "Breaking a big problem into smaller ones.", back: "Decomposition", why: "It also makes AI output small enough to check." },
    { front: "The AI imports a library that does not exist. What general problem is this?", back: "Hallucination", why: "Plausible names are still only predicted text." },
    { front: "Why should you write your own tests for AI-generated code?", back: "To check it independently", why: "Tests from the same AI can share the same misunderstanding." },
  ],
  questions: [
    mcq("Literacy", "Why does reading code matter more when AI can write it?", ["Someone must judge whether the generated code is correct", "AI-written code cannot run until a person reads it", "Generated code is always longer than human code", "Reading code teaches the AI to improve itself"], "Generation is cheap; judgement is the bottleneck."),
    mcq("Specification", "Which specification leaves the fewest open questions?", ["Return the most common word; break ties alphabetically; return None for empty text", "Return the most common word in the text as quickly as possible", "Find the important words in the text and return the best", "Return the most common word and handle errors properly"], "It covers both ties and empty input. “Properly” and “important” are not defined."),
    mcq("Testing", "You ask an AI for a function, then ask the same AI to write its tests. All pass. What is the main risk?", ["Both may share the same misunderstanding of the task", "Tests written by AI cannot be run in Python", "Passing tests make the function slower", "The function can no longer be edited"], "Work out some expected answers yourself from the specification."),
    mcq("Testing", "Which test is most likely to reveal a bug in `average(xs)`?", ["`average([])`", "`average([1, 2, 3])`", "`average([2, 4, 6])`", "`average([10, 20])`"], "An empty list leads to division by zero unless it is handled. The others are ordinary cases."),
    mcq("Review", "The AI's solution uses a line you cannot explain. What is the best next step?", ["Find out what it does, or replace it with something you understand", "Keep it, because the code passed one test", "Delete it and submit without running the code again", "Ask the AI whether it is sure, and accept a yes"], "You are accountable for the work. The model's confidence is not evidence."),
    mcq("Review", "A script imports `easy_stats_pro`, and installation says no such package exists. What happened?", ["The model produced a plausible name that is not real", "Python deletes packages that are rarely used", "The model is overfitting to your prompt", "The package only works with AI-ON assessments"], "This is a hallucination. Be careful: someone could register such a name with harmful code."),
    output("Reading code", "The AI says this counts the even numbers. What does it actually print?", `def count_even(xs):
    n = 0
    for x in xs:
        if x % 2:
            n += 1
    return n
print(count_even([2, 4, 6, 7]))`, "1", "`x % 2` is 1 (true) for odd numbers, so it counts odds. Only 7 is odd. The fix is `x % 2 == 0`."),
    output("Reading code", "What does this print?", `def add(item, box=[]):
    box.append(item)
    return box
add(1)
print(add(2))`, "[1, 2]", "A default list is created once and shared between calls. Use `box=None` and create the list inside."),
    output("Off-by-one", "What does this print?", `xs = [10, 20, 30, 40]
print([xs[i] for i in range(1, len(xs) - 1)])`, "[20, 30]", "The range is 1 and 2, so both the first and last items are skipped."),
    mcq("Routine", "In the suggested routine, why write tests before generating code?", ["So your idea of “correct” is not shaped by the AI's answer", "Because Python requires tests to be defined first", "So the AI can skip reading the specification", "Because tests written later cannot find bugs"], "Deciding what is right first keeps your check independent."),
  ],
};
