import { createStore } from './createStore';
import { searchPortfolio, type Answer, type PortfolioData } from './portfolioSearch';
import { supabase } from './supabase';

export const MAX_QUESTION_LENGTH = 300;

export interface ChatMessage {
  id: number;
  role: 'user' | 'assistant';
  text: string;
  sources?: string[];
  /** Said above an answer that did not come from the AI. */
  note?: string;
}

/** The conversation. Kept outside the chat box, so closing it does not lose anything. */
export const chat = createStore<{ messages: ChatMessage[]; isAsking: boolean }>({
  messages: [],
  isAsking: false,
});

const NOTES = {
  visitor_limit: 'You have reached the AI question limit for now, so this comes from a plain search of the portfolio.',
  site_limit: 'The AI has reached its limit for today, so this comes from a plain search of the portfolio.',
  unavailable: 'The AI is not available right now, so this comes from a plain search of the portfolio.',
} as const;

type Problem = keyof typeof NOTES;

let nextId = 1;
/** Set when the function does not exist, so later questions do not wait for it again. */
let isMissing = supabase === null;

async function readProblem(error: unknown): Promise<Problem> {
  const response = (error as { context?: unknown }).context;
  if (!(response instanceof Response)) return 'unavailable';
  if (response.status === 404) isMissing = true;
  const code = await response.json().then(
    (body: { code?: string }) => body.code,
    () => undefined
  );
  return code === 'visitor_limit' || code === 'site_limit' ? code : 'unavailable';
}

async function askAi(question: string, history: ChatMessage[]): Promise<Answer | Problem> {
  if (!supabase || isMissing) return 'unavailable';
  const request = supabase.functions.invoke('portfolio-chat', {
    body: { question, history: history.slice(-6).map(({ role, text }) => ({ role, text })) },
  });
  const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), 25_000));
  try {
    const result = await Promise.race([request, timeout]);
    if (!result) return 'unavailable';
    if (result.error) return await readProblem(result.error);
    const { answer: text, sources } = (result.data ?? {}) as { answer?: unknown; sources?: unknown };
    if (typeof text !== 'string') return 'unavailable';
    return {
      text,
      sources: Array.isArray(sources) ? sources.filter((source) => typeof source === 'string') : [],
    };
  } catch {
    return 'unavailable';
  }
}

export async function askQuestion(input: string, data: PortfolioData): Promise<void> {
  const question = input.trim().slice(0, MAX_QUESTION_LENGTH);
  const { messages: history, isAsking } = chat.get();
  if (!question || isAsking) return;

  const messages: ChatMessage[] = [...history, { id: nextId++, role: 'user', text: question }];
  chat.set({ messages, isAsking: true });

  const result = await askAi(question, history);
  const answer: Omit<ChatMessage, 'id' | 'role'> =
    typeof result === 'string' ? { ...searchPortfolio(question, data), note: NOTES[result] } : result;
  chat.set({
    messages: [...messages, { id: nextId++, role: 'assistant', ...answer }],
    isAsking: false,
  });
}
