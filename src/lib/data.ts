
import {
  ClassData,
  User,
  ChatMessage,
  Curso,
  Organization,
  TimetableLesson,
  EnabledGoogleIntegrations,
} from './types';

export const mockOrganizations: Organization[] = [
  {
    id: 'org-1',
    name: 'Escola Estadual Genkit',
    createdAt: '2024-01-01T00:00:00Z',
  },
  {
    id: 'org-2',
    name: 'Instituto de Tecnologia Codebody',
    createdAt: '2024-01-10T00:00:00Z',
  }
];

export const mockUsers: User[] = [
  {
    id: 'admin-1',
    name: 'Administrador Global',
    email: 'admin@codebody.com',
    password: 'admin',
    accountType: 'organization',
    role: 'admin',
    avatar: '/images/avatar-admin.jpg',
    schoolId: 'org-1',
    schoolName: 'Escola Estadual Genkit',
  },
  {
    id: 'teacher-1',
    name: 'Prof. Ricardo Silva',
    email: 'professor@codebody.com',
    password: '123',
    accountType: 'organization',
    role: 'teacher',
    avatar: '/images/avatar-teacher.jpg',
    discipline: 'Tecnologia e Inovação',
    schoolId: 'org-1',
    schoolName: 'Escola Estadual Genkit',
  },
  {
    id: 'teacher-2',
    name: 'Profa. Camila Ferreira',
    email: 'camila@codebody.com',
    password: '123',
    accountType: 'organization',
    role: 'teacher',
    avatar: '/images/avatar-student-ana.jpg',
    discipline: 'Segurança e Cultura Digital',
    schoolId: 'org-1',
    schoolName: 'Escola Estadual Genkit',
  },
  {
    id: 's1',
    name: 'Ana Oliveira',
    email: 'aluno@codebody.com',
    password: '123',
    accountType: 'organization',
    role: 'student',
    avatar: '/images/avatar-student-ana.jpg',
    classId: 'class-1',
    schoolId: 'org-1',
    schoolName: 'Escola Estadual Genkit',
  }
];

export const mockMessages: ChatMessage[] = [
  {
    id: 'msg-1',
    senderId: 'admin-1',
    receiverId: 'teacher-1',
    text: 'Olá Professor, como está o progresso da turma de robótica?',
    timestamp: new Date().toISOString(),
    tenantId: 'org-1'
  }
];

export const mockClasses: ClassData[] = [
  {
    id: 'class-1',
    name: '9º Ano A — Tecnologia',
    subjects: [
      'Algoritmo e Lógica de Programação',
      'Cultura digital',
      'Segurança da Informação',
    ],
    schoolName: 'Escola Estadual Genkit',
    schoolId: 'org-1',
    startDate: '2026-02-02',
    endDate: '2026-12-18',
    teacherId: 'teacher-1',
    students: [
      { 
        id: 's1', 
        name: 'Ana Oliveira', 
        avatar: '/images/avatar-student-ana.jpg', 
        points: 45, 
        skills: { 
          'Criatividade': 85, 
          'Raciocínio lógico': 78,
          'Colaboração e liderança': 90,
          'Atenção e foco': 82,
        } 
      },
      { 
        id: 's2', 
        name: 'Bruno Santos', 
        avatar: '/images/avatar-student-bruno.jpg', 
        points: 32, 
        skills: { 
          'Atenção e foco': 80,
          'Solução de problemas': 75,
          'Raciocínio lógico': 84,
        } 
      },
    ],
    contents: [
      {
        id: 'c1',
        title: 'Introdução à Lógica e Algoritmos',
        type: 'Text',
        description: 'Conceitos básicos de algoritmos, fluxogramas e decomposição de problemas.',
        start: '2026-03-10T08:00:00',
        end: '2026-12-10T10:00:00',
        color: '#1d4ed8',
        lane: 'slow',
        maxPoints: 10,
        deliveredBy: ['s1'],
        inProgressBy: [],
        lateDeliveries: [],
        knowledgeObject: 'Conceitos básicos de algoritmos',
        subject: 'Algoritmo e Lógica de Programação'
      },
      {
        id: 'c2',
        title: 'Desafio de Estruturas Condicionais',
        type: 'Atividade de Programação',
        description: JSON.stringify({
          description: 'Implemente um algoritmo de verificação de notas e frequência escolar.',
          repository: 'https://github.com/codebody-classroom/condicionais',
        }),
        start: '2026-04-06T08:00:00',
        end: '2026-12-15T23:59:00',
        color: '#2563eb',
        maxPoints: 10,
        deliveredBy: ['s1'],
        inProgressBy: ['s2'],
        lateDeliveries: [],
        subject: 'Algoritmo e Lógica de Programação',
        teacherId: 'teacher-1',
      },
      {
        id: 'c4',
        title: 'Oficina de Netiqueta e Cultura Digital',
        type: 'Atividade',
        description: 'Elabore um guia ilustrado de boas práticas de convivência, privacidade e colaboração nas redes.',
        start: '2026-04-12T09:00:00',
        end: '2026-12-20T23:59:00',
        color: '#d97706',
        maxPoints: 10,
        deliveredBy: [],
        inProgressBy: ['s1'],
        lateDeliveries: [],
        subject: 'Cultura digital',
        teacherId: 'teacher-2',
      },
      {
        id: 'c5',
        title: 'Laboratório de Senhas Fortes e 2FA',
        type: 'Atividade',
        description: 'Audite cenários de risco digital e proponha uma política segura de senhas e autenticação em duas etapas.',
        start: '2026-04-18T10:00:00',
        end: '2026-12-22T23:59:00',
        color: '#059669',
        maxPoints: 10,
        deliveredBy: [],
        inProgressBy: [],
        lateDeliveries: [],
        subject: 'Segurança da Informação',
        teacherId: 'teacher-2',
      }
    ],
    attendance: [
      {
        date: '2026-03-10',
        records: [
          { studentId: 's1', status: 'present' },
          { studentId: 's2', status: 'present' },
        ]
      },
      {
        date: '2026-03-17',
        records: [
          { studentId: 's1', status: 'present' },
          { studentId: 's2', status: 'late', arrivalTime: '08:12' },
        ]
      }
    ],
  },
  {
    id: 'class-2',
    name: '1º Ano B — Informática Aplicada',
    subjects: ['Informática Aplicada', 'Segurança da Informação'],
    schoolName: 'Escola Estadual Genkit',
    schoolId: 'org-1',
    startDate: '2026-02-02',
    endDate: '2026-12-18',
    teacherId: 'teacher-1',
    students: [
      {
        id: 's3',
        name: 'Ana Oliveira',
        avatar: '/images/avatar-student-ana.jpg',
        points: 38,
        skills: {
          'Pensamento crítico': 88,
          'Organização': 84,
        },
      },
    ],
    contents: [
      {
        id: 'c3',
        title: 'Boas Práticas de Segurança Digital',
        type: 'Atividade',
        description: 'Mapeamento de senhas seguras, autenticação em dois fatores e proteção de dados.',
        start: '2026-03-14T10:00:00',
        end: '2026-12-12T23:59:00',
        color: '#059669',
        maxPoints: 10,
        deliveredBy: [],
        inProgressBy: ['s3'],
        lateDeliveries: [],
        subject: 'Segurança da Informação',
        teacherId: 'teacher-1',
      },
    ],
    attendance: [
      {
        date: '2026-03-14',
        records: [{ studentId: 's3', status: 'present' }],
      },
    ],
  }
];

export const mockCourses: Curso[] = [
  {
    id: 'curso-1',
    titulo: 'Arquitetura e Montagem de Computadores',
    descricao: 'Conceitos fundamentais de hardware, montagem e manutenção de sistemas computacionais.',
    dias: [
      { id: 'am-1', numero: 1, titulo: 'Introdução à arquitetura de computadores', aulas: [] },
      { id: 'am-2', numero: 2, titulo: 'Processador: funcionamento e componentes do computador, diferenças entre processadores comerciais atuais e fatores que afetam seu desempenho', aulas: [] },
      { id: 'am-3', numero: 3, titulo: 'Memória principal: conceitos, tipos e características', aulas: [] },
      { id: 'am-4', numero: 4, titulo: 'Memória secundária: conceitos e uso de dispositivos que permitam manter a informação', aulas: [] },
      { id: 'am-5', numero: 5, titulo: 'Placa-mãe: principais componentes, funcionalidades e principais barramentos', aulas: [] },
      { id: 'am-6', numero: 6, titulo: 'Placas de expansão', aulas: [] },
      { id: 'am-7', numero: 7, titulo: 'Periféricos', aulas: [] },
      { id: 'am-8', numero: 8, titulo: 'Montagem de computadores', aulas: [] }
    ]
  },
  {
    id: 'curso-2',
    titulo: 'Instalação, Configuração e Manutenção',
    descricao: 'Práticas de manutenção preventiva, corretiva e configuração de software básico.',
    dias: [
      { id: 'icm-1', numero: 1, titulo: 'Manutenção preventiva e corretiva', aulas: [] },
      { id: 'icm-2', numero: 2, titulo: 'Modelos e características de placas-mãe e seus componentes', aulas: [] },
      { id: 'icm-3', numero: 3, titulo: 'Ferramentas necessárias para a manutenção de computadores', aulas: [] },
      { id: 'icm-4', numero: 4, titulo: 'Desmontagem e montagem do computador', aulas: [] },
      { id: 'icm-5', numero: 5, titulo: 'Requisitos dos sistemas', aulas: [] },
      { id: 'icm-6', numero: 6, titulo: 'Configuração de setup', aulas: [] },
      { id: 'icm-7', numero: 7, titulo: 'Particionamento de disco rígido', aulas: [] },
      { id: 'icm-8', numero: 8, titulo: 'Preparação para instalação dos sistemas operacionais (Windows e Linux)', aulas: [] },
      { id: 'icm-9', numero: 9, titulo: 'Implementação de dual boot', aulas: [] },
      { id: 'icm-10', numero: 10, titulo: 'Configuração pósinstalação', aulas: [] },
      { id: 'icm-11', numero: 11, titulo: 'Instalação de drivers', aulas: [] },
      { id: 'icm-12', numero: 12, titulo: 'Instalação de softwares e aplicativos', aulas: [] },
      { id: 'icm-13', numero: 13, titulo: 'Ferramentas de Teste e manutenção', aulas: [] },
      { id: 'icm-14', numero: 14, titulo: 'Montagem, instalação e manutenção de componentes e periféricos', aulas: [] }
    ]
  },
  {
    id: 'curso-3',
    titulo: 'Algoritmo e Lógica de Programação',
    descricao: 'Desenvolvimento do raciocínio lógico e construção de algoritmos estruturados.',
    dias: [
      { id: 'alp-1', numero: 1, titulo: 'Conceitos básicos de algoritmos', aulas: [] },
      { id: 'alp-2', numero: 2, titulo: 'Lógica de programação', aulas: [] },
      { id: 'alp-3', numero: 3, titulo: 'Algoritmos e representações', aulas: [] },
      { id: 'alp-4', numero: 4, titulo: 'Fluxogramas', aulas: [] },
      { id: 'alp-5', numero: 5, titulo: 'Pseudocódigos', aulas: [] },
      { id: 'alp-6', numero: 6, titulo: 'Constantes e Variáveis', aulas: [] },
      { id: 'alp-7', numero: 7, titulo: 'Tipos de algoritmos', aulas: [] },
      { id: 'alp-8', numero: 8, titulo: 'Interpretação de projetos de sistemas', aulas: [] },
      { id: 'alp-9', numero: 9, titulo: 'Adequação de linguagens e aplicativos no projeto de sistemas', aulas: [] },
      { id: 'alp-10', numero: 10, titulo: 'Estruturas de dados (atribuição, operadores, repetição)', aulas: [] }
    ]
  },
  {
    id: 'curso-4',
    titulo: 'Banco de dados',
    descricao: 'Fundamentos de modelagem, SQL e armazenamento de dados relacionais.',
    dias: [
      { id: 'bd-1', numero: 1, titulo: 'Fundamentos de Banco de Dados', aulas: [] },
      { id: 'bd-2', numero: 2, titulo: 'Fundamentos de Conceitos Técnicos', aulas: [] },
      { id: 'bd-3', numero: 3, titulo: 'Tipos de Acesso ISAM e Estrutura de Dados', aulas: [] },
      { id: 'bd-4', numero: 4, titulo: 'Métodos de Ordenação de Dados', aulas: [] },
      { id: 'bd-5', numero: 5, titulo: 'Pesquisa de Dados', aulas: [] },
      { id: 'bd-6', numero: 6, titulo: 'Bancos de Dados Distribuídos', aulas: [] },
      { id: 'bd-7', numero: 7, titulo: 'Bancos de Dados Dedutivos', aulas: [] },
      { id: 'bd-8', numero: 8, titulo: 'Bancos de Dados Relacionais', aulas: [] },
      { id: 'bd-9', numero: 9, titulo: 'Data Warehouse', aulas: [] },
      { id: 'bd-10', numero: 10, titulo: 'Segurança e Integridade em BD', aulas: [] },
      { id: 'bd-11', numero: 11, titulo: 'Modelagem de Dados', aulas: [] },
      { id: 'bd-12', numero: 12, titulo: 'Normalização de Dados', aulas: [] },
      { id: 'bd-13', numero: 13, titulo: 'Servidores SQL', aulas: [] },
      { id: 'bd-14', numero: 14, titulo: 'Estruturação de raciocínio lógico em BD', aulas: [] },
      { id: 'bd-15', numero: 15, titulo: 'Tipos abstratos de dados em algoritmos', aulas: [] },
      { id: 'bd-16', numero: 16, titulo: 'Desenvolvimento estruturado de soluções', aulas: [] }
    ]
  },
  {
    id: 'curso-5',
    titulo: 'Segurança da Informação',
    descricao: 'Proteção de ativos digitais, criptografia e normas de segurança.',
    dias: [
      { id: 'si-1', numero: 1, titulo: 'Princípios fundamentais de segurança da informação', aulas: [] },
      { id: 'si-2', numero: 2, titulo: 'Controles e proteções de ativos', aulas: [] },
      { id: 'si-3', numero: 3, titulo: 'Aplicação de mecanismos de segurança', aulas: [] },
      { id: 'si-4', numero: 4, titulo: 'Administração da segurança da informação', aulas: [] },
      { id: 'si-5', numero: 5, titulo: 'Controles e proteção de redes de computadores', aulas: [] },
      { id: 'si-6', numero: 6, titulo: 'Criptografia e certificados digitais', aulas: [] },
      { id: 'si-7', numero: 7, titulo: 'Proteção de servidor (IDS, arquitetura de firewall)', aulas: [] },
      { id: 'si-8', numero: 8, titulo: 'Políticas de segurança', aulas: [] },
      { id: 'si-9', numero: 9, titulo: 'Normas e procedimentos operacionais', aulas: [] },
      { id: 'si-10', numero: 10, titulo: 'Estratégias de defesa digital', aulas: [] }
    ]
  },
  {
    id: 'curso-6',
    titulo: 'Cultura digital',
    descricao: 'Impacto da tecnologia na sociedade, cidadania digital e ferramentas de produtividade.',
    dias: [
      { id: 'cd-1', numero: 1, titulo: 'O surgimento e evolução da Internet: Do individual ao coletivo colaborativo (A revolução digital e seus atores), A chegada do 5G', aulas: [] },
      { id: 'cd-2', numero: 2, titulo: 'Noções sobre cibercultura, ciberespaço', aulas: [] },
      { id: 'cd-3', numero: 3, titulo: 'Noções sobre mídias digitais e Internet das Coisas', aulas: [] },
      { id: 'cd-4', numero: 4, titulo: 'Tecnologias da Informação e Comunicação (TICs) nas atividades profissionais', aulas: [] },
      { id: 'cd-5', numero: 5, titulo: 'Pensamento Computacional, robótica e educação - uma nova forma de desenvolver e aplicar habilidades', aulas: [] },
      { id: 'cd-6', numero: 6, titulo: 'Principais processadores de texto - Google Documentos e Word (Microsoft)', aulas: [] },
      { id: 'cd-7', numero: 7, titulo: 'Conhecendo planilhas eletrônicas: Google Planilhas e Excel (Microsoft)', aulas: [] },
      { id: 'cd-8', numero: 8, titulo: 'Comunicando ideias: Google Apresentação, Power Point', aulas: [] },
      { id: 'cd-9', numero: 9, titulo: 'Internet: buscas avançadas - desvendando o Omnibox', aulas: [] },
      { id: 'cd-10', numero: 10, titulo: 'Redes sociais - utilidade e uso responsável', aulas: [] },
      { id: 'cd-11', numero: 11, titulo: 'Cidadania digital - comportamento on e offline: Bullying virtual e Netiqueta', aulas: [] },
      { id: 'cd-12', numero: 12, titulo: 'Tendências profissionais na era digital', aulas: [] }
    ]
  },
  {
    id: 'curso-7',
    titulo: 'Tecnologia da Informação Aplicada ao Marketing',
    descricao: 'Ferramentas digitais, CRM e automação para estratégias de mercado.',
    dias: [
      { id: 'tm-1', numero: 1, titulo: 'Fundamentos da tecnologia da informação no marketing', aulas: [] },
      { id: 'tm-2', numero: 2, titulo: 'Ferramentas digitais aplicadas ao marketing', aulas: [] },
      { id: 'tm-3', numero: 3, titulo: 'Sistemas de gestão de relacionamento com clientes (CRM)', aulas: [] },
      { id: 'tm-4', numero: 4, titulo: 'Inteligência artificial e automação de processos', aulas: [] },
      { id: 'tm-5', numero: 5, titulo: 'Segurança da informação e ética digital no marketing', aulas: [] }
    ]
  },
  {
    id: 'curso-8',
    titulo: 'Informática Aplicada',
    descricao: 'Informática básica aplicada à gestão administrativa e empresarial.',
    dias: [
      { id: 'ia-1', numero: 1, titulo: 'Conceitos básicos de informática e sistemas operacionais', aulas: [] },
      { id: 'ia-2', numero: 2, titulo: 'Pacote Office e softwares livres: Word, Excel, PowerPoint e similares', aulas: [] },
      { id: 'ia-3', numero: 3, titulo: 'Internet e ferramentas de colaboração online', aulas: [] },
      { id: 'ia-4', numero: 4, titulo: 'Sistemas de gestão empresarial (ERP)', aulas: [] },
      { id: 'ia-5', numero: 5, titulo: 'Introdução à inteligência artificial aplicada à administração', aulas: [] },
      { id: 'ia-6', numero: 6, titulo: 'Segurança da informação e boas práticas digitais', aulas: [] }
    ]
  }
];

export const mockTimetableLessons: TimetableLesson[] = [
  {
    id: 'tt-1',
    day: 'segunda',
    teacherId: 'teacher-1',
    classId: 'class-1',
    subject: 'Algoritmo e Lógica de Programação',
    room: 'Lab. Informática',
    startTime: '07:30',
    endTime: '08:20',
    order: 0,
    schoolId: 'org-1',
  },
  {
    id: 'tt-2',
    day: 'segunda',
    teacherId: 'teacher-1',
    classId: 'class-2',
    subject: 'Informática Aplicada',
    room: 'LIED',
    startTime: '08:20',
    endTime: '09:10',
    order: 1,
    schoolId: 'org-1',
  },
  {
    id: 'tt-3',
    day: 'segunda',
    teacherId: 'teacher-2',
    classId: 'class-2',
    subject: 'Segurança da Informação',
    room: 'Sala 101',
    startTime: '07:30',
    endTime: '08:20',
    order: 0,
    schoolId: 'org-1',
  },
  {
    id: 'tt-4',
    day: 'segunda',
    teacherId: 'teacher-2',
    classId: 'class-1',
    subject: 'Cultura digital',
    room: 'Sala Maker',
    startTime: '09:30',
    endTime: '10:20',
    order: 1,
    schoolId: 'org-1',
  },
  {
    id: 'tt-5',
    day: 'terca',
    teacherId: 'teacher-1',
    classId: 'class-1',
    subject: 'Algoritmo e Lógica de Programação',
    room: 'Lab. Informática',
    startTime: '08:20',
    endTime: '09:10',
    order: 0,
    schoolId: 'org-1',
  },
  {
    id: 'tt-6',
    day: 'quarta',
    teacherId: 'teacher-2',
    classId: 'class-2',
    subject: 'Segurança da Informação',
    room: 'Sala 102',
    startTime: '07:30',
    endTime: '08:20',
    order: 0,
    schoolId: 'org-1',
  },
  {
    id: 'tt-7',
    day: 'quinta',
    teacherId: 'teacher-1',
    classId: 'class-2',
    subject: 'Informática Aplicada',
    room: 'LIED',
    startTime: '09:30',
    endTime: '10:20',
    order: 0,
    schoolId: 'org-1',
  },
  {
    id: 'tt-8',
    day: 'sexta',
    teacherId: 'teacher-2',
    classId: 'class-1',
    subject: 'Cultura digital',
    room: 'Sala Maker',
    startTime: '10:20',
    endTime: '11:10',
    order: 0,
    schoolId: 'org-1',
  },
];

export const DEFAULT_ENABLED_INTEGRATIONS: EnabledGoogleIntegrations = {
  drive: true,
  sheets: true,
  docs: true,
  calendar: true,
  classroom: false,
  forms: false,
};

