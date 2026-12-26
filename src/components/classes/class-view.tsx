
'use client';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  ClassData,
  ClassContent,
  AttendanceRecord,
  Student,
  StudentSkills,
} from '@/lib/types';
import { AttendanceTab } from './attendance-tab';
import { ContentTab } from './content-tab';
import { SkillsTab } from './skills-tab';
import { PointsTab } from './points-tab';
import { GradesTab } from './grades-tab';
import { GroupWorkTab } from './group-work-tab';
import { ClipboardList, BookText, Star, Award, GraduationCap, Users } from 'lucide-react';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';

type ClassViewProps = {
  classData: ClassData;
  selectedSubject: string;
  onAddStudent: (student: { name: string; avatar: string }) => void;
  onEditStudent: (student: Student) => void;
  onDeleteStudent: (studentId: string) => void;
  onAddContent: (content: Omit<ClassContent, 'id'>) => void;
  onEditContent: (updatedContent: ClassContent) => void;
  onDeleteContent: (contentId: string) => void;
  onSaveAttendance: (date: string, records: AttendanceRecord[]) => void;
  onSaveStudentSkills: (studentId: string, skills: StudentSkills) => void;
  onTransferStudent: (student: Student) => void;
  onSaveStudentPoints: (studentId: string, pointsToAdd: number) => void;
  onCompleteActivity?: (studentId: string, activityId: string, pointsToAdd: number) => void;
  onSaveStudentGrades: (studentId: string, grades: { [key: string]: number }) => void;
};

export function ClassView({
  classData,
  selectedSubject,
  onAddStudent,
  onEditStudent,
  onDeleteStudent,
  onAddContent,
  onEditContent,
  onDeleteContent,
  onSaveAttendance,
  onSaveStudentSkills,
  onTransferStudent,
  onSaveStudentPoints,
  onCompleteActivity,
  onSaveStudentGrades,
}: ClassViewProps) {
  const safeStudents = classData.students || [];
  const safeAttendance = classData.attendance || [];
  const safeContents = classData.contents || [];

  // Filtra conteúdos pela disciplina selecionada
  const filteredContents = safeContents.filter(
    (c) => c.subject === selectedSubject || !c.subject
  );

  return (
    <Tabs defaultValue="attendance" className="w-full space-y-6">
      <ScrollArea className="w-full whitespace-nowrap">
        <TabsList className="inline-flex h-11 w-max min-w-full sm:min-w-0 bg-muted/70 p-1 rounded-lg border border-border">
          <TabsTrigger value="content" className="rounded-md gap-2 font-medium px-4 text-sm">
            <BookText className="h-4 w-4" /> Conteúdos
          </TabsTrigger>
          <TabsTrigger value="attendance" className="rounded-md gap-2 font-medium px-4 text-sm">
            <ClipboardList className="h-4 w-4" /> Frequência
          </TabsTrigger>
          <TabsTrigger value="skills" className="rounded-md gap-2 font-medium px-4 text-sm">
            <Star className="h-4 w-4" /> Habilidades
          </TabsTrigger>
          <TabsTrigger value="groups" className="rounded-md gap-2 font-medium px-4 text-sm">
            <Users className="h-4 w-4" /> Trabalhos
          </TabsTrigger>
          <TabsTrigger value="points" className="rounded-md gap-2 font-medium px-4 text-sm">
            <Award className="h-4 w-4" /> Pontos
          </TabsTrigger>
          <TabsTrigger value="grades" className="rounded-md gap-2 font-medium px-4 text-sm">
            <GraduationCap className="h-4 w-4" /> Boletim
          </TabsTrigger>
        </TabsList>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>

      <TabsContent value="content" className="mt-0">
        <ContentTab
          contents={filteredContents}
          onAddContent={onAddContent}
          onEditContent={onEditContent}
          onDeleteContent={onDeleteContent}
          classId={classData.id}
        />
      </TabsContent>

      <TabsContent value="attendance" className="mt-0">
        <AttendanceTab
          classId={classData.id}
          students={safeStudents}
          attendance={safeAttendance}
          contents={filteredContents}
          onAddStudent={onAddStudent}
          onEditStudent={onEditStudent}
          onDeleteStudent={onDeleteStudent}
          onSaveAttendance={onSaveAttendance}
          onTransferStudent={onTransferStudent}
        />
      </TabsContent>

      <TabsContent value="skills" className="mt-0">
        <SkillsTab
          students={safeStudents}
          onSaveStudentSkills={onSaveStudentSkills}
        />
      </TabsContent>

      <TabsContent value="groups" className="mt-0">
        <GroupWorkTab
          students={safeStudents}
          attendance={safeAttendance}
          selectedSubject={selectedSubject}
          onSaveStudentGrades={onSaveStudentGrades}
        />
      </TabsContent>

      <TabsContent value="points" className="mt-0">
        <PointsTab
          classId={classData.id}
          contents={filteredContents}
          students={safeStudents}
          selectedSubject={selectedSubject}
          onSaveStudentPoints={onSaveStudentPoints}
          onCompleteActivity={onCompleteActivity}
        />
      </TabsContent>

      <TabsContent value="grades" className="mt-0">
        <GradesTab
          students={safeStudents}
          attendance={safeAttendance}
          contents={filteredContents}
          selectedSubject={selectedSubject}
          onSaveStudentGrades={onSaveStudentGrades}
        />
      </TabsContent>
    </Tabs>
  );
}
