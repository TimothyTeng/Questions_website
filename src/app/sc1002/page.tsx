import type { Metadata } from "next";
import Link from "next/link";
import { SourceLinks } from "@/components/sc1002/Sources";
import { ALL_CARDS, ALL_QUESTIONS, DATA, PROBLEMS } from "@/data/sc1002";
import { SOURCES, type SourceId } from "@/lib/sc1002/sources";
import { TOPICS } from "@/lib/sc1002/topics";
import { Progress } from "./Progress";

export const metadata: Metadata = {
  title: "SC1002 Prep",
  description: "Learn SC1002 AI Foundation with runnable Python, then test yourself with quizzes, coding questions and flashcards.",
};

const cells = DATA.flatMap((d) => d.sections.flatMap((s) => s.cells ?? [])).length;

export default function Sc1002Home() {
  return (
    <div className="page">
      <h1>SC1002 · AI Foundation</h1>
      <p className="lead">A first course in AI for computing students: how today’s systems work, how to build with them and how to use them responsibly.</p>

      <div className="grid" style={{ marginBottom: 20, gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))" }}>
        <Link href="/sc1002/learn" className="card" style={{ color: "inherit" }}>
          <h2>Learn</h2>
          <p className="muted small" style={{ margin: 0 }}>
            {TOPICS.length} topics with {cells} Python cells you can edit and run in the page, including exercises that check your output.
          </p>
        </Link>
        <Link href="/sc1002/test" className="card" style={{ color: "inherit" }}>
          <h2>Test</h2>
          <p className="muted small" style={{ margin: 0 }}>
            {ALL_QUESTIONS.length} quiz questions, {PROBLEMS.length} coding questions with hidden tests and {ALL_CARDS.length} flashcards.
          </p>
        </Link>
      </div>

      <div className="callout pitfall">
        <div className="callout-title">Written before the course began</div>
        No official syllabus, slides or past papers were public on 26 December 2026. The topics here follow the published course description, and the detail inside each topic is a best guess at the depth you will need. Compare it with your
        lecture notes once teaching starts.
      </div>

      <Progress />

      <div className="grid" style={{ marginTop: 20, gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))" }}>
        <section className="card">
          <h2>Course facts</h2>
          <table className="notes-table">
            <tbody>
              {[
                ["Academic units", "2 AU, letter-graded"],
                ["Prerequisite", "SC1001"],
                ["Runs in", "AY2026 Semester 2; teaching starts 11 January 2027"],
                ["Classes", "Weekly lecture, tutorial and lab, one hour each"],
                ["Final exam", "None scheduled"],
              ].map(([k, v]) => (
                <tr key={k}>
                  <th>{k}</th>
                  <td>{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="small muted" style={{ marginBottom: 0 }}>
            From the NTU course schedule and NTUMods.
          </p>
        </section>
        <section className="card">
          <h2>Ask in week 1</h2>
          <p className="small muted">These were not published anywhere we could find.</p>
          <ul style={{ paddingLeft: 20, margin: 0 }}>
            <li>How is the grade split, given there is no final exam?</li>
            <li>Which assessments are AI-ON and which are AI-OFF?</li>
            <li>What does the AI-ON protocol require you to declare?</li>
            <li>Which tools and libraries do the labs use?</li>
            <li>What is taught each week?</li>
          </ul>
        </section>
      </div>

      <section className="card" style={{ marginTop: 20 }}>
        <h2>What is taught</h2>
        <div className="table-wrap">
          <table className="notes-table">
            <thead>
              <tr>
                <th>Topic here</th>
                <th>Phrase in the course description</th>
              </tr>
            </thead>
            <tbody>
              {TOPICS.map((t) => (
                <tr key={t.id}>
                  <td>
                    <Link href={`/sc1002/learn/${t.id}`}>
                      {t.n}. {t.name}
                    </Link>
                  </td>
                  <td>{t.from}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          The description calls the course a prelude to four “AI learnings”: learn about AI, learn to apply AI, learn with AI and learn beyond AI.
        </p>
        <SourceLinks ids={["ntumods"]} />
      </section>

      <details className="card" style={{ marginTop: 20 }}>
        <summary>All {Object.keys(SOURCES).length} sources</summary>
        <ul className="small" style={{ paddingLeft: 20 }}>
          {(Object.keys(SOURCES) as SourceId[]).map((id) => (
            <li key={id}>
              <a href={SOURCES[id].url} target="_blank" rel="noreferrer">
                {SOURCES[id].title}
              </a>
            </li>
          ))}
        </ul>
        <p className="small muted">General definitions, code examples, questions and flashcards were written for this site.</p>
      </details>
    </div>
  );
}
