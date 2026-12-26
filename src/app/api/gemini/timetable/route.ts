import { NextRequest, NextResponse } from 'next/server';
import { Type } from '@google/genai';
import { z } from 'zod';
import {
  getGeminiClient,
  GEMINI_DEFAULT_MODEL,
  withGeminiRetry,
  formatGeminiError,
} from '@/lib/gemini-server';

const TimetableLessonInputSchema = z.object({
  id: z.string(),
  day: z.string(),
  teacherName: z.string(),
  className: z.string(),
  subject: z.string(),
  room: z.string(),
  startTime: z.string(),
  endTime: z.string(),
});

const TimetableConflictInputSchema = z.object({
  type: z.string(),
  day: z.string(),
  message: z.string(),
});

const RequestBodySchema = z.object({
  dayLabel: z.string().min(1).max(60),
  lessons: z.array(TimetableLessonInputSchema).max(200),
  conflicts: z.array(TimetableConflictInputSchema).max(100),
});

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.json();
    const parsed = RequestBodySchema.safeParse(rawBody);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: 'Dados de horário inválidos para análise.',
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const { dayLabel, lessons, conflicts } = parsed.data;
    const ai = getGeminiClient();

    const prompt = [
      `Você é um coordenador pedagógico especialista em grade horária escolar brasileira.`,
      `Analise a grade de horários (${dayLabel}) abaixo e forneça recomendações objetivas em português do Brasil.`,
      ``,
      `Aulas cadastradas:`,
      JSON.stringify(lessons, null, 2),
      ``,
      `Conflitos detectados automaticamente:`,
      conflicts.length > 0
        ? JSON.stringify(conflicts, null, 2)
        : 'Nenhum conflito detectado.',
      ``,
      `Retorne um resumo executivo curto (máximo 2 frases) e de 2 a 5 recomendações práticas (para resolver conflitos ou melhorar distribuição pedagógica e intervalos).`,
    ].join('\n');

    const response = await withGeminiRetry(() =>
      ai.models.generateContent({
        model: GEMINI_DEFAULT_MODEL,
        contents: prompt,
        config: {
          systemInstruction:
            'Responda sempre em Português do Brasil, de forma clara, direta e útil para coordenadores escolares.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: {
                type: Type.STRING,
                description: 'Resumo executivo da saúde da grade horária.',
              },
              recommendations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    action: { type: Type.STRING },
                    priority: { type: Type.STRING },
                  },
                  required: ['title', 'action', 'priority'],
                },
              },
            },
            required: ['summary', 'recommendations'],
          },
        },
      })
    );

    const text = (response.text ?? '').trim();
    if (!text) {
      return NextResponse.json(
        { error: 'O Gemini não retornou conteúdo para esta análise.' },
        { status: 502 }
      );
    }

    const data = JSON.parse(text);
    return NextResponse.json(data);
  } catch (error: unknown) {
    const formatted = formatGeminiError(error);
    console.error('[API /api/gemini/timetable] Error:', formatted.message);
    return NextResponse.json(
      { error: formatted.message },
      { status: formatted.status }
    );
  }
}
