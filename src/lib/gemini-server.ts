import { GoogleGenAI } from '@google/genai';

export const GEMINI_DEFAULT_MODEL = 'gemini-4-hydrogen';

let cachedClient: GoogleGenAI | null = null;
let cachedKey: string | null = null;

export function isGeminiConfigured(): boolean {
  return Boolean(
    process.env.GEMINI_API_KEY?.trim() || process.env.GOOGLE_GENAI_API_KEY?.trim()
  );
}

export function getGeminiClient(): GoogleGenAI {
  const apiKey =
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.GOOGLE_GENAI_API_KEY?.trim();

  if (!apiKey) {
    throw new Error(
      'Chave da API do Gemini não encontrada no servidor. Configure sua chave em Settings > Secrets para ativar o Gemini AI.'
    );
  }

  if (!cachedClient || cachedKey !== apiKey) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    cachedKey = apiKey;
  }

  return cachedClient;
}

export interface FormattedGeminiError {
  status: number;
  message: string;
}

export function formatGeminiError(error: unknown): FormattedGeminiError {
  const rawMessage =
    error instanceof Error ? error.message : String(error ?? 'Erro desconhecido');
  const lower = rawMessage.toLowerCase();

  if (
    lower.includes('não encontrada no servidor') ||
    lower.includes('não configurada no servidor') ||
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('permission_denied') ||
    lower.includes('403')
  ) {
    return {
      status: 403,
      message:
        'Chave da API do Gemini ausente ou sem permissão. Verifique ou selecione sua chave em Settings > Secrets.',
    };
  }

  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      message:
        'Limite de requisições do Gemini atingido no momento. Aguarde alguns instantes ou verifique sua cota em Settings > Secrets.',
    };
  }

  if (lower.includes('not_found') || lower.includes('404')) {
    return {
      status: 404,
      message: `Modelo Gemini (${GEMINI_DEFAULT_MODEL}) indisponível no momento. Tente novamente em instantes.`,
    };
  }

  return {
    status: 500,
    message: rawMessage || 'Não foi possível concluir a requisição ao Gemini AI.',
  };
}

function isRetryableError(error: unknown): boolean {
  const msg = (error instanceof Error ? error.message : String(error ?? '')).toLowerCase();
  return (
    msg.includes('503') ||
    msg.includes('502') ||
    msg.includes('500') ||
    msg.includes('unavailable') ||
    msg.includes('overloaded') ||
    msg.includes('fetch failed') ||
    msg.includes('econnreset')
  );
}

export async function withGeminiRetry<T>(
  operation: () => Promise<T>,
  maxAttempts = 3,
  baseDelayMs = 400
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      if (attempt >= maxAttempts || !isRetryableError(error)) {
        throw error;
      }
      const delay = baseDelayMs * Math.pow(2, attempt - 1);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
  throw lastError;
}
