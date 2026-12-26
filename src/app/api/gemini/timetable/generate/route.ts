import { NextRequest, NextResponse } from 'next/server';
import { Type } from '@google/genai';
import { z } from 'zod';
import {
  getGeminiClient,
  GEMINI_DEFAULT_MODEL,
  withGeminiRetry,
  formatGeminiError,
} from '@/lib/gemini-server';

const GenerateTimetableSchema = z.object({
  day: z.enum(['segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado']),
  dayLabel: z.string().min(1).max(60),
  teachers: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        discipline: z.string().optional(),
      })
    )
    .min(1)
    .max(50),
  classes: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        subjects: z.array(z.string()).max(30),
      })
    )
    .min(1)
    .max(50),
  existingLessons: z
    .array(
      z.object({
        teacherId: z.string(),
        classId: z.string(),
        subject: z.string(),
        room: z.string(),
        startTime: z.string(),
        endTime: z.string(),
      })
    )
    .max(100)
    .optional(),
});

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.json();
    const parsed = GenerateTimetableSchema.safeParse(rawBody);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            'Cadastre ao menos um professor e uma turma antes de gerar horários com o Gemini.',
        },
        { status: 400 }
      );
    }

    const { day, dayLabel, teachers, classes, existingLessons = [] } = parsed.data;
    const ai = getGeminiClient();

    const prompt = [
      `Monte uma distribuição de aulas para ${dayLabel} SEM CONFLITOS para esta escola brasileira.`,
      `Regras obrigatórias:`,
      `1. Use SOMENTE os IDs exatos de teacherId e classId listados abaixo.`,
      `2. Um professor NÃO pode dar duas aulas no mesmo horário.`,
      `3. Uma turma NÃO pode ter dois professores no mesmo horário.`,
      `4. Uma sala NÃO pode ser usada por duas turmas no mesmo horário.`,
      `5. Use faixas padrão de 50 minutos (ex.: 07:30-08:20, 08:20-09:10, 09:30-10:20, 10:20-11:10, 11:10-12:00).`,
      `6. Gere entre 2 e 3 aulas por professor para ${dayLabel}, distribuindo bem as turmas e salas (ex.: Sala 101, Sala 102, Lab. Informática, LIED, Sala Maker).`,
      ``,
      `Professores disponíveis:`,
      JSON.stringify(teachers, null, 2),
      ``,
      `Turmas e disciplinas disponíveis:`,
      JSON.stringify(classes, null, 2),
      ``,
      existingLessons.length > 0
        ? `Aulas já existentes neste dia (use como referência para melhorar ou complementar sem conflitos):\n${JSON.stringify(existingLessons, null, 2)}`
        : 'Ainda não há aulas cadastradas neste dia.',
    ].join('\n');

    const response = await withGeminiRetry(() =>
      ai.models.generateContent({
        model: GEMINI_DEFAULT_MODEL,
        contents: prompt,
        config: {
          systemInstruction:
            'Você é um especialista em alocação de horários escolares sem conflitos. Retorne apenas JSON válido no esquema especificado.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: {
                type: Type.STRING,
                description: 'Explicação curta em português da grade gerada.',
              },
              lessons: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    teacherId: { type: Type.STRING },
                    classId: { type: Type.STRING },
                    subject: { type: Type.STRING },
                    room: { type: Type.STRING },
                    startTime: { type: Type.STRING },
                    endTime: { type: Type.STRING },
                    lessonCount: { type: Type.INTEGER },
                  },
                  required: [
                    'teacherId',
                    'classId',
                    'subject',
                    'room',
                    'startTime',
                    'endTime',
                  ],
                },
              },
            },
            required: ['summary', 'lessons'],
          },
        },
      })
    );

    const text = (response.text ?? '').trim();
    if (!text) {
      return NextResponse.json(
        { error: 'O Gemini não retornou aulas para este dia.' },
        { status: 502 }
      );
    }

    const parsedOutput = JSON.parse(text) as {
      summary?: string;
      lessons?: Array<{
        teacherId: string;
        classId: string;
        subject: string;
        room: string;
        startTime: string;
        endTime: string;
        lessonCount?: number;
      }>;
    };

    const validTeacherIds = new Set(teachers.map((t) => t.id));
    const validClassIds = new Set(classes.map((c) => c.id));

    const safeLessons = (parsedOutput.lessons || [])
      .filter(
        (item) =>
          validTeacherIds.has(item.teacherId) &&
          validClassIds.has(item.classId) &&
          Boolean(item.startTime) &&
          Boolean(item.endTime)
      )
      .map((item, idx) => ({
        day,
        teacherId: item.teacherId,
        classId: item.classId,
        subject: item.subject || 'Aula',
        room: item.room || 'Sala 101',
        startTime: item.startTime,
        endTime: item.endTime,
        lessonCount: item.lessonCount && item.lessonCount > 0 ? item.lessonCount : 1,
        order: idx,
      }));

    return NextResponse.json({
      summary:
        parsedOutput.summary ||
        `Grade automática gerada para ${dayLabel} com ${safeLessons.length} aulas.`,
      lessons: safeLessons,
    });
  } catch (error: unknown) {
    const formatted = formatGeminiError(error);
    console.error('[API /api/gemini/timetable/generate] Error:', formatted.message);
    return NextResponse.json(
      { error: formatted.message },
      { status: formatted.status }
    );
  }
}
