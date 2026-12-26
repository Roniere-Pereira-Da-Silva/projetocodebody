export type GeminiInboxSource =
  | 'chrome-extension'
  | 'antigravity-plugin'
  | 'direct-api'
  | 'webhook';

export interface GeminiInboxItem {
  id: string;
  title: string;
  content: string;
  prompt?: string;
  source: GeminiInboxSource;
  sourceUrl?: string;
  suggestedClassId?: string;
  suggestedSubject?: string;
  receivedAt: string;
}

export interface CreateGeminiInboxInput {
  title?: string;
  content: string;
  prompt?: string;
  source?: GeminiInboxSource;
  sourceUrl?: string;
  suggestedClassId?: string;
  suggestedSubject?: string;
}

export const MAX_GEMINI_INBOX_ITEMS = 40;

/**
 * Infers a clean, readable title from the first meaningful line of a Gemini reply.
 */
export function inferTitleFromGeminiContent(
  content: string,
  fallback = 'Resposta recebida do Gemini'
): string {
  const lines = content
    .split(/\r?\n/)
    .map((line) =>
      line
        .replace(/^#{1,6}\s*/, '')
        .replace(/^[-*•\d.)\s]+/, '')
        .replace(/\*\*/g, '')
        .trim()
    )
    .filter(Boolean);

  if (lines.length === 0) return fallback;
  const first = lines[0];
  return first.length > 84 ? `${first.slice(0, 81).trimEnd()}...` : first;
}

export function buildGeminiInboxItem(
  input: CreateGeminiInboxInput,
  now: Date = new Date()
): GeminiInboxItem {
  const cleanContent = input.content.trim();
  const cleanTitle =
    input.title?.trim() || inferTitleFromGeminiContent(cleanContent);
  const randomSuffix = Math.random().toString(36).slice(2, 8);

  return {
    id: `inbox-${now.getTime()}-${randomSuffix}`,
    title: cleanTitle,
    content: cleanContent,
    prompt: input.prompt?.trim() || undefined,
    source: input.source ?? 'webhook',
    sourceUrl: input.sourceUrl?.trim() || undefined,
    suggestedClassId: input.suggestedClassId?.trim() || undefined,
    suggestedSubject: input.suggestedSubject?.trim() || undefined,
    receivedAt: now.toISOString(),
  };
}

export function appendInboxItem(
  items: GeminiInboxItem[],
  nextItem: GeminiInboxItem,
  maxItems = MAX_GEMINI_INBOX_ITEMS
): GeminiInboxItem[] {
  const deduped = items.filter((item) => item.id !== nextItem.id);
  return [nextItem, ...deduped].slice(0, Math.max(1, maxItems));
}

export function removeInboxItem(
  items: GeminiInboxItem[],
  id: string
): GeminiInboxItem[] {
  return items.filter((item) => item.id !== id);
}

// ---------- Server-side in-memory store (persists across HMR/route calls) ----------

const GLOBAL_STORE_KEY = '__CODEBODY_GEMINI_INBOX_STORE__';

type GlobalWithInbox = typeof globalThis & {
  [GLOBAL_STORE_KEY]?: GeminiInboxItem[];
};

function readStore(): GeminiInboxItem[] {
  const g = globalThis as GlobalWithInbox;
  if (!Array.isArray(g[GLOBAL_STORE_KEY])) {
    g[GLOBAL_STORE_KEY] = [];
  }
  return g[GLOBAL_STORE_KEY];
}

export function getServerGeminiInbox(): GeminiInboxItem[] {
  return [...readStore()];
}

export function pushServerGeminiInbox(
  input: CreateGeminiInboxInput
): GeminiInboxItem {
  const item = buildGeminiInboxItem(input);
  const g = globalThis as GlobalWithInbox;
  g[GLOBAL_STORE_KEY] = appendInboxItem(readStore(), item);
  return item;
}

export function deleteServerGeminiInboxItem(id: string): boolean {
  const current = readStore();
  const next = removeInboxItem(current, id);
  const removed = next.length !== current.length;
  const g = globalThis as GlobalWithInbox;
  g[GLOBAL_STORE_KEY] = next;
  return removed;
}

export function clearServerGeminiInbox(): void {
  const g = globalThis as GlobalWithInbox;
  g[GLOBAL_STORE_KEY] = [];
}
