import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  getGeminiClient,
  GEMINI_DEFAULT_MODEL,
  withGeminiRetry,
  formatGeminiError,
} from '@/lib/gemini-server';

const HistoryItemSchema = z.object({
  role: z.enum(['user', 'model']),
  text: z.string().min(1).max(8000),
});

const SchoolContextSchema = z
  .object({
    schoolName: z.string().max(120).optional(),
    teachers: z
      .array(
        z.object({
          name: z.string(),
          discipline: z.string().optional(),
        })
      )
      .max(60)
      .optional(),
    classes: z
      .array(
        z.object({
          name: z.string(),
          subjects: z.array(z.string()).max(25),
          studentCount: z.number().optional(),
        })
      )
      .max(60)
      .optional(),
    timetableLessonCount: z.number().optional(),
  })
  .optional();

const AssistantRequestSchema = z.object({
  prompt: z.string().trim().min(1, 'Digite uma solicitação para o Gemini.').max(6000),
  history: z.array(HistoryItemSchema).max(20).optional(),
  schoolContext: SchoolContextSchema,
});

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.json();
    const parsed = AssistantRequestSchema.safeParse(rawBody);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Solicitação inválida. Escreva uma pergunta ou pedido pedagógico.' },
        { status: 400 }
      );
    }

    const { prompt, history = [], schoolContext } = parsed.data;
    const ai = getGeminiClient();

    const contextBlocks: string[] = [];
    if (schoolContext) {
      if (schoolContext.schoolName) {
        contextBlocks.push(`Escola: ${schoolContext.schoolName}`);
      }
      if (schoolContext.teachers && schoolContext.teachers.length > 0) {
        contextBlocks.push(
          `Professores cadastrados: ${schoolContext.teachers
            .map((t) => `${t.name}${t.discipline ? ` (${t.discipline})` : ''}`)
            .join(', ')}`
        );
      }
      if (schoolContext.classes && schoolContext.classes.length > 0) {
        contextBlocks.push(
          `Turmas ativas: ${schoolContext.classes
            .map(
              (c) =>
                `${c.name} [${c.subjects.join(', ')}]${
                  typeof c.studentCount === 'number'
                    ? ` (${c.studentCount} alunos)`
                    : ''
                }`
            )
            .join('; ')}`
        );
      }
      if (typeof schoolContext.timetableLessonCount === 'number') {
        contextBlocks.push(
          `Aulas cadastradas na Central de Horários: ${schoolContext.timetableLessonCount}`
        );
      }
    }

    const systemInstruction = [
      'Você é o Assistente Pedagógico do Codebody, voltado para coordenadores escolares e professores brasileiros.',
      'Responda sempre em Português do Brasil, com clareza, objetividade e organização prática (use listas numeradas ou tópicos curtos quando útil, sem markdown excessivo).',
      'Você ajuda com planos de aula alinhados à BNCC, atividades, provas com gabarito, organização de grade horária, feedback pedagógico e rotinas docentes.',
      contextBlocks.length > 0
        ? `\nContexto atual da escola:\n${contextBlocks.join('\n')}`
        : '',
    ]
      .filter(Boolean)
      .join('\n');

    const contents = [
      ...history.map((item) => ({
        role: item.role,
        parts: [{ text: item.text }],
      })),
      {
        role: 'user' as const,
        parts: [{ text: prompt }],
      },
    ];

    const response = await withGeminiRetry(() =>
      ai.models.generateContent({
        model: GEMINI_DEFAULT_MODEL,
        contents,
        config: {
          systemInstruction,
        },
      })
    );

    const text = (response.text ?? '').trim();
    if (!text) {
      return NextResponse.json(
        { error: 'O Gemini não retornou texto para esta solicitação.' },
        { status: 502 }
      );
    }

    return NextResponse.json({
      reply: text,
      model: GEMINI_DEFAULT_MODEL,
    });
  } catch (error: unknown) {
    const formatted = formatGeminiError(error);
    console.error('[API /api/gemini/assistant] Error:', formatted.message);
    return NextResponse.json(
      { error: formatted.message },
      { status: formatted.status }
    );
  }
}
