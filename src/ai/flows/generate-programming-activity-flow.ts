'use server';

import { Type } from '@google/genai';
import { getGeminiClient, GEMINI_DEFAULT_MODEL } from '@/lib/gemini-server';

export type GenerateProgrammingActivityInput = {
  topic: string;
  language?: string;
};

export type GenerateProgrammingActivityOutput = {
  description: string;
  requirements: string[];
  starterCode: string;
  difficulty: 'Fácil' | 'Médio' | 'Difícil';
};

export async function generateProgrammingActivity(
  input: GenerateProgrammingActivityInput
): Promise<GenerateProgrammingActivityOutput> {
  const ai = getGeminiClient();
  const language = input.language || 'JavaScript';

  const response = await ai.models.generateContent({
    model: GEMINI_DEFAULT_MODEL,
    contents: `Crie uma atividade prática de programação em Português do Brasil sobre "${input.topic}" utilizando ${language}. Inclua descrição pedagógica, lista de requisitos testáveis, código inicial comentado e nível de dificuldade ("Fácil", "Médio" ou "Difícil").`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          description: { type: Type.STRING },
          requirements: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          starterCode: { type: Type.STRING },
          difficulty: {
            type: Type.STRING,
            enum: ['Fácil', 'Médio', 'Difícil'],
          },
        },
        required: ['description', 'requirements', 'starterCode', 'difficulty'],
      },
    },
  });

  return JSON.parse((response.text ?? '{}').trim()) as GenerateProgrammingActivityOutput;
}
