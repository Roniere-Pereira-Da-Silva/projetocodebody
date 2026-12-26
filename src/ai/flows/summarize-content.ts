'use server';

import { Type } from '@google/genai';
import { getGeminiClient, GEMINI_DEFAULT_MODEL } from '@/lib/gemini-server';

export type SummarizeContentInput = {
  content: string;
};

export type SummarizeContentOutput = {
  attentionAndFocus: number;
  operationalMemory: number;
  spatialVision: number;
  logicalReasoning: number;
  problemSolving: number;
  decisionMaking: number;
  criticalThinking: number;
  creativity: number;
  collaborationAndLeadership: number;
};

export async function summarizeContent(
  input: SummarizeContentInput
): Promise<SummarizeContentOutput> {
  const ai = getGeminiClient();
  const response = await ai.models.generateContent({
    model: GEMINI_DEFAULT_MODEL,
    contents: `Analise o conteúdo pedagógico abaixo e distribua percentuais inteiros (somando exatamente 100) indicando quanto o conteúdo desenvolve cada uma das 9 habilidades cognitivas.\n\nConteúdo:\n${input.content}`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          attentionAndFocus: { type: Type.NUMBER },
          operationalMemory: { type: Type.NUMBER },
          spatialVision: { type: Type.NUMBER },
          logicalReasoning: { type: Type.NUMBER },
          problemSolving: { type: Type.NUMBER },
          decisionMaking: { type: Type.NUMBER },
          criticalThinking: { type: Type.NUMBER },
          creativity: { type: Type.NUMBER },
          collaborationAndLeadership: { type: Type.NUMBER },
        },
        required: [
          'attentionAndFocus',
          'operationalMemory',
          'spatialVision',
          'logicalReasoning',
          'problemSolving',
          'decisionMaking',
          'criticalThinking',
          'creativity',
          'collaborationAndLeadership',
        ],
      },
    },
  });

  return JSON.parse((response.text ?? '{}').trim()) as SummarizeContentOutput;
}
