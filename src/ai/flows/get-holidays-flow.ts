'use server';

import { Type } from '@google/genai';
import { getGeminiClient, GEMINI_DEFAULT_MODEL } from '@/lib/gemini-server';
import { getBrazilianNationalHolidays } from '@/lib/class-management';

export type GetHolidaysInput = {
  year: number;
  month: number;
};

export type GetHolidaysOutput = {
  holidays: Array<{
    date: string;
    name: string;
  }>;
};

export async function getHolidays(
  input: GetHolidaysInput
): Promise<GetHolidaysOutput> {
  const deterministicFallback = getBrazilianNationalHolidays(
    input.year,
    input.month
  );

  const hasApiKey = Boolean(
    process.env.GEMINI_API_KEY ||
      process.env.GOOGLE_API_KEY ||
      process.env.GOOGLE_GENAI_API_KEY
  );

  if (!hasApiKey) {
    return { holidays: deterministicFallback };
  }

  try {
    const ai = getGeminiClient();

    const response = await ai.models.generateContent({
      model: GEMINI_DEFAULT_MODEL,
      contents: `Liste os feriados nacionais oficiais do Brasil para o mês ${input.month} do ano ${input.year}. Retorne datas no formato YYYY-MM-DD. Se não houver feriados nacionais neste mês, retorne uma lista vazia.`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            holidays: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  date: { type: Type.STRING },
                  name: { type: Type.STRING },
                },
                required: ['date', 'name'],
              },
            },
          },
          required: ['holidays'],
        },
      },
    });

    const parsed = JSON.parse(
      (response.text ?? '{"holidays":[]}').trim()
    ) as GetHolidaysOutput;
    if (Array.isArray(parsed.holidays)) {
      return parsed;
    }
    return { holidays: deterministicFallback };
  } catch {
    return { holidays: deterministicFallback };
  }
}
