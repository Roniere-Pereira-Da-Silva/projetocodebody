import type { ClassContent, ClassData } from './types';

export type BuildingFloorSource = 'activity' | 'interland';

export interface InterlandWorld {
  id: 'reality-river' | 'mindful-mountain' | 'tower-of-treasure' | 'kind-kingdom';
  name: string;
  subtitle: string;
  pillar: string;
  description: string;
  discipline: string;
  badgeTitle: string;
  xpReward: number;
  accentHex: string;
  playUrl: string;
}

export const INTERLAND_MAIN_URL =
  'https://beinternetawesome.withgoogle.com/pt_br/interland';

export const INTERLAND_WORLDS: InterlandWorld[] = [
  {
    id: 'reality-river',
    name: 'Rio da Realidade',
    subtitle: 'Não caia em armadilhas',
    pillar: 'Fique Alerta',
    description:
      'Atravesse as corredeiras identificando golpes, phishing e notícias falsas para proteger sua jornada digital.',
    discipline: 'Segurança da Informação',
    badgeTitle: 'Detector de Armadilhas',
    xpReward: 15,
    accentHex: '#1d4ed8',
    playUrl:
      'https://beinternetawesome.withgoogle.com/pt_br/interland/landing/reality-river',
  },
  {
    id: 'mindful-mountain',
    name: 'Montanha da Consciência',
    subtitle: 'Compartilhe com cuidado',
    pillar: 'Seja Inteligente',
    description:
      'Use espelhos e lógica para decidir com quem compartilhar informações pessoais, fotos e mensagens.',
    discipline: 'Cultura digital',
    badgeTitle: 'Guardião da Privacidade',
    xpReward: 15,
    accentHex: '#d97706',
    playUrl:
      'https://beinternetawesome.withgoogle.com/pt_br/interland/landing/mindful-mountain',
  },
  {
    id: 'tower-of-treasure',
    name: 'Torre do Tesouro',
    subtitle: 'Proteja seus segredos',
    pillar: 'Seja Forte',
    description:
      'Colete itens valiosos e construa senhas impenetráveis para defender sua fortaleza contra invasores.',
    discipline: 'Segurança da Informação',
    badgeTitle: 'Mestre das Senhas',
    xpReward: 15,
    accentHex: '#059669',
    playUrl:
      'https://beinternetawesome.withgoogle.com/pt_br/interland/landing/tower-of-treasure',
  },
  {
    id: 'kind-kingdom',
    name: 'Reino Gentil',
    subtitle: 'Ser legal é importante',
    pillar: 'Seja Gentil',
    description:
      'Espalhe empatia, bloqueie comportamentos tóxicos e transforme a comunidade online em um espaço acolhedor.',
    discipline: 'Cultura digital',
    badgeTitle: 'Embaixador da Empatia',
    xpReward: 15,
    accentHex: '#dc2626',
    playUrl:
      'https://beinternetawesome.withgoogle.com/pt_br/interland/landing/kind-kingdom',
  },
];

export type InterlandProgressMap = Record<string, string[]>;

export interface BuildingFloor {
  id: string;
  floorNumber: number;
  title: string;
  subject: string;
  source: BuildingFloorSource;
  accentHex: string;
  xp: number;
  architectureStyle: 'lab' | 'studio' | 'vault' | 'interland';
  description: string;
}

export interface DisciplineProgress {
  subject: string;
  completed: number;
  inProgress: number;
  total: number;
  percent: number;
  floorsBuilt: number;
  accentHex: string;
  nextPendingTitle: string | null;
}

export interface BuildingTier {
  level: number;
  name: string;
  rooftopLabel: string;
  nextTierFloors: number | null;
}

export interface StudentTowerState {
  floors: BuildingFloor[];
  totalFloors: number;
  completedActivitiesCount: number;
  totalActivitiesCount: number;
  completedInterlandCount: number;
  totalInterlandCount: number;
  pendingActivities: ClassContent[];
  disciplineProgress: DisciplineProgress[];
  totalXp: number;
  overallCompletionPercent: number;
  tier: BuildingTier;
  skills: { name: string; value: number }[];
}

const DISCIPLINE_COLOR_PALETTE: Record<string, string> = {
  'Algoritmo e Lógica de Programação': '#1d4ed8',
  'Cultura digital': '#d97706',
  'Segurança da Informação': '#059669',
  'Banco de dados': '#7c3aed',
  'Informática Aplicada': '#0284c7',
  'Arquitetura e Montagem de Computadores': '#dc2626',
};

const FALLBACK_COLORS = ['#1d4ed8', '#059669', '#d97706', '#dc2626', '#7c3aed'];

export function getDisciplineAccentColor(subject: string): string {
  const direct = DISCIPLINE_COLOR_PALETTE[subject];
  if (direct) return direct;

  let hash = 0;
  for (let i = 0; i < subject.length; i += 1) {
    hash = (hash * 31 + subject.charCodeAt(i)) >>> 0;
  }
  return FALLBACK_COLORS[hash % FALLBACK_COLORS.length];
}

export function getBuildingTier(totalFloors: number): BuildingTier {
  if (totalFloors >= 6) {
    return {
      level: 4,
      name: 'Arranha-Céu Codebody',
      rooftopLabel: 'Observatório Orbital & Antena Mestra',
      nextTierFloors: null,
    };
  }
  if (totalFloors >= 4) {
    return {
      level: 3,
      name: 'Torre de Inovação',
      rooftopLabel: 'Mirante Solar & Torre de Rádio',
      nextTierFloors: 6,
    };
  }
  if (totalFloors >= 2) {
    return {
      level: 2,
      name: 'Edifício Maker',
      rooftopLabel: 'Terraço Criativo & Caixa d’Água Sketch',
      nextTierFloors: 4,
    };
  }
  return {
    level: 1,
    name: 'Estúdio Inicial',
    rooftopLabel: 'Laje de Obras em Expansão',
    nextTierFloors: 2,
  };
}

const ACTIVITY_TYPES = new Set([
  'Atividade',
  'Atividade de Programação',
  'Experiência do Roblox',
  'Link',
  'Upload',
  'Text',
]);

function extractPlainDescription(content: ClassContent): string {
  if (content.type === 'Atividade de Programação') {
    try {
      const parsed = JSON.parse(content.description) as { description?: string };
      if (parsed && typeof parsed.description === 'string') {
        return parsed.description;
      }
    } catch {
      return content.description;
    }
  }
  return content.description || 'Atividade concluída na disciplina.';
}

function pickArchitectureStyle(
  subject: string,
  source: BuildingFloorSource
): BuildingFloor['architectureStyle'] {
  if (source === 'interland') return 'interland';
  const normalized = subject.toLowerCase();
  if (normalized.includes('segurança') || normalized.includes('banco')) {
    return 'vault';
  }
  if (normalized.includes('algoritmo') || normalized.includes('lógica')) {
    return 'lab';
  }
  return 'studio';
}

/**
 * Pure computation mapping a student's delivered class activities and completed
 * Interland worlds into 3D building floors, discipline metrics, and level tier.
 */
export function buildStudentTowerState(
  studentId: string,
  myClass: ClassData | null | undefined,
  interlandCompletedIds: string[] = []
): StudentTowerState {
  const validInterlandIds = new Set(
    interlandCompletedIds.filter((id) =>
      INTERLAND_WORLDS.some((world) => world.id === id)
    )
  );

  const classActivities = (myClass?.contents ?? [])
    .filter((content) => ACTIVITY_TYPES.has(content.type))
    .slice()
    .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());

  const completedActivities = classActivities.filter((c) =>
    c.deliveredBy?.includes(studentId)
  );
  const pendingActivities = classActivities.filter(
    (c) => !c.deliveredBy?.includes(studentId)
  );

  const floors: BuildingFloor[] = [];

  for (const activity of completedActivities) {
    const subject =
      activity.subject ||
      myClass?.subjects?.[0] ||
      'Tecnologia e Inovação';
    floors.push({
      id: `activity-${activity.id}`,
      floorNumber: floors.length + 1,
      title: activity.title,
      subject,
      source: 'activity',
      accentHex: activity.color || getDisciplineAccentColor(subject),
      xp: Math.max(15, (activity.maxPoints ?? 10) * 2.5),
      architectureStyle: pickArchitectureStyle(subject, 'activity'),
      description: extractPlainDescription(activity),
    });
  }

  for (const world of INTERLAND_WORLDS) {
    if (validInterlandIds.has(world.id)) {
      floors.push({
        id: `interland-${world.id}`,
        floorNumber: floors.length + 1,
        title: `Interland: ${world.name}`,
        subject: world.discipline,
        source: 'interland',
        accentHex: world.accentHex,
        xp: world.xpReward,
        architectureStyle: 'interland',
        description: `${world.pillar} — ${world.subtitle}`,
      });
    }
  }

  // Build discipline breakdown combining class subjects, class contents, and Interland worlds
  const subjectSet = new Set<string>();
  for (const subj of myClass?.subjects ?? []) {
    if (subj) subjectSet.add(subj);
  }
  for (const act of classActivities) {
    if (act.subject) subjectSet.add(act.subject);
  }
  for (const world of INTERLAND_WORLDS) {
    subjectSet.add(world.discipline);
  }

  const disciplineProgress: DisciplineProgress[] = Array.from(subjectSet).map(
    (subject) => {
      const subjActivities = classActivities.filter(
        (a) =>
          (a.subject || myClass?.subjects?.[0] || 'Tecnologia e Inovação') ===
          subject
      );
      const subjCompletedActs = subjActivities.filter((a) =>
        a.deliveredBy?.includes(studentId)
      );
      const subjInProgressActs = subjActivities.filter(
        (a) =>
          !a.deliveredBy?.includes(studentId) &&
          a.inProgressBy?.includes(studentId)
      );
      const subjPendingAct = subjActivities.find(
        (a) => !a.deliveredBy?.includes(studentId)
      );

      const subjInterland = INTERLAND_WORLDS.filter(
        (w) => w.discipline === subject
      );
      const subjCompletedInterland = subjInterland.filter((w) =>
        validInterlandIds.has(w.id)
      );

      const completed = subjCompletedActs.length + subjCompletedInterland.length;
      const total = subjActivities.length + subjInterland.length;
      const percent = total > 0 ? Math.round((completed / total) * 100) : 0;

      return {
        subject,
        completed,
        inProgress: subjInProgressActs.length,
        total,
        percent,
        floorsBuilt: completed,
        accentHex: getDisciplineAccentColor(subject),
        nextPendingTitle:
          subjPendingAct?.title ??
          subjInterland.find((w) => !validInterlandIds.has(w.id))?.name ??
          null,
      };
    }
  );

  disciplineProgress.sort((a, b) => b.percent - a.percent || b.total - a.total);

  const studentRecord = myClass?.students?.find((s) => s.id === studentId);
  const basePoints = studentRecord?.points ?? 0;
  const floorXp = floors.reduce((sum, floor) => sum + floor.xp, 0);
  const totalXp = Math.round(basePoints + floorXp);

  const totalItems = classActivities.length + INTERLAND_WORLDS.length;
  const completedItems = completedActivities.length + validInterlandIds.size;
  const overallCompletionPercent =
    totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;

  const skills = Object.entries(studentRecord?.skills ?? {}).map(
    ([name, value]) => ({
      name,
      value,
    })
  );

  return {
    floors,
    totalFloors: floors.length,
    completedActivitiesCount: completedActivities.length,
    totalActivitiesCount: classActivities.length,
    completedInterlandCount: validInterlandIds.size,
    totalInterlandCount: INTERLAND_WORLDS.length,
    pendingActivities,
    disciplineProgress,
    totalXp,
    overallCompletionPercent,
    tier: getBuildingTier(floors.length),
    skills,
  };
}
