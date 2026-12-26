import type { TopicId } from "./types";

export interface TopicMeta {
  id: TopicId;
  n: number;
  prefix: string;
  name: string;
  /** The phrase in the published course description this topic covers. */
  from: string;
  color: string;
}

export const TOPICS: TopicMeta[] = [
  { id: "chatgpt-agi", n: 1, prefix: "GPT", name: "The ChatGPT Moment & the Race to AGI", from: "the “ChatGPT moment” and the race to AGI", color: "var(--t-orth)" },
  { id: "ml-basics", n: 2, prefix: "ML", name: "Machine Learning Basics", from: "major ML milestones", color: "var(--t-ls)" },
  { id: "deep-learning", n: 3, prefix: "DL", name: "Deep Learning Basics", from: "the basics of deep learning", color: "var(--t-eig)" },
  { id: "vision", n: 4, prefix: "CV", name: "Computer Vision Milestones", from: "major CV milestones", color: "var(--t-cx)" },
  { id: "language", n: 5, prefix: "NLP", name: "Language: Embeddings to Transformers", from: "major NLP milestones", color: "var(--t-dft)" },
  { id: "agents", n: 6, prefix: "AGT", name: "AI Agents as Teammates", from: "working with AI agents as teammates", color: "var(--t-mat)" },
  { id: "coding", n: 7, prefix: "CODE", name: "Coding as the New Literacy", from: "coding as the new literacy", color: "var(--t-ltr)" },
  { id: "ethics", n: 8, prefix: "ETH", name: "Ethics & AI-ON Assessments", from: "ethical grounding, and the protocol for AI use in AI-ON assessments", color: "var(--t-det)" },
];

export const topicById = (id: TopicId) => TOPICS.find((t) => t.id === id)!;
