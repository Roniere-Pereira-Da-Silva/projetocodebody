import type { ClassData, User } from './types';

export interface DashboardMetrics {
  totalClasses: number;
  activeClasses: number;
  totalStudents: number;
  totalContents: number;
  averageAttendanceRate: number;
}

export interface SearchableItem {
  id: string;
  label: string;
  description: string;
  href: string;
  category: 'Navegação' | 'Turmas';
}

/**
 * Pure aggregation of real classroom metrics for the dashboard overview strip.
 */
export function computeDashboardMetrics(
  classes: ClassData[],
  referenceDate: Date = new Date()
): DashboardMetrics {
  const refDay = new Date(referenceDate);
  refDay.setHours(0, 0, 0, 0);

  let activeClasses = 0;
  let totalStudents = 0;
  let totalContents = 0;
  const classAttendanceRates: number[] = [];

  for (const cls of classes) {
    const endDate = cls.endDate ? new Date(cls.endDate.replace(/-/g, '/')) : null;
    if (!endDate || isNaN(endDate.getTime()) || endDate >= refDay) {
      activeClasses += 1;
    }

    totalStudents += cls.students?.length ?? 0;
    totalContents += cls.contents?.length ?? 0;

    const attendanceDays = cls.attendance ?? [];
    if (attendanceDays.length > 0) {
      const dailyRates: number[] = [];
      for (const day of attendanceDays) {
        const records = day.records ?? [];
        if (records.length === 0) continue;
        const presentCount = records.filter(
          (r) => r.status === 'present' || r.status === 'late'
        ).length;
        dailyRates.push((presentCount / records.length) * 100);
      }
      if (dailyRates.length > 0) {
        const classAvg =
          dailyRates.reduce((acc, rate) => acc + rate, 0) / dailyRates.length;
        classAttendanceRates.push(classAvg);
      }
    }
  }

  const averageAttendanceRate =
    classAttendanceRates.length > 0
      ? Math.round(
          classAttendanceRates.reduce((acc, r) => acc + r, 0) /
            classAttendanceRates.length
        )
      : 0;

  return {
    totalClasses: classes.length,
    activeClasses,
    totalStudents,
    totalContents,
    averageAttendanceRate,
  };
}

/**
 * Extracts a natural Portuguese greeting name, keeping honorifics like "Prof." paired with the first name.
 */
export function formatGreetingName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';
  if (
    parts.length >= 2 &&
    /^(prof\.?|profa\.?|dr\.?|dra\.?)$/i.test(parts[0])
  ) {
    return `${parts[0]} ${parts[1]}`;
  }
  return parts[0];
}

/**
 * Maps current pathname to human-readable Portuguese breadcrumb trail.
 */
export function getRouteBreadcrumb(pathname: string): {
  section: string;
  title: string;
} {
  const normalized = pathname.replace(/\/+$/, '') || '/';

  if (normalized === '/dashboard') {
    return { section: 'Início', title: 'Painel Principal' };
  }
  if (normalized.startsWith('/dashboard/classes/')) {
    return { section: 'Turmas', title: 'Gestão da Turma' };
  }
  if (normalized.startsWith('/dashboard/teacher/')) {
    return { section: 'Docentes', title: 'Turmas do Professor' };
  }
  if (normalized.startsWith('/dashboard/organizations')) {
    return { section: 'Gestão', title: 'Minha Unidade' };
  }
  if (normalized.startsWith('/dashboard/classes-overview')) {
    return { section: 'Gestão', title: 'Situação das Turmas' };
  }
  if (normalized.startsWith('/dashboard/timetable')) {
    return { section: 'Gestão', title: 'Central de Horários' };
  }
  if (normalized.startsWith('/dashboard/gemini')) {
    return { section: 'Gestão', title: 'Gemini & Antigravity' };
  }
  if (normalized.startsWith('/dashboard/schedule')) {
    return { section: 'Pedagógico', title: 'Agenda de Aulas' };
  }
  if (normalized.startsWith('/dashboard/daily-questions')) {
    return { section: 'Pedagógico', title: 'Atividade do Dia' };
  }
  if (normalized.startsWith('/dashboard/activities-management')) {
    return { section: 'Pedagógico', title: 'Banco de Atividades' };
  }
  if (normalized.startsWith('/dashboard/my-building')) {
    return { section: 'Meu Espaço', title: 'Meu Prédio 3D' };
  }
  if (normalized.startsWith('/dashboard/interland')) {
    return { section: 'Cidadania Digital', title: 'Interland' };
  }
  if (normalized.startsWith('/dashboard/activities')) {
    return { section: 'Aprendizado', title: 'Minhas Atividades' };
  }
  if (normalized.startsWith('/dashboard/course-structure')) {
    return { section: 'Pedagógico', title: 'Estrutura Curricular' };
  }
  if (normalized.startsWith('/dashboard/grades')) {
    return { section: 'Avaliação', title: 'Boletim de Notas' };
  }
  if (normalized.startsWith('/dashboard/performance')) {
    return { section: 'Avaliação', title: 'Desempenho Geral' };
  }
  if (normalized.startsWith('/dashboard/competencies')) {
    return { section: 'Avaliação', title: 'Mapa de Competências' };
  }
  if (normalized.startsWith('/dashboard/social-reality')) {
    return { section: 'Avaliação', title: 'Realidade Social' };
  }
  if (normalized.startsWith('/dashboard/bookings')) {
    return { section: 'Operacional', title: 'Reserva de Recursos' };
  }
  if (normalized.startsWith('/dashboard/kanban')) {
    return { section: 'Operacional', title: 'Fluxo de Trabalho' };
  }
  if (normalized.startsWith('/dashboard/integrations')) {
    return { section: 'Operacional', title: 'Google & Integrações' };
  }
  if (normalized.startsWith('/dashboard/extension')) {
    return { section: 'Operacional', title: 'Extensão Google Chrome' };
  }
  if (normalized.startsWith('/dashboard/chat')) {
    return { section: 'Comunicação', title: 'Mensagens' };
  }
  if (normalized.startsWith('/dashboard/studies')) {
    return { section: 'Pedagógico', title: 'Metas de Estudo' };
  }
  return { section: 'Codebody', title: 'Painel' };
}

/**
 * Builds filtered quick-search results across navigation routes and user classes.
 */
export function buildSearchResults(
  query: string,
  user: User | null,
  classes: ClassData[]
): SearchableItem[] {
  if (!user) return [];

  const normalized = query.trim().toLowerCase();

  const routes: SearchableItem[] =
    user.role === 'student'
      ? [
          {
            id: 'nav-my-building',
            label: 'Meu Prédio 3D',
            description: 'Veja sua torre crescer a cada atividade e acompanhe suas disciplinas',
            href: '/dashboard/my-building',
            category: 'Navegação',
          },
          {
            id: 'nav-activities',
            label: 'Minhas Atividades',
            description: 'Acompanhe prazos e entregas da sua turma',
            href: '/dashboard/activities',
            category: 'Navegação',
          },
          {
            id: 'nav-interland',
            label: 'Interland',
            description: 'Jogue Seja Incrível na Internet e ganhe andares bônus',
            href: '/dashboard/interland',
            category: 'Navegação',
          },
          {
            id: 'nav-daily',
            label: 'Atividade do Dia',
            description: 'Questões e desafios diários',
            href: '/dashboard/daily-questions',
            category: 'Navegação',
          },
          {
            id: 'nav-extension-student',
            label: 'Extensão Google Chrome',
            description: 'Instale o Codebody na barra lateral do Google Chrome',
            href: '/dashboard/extension',
            category: 'Navegação',
          },
        ]
      : [
          {
            id: 'nav-home',
            label: 'Painel Principal',
            description: 'Visão geral de turmas e equipe docente',
            href: '/dashboard',
            category: 'Navegação',
          },
          {
            id: 'nav-timetable',
            label: 'Central de Horários',
            description: 'Criador visual em mapa mental, quadros Trello e PDF',
            href: '/dashboard/timetable',
            category: 'Navegação',
          },
          {
            id: 'nav-gemini',
            label: 'Assistente Gemini',
            description: 'Planos de aula, provas, atividades e suporte pedagógico com IA',
            href: '/dashboard/gemini',
            category: 'Navegação',
          },
          {
            id: 'nav-schedule',
            label: 'Agenda de Aulas',
            description: 'Calendário escolar e planejamento semanal',
            href: '/dashboard/schedule',
            category: 'Navegação',
          },
          {
            id: 'nav-grades',
            label: 'Boletim de Notas',
            description: 'Lançamento e acompanhamento de notas',
            href: '/dashboard/grades',
            category: 'Navegação',
          },
          {
            id: 'nav-activities-mgmt',
            label: 'Banco de Atividades',
            description: 'Gerencie tarefas e entregas dos alunos',
            href: '/dashboard/activities-management',
            category: 'Navegação',
          },
          {
            id: 'nav-course',
            label: 'Estrutura Curricular',
            description: 'Trilhas de cursos e plano de aulas',
            href: '/dashboard/course-structure',
            category: 'Navegação',
          },
          {
            id: 'nav-performance',
            label: 'Desempenho Geral',
            description: 'Gráficos de evolução e frequência',
            href: '/dashboard/performance',
            category: 'Navegação',
          },
          {
            id: 'nav-competencies',
            label: 'Mapa de Competências',
            description: 'Análise cognitiva e socioemocional',
            href: '/dashboard/competencies',
            category: 'Navegação',
          },
          {
            id: 'nav-social',
            label: 'Realidade Social',
            description: 'Contexto e avaliação humanizada',
            href: '/dashboard/social-reality',
            category: 'Navegação',
          },
          {
            id: 'nav-bookings',
            label: 'Reserva de Recursos',
            description: 'Laboratórios, Chromebooks e salas',
            href: '/dashboard/bookings',
            category: 'Navegação',
          },
          {
            id: 'nav-kanban',
            label: 'Fluxo de Trabalho',
            description: 'Quadro semanal de planejamento',
            href: '/dashboard/kanban',
            category: 'Navegação',
          },
          {
            id: 'nav-chat',
            label: 'Mensagens',
            description: 'Comunicação interna da unidade',
            href: '/dashboard/chat',
            category: 'Navegação',
          },
          {
            id: 'nav-extension',
            label: 'Extensão Google Chrome',
            description: 'Baixe o pacote Manifest V3 (.ZIP) e configure o Side Panel',
            href: '/dashboard/extension',
            category: 'Navegação',
          },
        ];

  const scopedClasses =
    user.role === 'student'
      ? []
      : classes.filter((c) => {
          if (user.accountType === 'individual') {
            return c.teacherId === user.id && !c.schoolId;
          }
          if (user.role === 'teacher') {
            return c.teacherId === user.id && c.schoolId === user.schoolId;
          }
          return c.schoolId === user.schoolId;
        });

  const classItems: SearchableItem[] = scopedClasses.map((cls) => ({
    id: `class-${cls.id}`,
    label: cls.name,
    description: `${cls.students.length} alunos · ${cls.subjects.join(', ')}`,
    href: `/dashboard/classes/${cls.id}`,
    category: 'Turmas',
  }));

  const combined = [...classItems, ...routes];
  if (!normalized) return combined.slice(0, 8);

  return combined.filter(
    (item) =>
      item.label.toLowerCase().includes(normalized) ||
      item.description.toLowerCase().includes(normalized)
  );
}
