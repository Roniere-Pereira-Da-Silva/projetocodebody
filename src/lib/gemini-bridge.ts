import type { ClassContent, ClassData, TimetableLesson, User } from './types';

export interface SchoolContextInput {
  schoolName: string;
  userName: string;
  userRole: User['role'];
  teachers: User[];
  classes: ClassData[];
  lessons: TimetableLesson[];
}

export interface GeminiPromptTemplate {
  id: string;
  title: string;
  subtitle: string;
  category: 'planejamento' | 'avaliacao' | 'horarios' | 'personalizacao';
  prompt: string;
}

export const GEMINI_WEB_URL = 'https://gemini.google.com/app';
export const GEMINI_GEMS_URL = 'https://gemini.google.com/gems/create';

export const GEMINI_DIRECT_TEMPLATES: GeminiPromptTemplate[] = [
  {
    id: 'lesson-plan',
    title: 'Gerar plano de aula (BNCC)',
    subtitle: 'Objetivos, metodologia ativa, prática e avaliação',
    category: 'planejamento',
    prompt:
      'Crie um plano de aula prático de 50 minutos alinhado à BNCC usando os dados da minha turma abaixo. Inclua: título da aula, objetivos de aprendizagem, sequência didática passo a passo, atividade prática e rubrica de avaliação.',
  },
  {
    id: 'exam-rubric',
    title: 'Criar avaliação com gabarito',
    subtitle: 'Questões objetivas, dissertativas e pontuação',
    category: 'avaliacao',
    prompt:
      'Elabore uma avaliação equilibrada com 5 questões (3 objetivas e 2 dissertativas) conectada aos conteúdos ativos da turma abaixo, incluindo gabarito comentado e critérios claros de pontuação.',
  },
  {
    id: 'timetable-audit',
    title: 'Otimizar grade semanal',
    subtitle: 'Sugestões sem conflitos para professores e salas',
    category: 'horarios',
    prompt:
      'Analise os professores, turmas e aulas cadastradas abaixo na Central de Horários do Codebody. Aponte possíveis sobrecargas, janelas desnecessárias e proponha uma distribuição semanal mais equilibrada.',
  },
  {
    id: 'student-engagement',
    title: 'Plano de engajamento e gamificação',
    subtitle: 'Missões para o Meu Prédio 3D e Interland',
    category: 'planejamento',
    prompt:
      'Com base nas turmas e alunos abaixo, sugira 4 missões práticas semanais com pontuação progressiva que estimulem entregas em sala, colaboração entre colegas e cidadania digital.',
  },
  {
    id: 'antigravity-customize',
    title: 'Evoluir meu fluxo no Antigravity',
    subtitle: 'Ideias de automações e melhorias pedagógicas',
    category: 'personalizacao',
    prompt:
      'Atue como especialista em tecnologia educacional usando o plugin Codebody no Google Antigravity. Sugira 3 melhorias práticas (novas skills, relatórios automáticos ou rotinas de sala) adaptadas ao perfil da minha escola abaixo.',
  },
];

const ROLE_LABELS: Record<User['role'], string> = {
  admin: 'Coordenação / Direção Escolar',
  teacher: 'Professor(a)',
  student: 'Estudante',
};

/**
 * Formats live school records into a clean, compact Markdown context block
 * suitable for pasting into Gemini Web, uploading to a Gem, or syncing to Google Drive.
 */
export function buildSchoolContextMarkdown(input: SchoolContextInput): string {
  const { schoolName, userName, userRole, teachers, classes, lessons } = input;
  const totalStudents = classes.reduce(
    (acc, cls) => acc + (cls.students?.length || 0),
    0
  );

  const lines: string[] = [
    `# Contexto Escolar — ${schoolName || 'Escola Codebody'}`,
    '',
    `- **Usuário:** ${userName || 'Docente'} (${ROLE_LABELS[userRole] || 'Docente'})`,
    `- **Resumo:** ${classes.length} turma(s) ativa(s) · ${teachers.length} docente(s) · ${totalStudents} aluno(s) · ${lessons.length} aula(s) na grade`,
    '',
    '## Turmas e Disciplinas',
  ];

  if (classes.length === 0) {
    lines.push('- Nenhuma turma cadastrada ainda.');
  } else {
    for (const cls of classes.slice(0, 15)) {
      const subjects =
        cls.subjects && cls.subjects.length > 0
          ? cls.subjects.join(', ')
          : 'Disciplina Geral';
      const studentCount = cls.students?.length || 0;
      const contentCount = cls.contents?.length || 0;
      lines.push(
        `- **${cls.name}** (${studentCount} alunos, ${contentCount} conteúdos) — Disciplinas: ${subjects}${cls.schedule ? ` | Horário: ${cls.schedule}` : ''}`
      );
    }
  }

  lines.push('', '## Corpo Docente');
  if (teachers.length === 0) {
    lines.push('- Nenhum docente cadastrado.');
  } else {
    for (const t of teachers.slice(0, 20)) {
      lines.push(`- ${t.name}${t.email ? ` (${t.email})` : ''}`);
    }
  }

  if (lessons.length > 0) {
    lines.push('', '## Grade da Central de Horários');
    const teacherById = new Map(teachers.map((t) => [t.id, t.name]));
    const classById = new Map(classes.map((c) => [c.id, c.name]));
    for (const l of lessons.slice(0, 25)) {
      const teacherName = teacherById.get(l.teacherId) || l.teacherId;
      const className = classById.get(l.classId) || l.classId;
      lines.push(
        `- ${l.day.toUpperCase()} ${l.startTime}-${l.endTime} | ${l.subject} | Turma: ${className} | Prof.: ${teacherName}${l.room ? ` | Sala: ${l.room}` : ''}`
      );
    }
  }

  return lines.join('\n');
}

/**
 * Builds the complete prompt ready to copy & paste directly into the user's own Gemini Web chat.
 */
export function buildEnrichedGeminiPrompt(
  userPrompt: string,
  contextInput: SchoolContextInput,
  includeContext: boolean
): string {
  const trimmed = userPrompt.trim();
  if (!includeContext) return trimmed;

  const contextBlock = buildSchoolContextMarkdown(contextInput);
  return [
    trimmed || 'Ajude-me no planejamento pedagógico com base nos dados abaixo.',
    '',
    '---',
    contextBlock,
    '---',
    'Responda em português do Brasil, de forma prática, organizada e pronta para aplicar em sala de aula.',
  ].join('\n');
}

/**
 * Generates ready-to-paste instructions for creating a custom "Gem" inside the user's own Gemini account.
 */
export function buildCodebodyGemInstructions(
  schoolName: string,
  userRole: User['role']
): {
  gemName: string;
  gemDescription: string;
  instructions: string;
} {
  const safeSchool = schoolName.trim() || 'Minha Escola';
  const roleLabel = ROLE_LABELS[userRole] || 'Docente';

  return {
    gemName: `Codebody — Assistente de ${safeSchool}`,
    gemDescription: `Assistente pedagógico conectado aos dados do Codebody e ao Google Drive para ${roleLabel}.`,
    instructions: [
      `Você é o assistente pedagógico e de gestão escolar oficial da plataforma Codebody para ${safeSchool}, apoiando um perfil de ${roleLabel}.`,
      '',
      'Como trabalhar comigo:',
      '1. Sempre utilize os arquivos de contexto anexados (como codebody-contexto-escolar.md ou codebody-database.json no meu @Google Drive) antes de responder.',
      '2. Responda sempre em português do Brasil, com linguagem clara, direta e pronta para uso em sala de aula ou na coordenação.',
      '3. Ao criar planos de aula, inclua: Título, Disciplina, Objetivos (BNCC), Estratégia Metodológica, Atividade Prática e Critério de Avaliação.',
      '4. Ao revisar horários escolares, verifique conflitos de professor no mesmo horário, turma com dois professores simultâneos e choque de salas.',
      '5. Quando eu pedir materiais para importar de volta ao Codebody, formate a primeira linha com o título claro da aula ou atividade seguido do conteúdo objetivo.',
    ].join('\n'),
  };
}

/**
 * Parses a pasted response from Gemini Web and saves it cleanly into the selected class's contents.
 */
export function importGeminiReplyIntoClass(
  classes: ClassData[],
  params: {
    classId: string;
    subject: string;
    title: string;
    replyText: string;
    type: ClassContent['type'];
    referenceDate?: Date;
  }
): { classes: ClassData[]; createdContent: ClassContent | null } {
  const trimmedReply = params.replyText.trim();
  if (!trimmedReply) {
    return { classes, createdContent: null };
  }

  const targetClass = classes.find((c) => c.id === params.classId);
  if (!targetClass) {
    return { classes, createdContent: null };
  }

  const now = params.referenceDate ?? new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const inferredTitle =
    params.title.trim() ||
    trimmedReply
      .split('\n')
      .map((line) => line.replace(/^[#*\-\s]+/, '').trim())
      .find(Boolean)
      ?.slice(0, 80) ||
    'Conteúdo importado do Gemini';

  const newContent: ClassContent = {
    id: `gemini-import-${now.getTime()}`,
    title: inferredTitle,
    description: trimmedReply,
    objectives: 'Planejamento elaborado via integração direta com o Gemini do docente.',
    methodology: trimmedReply.slice(0, 600),
    type: params.type,
    subject: params.subject || targetClass.subjects?.[0] || 'Disciplina Geral',
    start: `${y}-${m}-${d}T08:00:00`,
    end: `${y}-${m}-${d}T09:00:00`,
    maxPoints: params.type === 'Atividade' ? 5 : undefined,
    deliveredBy: [],
  };

  const nextClasses = classes.map((cls) =>
    cls.id === params.classId
      ? { ...cls, contents: [...(cls.contents || []), newContent] }
      : cls
  );

  return { classes: nextClasses, createdContent: newContent };
}
