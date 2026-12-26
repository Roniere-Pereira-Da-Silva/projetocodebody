'use client';

import { useState, useEffect, useCallback } from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  Calendar as CalendarIcon,
  MoreVertical,
  Pencil,
  Trash2,
  ArrowRightLeft,
  Clock,
  UserCheck,
  UserX,
} from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Student,
  Attendance,
  AttendanceRecord,
  ClassContent,
} from '@/lib/types';
import { Button } from '../ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Calendar } from '../ui/calendar';
import { AddStudentDialog } from './add-student-dialog';
import { cn } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { EditStudentDialog } from './edit-student-dialog';
import { Input } from '../ui/input';
import { Progress } from '../ui/progress';
import { Badge } from '../ui/badge';

type AttendanceTabProps = {
  classId: string;
  students: Student[];
  attendance: Attendance[];
  contents: ClassContent[];
  onAddStudent: (student: { name: string; avatar: string }) => void;
  onEditStudent: (student: Student) => void;
  onDeleteStudent: (studentId: string) => void;
  onSaveAttendance: (date: string, records: AttendanceRecord[]) => void;
  onTransferStudent: (student: Student) => void;
};

export function AttendanceTab({
  classId,
  students,
  attendance,
  contents,
  onAddStudent,
  onEditStudent,
  onDeleteStudent,
  onSaveAttendance,
  onTransferStudent,
}: AttendanceTabProps) {
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [currentRecords, setCurrentRecords] = useState<AttendanceRecord[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [lateTime, setLateTime] = useState<string>('09:00');
  const [editingLateStudentId, setEditingLateStudentId] = useState<string | null>(null);

  const selectedDateString = date ? format(date, 'yyyy-MM-dd') : '';

  const updateRecordsForDate = useCallback((dateStringToUpdate: string) => {
    if (!dateStringToUpdate || !students) {
      setCurrentRecords([]);
      return;
    }
    const attendanceForDate = attendance.find((a) => a.date === dateStringToUpdate);

    if (attendanceForDate) {
      const updatedRecords = students.map((student) => {
        const existingRecord = attendanceForDate.records.find((r) => r.studentId === student.id);
        return (
          existingRecord || { studentId: student.id, status: 'present' }
        );
      });
      setCurrentRecords(updatedRecords);
    } else {
      setCurrentRecords(
        students.map((student) => ({
          studentId: student.id,
          status: 'present',
        }))
      );
    }
  }, [attendance, students]);

  useEffect(() => {
    if (selectedDateString) {
      updateRecordsForDate(selectedDateString);
    } else {
      setCurrentRecords([]);
    }
    setEditingLateStudentId(null);
  }, [selectedDateString, students, updateRecordsForDate]);

  const handleStatusChange = (studentId: string, status: 'present' | 'absent' | 'late', arrivalTime?: string) => {
    setCurrentRecords((prevRecords) =>
      prevRecords.map((record) =>
        record.studentId === studentId ? { ...record, status, arrivalTime } : record
      )
    );
  };
  
  const handleSave = () => {
    if (!selectedDateString) return;
    onSaveAttendance(selectedDateString, currentRecords);
  };
  
  const attendanceDates = attendance.map((a) => a.date);
  const contentDates = contents.map((c) =>
    format(new Date(c.start), 'yyyy-MM-dd')
  );
  const allUniqueDates = [...new Set([...attendanceDates, ...contentDates])];
  const recordedDates = allUniqueDates.sort(
    (a, b) => new Date(b).getTime() - new Date(a).getTime()
  );

  const handleDateFromHistoryClick = (dateString: string) => {
    const [year, month, day] = dateString.split('-').map(Number);
    setDate(new Date(year, month - 1, day));
  };

  const handleEditClick = (student: Student) => {
    setSelectedStudent(student);
    setIsEditDialogOpen(true);
  };

  const handleDeleteClick = (student: Student) => {
    setSelectedStudent(student);
    setIsDeleteDialogOpen(true);
  };

  const handleSaveEdit = (updatedStudent: Student) => {
    onEditStudent(updatedStudent);
    setIsEditDialogOpen(false);
  };

  const handleDeleteConfirm = () => {
    if (selectedStudent) {
      onDeleteStudent(selectedStudent.id);
      setIsDeleteDialogOpen(false);
    }
  };
  
  const presentCount = currentRecords.filter(r => r.status === 'present' || r.status === 'late').length;
  const totalStudents = students.length;
  const progressValue = totalStudents > 0 ? (presentCount / totalStudents) * 100 : 0;

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <CardTitle>Controle de Frequência Rápido</CardTitle>
              <CardDescription>
                Todos são considerados presentes. Marque apenas faltas ou atrasos.
              </CardDescription>
            </div>
            <AddStudentDialog onAddStudent={onAddStudent} />
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  id="attendance-date"
                  variant={'outline'}
                  className={cn(
                    'w-[280px] justify-start text-left font-normal',
                    !date && 'text-muted-foreground'
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {date ? (
                    format(date, 'PPP', { locale: ptBR })
                  ) : (
                    <span>Selecione a data</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={date}
                  onSelect={setDate}
                  initialFocus
                  locale={ptBR}
                  captionLayout="dropdown-buttons"
                  fromYear={new Date().getFullYear() - 5}
                  toYear={new Date().getFullYear() + 5}
                />
              </PopoverContent>
            </Popover>
          </div>
        </CardHeader>
        <CardContent>
          {students.length > 0 ? (
            <>
               <div className="mb-4 space-y-2 rounded-lg border p-4">
                  <div className="flex justify-between text-sm font-medium">
                      <span>Progresso da Chamada</span>
                      <span className="text-muted-foreground">{presentCount} de {totalStudents} presentes</span>
                  </div>
                  <Progress value={progressValue} aria-label={`${Math.round(progressValue)}% de presença`} />
              </div>
              <div className="overflow-x-auto rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[40%]">
                        Aluno
                      </TableHead>
                      <TableHead className="w-[20%] text-center">
                        Status
                      </TableHead>
                      <TableHead className="w-[30%] text-center">
                        Ações
                      </TableHead>
                      <TableHead className="w-[10%] text-right">
                        Menu
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {students.map((student) => {
                      const record = currentRecords.find((r) => r.studentId === student.id) || { studentId: student.id, status: 'present' };
                      const isEditingLate = editingLateStudentId === student.id;

                      return (
                        <TableRow
                          key={student.id}
                          className={cn(record.status === 'absent' && 'bg-destructive/10')}
                        >
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <Avatar className="h-9 w-9">
                                <AvatarImage
                                  src={student.avatar}
                                  alt={student.name}
                                  data-ai-hint="person face"
                                />
                                <AvatarFallback>
                                  {student.name.charAt(0)}
                                </AvatarFallback>
                              </Avatar>
                              <span className="font-medium">
                                {student.name}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="text-center">
                            {record.status === 'present' && <Badge variant="secondary" className="border-green-500 bg-green-100 text-green-800"><UserCheck className="mr-1 h-3 w-3"/>Presente</Badge>}
                            {record.status === 'absent' && <Badge variant="destructive"><UserX className="mr-1 h-3 w-3"/>Faltou</Badge>}
                            {record.status === 'late' && <Badge variant="outline" className="border-orange-500 bg-orange-100 text-orange-800"><Clock className="mr-1 h-3 w-3"/>Atraso ({record.arrivalTime})</Badge>}
                          </TableCell>
                          <TableCell className="text-center">
                            <div className="flex items-center justify-center gap-2">
                              {isEditingLate ? (
                                <div className="flex items-center gap-1">
                                  <Input type="time" value={lateTime} onChange={(e) => setLateTime(e.target.value)} className="h-9 w-[100px]" />
                                  <Button size="sm" onClick={() => { handleStatusChange(student.id, 'late', lateTime); setEditingLateStudentId(null); }}>OK</Button>
                                  <Button size="sm" variant="ghost" onClick={() => setEditingLateStudentId(null)}>X</Button>
                                </div>
                              ) : (
                                <>
                                  {record.status !== 'absent' ?
                                    <Button size="sm" variant="outline" onClick={() => handleStatusChange(student.id, 'absent')}>Marcar Falta</Button>
                                    : <Button size="sm" variant="secondary" onClick={() => { handleStatusChange(student.id, 'present') }}>Marcar Presença</Button>
                                  }
                                  <Button size="sm" variant="outline" onClick={() => { setEditingLateStudentId(student.id); setLateTime(record.arrivalTime || '09:00'); }}>Marcar Atraso</Button>
                                </>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8"
                                >
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                  onSelect={() => handleEditClick(student)}
                                >
                                  <Pencil className="mr-2 h-4 w-4" />
                                  <span>Editar</span>
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onSelect={() => onTransferStudent(student)}
                                >
                                  <ArrowRightLeft className="mr-2 h-4 w-4" />
                                  <span>Transferir Aluno</span>
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onSelect={() => handleDeleteClick(student)}
                                  className="text-destructive focus:bg-destructive/10 focus:text-destructive"
                                >
                                  <Trash2 className="mr-2 h-4 w-4" />
                                  <span>Excluir</span>
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
              <div className="mt-6 flex justify-end">
                <Button
                  onClick={handleSave}
                  className="bg-accent text-accent-foreground hover:bg-accent/90"
                >
                  Salvar Frequência
                </Button>
              </div>
            </>
          ) : (
            <div className="py-16 text-center">
              <h3 className="text-xl font-semibold">Nenhum aluno na turma</h3>
              <p className="mt-2 text-muted-foreground">
                Comece adicionando alunos para poder registrar a frequência.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {selectedStudent && (
        <EditStudentDialog
          isOpen={isEditDialogOpen}
          onOpenChange={setIsEditDialogOpen}
          student={selectedStudent}
          onSave={handleSaveEdit}
        />
      )}

      <AlertDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita. Isso excluirá permanentemente o
              aluno "{selectedStudent?.name}" e todos os seus registros de
              frequência.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
