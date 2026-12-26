import Link from "next/link";

const COURSES = [
  {
    href: "/sc1004",
    code: "SC1004",
    title: "Linear Algebra for Computing",
    blurb: "All 12 topics from vectors to the DFT: lessons with interactive figures, 1,200+ exam-style questions and a timed 20-question mock final.",
    color: "var(--t-orth)",
  },
  {
    href: "/sc1001",
    code: "SC1001",
    title: "Intro to Computational Thinking & Programming",
    blurb: "400+ MCQ / short-answer questions, HackerEarth-style Python coding in the browser and a 90-minute mock quiz.",
    color: "var(--t-ls)",
  },
  {
    href: "/sc1002",
    code: "SC1002",
    title: "AI Foundation",
    blurb: "8 topics from the ChatGPT moment to AI agents and ethics, taught with Python cells you edit and run in the page, plus quizzes, flashcards and coding questions.",
    color: "var(--t-mat)",
  },
  {
    href: "/sc1005",
    code: "SC1005",
    title: "Digital Logic",
    blurb: "13 chapters from number systems to FSMs in Verilog, taught with live circuit, K-map, timing and state-machine visualisations, plus 400 past-paper-style questions.",
    color: "var(--t-eig)",
  },
  {
    href: "/sc1008",
    code: "SC1008",
    title: "C and C++ Programming",
    blurb: "12 topics from printf to polymorphism, taught in small steps where you write code and have it checked in the browser, plus concept quizzes, coding questions with NTU's own samples, and flashcards.",
    color: "var(--t-mat)",
  },
  {
    href: "/hp1000",
    code: "HP1000",
    title: "Introduction to Psychology",
    blurb: "All 11 lectures as revision notes, scenario flashcards for naming theories and terms, and fill-in-the-blank, MCQ and short-answer questions marked in batches of 5, with a Word download.",
    color: "var(--t-cx)",
  },
  {
    href: "/he1002",
    code: "HE1002",
    title: "Macroeconomics I",
    blurb: "All 12 lectures as notes with diagrams, term and scenario flashcards, a formula bank, fill-in-the-blank topic quizzes, and exam-format questions with rubrics and Gemini marking, downloadable as Word.",
    color: "var(--t-alg)",
  },
  {
    href: "/he1004",
    code: "HE1004S",
    title: "Mathematics for Economists I",
    blurb: "All 11 lecture notes as notes with function graphs, method flashcards for every question type, MCQ quizzes marked every 5, and past-paper-format questions with rubrics and Gemini marking, downloadable as Word.",
    color: "var(--t-eig)",
  },
  {
    href: "/leetcode",
    code: "LeetCode",
    title: "Patterns for Medium & Hard Problems",
    blurb: "25 topics from two pointers to segment trees, each with step-through algorithm visuals on your own inputs, Python templates, a pattern finder and 440+ problems to tick off.",
    color: "var(--t-dft)",
  },
];

export default function Home() {
  return (
    <div className="page">
      <h1>Course prep</h1>
      <p className="lead">Pick a course. Progress is saved in this browser — sign in to keep it across devices.</p>
      <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))" }}>
        {COURSES.map((c) => (
          <Link key={c.href} href={c.href} className="card" style={{ color: "inherit", borderTop: `4px solid ${c.color}` }}>
            <div className="small muted">{c.code}</div>
            <h2>{c.title}</h2>
            <p className="muted small" style={{ margin: 0 }}>
              {c.blurb}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
