'use server';

import { Type } from '@google/genai';
import { getGeminiClient, GEMINI_DEFAULT_MODEL } from '@/lib/gemini-server';

export type GenerateQuestionsInput = {
  topic: string;
  count: number;
};

export type GenerateQuestionsOutput = {
  questions: Array<{
    text: string;
    correctAnswer: string;
    comment: string;
  }>;
};

export async function generateQuestions(
  input: GenerateQuestionsInput
): Promise<GenerateQuestionsOutput> {
  const ai = getGeminiClient();
  const safeCount = Math.min(Math.max(Math.round(input.count || 3), 1), 15);

  const response = await ai.models.generateContent({
    model: GEMINI_DEFAULT_MODEL,
    contents: `Você é um professor especialista em metodologias ativas. Gere ${safeCount} questões de revisão em Português do Brasil sobre "${input.topic}", cada uma com enunciado claro, gabarito correto e breve comentário pedagógico.`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          questions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                text: { type: Type.STRING },
                correctAnswer: { type: Type.STRING },
                comment: { type: Type.STRING },
              },
              required: ['text', 'correctAnswer', 'comment'],
            },
          },
        },
        required: ['questions'],
      },
    },
  });

  return JSON.parse((response.text ?? '{"questions":[]}').trim()) as GenerateQuestionsOutput;
}
