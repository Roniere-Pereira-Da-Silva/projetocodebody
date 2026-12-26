
export type Organization = {
  id: string;
  name: string;
  address?: string;
  createdAt: string;
};

export type User = {
  id: string;
  name: string;
  email: string;
  password?: string;
  accountType: 'organization' | 'individual';
  role: 'teacher' | 'admin' | 'student';
  avatar: string;
  discipline?: string;
  schoolId?: string; // ID da organização vinculada
  schoolName?: string; // Nome cacheado para exibição rápida
  classId?: string;
  preferences?: {
    sidebarPosition?: 'left' | 'right';
    accentColor?: 'blue' | 'violet' | 'green' | 'orange' | 'pink';
  };
};

export type StudentSkills = {
  [skillName: string]: number;
};

export type SocialRealityData = {
  techAccess?: string[];
  workRoutine?: string[];
  displacement?: string[];
  familySituation?: string[];
  studyEnvironment?: string[];
  emotionalContext?: string[];
  metrics?: {
    effort: number;
    evolution: number;
    persistence: number;
    engagement: number;
    organization: number;
  };
};

export type Student = {
  id: string;
  name: string;
  avatar: string;
  skills?: StudentSkills;
  points?: number;
  subjectPoints?: { [subject: string]: number };
  grades?: { [subject: string]: { [assessmentName: string]: number } };
  socialReality?: { [subject: string]: SocialRealityData };
};

export type AttendanceRecord = {
  studentId: string;
  status: 'present' | 'absent' | 'late';
  arrivalTime?: string;
};

export type Attendance = {
  date: string;
  records: AttendanceRecord[];
};

export type BookingResource = 'LIED' | 'Chromebook' | 'Ciências' | 'Geral' | 'Informática' | 'Maker';

export type ClassContent = {
  id: string;
  title: string;
  type: 'Event' | 'Link' | 'Text' | 'Upload' | 'Atividade de Programação' | 'Atividade' | 'Meta de Estudo';
  description: string;
  start: string;
  end: string;
  color: string;
  lane?: 'fast' | 'slow';
  resource?: BookingResource;
  teacherId?: string;
  equipmentQty?: string;
  materialsUsed?: string;
  lessonPeriods?: number[];
  deliveredBy?: string[];
  inProgressBy?: string[];
  lateDeliveries?: string[];
  maxPoints?: number;
  subject?: string;
  knowledgeObject?: string;
  skills?: string;
  learningExpectation?: string;
  methodology?: string;
  schoolYear?: string;
  strategies?: string;
  evaluation?: string;
  activityStructure?: string;
  theme?: string;
  activityType?: string; // Novo campo para tipo de atividade padronizada
};

export type MemberTask = {
  id: string;
  text: string;
  status: 'done' | 'pending' | 'failed' | 'note';
};

export type ClassGroup = {
  id: string;
  name: string;
  studentIds: string[];
  score: number;
  individualPerformances: { [studentId: string]: number };
  evaluatedSkills?: string[];
  objective?: string;
  developedContent?: string;
  checklists?: { [studentId: string]: MemberTask[] };
  status: 'in_progress' | 'late' | 'finished';
  progress: number;
};

export type ClassData = {
  id: string;
  name: string;
  subjects: string[];
  schoolName: string;
  schoolId?: string; // Vínculo com a organização
  startDate: string;
  endDate: string;
  students: Student[];
  contents: ClassContent[];
  attendance: Attendance[];
  groups?: ClassGroup[];
  teacherId: string;
};

export type ChatMessage = {
  id: string;
  senderId: string;
  receiverId: string;
  text: string;
  timestamp: string;
  tenantId?: string; // Isolamento de chat por escola
};

export type Skill = {
  subject: string;
  score: number;
  fullMark: number;
};

export type Goal = {
  id:string;
  userId: string;
  title: string;
  frequency: number;
  completions: { date: string }[];
  targetClassId?: string;
};

export type CardItem = {
  id: string;
  title: string;
  description?: string;
  type?: 'Text' | 'Link' | 'Upload';
  attachment?: string;
  completed: boolean;
  labelColor?: string;
};

export type Whiteboard = {
  id: string;
  columnId: string;
  title: string;
  classTime: string;
  cards?: CardItem[];
  labelColor?: string;
  classId?: string;
};

export type Column = {
  id:string;
  title: string;
};

export type Board = {
  id: string;
  columns: Column[];
  whiteboards: Whiteboard[];
};

export type Curso = {
    id: string;
    titulo: string;
    descricao: string;
    dias: Dia[];
}

export type Dia = {
    id: string;
    numero: number;
    titulo: string;
    data?: string;
    aulas: Aula[];
}

export type Aula = {
    id: string;
    titulo: string;
    tipo: 'fast' | 'slow';
    material?: string;
    observacoes?: string;
}

export type Question = {
  id: string;
  text: string;
  correctAnswer: string;
  comment?: string;
};

export type DailyActivity = {
  id: string;
  classId: string;
  subject: string;
  date: string;
  title: string;
  questions: Question[];
  showAnswers: boolean;
  tenantId?: string;
};

export type DayOfWeek =
  | 'segunda'
  | 'terca'
  | 'quarta'
  | 'quinta'
  | 'sexta'
  | 'sabado';

export type TimetableLesson = {
  id: string;
  day: DayOfWeek;
  teacherId: string;
  classId: string;
  subject: string;
  room: string;
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
  lessonCount?: number; // Quantidade de aulas no bloco (padrão: 1)
  order: number;
  notes?: string;
  schoolId?: string;
};

export type TimetableConflictType =
  | 'teacher_double_booked'
  | 'class_double_booked'
  | 'room_conflict'
  | 'incomplete_slot'
  | 'invalid_time';

export type TimetableConflict = {
  id: string;
  type: TimetableConflictType;
  severity: 'error' | 'warning';
  day: DayOfWeek;
  lessonIds: string[];
  message: string;
};

export type GoogleIntegrationId =
  | 'drive'
  | 'sheets'
  | 'docs'
  | 'calendar'
  | 'classroom'
  | 'forms';

export type EnabledGoogleIntegrations = Record<GoogleIntegrationId, boolean>;

