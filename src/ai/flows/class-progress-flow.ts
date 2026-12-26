'use server';

import { Type } from '@google/genai';
import { getGeminiClient, GEMINI_DEFAULT_MODEL } from '@/lib/gemini-server';
import { mockClasses, mockUsers } from '@/lib/data';

export type FindClassesByContentFlowInput = {
  contentDescription: string;
};

export type FindClassesByContentFlowOutput = Array<{
  classId: string;
  className: string;
  teacherName: string;
}>;

export async function findClassesByContentFlow(
  input: FindClassesByContentFlowInput
): Promise<FindClassesByContentFlowOutput> {
  const catalog = mockClasses.map((cls) => ({
    classId: cls.id,
    className: cls.name,
    teacherName:
      mockUsers.find((u) => u.id === cls.teacherId)?.name || 'Não atribuído',
    topics: cls.contents.map((c) => `${c.title}: ${c.description}`),
  }));

  const ai = getGeminiClient();
  const response = await ai.models.generateContent({
    model: GEMINI_DEFAULT_MODEL,
    contents: `Identifique quais turmas do catálogo abaixo estão estudando conteúdo relacionado a "${input.contentDescription}".\n\nCatálogo:\n${JSON.stringify(catalog, null, 2)}`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            classId: { type: Type.STRING },
            className: { type: Type.STRING },
            teacherName: { type: Type.STRING },
          },
          required: ['classId', 'className', 'teacherName'],
        },
      },
    },
  });

  return JSON.parse((response.text ?? '[]').trim()) as FindClassesByContentFlowOutput;
}
