import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  clearServerGeminiInbox,
  deleteServerGeminiInboxItem,
  getServerGeminiInbox,
  pushServerGeminiInbox,
} from '@/lib/gemini-inbox';

const PushInboxSchema = z.object({
  title: z.string().trim().max(160).optional(),
  content: z
    .string()
    .trim()
    .min(1, 'O conteúdo da resposta do Gemini não pode estar vazio.')
    .max(20000),
  prompt: z.string().trim().max(4000).optional(),
  source: z
    .enum(['chrome-extension', 'antigravity-plugin', 'direct-api', 'webhook'])
    .optional(),
  sourceUrl: z.string().trim().max(1000).optional(),
  suggestedClassId: z.string().trim().max(120).optional(),
  suggestedSubject: z.string().trim().max(120).optional(),
});

function buildCorsHeaders(req: NextRequest): HeadersInit {
  const origin = req.headers.get('origin') || '';
  const allowOrigin =
    origin === 'https://gemini.google.com' ||
    origin.startsWith('chrome-extension://') ||
    origin.startsWith('https://') ||
    origin.startsWith('http://localhost:')
      ? origin
      : '*';

  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

export async function OPTIONS(req: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: buildCorsHeaders(req),
  });
}

export async function GET(req: NextRequest) {
  const items = getServerGeminiInbox();
  return NextResponse.json(
    {
      items,
      count: items.length,
    },
    {
      status: 200,
      headers: buildCorsHeaders(req),
    }
  );
}

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.json();
    const parsed = PushInboxSchema.safeParse(rawBody);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            'Envie um JSON válido com o campo "content".',
        },
        {
          status: 400,
          headers: buildCorsHeaders(req),
        }
      );
    }

    const item = pushServerGeminiInbox(parsed.data);
    return NextResponse.json(
      {
        ok: true,
        item,
        count: getServerGeminiInbox().length,
      },
      {
        status: 201,
        headers: buildCorsHeaders(req),
      }
    );
  } catch {
    return NextResponse.json(
      { error: 'Corpo JSON inválido ao enviar resposta para o Codebody.' },
      {
        status: 400,
        headers: buildCorsHeaders(req),
      }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('id')?.trim();
  const clearAll = req.nextUrl.searchParams.get('all') === '1';

  if (clearAll) {
    clearServerGeminiInbox();
    return NextResponse.json(
      { ok: true, count: 0 },
      { status: 200, headers: buildCorsHeaders(req) }
    );
  }

  if (!id) {
    return NextResponse.json(
      { error: 'Informe o parâmetro ?id=<id> ou ?all=1 para limpar.' },
      { status: 400, headers: buildCorsHeaders(req) }
    );
  }

  const removed = deleteServerGeminiInboxItem(id);
  return NextResponse.json(
    {
      ok: true,
      removed,
      count: getServerGeminiInbox().length,
    },
    {
      status: 200,
      headers: buildCorsHeaders(req),
    }
  );
}
