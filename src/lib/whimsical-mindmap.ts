import type {
  ClassData,
  DayOfWeek,
  TimetableConflict,
  TimetableLesson,
  User,
} from './types';
import {
  DAYS_OF_WEEK,
  DEFAULT_ROOMS,
  DEFAULT_TIME_SLOTS,
  getDayLabel,
  sortLessonsChronologically,
  timesOverlap,
} from './timetable-engine';

export type MindMapOrientation = 'radial' | 'horizontal';
export type MindMapScope = 'day' | 'week';
export type WeeklyProjectionMode = 'replicate' | 'rotate' | 'auto-balance';

export interface WhimsicalBranchColor {
  id: string;
  stroke: string;
  borderHex: string;
  softBg: string;
  badgeText: string;
  dotBg: string;
}

/**
 * Curated Whimsical-inspired branch palette with crisp contrast in both light & dark modes.
 */
export const WHIMSICAL_BRANCH_PALETTE: readonly WhimsicalBranchColor[] = [
  {
    id: 'indigo',
    stroke: '#6366f1',
    borderHex: '#6366f1',
    softBg: 'bg-indigo-500/10',
    badgeText: 'text-indigo-700 dark:text-indigo-300',
    dotBg: 'bg-indigo-500',
  },
  {
    id: 'teal',
    stroke: '#0d9488',
    borderHex: '#0d9488',
    softBg: 'bg-teal-500/10',
    badgeText: 'text-teal-700 dark:text-teal-300',
    dotBg: 'bg-teal-500',
  },
  {
    id: 'violet',
    stroke: '#8b5cf6',
    borderHex: '#8b5cf6',
    softBg: 'bg-violet-500/10',
    badgeText: 'text-violet-700 dark:text-violet-300',
    dotBg: 'bg-violet-500',
  },
  {
    id: 'rose',
    stroke: '#e11d48',
    borderHex: '#e11d48',
    softBg: 'bg-rose-500/10',
    badgeText: 'text-rose-700 dark:text-rose-300',
    dotBg: 'bg-rose-500',
  },
  {
    id: 'sky',
    stroke: '#0284c7',
    borderHex: '#0284c7',
    softBg: 'bg-sky-500/10',
    badgeText: 'text-sky-700 dark:text-sky-300',
    dotBg: 'bg-sky-500',
  },
  {
    id: 'amber',
    stroke: '#d97706',
    borderHex: '#d97706',
    softBg: 'bg-amber-500/10',
    badgeText: 'text-amber-700 dark:text-amber-300',
    dotBg: 'bg-amber-500',
  },
];

export function getBranchColor(index: number): WhimsicalBranchColor {
  const safe = Math.abs(index) % WHIMSICAL_BRANCH_PALETTE.length;
  return WHIMSICAL_BRANCH_PALETTE[safe];
}

export type MindMapNodeKind = 'root' | 'day' | 'teacher' | 'lesson' | 'empty-slot';

export interface MindMapPositionedNode {
  id: string;
  kind: MindMapNodeKind;
  side: 'center' | 'left' | 'right';
  x: number;
  y: number;
  width: number;
  height: number;
  color: WhimsicalBranchColor;
  day?: DayOfWeek;
  teacher?: User;
  lesson?: TimetableLesson;
  className?: string;
  label: string;
  subtitle?: string;
  childCount: number;
  collapsed: boolean;
  hasConflict: boolean;
  hasWarning: boolean;
}

export interface MindMapEdge {
  id: string;
  fromId: string;
  toId: string;
  path: string;
  stroke: string;
  dashed?: boolean;
  hasConflict?: boolean;
}

export interface MindMapLayoutResult {
  width: number;
  height: number;
  nodes: MindMapPositionedNode[];
  edges: MindMapEdge[];
}

/**
 * Generates an organic horizontal cubic Bézier S-curve between two anchor points,
 * matching Whimsical Mind Maps connector tension.
 */
export function buildCubicBezierPath(
  x1: number,
  y1: number,
  x2: number,
  y2: number
): string {
  const dx = Math.abs(x2 - x1);
  const tension = Math.max(36, dx * 0.52);
  const dir = x2 >= x1 ? 1 : -1;
  const cx1 = x1 + dir * tension;
  const cx2 = x2 - dir * tension;
  return `M ${Math.round(x1)} ${Math.round(y1)} C ${Math.round(cx1)} ${Math.round(y1)}, ${Math.round(cx2)} ${Math.round(y2)}, ${Math.round(x2)} ${Math.round(y2)}`;
}

// Node geometry constants (compact Whimsical proportions for crisp readability)
const ROOT_W = 196;
const ROOT_H = 68;
const DAY_W = 152;
const DAY_H = 52;
const TEACHER_W = 188;
const TEACHER_H = 58;
const LESSON_W = 216;
const LESSON_H = 66;
const EMPTY_W = 178;
const EMPTY_H = 44;

const GAP_X_ROOT_TO_L1 = 62;
const GAP_X_L1_TO_L2 = 58;
const GAP_X_L2_TO_L3 = 52;
const GAP_Y_LEAF = 10;
const GAP_Y_BRANCH = 22;
const CANVAS_PAD_X = 44;
const CANVAS_PAD_Y = 40;

interface LayoutTreeItem {
  id: string;
  kind: MindMapNodeKind;
  width: number;
  height: number;
  color: WhimsicalBranchColor;
  day?: DayOfWeek;
  teacher?: User;
  lesson?: TimetableLesson;
  className?: string;
  label: string;
  subtitle?: string;
  childCount: number;
  collapsed: boolean;
  hasConflict: boolean;
  hasWarning: boolean;
  children: LayoutTreeItem[];
  subtreeHeight?: number;
}

function computeSubtreeHeight(item: LayoutTreeItem, isTopBranch: boolean): number {
  if (item.collapsed || item.children.length === 0) {
    item.subtreeHeight = item.height;
    return item.height;
  }
  const gap = isTopBranch ? GAP_Y_LEAF : GAP_Y_LEAF;
  let total = 0;
  item.children.forEach((child, idx) => {
    total += computeSubtreeHeight(child, false);
    if (idx > 0) total += gap;
  });
  const finalHeight = Math.max(item.height, total);
  item.subtreeHeight = finalHeight;
  return finalHeight;
}

function measureSideTotalHeight(branches: LayoutTreeItem[]): number {
  if (branches.length === 0) return 0;
  let total = 0;
  branches.forEach((b, idx) => {
    total += b.subtreeHeight ?? computeSubtreeHeight(b, true);
    if (idx > 0) total += GAP_Y_BRANCH;
  });
  return total;
}

function measureTreeDepthWidth(item: LayoutTreeItem, depth: number): number {
  const gap =
    depth === 0
      ? GAP_X_ROOT_TO_L1
      : depth === 1
      ? GAP_X_L1_TO_L2
      : GAP_X_L2_TO_L3;

  if (item.collapsed || item.children.length === 0) {
    return item.width;
  }
  const maxChild = Math.max(
    ...item.children.map((c) => measureTreeDepthWidth(c, depth + 1))
  );
  return item.width + gap + maxChild;
}

function placeSubtree(
  item: LayoutTreeItem,
  side: 'left' | 'right',
  anchorX: number,
  topY: number,
  depth: number,
  parentCenter: { id: string; x: number; y: number },
  nodes: MindMapPositionedNode[],
  edges: MindMapEdge[]
) {
  const subH = item.subtreeHeight ?? item.height;
  const nodeY = topY + (subH - item.height) / 2;
  const nodeX = side === 'right' ? anchorX : anchorX - item.width;

  nodes.push({
    id: item.id,
    kind: item.kind,
    side,
    x: nodeX,
    y: nodeY,
    width: item.width,
    height: item.height,
    color: item.color,
    day: item.day,
    teacher: item.teacher,
    lesson: item.lesson,
    className: item.className,
    label: item.label,
    subtitle: item.subtitle,
    childCount: item.childCount,
    collapsed: item.collapsed,
    hasConflict: item.hasConflict,
    hasWarning: item.hasWarning,
  });

  const targetAnchorX = side === 'right' ? nodeX : nodeX + item.width;
  const targetAnchorY = nodeY + item.height / 2;

  edges.push({
    id: `edge-${parentCenter.id}-${item.id}`,
    fromId: parentCenter.id,
    toId: item.id,
    path: buildCubicBezierPath(
      parentCenter.x,
      parentCenter.y,
      targetAnchorX,
      targetAnchorY
    ),
    stroke: item.hasConflict ? '#dc2626' : item.color.stroke,
    dashed: item.kind === 'empty-slot',
    hasConflict: item.hasConflict,
  });

  if (item.collapsed || item.children.length === 0) return;

  const gapX = depth === 1 ? GAP_X_L1_TO_L2 : GAP_X_L2_TO_L3;
  const nextAnchorX =
    side === 'right' ? nodeX + item.width + gapX : nodeX - gapX;
  const outgoingX = side === 'right' ? nodeX + item.width : nodeX;
  const outgoingY = nodeY + item.height / 2;

  let childrenTotalH = 0;
  item.children.forEach((c, idx) => {
    childrenTotalH += c.subtreeHeight ?? c.height;
    if (idx > 0) childrenTotalH += GAP_Y_LEAF;
  });

  let cursorY = topY + (subH - childrenTotalH) / 2;
  for (const child of item.children) {
    const childH = child.subtreeHeight ?? child.height;
    placeSubtree(
      child,
      side,
      nextAnchorX,
      cursorY,
      depth + 1,
      { id: item.id, x: outgoingX, y: outgoingY },
      nodes,
      edges
    );
    cursorY += childH + GAP_Y_LEAF;
  }
}

function layoutFromRoot(
  rootSpec: Omit<MindMapPositionedNode, 'x' | 'y' | 'side'>,
  branches: LayoutTreeItem[],
  orientation: MindMapOrientation
): MindMapLayoutResult {
  branches.forEach((b) => computeSubtreeHeight(b, true));

  const leftBranches: LayoutTreeItem[] = [];
  const rightBranches: LayoutTreeItem[] = [];

  if (orientation === 'radial' && branches.length > 1) {
    // Balance left and right sides evenly just like Whimsical Mind Maps
    const half = Math.ceil(branches.length / 2);
    rightBranches.push(...branches.slice(0, half));
    leftBranches.push(...branches.slice(half));
  } else {
    rightBranches.push(...branches);
  }

  const leftHeight = measureSideTotalHeight(leftBranches);
  const rightHeight = measureSideTotalHeight(rightBranches);
  const contentHeight = Math.max(ROOT_H, leftHeight, rightHeight);

  const leftMaxWidth =
    leftBranches.length > 0
      ? Math.max(...leftBranches.map((b) => measureTreeDepthWidth(b, 1))) +
        GAP_X_ROOT_TO_L1
      : 0;
  const rightMaxWidth =
    rightBranches.length > 0
      ? Math.max(...rightBranches.map((b) => measureTreeDepthWidth(b, 1))) +
        GAP_X_ROOT_TO_L1
      : 0;

  const canvasWidth =
    CANVAS_PAD_X * 2 + leftMaxWidth + ROOT_W + rightMaxWidth;
  const canvasHeight = CANVAS_PAD_Y * 2 + contentHeight;

  const rootX = CANVAS_PAD_X + leftMaxWidth;
  const rootY = CANVAS_PAD_Y + (contentHeight - ROOT_H) / 2;

  const nodes: MindMapPositionedNode[] = [
    {
      ...rootSpec,
      side: 'center',
      x: rootX,
      y: rootY,
    },
  ];
  const edges: MindMapEdge[] = [];

  // Place Right Branches
  if (rightBranches.length > 0) {
    let cursorY = CANVAS_PAD_Y + (contentHeight - rightHeight) / 2;
    const anchorX = rootX + ROOT_W + GAP_X_ROOT_TO_L1;
    const rootOutX = rootX + ROOT_W;
    const rootOutY = rootY + ROOT_H / 2;

    for (const branch of rightBranches) {
      const h = branch.subtreeHeight ?? branch.height;
      placeSubtree(
        branch,
        'right',
        anchorX,
        cursorY,
        1,
        { id: rootSpec.id, x: rootOutX, y: rootOutY },
        nodes,
        edges
      );
      cursorY += h + GAP_Y_BRANCH;
    }
  }

  // Place Left Branches
  if (leftBranches.length > 0) {
    let cursorY = CANVAS_PAD_Y + (contentHeight - leftHeight) / 2;
    const anchorX = rootX - GAP_X_ROOT_TO_L1;
    const rootOutX = rootX;
    const rootOutY = rootY + ROOT_H / 2;

    for (const branch of leftBranches) {
      const h = branch.subtreeHeight ?? branch.height;
      placeSubtree(
        branch,
        'left',
        anchorX,
        cursorY,
        1,
        { id: rootSpec.id, x: rootOutX, y: rootOutY },
        nodes,
        edges
      );
      cursorY += h + GAP_Y_BRANCH;
    }
  }

  return {
    width: Math.max(canvasWidth, 720),
    height: Math.max(canvasHeight, 480),
    nodes,
    edges,
  };
}

function buildConflictMaps(conflicts: TimetableConflict[]) {
  const errorIds = new Set<string>();
  const warnIds = new Set<string>();
  for (const c of conflicts) {
    for (const id of c.lessonIds) {
      if (c.severity === 'error') errorIds.add(id);
      else warnIds.add(id);
    }
  }
  return { errorIds, warnIds };
}

/**
 * Builds the Whimsical-style Mind Map layout for a single selected day:
 * Root (Weekday) -> Teacher Branches -> Lesson Leaf Nodes.
 */
export function buildDayMindMapLayout(params: {
  day: DayOfWeek;
  teachers: User[];
  activeTeacherIds: string[];
  dayLessons: TimetableLesson[];
  classes: ClassData[];
  conflicts: TimetableConflict[];
  orientation: MindMapOrientation;
  collapsedIds: ReadonlySet<string>;
}): MindMapLayoutResult {
  const {
    day,
    teachers,
    activeTeacherIds,
    dayLessons,
    classes,
    conflicts,
    orientation,
    collapsedIds,
  } = params;

  const classMap = new Map(classes.map((c) => [c.id, c.name]));
  const { errorIds, warnIds } = buildConflictMaps(conflicts);

  const activeSet = new Set(activeTeacherIds);
  dayLessons.forEach((l) => activeSet.add(l.teacherId));
  const activeTeachers = teachers.filter((t) => activeSet.has(t.id));

  const teacherBranches: LayoutTreeItem[] = activeTeachers.map(
    (teacher, idx) => {
      const color = getBranchColor(idx);
      const tLessons = sortLessonsChronologically(
        dayLessons.filter((l) => l.teacherId === teacher.id)
      );
      const branchNodeId = `teacher:${day}:${teacher.id}`;
      const isCollapsed = collapsedIds.has(branchNodeId);

      const lessonChildren: LayoutTreeItem[] =
        tLessons.length > 0
          ? tLessons.map((lesson) => ({
              id: `lesson:${lesson.id}`,
              kind: 'lesson',
              width: LESSON_W,
              height: LESSON_H,
              color,
              day,
              teacher,
              lesson,
              className: classMap.get(lesson.classId) || 'Turma pendente',
              label: lesson.subject || 'Sem disciplina',
              subtitle: `${lesson.startTime}–${lesson.endTime} · ${lesson.room || 'Sem sala'}`,
              childCount: 0,
              collapsed: false,
              hasConflict: errorIds.has(lesson.id),
              hasWarning: !errorIds.has(lesson.id) && warnIds.has(lesson.id),
              children: [],
            }))
          : [
              {
                id: `empty:${day}:${teacher.id}`,
                kind: 'empty-slot',
                width: EMPTY_W,
                height: EMPTY_H,
                color,
                day,
                teacher,
                label: 'Solte uma turma ou clique +',
                childCount: 0,
                collapsed: false,
                hasConflict: false,
                hasWarning: false,
                children: [],
              },
            ];

      const branchHasConflict = tLessons.some((l) => errorIds.has(l.id));
      const branchHasWarning =
        !branchHasConflict && tLessons.some((l) => warnIds.has(l.id));

      return {
        id: branchNodeId,
        kind: 'teacher',
        width: TEACHER_W,
        height: TEACHER_H,
        color,
        day,
        teacher,
        label: teacher.name,
        subtitle: teacher.discipline || 'Docente',
        childCount: tLessons.length,
        collapsed: isCollapsed,
        hasConflict: branchHasConflict,
        hasWarning: branchHasWarning,
        children: lessonChildren,
      };
    }
  );

  return layoutFromRoot(
    {
      id: `root:${day}`,
      kind: 'root',
      width: ROOT_W,
      height: ROOT_H,
      color: WHIMSICAL_BRANCH_PALETTE[0],
      day,
      label: getDayLabel(day),
      subtitle: `${activeTeachers.length} ${
        activeTeachers.length === 1 ? 'professor' : 'professores'
      } · ${dayLessons.length} ${dayLessons.length === 1 ? 'aula' : 'aulas'}`,
      childCount: activeTeachers.length,
      collapsed: false,
      hasConflict: conflicts.some((c) => c.severity === 'error'),
      hasWarning:
        !conflicts.some((c) => c.severity === 'error') && conflicts.length > 0,
    },
    teacherBranches,
    orientation
  );
}

/**
 * Builds the Whimsical-style Full Weekly Mind Map layout:
 * Root (Grade Semanal) -> Day Branches (Mon–Sat) -> Teacher Branches -> Lesson Leaf Nodes.
 */
export function buildWeeklyMindMapLayout(params: {
  schoolName: string;
  teachers: User[];
  allLessons: TimetableLesson[];
  classes: ClassData[];
  conflicts: TimetableConflict[];
  orientation: MindMapOrientation;
  collapsedIds: ReadonlySet<string>;
  includeSaturday?: boolean;
}): MindMapLayoutResult {
  const {
    schoolName,
    teachers,
    allLessons,
    classes,
    conflicts,
    orientation,
    collapsedIds,
    includeSaturday = false,
  } = params;

  const classMap = new Map(classes.map((c) => [c.id, c.name]));
  const teacherMap = new Map(teachers.map((t) => [t.id, t]));
  const { errorIds, warnIds } = buildConflictMaps(conflicts);

  const hasSatLessons = allLessons.some((l) => l.day === 'sabado');
  const activeDays = DAYS_OF_WEEK.filter(
    (d) => d.key !== 'sabado' || includeSaturday || hasSatLessons
  );

  const dayBranches: LayoutTreeItem[] = activeDays.map((dayMeta, dayIdx) => {
    const color = getBranchColor(dayIdx);
    const dayLessons = sortLessonsChronologically(
      allLessons.filter((l) => l.day === dayMeta.key)
    );
    const dayNodeId = `day:${dayMeta.key}`;
    const isDayCollapsed = collapsedIds.has(dayNodeId);

    const teacherIds = Array.from(new Set(dayLessons.map((l) => l.teacherId)));

    const teacherChildren: LayoutTreeItem[] =
      teacherIds.length > 0
        ? teacherIds.map((teacherId) => {
            const teacher = teacherMap.get(teacherId);
            const tLessons = dayLessons.filter((l) => l.teacherId === teacherId);
            const teacherNodeId = `teacher:${dayMeta.key}:${teacherId}`;
            const isTeacherCollapsed = collapsedIds.has(teacherNodeId);

            const lessonNodes: LayoutTreeItem[] = tLessons.map((lesson) => ({
              id: `lesson:${lesson.id}`,
              kind: 'lesson',
              width: LESSON_W,
              height: LESSON_H,
              color,
              day: dayMeta.key,
              teacher,
              lesson,
              className: classMap.get(lesson.classId) || 'Turma pendente',
              label: lesson.subject || 'Sem disciplina',
              subtitle: `${lesson.startTime}–${lesson.endTime} · ${lesson.room || 'Sem sala'}`,
              childCount: 0,
              collapsed: false,
              hasConflict: errorIds.has(lesson.id),
              hasWarning: !errorIds.has(lesson.id) && warnIds.has(lesson.id),
              children: [],
            }));

            const tHasConflict = tLessons.some((l) => errorIds.has(l.id));
            const tHasWarning =
              !tHasConflict && tLessons.some((l) => warnIds.has(l.id));

            return {
              id: teacherNodeId,
              kind: 'teacher',
              width: TEACHER_W,
              height: TEACHER_H,
              color,
              day: dayMeta.key,
              teacher,
              label: teacher?.name || 'Professor',
              subtitle: `${tLessons.length} ${
                tLessons.length === 1 ? 'aula' : 'aulas'
              }`,
              childCount: tLessons.length,
              collapsed: isTeacherCollapsed,
              hasConflict: tHasConflict,
              hasWarning: tHasWarning,
              children: lessonNodes,
            };
          })
        : [
            {
              id: `empty:${dayMeta.key}`,
              kind: 'empty-slot',
              width: EMPTY_W,
              height: EMPTY_H,
              color,
              day: dayMeta.key,
              label: 'Dia livre · clique + ou projete',
              childCount: 0,
              collapsed: false,
              hasConflict: false,
              hasWarning: false,
              children: [],
            },
          ];

    const dayHasConflict = dayLessons.some((l) => errorIds.has(l.id));
    const dayHasWarning =
      !dayHasConflict && dayLessons.some((l) => warnIds.has(l.id));

    return {
      id: dayNodeId,
      kind: 'day',
      width: DAY_W,
      height: DAY_H,
      color,
      day: dayMeta.key,
      label: dayMeta.label,
      subtitle: `${dayLessons.length} ${
        dayLessons.length === 1 ? 'aula' : 'aulas'
      } · ${teacherIds.length} doc.`,
      childCount: dayLessons.length,
      collapsed: isDayCollapsed,
      hasConflict: dayHasConflict,
      hasWarning: dayHasWarning,
      children: teacherChildren,
    };
  });

  return layoutFromRoot(
    {
      id: 'root:week',
      kind: 'root',
      width: ROOT_W,
      height: ROOT_H,
      color: WHIMSICAL_BRANCH_PALETTE[0],
      label: 'Grade Semanal',
      subtitle: `${schoolName} · ${allLessons.length} aulas`,
      childCount: activeDays.length,
      collapsed: false,
      hasConflict: conflicts.some((c) => c.severity === 'error'),
      hasWarning:
        !conflicts.some((c) => c.severity === 'error') && conflicts.length > 0,
    },
    dayBranches,
    orientation
  );
}

export interface WeeklyProjectionParams {
  existingLessons: TimetableLesson[];
  sourceDay: DayOfWeek;
  targetDays: DayOfWeek[];
  teachers: User[];
  classes: ClassData[];
  mode: WeeklyProjectionMode;
  replaceTargetDays: boolean;
  schoolId?: string;
}

export interface WeeklyProjectionResult {
  nextLessons: TimetableLesson[];
  addedLessons: TimetableLesson[];
  skippedCount: number;
}

function hasAnyOverlap(
  dayList: TimetableLesson[],
  candidate: {
    teacherId: string;
    classId: string;
    room: string;
    startTime: string;
    endTime: string;
  }
): boolean {
  const normRoom = candidate.room.trim().toLowerCase();
  return dayList.some((existing) => {
    if (
      !timesOverlap(
        existing.startTime,
        existing.endTime,
        candidate.startTime,
        candidate.endTime
      )
    ) {
      return false;
    }
    if (existing.teacherId === candidate.teacherId) return true;
    if (candidate.classId && existing.classId === candidate.classId) return true;
    if (normRoom && existing.room.trim().toLowerCase() === normRoom) return true;
    return false;
  });
}

function findConflictFreeSlot(
  dayList: TimetableLesson[],
  teacherId: string,
  classId: string,
  preferredRoom: string,
  preferredStart?: string,
  preferredEnd?: string
): { startTime: string; endTime: string; room: string } | null {
  const candidateSlots = [
    ...(preferredStart && preferredEnd
      ? [{ startTime: preferredStart, endTime: preferredEnd }]
      : []),
    ...DEFAULT_TIME_SLOTS.map((s) => ({
      startTime: s.startTime,
      endTime: s.endTime,
    })),
  ];

  const candidateRooms = [
    preferredRoom || DEFAULT_ROOMS[0],
    ...DEFAULT_ROOMS.filter((r) => r !== preferredRoom),
  ];

  for (const slot of candidateSlots) {
    for (const room of candidateRooms) {
      if (
        !hasAnyOverlap(dayList, {
          teacherId,
          classId,
          room,
          startTime: slot.startTime,
          endTime: slot.endTime,
        })
      ) {
        return { startTime: slot.startTime, endTime: slot.endTime, room };
      }
    }
  }

  return null;
}

/**
 * Pure deterministic Weekly Timetable Projection Engine.
 * Projects a coordinator's crafted day across chosen target weekdays without
 * teacher, class, or room overlaps.
 */
export function projectWeeklyTimetable(
  params: WeeklyProjectionParams
): WeeklyProjectionResult {
  const {
    existingLessons,
    sourceDay,
    targetDays,
    teachers,
    classes,
    mode,
    replaceTargetDays,
    schoolId,
  } = params;

  const uniqueTargets = Array.from(new Set(targetDays)).filter(
    (d) => d !== sourceDay || mode === 'auto-balance'
  );

  if (uniqueTargets.length === 0) {
    return {
      nextLessons: existingLessons,
      addedLessons: [],
      skippedCount: 0,
    };
  }

  const baseLessons = replaceTargetDays
    ? existingLessons.filter((l) => !uniqueTargets.includes(l.day))
    : [...existingLessons];

  const sourceLessons = sortLessonsChronologically(
    existingLessons.filter((l) => l.day === sourceDay)
  );

  const addedLessons: TimetableLesson[] = [];
  let skippedCount = 0;
  let seq = 0;

  for (let dayOffset = 0; dayOffset < uniqueTargets.length; dayOffset++) {
    const targetDay = uniqueTargets[dayOffset];
    const dayBucket = [
      ...baseLessons.filter((l) => l.day === targetDay),
      ...addedLessons.filter((l) => l.day === targetDay),
    ];

    if (mode === 'auto-balance') {
      // Fill up to 4 balanced periods per teacher/class across target day
      const slotsToFill = Math.min(4, DEFAULT_TIME_SLOTS.length);
      for (let tIdx = 0; tIdx < teachers.length; tIdx++) {
        const teacher = teachers[tIdx];
        for (let p = 0; p < slotsToFill; p++) {
          if (classes.length === 0) break;
          const cls = classes[(tIdx + p + dayOffset) % classes.length];
          const subjects = cls.subjects.length > 0 ? cls.subjects : ['Aula Geral'];
          const subject =
            teacher.discipline &&
            subjects.some(
              (s) => s.toLowerCase() === teacher.discipline?.toLowerCase()
            )
              ? teacher.discipline
              : subjects[(p + dayOffset) % subjects.length];
          const preferredSlot = DEFAULT_TIME_SLOTS[(p + tIdx) % DEFAULT_TIME_SLOTS.length];
          const preferredRoom =
            DEFAULT_ROOMS[(tIdx + dayOffset) % DEFAULT_ROOMS.length];

          // Cap teacher load at 3 lessons per auto-balanced day
          const currentTeacherCount = dayBucket.filter(
            (l) => l.teacherId === teacher.id
          ).length;
          if (currentTeacherCount >= 3) break;

          const free = findConflictFreeSlot(
            dayBucket,
            teacher.id,
            cls.id,
            preferredRoom,
            preferredSlot.startTime,
            preferredSlot.endTime
          );
          if (!free) {
            skippedCount += 1;
            continue;
          }

          seq += 1;
          const created: TimetableLesson = {
            id: `tt-proj-${targetDay}-${seq}`,
            day: targetDay,
            teacherId: teacher.id,
            classId: cls.id,
            subject,
            room: free.room,
            startTime: free.startTime,
            endTime: free.endTime,
            lessonCount: 1,
            order: currentTeacherCount,
            schoolId,
          };
          dayBucket.push(created);
          addedLessons.push(created);
        }
      }
      continue;
    }

    // Replicate or Rotate from sourceDay
    for (let i = 0; i < sourceLessons.length; i++) {
      const template = sourceLessons[i];
      let targetClassId = template.classId;
      let targetSubject = template.subject;

      if (mode === 'rotate' && classes.length > 1) {
        const currentClassIdx = classes.findIndex((c) => c.id === template.classId);
        const rotatedClass =
          classes[
            ((currentClassIdx >= 0 ? currentClassIdx : i) + dayOffset + 1) %
              classes.length
          ];
        if (rotatedClass) {
          targetClassId = rotatedClass.id;
          if (rotatedClass.subjects.length > 0) {
            targetSubject =
              rotatedClass.subjects[(i + dayOffset) % rotatedClass.subjects.length];
          }
        }
      }

      const preferredStart =
        mode === 'rotate'
          ? DEFAULT_TIME_SLOTS[
              (Math.max(
                0,
                DEFAULT_TIME_SLOTS.findIndex(
                  (s) => s.startTime === template.startTime
                )
              ) +
                dayOffset +
                1) %
                Math.min(5, DEFAULT_TIME_SLOTS.length)
            ].startTime
          : template.startTime;

      const preferredEnd =
        mode === 'rotate'
          ? DEFAULT_TIME_SLOTS.find((s) => s.startTime === preferredStart)
              ?.endTime || template.endTime
          : template.endTime;

      const free = findConflictFreeSlot(
        dayBucket,
        template.teacherId,
        targetClassId,
        template.room,
        preferredStart,
        preferredEnd
      );

      if (!free) {
        skippedCount += 1;
        continue;
      }

      const teacherOrder = dayBucket.filter(
        (l) => l.teacherId === template.teacherId
      ).length;
      seq += 1;

      const created: TimetableLesson = {
        ...template,
        id: `tt-proj-${targetDay}-${seq}`,
        day: targetDay,
        classId: targetClassId,
        subject: targetSubject,
        room: free.room,
        startTime: free.startTime,
        endTime: free.endTime,
        order: teacherOrder,
        schoolId: schoolId || template.schoolId,
      };
      dayBucket.push(created);
      addedLessons.push(created);
    }
  }

  return {
    nextLessons: [...baseLessons, ...addedLessons],
    addedLessons,
    skippedCount,
  };
}
