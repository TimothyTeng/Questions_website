import type { Metadata } from "next";
import Link from "next/link";
import { LcDashboard } from "./Dashboard";

export const metadata: Metadata = {
  title: "LeetCode Patterns",
  description: "Data structures, algorithms and problem-solving patterns for medium and hard LeetCode problems, with step-through visualisations.",
};

export default function LeetcodeHome() {
  return (
    <div className="page">
      <h1>LeetCode · Patterns for mediums & hards</h1>
      <p className="lead">
        Medium and hard problems are mostly a few dozen patterns in disguise. Each topic here teaches one family: why it works, a step-through visual with the code line highlighted as it runs, the clues
        that give it away, a Python template, and a ladder of classic problems to practise on leetcode.com.
      </p>
      <div className="grid" style={{ marginBottom: 28, gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))" }}>
        <Link href="/leetcode/learn" className="card" style={{ color: "inherit" }}>
          <h2>📚 Topics</h2>
          <p className="muted small" style={{ margin: 0 }}>
            From reading constraints and two pointers to graphs, DP, Fenwick trees and string algorithms. Every section has an interactive visual you can step through on your own inputs.
          </p>
        </Link>
        <Link href="/leetcode/patterns" className="card" style={{ color: "inherit" }}>
          <h2>🧭 Pattern finder</h2>
          <p className="muted small" style={{ margin: 0 }}>
            “If the problem says X, reach for Y.” A searchable map from clues in the statement and constraints to the technique, plus the step-by-step loop to run on any unseen problem.
          </p>
        </Link>
        <Link href="/leetcode/problems" className="card" style={{ color: "inherit" }}>
          <h2>✅ Problem list</h2>
          <p className="muted small" style={{ margin: 0 }}>
            Every problem from every topic in one filterable table with its key insight. Tick them off as you solve them.
          </p>
        </Link>
      </div>
      <LcDashboard />
    </div>
  );
}
