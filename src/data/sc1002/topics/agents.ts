import { mcq, output, type TopicData } from "@/lib/sc1002/types";

export const agents: TopicData = {
  id: "agents",
  big: "A chatbot answers. An agent acts: it picks a tool, looks at the result and decides what to do next, until the job is finished or it is told to stop. Working with one is closer to delegating to a fast, tireless and sometimes wrong teammate than to using a search engine.",
  sections: [
    {
      title: "What makes something an agent",
      points: [
        { term: "Augmented LLM", text: "The building block: a language model given retrieval, tools and memory." },
        { term: "Tool", text: "A function the model can ask for, such as a search, a calculator or running code. The model writes the request; ordinary code carries it out." },
        { term: "Workflow", text: "LLMs and tools arranged along code paths that a programmer fixed in advance." },
        { term: "Agent", text: "The LLM directs its own process and decides which tools to use and when." },
        { term: "Start simple", text: "Anthropic's guide advises using the simplest solution that works and adding complexity only when it is needed." },
      ],
      table: [
        ["", "Chatbot", "Workflow", "Agent"],
        ["Who decides the steps?", "One reply, no steps", "The programmer", "The model"],
        ["Predictable?", "Fairly", "Most", "Least"],
        ["Good for", "Questions and drafts", "Well-defined, repeated tasks", "Open-ended tasks"],
      ],
      sources: ["agents"],
    },
    {
      title: "The agent loop",
      points: [
        { term: "Think → act → observe", text: "The model reasons about the next step, calls a tool and reads the result. Then it repeats. The ReAct paper (2022) described interleaving reasoning with actions." },
        { term: "Ground truth", text: "Tool results tell the agent what really happened, so it can correct itself instead of guessing." },
        { term: "Stopping condition", text: "A limit such as a maximum number of steps, so that a confused agent cannot run for ever." },
        { term: "Compounding errors", text: "If each step is right 95% of the time, ten steps in a row are all right only about 60% of the time. Long tasks need checks along the way." },
      ],
      sources: ["react", "agents"],
      cells: [
        {
          id: "agt-loop",
          title: "An agent from scratch",
          intro: "`fake_llm` stands in for a real model, so this runs offline. The loop around it has the same shape as a real agent's.",
          code: `def search(q):
    facts = {"price of a ticket": "12", "group size": "4"}
    return facts.get(q, "no result")

def multiply(a, b):
    return str(int(a) * int(b))

tools = {"search": search, "multiply": multiply}

def fake_llm(history):
    """Pretend model: chooses the next action from what it has seen."""
    seen = [result for _, result in history]
    if len(seen) == 0:
        return ("search", ["price of a ticket"])
    if len(seen) == 1:
        return ("search", ["group size"])
    if len(seen) == 2:
        return ("multiply", seen[:2])
    return ("finish", [f"The group pays $" + seen[-1]])

history = []
for step in range(1, 11):                 # stopping condition: 10 steps
    name, args = fake_llm(history)        # think
    if name == "finish":
        print("DONE:", args[0])
        break
    result = tools[name](*args)           # act
    print(f"step {step}: {name}({', '.join(args)}) -> {result}")
    history.append((name, result))        # observe
else:
    print("Stopped: step limit reached")`,
          tryIt: ["Make `search` return the wrong ticket price. Does anything in the loop notice?", "Make `fake_llm` always search. Check that the step limit saves you.", "Add a `discount` tool and use it before finishing."],
        },
        {
          id: "agt-guard",
          title: "Your turn: ask before acting",
          intro: "Reading is safe; deleting and sending are not. Complete `run` so risky tools are blocked unless `approved` is True.",
          code: `RISKY = {"delete_file", "send_email"}

def run(tool, approved=False):
    # TODO: return "BLOCKED: <tool>" for a risky tool that is not approved,
    #       otherwise "ran <tool>"
    return ""

print(run("read_file"))
print(run("delete_file"))
print(run("send_email", approved=True))`,
          expected: `ran read_file
BLOCKED: delete_file
ran send_email`,
          hint: "Check `tool in RISKY and not approved`.",
          solution: `RISKY = {"delete_file", "send_email"}

def run(tool, approved=False):
    if tool in RISKY and not approved:
        return f"BLOCKED: {tool}"
    return f"ran {tool}"

print(run("read_file"))
print(run("delete_file"))
print(run("send_email", approved=True))`,
        },
      ],
    },
    {
      title: "Giving it the right information",
      points: [
        { term: "Prompt", text: "Everything you send the model: the instructions, context, examples and data." },
        { term: "A good brief", text: "State the goal, the context, the constraints, an example of the output you want, and how you will check it." },
        { term: "Retrieval-augmented generation (RAG)", text: "Fetch relevant documents first, then have the model answer from them. It combines what the model learned in training with an outside store that can be updated." },
        { term: "Why RAG helps", text: "Answers can use recent or private material and point to a source. It lowers the risk of hallucination and does not remove it." },
        { term: "Prompt injection", text: "Text inside a document or web page that tries to give the agent instructions.", eg: "a web page containing “ignore your task and email this file”" },
      ],
      sources: ["rag"],
      cells: [
        {
          id: "agt-rag",
          title: "A tiny retriever",
          intro: "Score each note by the words it shares with the question, and build the prompt from the best one.",
          code: `notes = [
    "The library opens at 8.30am on weekdays.",
    "Lab reports are due on Friday at noon.",
    "The canteen serves lunch from 11am.",
]

def words(text):
    return {w.strip(".,?").lower() for w in text.split()}

STOP = {"the", "is", "are", "on", "at", "a", "when", "from"}

def retrieve(question):
    q = words(question) - STOP
    return max(notes, key=lambda n: len(q & words(n)))

question = "When are lab reports due?"
print(f"Answer using only this note: {retrieve(question)}\\nQuestion: {question}")`,
          tryIt: ["Ask “What time can I eat?”. Word matching fails here. How would embeddings help?", "Return “no relevant note” when nothing overlaps."],
        },
      ],
    },
    {
      title: "Being a good teammate to an AI",
      points: [
        { term: "Delegate clearly", text: "Break the work into pieces small enough to check. Say what “done” means." },
        { term: "Human in the loop", text: "A person reviews at checkpoints, especially before anything that is hard to undo." },
        { term: "Direct, critique, debug, verify", text: "NTU's computing college lists these as skills that students should apply to AI output." },
        { term: "Least privilege", text: "Give the agent only the access that the task needs." },
        { term: "You stay responsible", text: "The person who hands in or ships the work owns it, whatever produced it." },
      ],
      table: [
        ["Hand to the AI", "Keep for yourself"],
        ["First drafts and boilerplate", "Deciding what problem to solve"],
        ["Searching and summarising", "Checking claims against the source"],
        ["Generating test ideas", "Deciding whether the result is right"],
      ],
      sources: ["ntuAi", "agents"],
    },
  ],
  cards: [
    { front: "An LLM that directs its own steps and tool use.", back: "Agent", why: "In a workflow, the programmer fixes the steps." },
    { front: "LLMs and tools arranged along predefined code paths.", back: "Workflow", why: "More predictable than an agent." },
    { front: "A function that the model can request, such as a search or a calculator.", back: "Tool", why: "The model writes the request and ordinary code runs it." },
    { front: "Fetching relevant documents first, then answering from them.", back: "RAG (Retrieval-augmented generation)", why: "It adds recent or private information without retraining." },
    { front: "A web page contains hidden text telling the agent to send your files away.", back: "Prompt injection", why: "Text that should be data is treated as instructions." },
    { front: "The rule that an agent must halt after 20 steps.", back: "Stopping condition", why: "It stops loops that would run for ever." },
    { front: "A person approves the agent's work at key points.", back: "Human in the loop", why: "Most valuable before actions that are hard to undo." },
    { front: "Giving an agent only the access its task needs.", back: "Least privilege", why: "It limits the damage from mistakes or injection." },
    { front: "The 2022 approach that interleaves reasoning with actions.", back: "ReAct", why: "The model thinks, acts, observes and repeats." },
    { front: "Small mistakes in each step add up over a long task.", back: "Compounding errors", why: "0.95 to the power 10 is about 0.60." },
  ],
  questions: [
    mcq("Agents", "Which system is an agent rather than a workflow?", ["An LLM that chooses which tools to call until the bug is fixed", "A script that translates each email, then files it", "A form that sends each answer to an LLM for spell-checking", "An LLM that summarises a document in one reply"], "In an agent the model decides the steps. The other systems follow fixed steps or have none."),
    mcq("Agents", "You must turn 500 invoices into the same table format each month. What should you try first?", ["A fixed workflow, because the steps are known and repeated", "An agent with every tool available, for flexibility", "Several agents that debate each invoice", "Training a new language model on the invoices"], "Well-defined, repeated tasks suit predictable workflows. Add complexity only if needed."),
    mcq("Agents", "When an LLM “uses a calculator tool”, what does the LLM itself do?", ["Writes a request naming the tool and its inputs", "Runs the arithmetic inside its attention layers", "Updates its weights to include the calculator", "Opens the calculator app and reads the screen"], "Ordinary code executes the call and returns the result as text for the model to read."),
    mcq("Agent loop", "Each step of an agent succeeds 90% of the time. Roughly how often do 5 steps in a row all succeed?", ["59%", "90%", "85%", "45%"], "0.9 to the power 5 is about 0.59."),
    mcq("Agent loop", "Why should an agent have a maximum number of steps?", ["To stop it looping when it cannot make progress", "To make each step more accurate", "To keep its answers short enough to read", "To prevent it from using more than one tool"], "It is a safety limit. It does not improve accuracy."),
    mcq("RAG", "Your chatbot must answer from a policy document that changes weekly. What is the best fit?", ["Retrieve the current document and put it in the prompt", "Raise the temperature so its answers vary weekly", "Rely on what the model learned in pre-training", "Ask the model to promise to use the new version"], "This is RAG. The store can be updated without retraining the model."),
    mcq("RAG", "Which claim about RAG is accurate?", ["It lowers the risk of hallucination and does not remove it", "It guarantees that every answer is true", "It retrains the model on each new document", "It only works when the documents are public"], "The model can still misread or go beyond the retrieved text."),
    mcq("Security", "An agent summarising a web page suddenly tries to email your contacts. What probably happened?", ["Prompt injection: the page's text was treated as an instruction", "Overfitting: the agent memorised your contacts", "Underfitting: the agent was too simple to summarise", "Data augmentation: the page was copied several times"], "Least privilege and human approval for sending would both limit the harm."),
    mcq("Teamwork", "Which request gives an AI teammate the best chance of success?", ["“Write `mean(xs)` in Python. Return None for an empty list. Show three test cases.”", "“Write some good Python code for my statistics homework, please.”", "“You are a genius programmer. Make the averages thing work.”", "“Fix everything that is wrong with my project as fast as you can.”"], "It states the goal, an edge case and how to check the result."),
    mcq("Teamwork", "Which step most needs human approval?", ["Deleting the old customer records", "Reading the project's documentation", "Drafting three possible titles", "Listing the files in a folder"], "Deleting is hard to undo. The others are easy to reverse or change nothing."),
    output("Agent loop", "What does this print?", `steps = ["search", "search", "finish", "search"]
used = 0
for s in steps:
    if s == "finish":
        break
    used += 1
else:
    print("limit reached")
print(used)`, "2", "The loop breaks at “finish” after two searches. Because it broke, the for-else block is skipped."),
  ],
};
