import type { TCard, TopicId, TopicData, TQuestion } from "@/lib/sc1002/types";
import { topicById } from "@/lib/sc1002/topics";
import { chatgptAgi } from "./topics/chatgpt-agi";
import { mlBasics } from "./topics/ml-basics";
import { deepLearning } from "./topics/deep-learning";
import { vision } from "./topics/vision";
import { language } from "./topics/language";
import { agents } from "./topics/agents";
import { coding } from "./topics/coding";
import { ethics } from "./topics/ethics";

export { PROBLEMS } from "./problems";

export const DATA: TopicData[] = [chatgptAgi, mlBasics, deepLearning, vision, language, agents, coding, ethics];
export const dataFor = (id: TopicId) => DATA.find((d) => d.id === id)!;

export const ALL_CARDS: TCard[] = DATA.flatMap((d) => d.cards.map((c, i) => ({ ...c, id: `${topicById(d.id).prefix}-c${i + 1}`, topic: d.id })));
export const ALL_QUESTIONS: TQuestion[] = DATA.flatMap((d) => d.questions.map((q, i) => ({ ...q, id: `${topicById(d.id).prefix}-q${i + 1}`, topic: d.id })));
