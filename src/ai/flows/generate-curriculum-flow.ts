'use server';

import { Type } from '@google/genai';
import { getGeminiClient, GEMINI_DEFAULT_MODEL } from '@/lib/gemini-server';

export type GenerateCurriculumInput = {
  discipline: string;
};

export type GenerateCurriculumOutput = {
  curriculum: Array<{
    moduleName: string;
    topics: string[];
  }>;
};

export async function generateCurriculum(
  input: GenerateCurriculumInput
): Promise<GenerateCurriculumOutput> {
  const ai = getGeminiClient();
  const response = await ai.models.generateContent({
    model: GEMINI_DEFAULT_MODEL,
    contents: `Você é um especialista em design instrucional e pedagogia. Crie uma estrutura curricular completa em Português do Brasil para a disciplina "${input.discipline}", contendo entre 2 e 4 módulos principais, cada um com 5 a 8 tópicos claros de aula.`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          curriculum: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                moduleName: { type: Type.STRING },
                topics: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: ['moduleName', 'topics'],
            },
          },
        },
        required: ['curriculum'],
      },
    },
  });

  return JSON.parse((response.text ?? '{"curriculum":[]}').trim()) as GenerateCurriculumOutput;
}
