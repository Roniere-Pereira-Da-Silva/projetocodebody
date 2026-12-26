'use server';

import { Type } from '@google/genai';
import { getGeminiClient, GEMINI_DEFAULT_MODEL } from '@/lib/gemini-server';

export type CompetencyFeedbackInput = {
  studentName: string;
  discipline: string;
  hardSkills: Array<{ subject: string; score: number; fullMark: number }>;
  humanSkills: Array<{ subject: string; score: number; fullMark: number }>;
};

export type CompetencyFeedbackOutput = {
  feedback: string;
};

export async function generateCompetencyFeedback(
  input: CompetencyFeedbackInput
): Promise<CompetencyFeedbackOutput> {
  const ai = getGeminiClient();
  const hardList = input.hardSkills
    .map((s) => `- ${s.subject}: ${s.score} de ${s.fullMark}`)
    .join('\n');
  const humanList = input.humanSkills
    .map((s) => `- ${s.subject}: ${s.score} de ${s.fullMark}`)
    .join('\n');

  const response = await ai.models.generateContent({
    model: GEMINI_DEFAULT_MODEL,
    contents: `Você é um pedagogo especialista em desenvolvimento de competências na área de ${input.discipline}.\nAnalise o desempenho de ${input.studentName} e gere um feedback construtivo, acolhedor e prático em no máximo 4 parágrafos em Português do Brasil.\n\nHard Skills:\n${hardList}\n\nHuman Skills:\n${humanList}`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          feedback: { type: Type.STRING },
        },
        required: ['feedback'],
      },
    },
  });

  return JSON.parse((response.text ?? '{}').trim()) as CompetencyFeedbackOutput;
}
