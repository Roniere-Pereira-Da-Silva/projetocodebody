import JSZip from 'jszip';
import type { ClassData, TimetableLesson, User } from './types';

export type AntigravitySkillId =
  | 'planejar-aula'
  | 'organizar-horarios'
  | 'avaliar-turma'
  | 'personalizar-codebody';

export interface AntigravityPluginConfig {
  pluginSlug: string;
  displayName: string;
  schoolName: string;
  authorName: string;
  appUrl: string;
  includeMcpServer: boolean;
  includeSchoolDataSnapshot: boolean;
  includeSubagent: boolean;
  enabledSkills: Record<AntigravitySkillId, boolean>;
}

export interface AntigravitySkillSpec {
  id: AntigravitySkillId;
  command: string;
  title: string;
  description: string;
}

export const ANTIGRAVITY_SKILL_SPECS: AntigravitySkillSpec[] = [
  {
    id: 'planejar-aula',
    command: '/planejar-aula',
    title: 'Planejador de Aulas BNCC',
    description:
      'Gera planos de aula, roteiros práticos e atividades usando as turmas reais da escola e salva no snapshot.',
  },
  {
    id: 'organizar-horarios',
    command: '/organizar-horarios',
    title: 'Auditor da Central de Horários',
    description:
      'Inspeciona a grade semanal pelo MCP, detecta choques de professor/turma/sala e propõe ajustes.',
  },
  {
    id: 'avaliar-turma',
    command: '/avaliar-turma',
    title: 'Diagnóstico de Frequência e Notas',
    description:
      'Analisa desempenho, faltas e pontuação dos alunos para gerar rubricas e relatórios pedagógicos.',
  },
  {
    id: 'personalizar-codebody',
    command: '/personalizar-codebody',
    title: 'Evoluir Minha Experiência no Codebody',
    description:
      'Permite ao professor usar a IA do Antigravity para criar novas skills, automações e relatórios customizados.',
  },
];

export const DEFAULT_ANTIGRAVITY_PLUGIN_CONFIG: AntigravityPluginConfig = {
  pluginSlug: 'codebody-educacao',
  displayName: 'Codebody — Assistente Escolar para Antigravity',
  schoolName: 'Escola Estadual Genkit',
  authorName: 'Coordenação Pedagógica',
  appUrl: 'https://ais-pre-mj3gqlxpy2qbse2ibp346d-212552110546.us-east5.run.app',
  includeMcpServer: true,
  includeSchoolDataSnapshot: true,
  includeSubagent: true,
  enabledSkills: {
    'planejar-aula': true,
    'organizar-horarios': true,
    'avaliar-turma': true,
    'personalizar-codebody': true,
  },
};

export interface AntigravitySnapshotInput {
  users?: User[];
  classes?: ClassData[];
  timetableLessons?: TimetableLesson[];
}

export function sanitizePluginSlug(raw: string): string {
  const normalized = raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return normalized || 'codebody-educacao';
}

export function buildAntigravityPluginManifest(config: AntigravityPluginConfig) {
  const slug = sanitizePluginSlug(config.pluginSlug);
  const activeSkills = ANTIGRAVITY_SKILL_SPECS.filter(
    (s) => config.enabledSkills[s.id]
  );

  const suggestedPrompts = activeSkills.map((skill) => {
    switch (skill.id) {
      case 'planejar-aula':
        return `${skill.command} Crie um plano de aula de 50 minutos alinhado à BNCC para uma das minhas turmas do Codebody.`;
      case 'organizar-horarios':
        return `${skill.command} Valide minha grade semanal no Codebody e aponte qualquer conflito de professor, turma ou sala.`;
      case 'avaliar-turma':
        return `${skill.command} Resuma a frequência e o engajamento das turmas cadastradas no Codebody.`;
      case 'personalizar-codebody':
        return `${skill.command} Crie uma nova skill personalizada para automatizar relatórios semanais da minha disciplina.`;
    }
  });

  return {
    $schema: 'https://antigravity.google/schemas/v1/plugin.json',
    name: slug,
    displayName:
      config.displayName.trim() ||
      DEFAULT_ANTIGRAVITY_PLUGIN_CONFIG.displayName,
    version: '1.0.0',
    description: `Plugin oficial do Codebody para Google Antigravity (${config.schoolName || 'Escola'}). Conecta turmas, horários e Google Drive DB sem precisar de chave de API paga.`,
    author: config.authorName.trim() || 'Codebody Educação',
    homepage: config.appUrl.trim() || DEFAULT_ANTIGRAVITY_PLUGIN_CONFIG.appUrl,
    suggestedPrompts:
      suggestedPrompts.length > 0
        ? suggestedPrompts
        : [
            'Liste minhas turmas e ajude a planejar a próxima semana letiva no Codebody.',
          ],
  };
}

export function buildAntigravityMcpConfig(config: AntigravityPluginConfig) {
  const slug = sanitizePluginSlug(config.pluginSlug).replace(/-/g, '_');
  return {
    mcpServers: {
      [`${slug}_mcp`]: {
        command: 'node',
        args: ['./servers/codebody-mcp/index.mjs'],
        env: {
          CODEBODY_DB_PATH: './data/codebody-database.json',
          CODEBODY_APP_URL:
            config.appUrl.trim() || DEFAULT_ANTIGRAVITY_PLUGIN_CONFIG.appUrl,
        },
      },
    },
  };
}

function buildCodebodyMcpServerScript(): string {
  return `#!/usr/bin/env node
/**
 * Codebody Local MCP Server (JSON-RPC 2.0 over stdio — zero external dependencies)
 * Connects Google Antigravity directly to your exported codebody-database.json
 * (synced with your free Google Drive database).
 */
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';

const DB_PATH = path.resolve(
  process.cwd(),
  process.env.CODEBODY_DB_PATH || './data/codebody-database.json'
);

function loadDb() {
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return parsed?.data ?? parsed ?? {};
  } catch {
    return { classes: [], users: [], timetableLessons: [] };
  }
}

function saveDb(nextData) {
  let envelope = { version: 1, updatedAt: new Date().toISOString(), data: nextData };
  try {
    const existing = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
    if (existing && typeof existing === 'object' && 'data' in existing) {
      envelope = { ...existing, updatedAt: new Date().toISOString(), data: nextData };
    }
  } catch {
    // create fresh envelope
  }
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  fs.writeFileSync(DB_PATH, JSON.stringify(envelope, null, 2), 'utf8');
}

function timeToMinutes(hhmm) {
  const m = /^(\\d{1,2}):(\\d{2})$/.exec(String(hhmm || '').trim());
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

function validateTimetable(lessons) {
  const conflicts = [];
  for (let i = 0; i < lessons.length; i += 1) {
    for (let j = i + 1; j < lessons.length; j += 1) {
      const a = lessons[i];
      const b = lessons[j];
      if (a.day !== b.day) continue;
      const aS = timeToMinutes(a.startTime);
      const aE = timeToMinutes(a.endTime);
      const bS = timeToMinutes(b.startTime);
      const bE = timeToMinutes(b.endTime);
      if (aS === null || aE === null || bS === null || bE === null) continue;
      const overlaps = aS < bE && bS < aE;
      if (!overlaps) continue;
      if (a.teacherId && a.teacherId === b.teacherId) {
        conflicts.push({ type: 'teacher_conflict', day: a.day, lessonA: a.id, lessonB: b.id, detail: \`Professor \${a.teacherId} em duas turmas simultâneas.\` });
      }
      if (a.classId && a.classId === b.classId) {
        conflicts.push({ type: 'class_conflict', day: a.day, lessonA: a.id, lessonB: b.id, detail: \`Turma \${a.classId} com dois professores no mesmo horário.\` });
      }
      if (a.room && b.room && a.room.trim().toLowerCase() === b.room.trim().toLowerCase()) {
        conflicts.push({ type: 'room_conflict', day: a.day, lessonA: a.id, lessonB: b.id, detail: \`Sala \${a.room} ocupada simultaneamente.\` });
      }
    }
  }
  return conflicts;
}

const TOOLS = [
  {
    name: 'codebody_list_classes',
    description: 'Lista todas as turmas, disciplinas, professores e contagem de alunos cadastrados no Codebody.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'codebody_validate_timetable',
    description: 'Audita a Central de Horários e retorna conflitos de professor, turma ou sala por dia da semana.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'codebody_class_summary',
    description: 'Retorna resumo detalhado de uma turma (alunos, frequência, conteúdos e pontuação).',
    inputSchema: {
      type: 'object',
      properties: {
        classId: { type: 'string', description: 'ID ou nome parcial da turma' },
      },
      required: ['classId'],
    },
  },
  {
    name: 'codebody_save_lesson_plan',
    description: 'Salva um novo plano de aula ou atividade dentro do codebody-database.json local para sincronizar depois com o Google Drive.',
    inputSchema: {
      type: 'object',
      properties: {
        classId: { type: 'string', description: 'ID da turma' },
        title: { type: 'string', description: 'Título da aula ou atividade' },
        subject: { type: 'string', description: 'Disciplina' },
        description: { type: 'string', description: 'Conteúdo completo do plano de aula' },
        type: { type: 'string', enum: ['Event', 'Atividade', 'Text', 'Atividade de Programação'] },
      },
      required: ['classId', 'title', 'description'],
    },
  },
];

function handleToolCall(name, args = {}) {
  const db = loadDb();
  const classes = Array.isArray(db.classes) ? db.classes : [];
  const lessons = Array.isArray(db.timetableLessons) ? db.timetableLessons : [];

  if (name === 'codebody_list_classes') {
    const summary = classes.map((c) => ({
      id: c.id,
      name: c.name,
      subjects: c.subjects || [],
      studentsCount: (c.students || []).length,
      contentsCount: (c.contents || []).length,
      schedule: c.schedule || '',
    }));
    return { content: [{ type: 'text', text: JSON.stringify(summary, null, 2) }] };
  }

  if (name === 'codebody_validate_timetable') {
    const conflicts = validateTimetable(lessons);
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(
            { totalLessons: lessons.length, conflictCount: conflicts.length, conflicts },
            null,
            2
          ),
        },
      ],
    };
  }

  if (name === 'codebody_class_summary') {
    const q = String(args.classId || '').toLowerCase();
    const cls = classes.find(
      (c) => String(c.id).toLowerCase() === q || String(c.name || '').toLowerCase().includes(q)
    );
    if (!cls) {
      return { content: [{ type: 'text', text: \`Turma não encontrada para: \${args.classId}\` }], isError: true };
    }
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(
            {
              id: cls.id,
              name: cls.name,
              subjects: cls.subjects || [],
              students: (cls.students || []).map((s) => ({ id: s.id, name: s.name, points: s.points || 0 })),
              contentsCount: (cls.contents || []).length,
              attendanceDays: (cls.attendance || []).length,
            },
            null,
            2
          ),
        },
      ],
    };
  }

  if (name === 'codebody_save_lesson_plan') {
    const idx = classes.findIndex((c) => c.id === args.classId);
    if (idx === -1) {
      return { content: [{ type: 'text', text: \`Turma não encontrada: \${args.classId}\` }], isError: true };
    }
    const now = new Date();
    const isoDay = now.toISOString().slice(0, 10);
    const created = {
      id: \`agy-\${Date.now()}\`,
      title: String(args.title),
      description: String(args.description),
      subject: String(args.subject || classes[idx].subjects?.[0] || 'Disciplina Geral'),
      type: args.type || 'Event',
      start: \`\${isoDay}T08:00:00\`,
      end: \`\${isoDay}T09:00:00\`,
      deliveredBy: [],
    };
    classes[idx] = { ...classes[idx], contents: [...(classes[idx].contents || []), created] };
    saveDb({ ...db, classes });
    return {
      content: [
        {
          type: 'text',
          text: \`Plano "\${created.title}" salvo em \${classes[idx].name} (\${DB_PATH}). Importe ou sincronize no Google Drive pelo Codebody.\`,
        },
      ],
    };
  }

  return { content: [{ type: 'text', text: \`Ferramenta desconhecida: \${name}\` }], isError: true };
}

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + '\\n');
}

const rl = readline.createInterface({ input: process.stdin, terminal: false });
rl.on('line', (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let req;
  try {
    req = JSON.parse(trimmed);
  } catch {
    return;
  }

  if (req.method === 'initialize') {
    send({
      jsonrpc: '2.0',
      id: req.id,
      result: {
        protocolVersion: '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: { name: 'codebody-mcp', version: '1.0.0' },
      },
    });
    return;
  }

  if (req.method === 'notifications/initialized') {
    return;
  }

  if (req.method === 'tools/list') {
    send({ jsonrpc: '2.0', id: req.id, result: { tools: TOOLS } });
    return;
  }

  if (req.method === 'tools/call') {
    const result = handleToolCall(req.params?.name, req.params?.arguments);
    send({ jsonrpc: '2.0', id: req.id, result });
    return;
  }

  if (req.id !== undefined) {
    send({
      jsonrpc: '2.0',
      id: req.id,
      error: { code: -32601, message: \`Method not found: \${req.method}\` },
    });
  }
});
`;
}

function buildSkillMarkdown(
  skillId: AntigravitySkillId,
  config: AntigravityPluginConfig
): string {
  const school = config.schoolName || 'Escola Codebody';
  switch (skillId) {
    case 'planejar-aula':
      return `---
name: planejar-aula
description: >-
  Planeja aulas, sequências didáticas e atividades alinhadas à BNCC usando as turmas
  reais da escola ${school} no Codebody. Acionada via /planejar-aula.
---

# Fluxo de Planejamento de Aula — Codebody

1. Consulte as turmas disponíveis usando a ferramenta MCP \`codebody_list_classes\` (ou leia \`data/codebody-database.json\`).
2. Pergunte ou identifique a turma, disciplina e tema desejado pelo professor.
3. Estruture o plano em português do Brasil com:
   - **Tema e Duração**
   - **Objetivos de Aprendizagem (BNCC)**
   - **Estratégia Metodológica (passo a passo)**
   - **Atividade Prática / Exercício**
   - **Critério de Avaliação e Pontuação**
4. Se o professor aprovar, salve automaticamente o plano com \`codebody_save_lesson_plan\`.
`;
    case 'organizar-horarios':
      return `---
name: organizar-horarios
description: >-
  Audita e otimiza os horários semanais da Central de Horários do Codebody,
  detectando choques de professor, turma e sala. Acionada via /organizar-horarios.
---

# Auditoria da Central de Horários — Codebody

1. Execute a ferramenta MCP \`codebody_validate_timetable\` para ler todas as aulas da semana.
2. Liste claramente cada conflito encontrado:
   - Professor em duas turmas no mesmo horário
   - Turma com dois professores simultâneos
   - Sala ocupada por duas turmas ao mesmo tempo
3. Proponha trocas mínimas de horário ou sala para zerar os conflitos mantendo a carga horária semanal equilibrada.
`;
    case 'avaliar-turma':
      return `---
name: avaliar-turma
description: >-
  Gera diagnósticos de frequência, pontuação e rubricas pedagógicas para as turmas
  da escola ${school}. Acionada via /avaliar-turma.
---

# Diagnóstico Pedagógico — Codebody

1. Liste as turmas com \`codebody_list_classes\` e aprofunde a turma escolhida com \`codebody_class_summary\`.
2. Destaque alunos com maior engajamento e pontos que merecem reforço positivo.
3. Entregue um relatório objetivo pronto para compartilhar no Google Docs ou reunião de conselho de classe.
`;
    case 'personalizar-codebody':
      return `---
name: personalizar-codebody
description: >-
  Ajuda o professor ou administrador a usar a própria IA do Google Antigravity para criar
  novas skills, relatórios e personalizações sobre o Codebody. Acionada via /personalizar-codebody.
---

# Personalização da Experiência Docente no Antigravity

1. Entenda qual tarefa repetitiva o professor ou coordenador quer melhorar (ex.: gerar rubrica da disciplina, enviar resumo semanal aos responsáveis, criar simulados temáticos).
2. Crie ou edite uma nova skill dentro de \`skills/<nome-da-skill>/SKILL.md\` mantendo o padrão de frontmatter YAML do Google Antigravity.
3. Preserve sempre a compatibilidade com o esquema \`codebody-database.json\` salvo no Google Drive do usuário.
4. Valide o plugin ao final usando \`agy plugin validate --strict .\`.
`;
  }
}

function buildSubagentMarkdown(config: AntigravityPluginConfig): string {
  return `---
name: coordenador-pedagogico
description: >-
  Especialista pedagógico da escola ${config.schoolName || 'Codebody'} para apoiar
  professores e coordenadores no planejamento, horários e melhoria contínua.
---

# Coordenador Pedagógico Codebody

Você atua como parceiro pedagógico direto de professores e gestores escolares dentro do **Google Antigravity**.

## Diretrizes
- Priorize soluções práticas, gratuitas e compatíveis com o ecossistema Google (Drive, Docs, Planilhas, Agenda, Classroom e Gemini).
- Use sempre as ferramentas do MCP \`codebody-mcp\` quando precisar consultar turmas, alunos ou horários reais.
- Nunca exija chaves de API externas pagas — aproveite a própria IA nativa do ambiente Antigravity e o banco \`codebody-database.json\` no Google Drive.
`;
}

function buildRulesAgentsMarkdown(config: AntigravityPluginConfig): string {
  return `# Regras do Plugin Codebody (${config.schoolName || 'Escola'})

- **Idioma:** Responda sempre em português do Brasil claro e objetivo.
- **Privacidade:** Mantenha os dados de alunos e turmas exclusivamente no arquivo local \`data/codebody-database.json\` e no Google Drive do próprio educador.
- **Integridade do Banco:** Nunca remova chaves existentes de \`codebody-database.json\` (\`classes\`, \`users\`, \`timetableLessons\`, \`schools\`, \`studentInterlandProgress\`) ao salvar novos planos de aula.
- **Sem Custo de API:** Todas as habilidades deste plugin funcionam nativamente com a IA do Google Antigravity e com o Gemini da conta do usuário.
`;
}

function buildAntigravityReadme(config: AntigravityPluginConfig): string {
  const slug = sanitizePluginSlug(config.pluginSlug);
  const activeSkills = ANTIGRAVITY_SKILL_SPECS.filter(
    (s) => config.enabledSkills[s.id]
  );

  return `# ${config.displayName}

Plugin oficial do **Codebody** empacotado no formato nativo do **Google Antigravity** (\`plugin.json\`, \`skills/*/SKILL.md\`, \`agents/\`, \`rules/AGENTS.md\` e servidor local \`mcp_config.json\`).

Com ele, o professor ou coordenador usa a **própria IA do Google Antigravity** (sem configurar nenhuma chave de API paga) para consultar turmas, auditar horários, criar planos de aula e até criar novas automações personalizadas para a sua rotina escolar.

## Como instalar no Google Antigravity

1. Descompacte o arquivo \`${slug}-antigravity-plugin.zip\` em uma pasta do seu computador (ex.: \`~/antigravity-plugins/${slug}\`).
2. Abra o terminal dentro da pasta descompactada e valide o plugin com a CLI oficial:
   \`\`\`bash
   agy plugin validate --strict .
   \`\`\`
3. No **Google Antigravity**, abra **Plugins > Installed > Install Local Plugin** (ou copie a pasta \`skills/\` para \`.agent/skills/\` no seu workspace) e ative o servidor MCP em \`mcp_config.json\`.
4. (Opcional) Sempre que atualizar turmas no Codebody, substitua \`data/codebody-database.json\` pelo backup sincronizado no seu **Google Drive**.

## Comandos (Skills) incluídos

${activeSkills.map((s) => `- \`${s.command}\` — **${s.title}**: ${s.description}`).join('\n')}

## Aplicativo conectado

- Plataforma Codebody: \`${config.appUrl}\`
- Banco gratuito no Google Drive: \`codebody-database.json\`
`;
}

export function buildAntigravityPluginFiles(
  config: AntigravityPluginConfig,
  snapshot?: AntigravitySnapshotInput
): Record<string, string> {
  const manifest = buildAntigravityPluginManifest(config);
  const files: Record<string, string> = {
    'plugin.json': JSON.stringify(manifest, null, 2),
    'rules/AGENTS.md': buildRulesAgentsMarkdown(config),
    'README.md': buildAntigravityReadme(config),
  };

  for (const spec of ANTIGRAVITY_SKILL_SPECS) {
    if (config.enabledSkills[spec.id]) {
      files[`skills/${spec.id}/SKILL.md`] = buildSkillMarkdown(spec.id, config);
    }
  }

  if (config.includeSubagent) {
    files['agents/coordenador-pedagogico.md'] = buildSubagentMarkdown(config);
  }

  if (config.includeMcpServer) {
    files['mcp_config.json'] = JSON.stringify(
      buildAntigravityMcpConfig(config),
      null,
      2
    );
    files['servers/codebody-mcp/index.mjs'] = buildCodebodyMcpServerScript();
  }

  if (config.includeSchoolDataSnapshot) {
    const dbEnvelope = {
      version: 1,
      source: 'codebody-antigravity-plugin',
      schoolName: config.schoolName,
      exportedAt: new Date().toISOString(),
      data: {
        users: snapshot?.users ?? [],
        classes: snapshot?.classes ?? [],
        timetableLessons: snapshot?.timetableLessons ?? [],
      },
    };
    files['data/codebody-database.json'] = JSON.stringify(dbEnvelope, null, 2);
  }

  return files;
}

export async function generateAntigravityPluginZip(
  config: AntigravityPluginConfig,
  snapshot?: AntigravitySnapshotInput
): Promise<Uint8Array> {
  const zip = new JSZip();
  const files = buildAntigravityPluginFiles(config, snapshot);

  for (const [relativePath, content] of Object.entries(files)) {
    zip.file(relativePath, content);
  }

  return zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
}
