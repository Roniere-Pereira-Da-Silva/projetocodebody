'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { CheckCircle, Loader2 } from 'lucide-react';
import useLocalStorage from '@/hooks/use-local-storage';
import { mockClasses } from '@/lib/data';
import type { ClassData } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Logo } from '@/components/logo';


export default function CheckinPage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const classId = params.classId as string;
  const date = params.date as string;

  const [_, setAllClasses] = useLocalStorage<ClassData[]>('classes', mockClasses);
  
  const [classData, setClassData] = useState<ClassData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [submittingStudentId, setSubmittingStudentId] = useState<string | null>(null);
  const [submittedStudentId, setSubmittedStudentId] = useState<string | null>(null);


  const getStorageValue = <T>(key: string, initialValue: T): T => {
    if (typeof window === 'undefined') {
      return initialValue;
    }
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      console.error(error);
      return initialValue;
    }
  };

  useEffect(() => {
    if (!classId || !date) return;

    const classFromMock = mockClasses.find((c) => c.id === classId);

    if (classFromMock) {
        const storedClasses = getStorageValue('classes', mockClasses);
        const classFromStorage = storedClasses.find(c => c.id === classId);
        const effectiveClassData = classFromStorage || classFromMock;
        setClassData(effectiveClassData);
    } else {
      setError('Turma não encontrada. Verifique se o QR code é válido. Este protótipo só funciona com as turmas de exemplo.');
    }
    setLoading(false);
  }, [classId, date]);


  const handleCheckIn = async (studentId: string) => {
    if (!studentId) return;

    setSubmittingStudentId(studentId);
    
    // Artificial delay to show loading state
    await new Promise(res => setTimeout(res, 500));
    
    const currentStorageClasses = getStorageValue('classes', mockClasses);
    const updatedClasses = JSON.parse(JSON.stringify(currentStorageClasses)) as ClassData[];

    let classIndex = updatedClasses.findIndex((c) => c.id === classId);

    if (classIndex === -1 && classData) {
      const originalMock = mockClasses.find(c => c.id === classId);
      if (originalMock) {
        updatedClasses.push(JSON.parse(JSON.stringify(originalMock)));
        classIndex = updatedClasses.length - 1;
      }
    }

    if (classIndex === -1) {
      toast({ title: 'Erro', description: 'Turma não encontrada ao salvar.', variant: 'destructive' });
      setSubmittingStudentId(null);
      return;
    }

    const targetClass = updatedClasses[classIndex];
    let attendanceForDate = targetClass.attendance.find((a) => a.date === date);

    if (attendanceForDate?.records.find(r => r.studentId === studentId && r.status === 'present')) {
      toast({
        title: 'Presença já Registrada',
        description: 'Você já confirmou sua presença para esta aula.',
      });
      setSubmittedStudentId(studentId);
      setSubmittingStudentId(null);
      return;
    }

    if (!attendanceForDate) {
      attendanceForDate = { date, records: [] };
      targetClass.attendance.push(attendanceForDate);
    }

    let studentRecord = attendanceForDate.records.find((r) => r.studentId === studentId);

    if (studentRecord) {
      studentRecord.status = 'present';
      delete studentRecord.arrivalTime;
    } else {
      attendanceForDate.records.push({ studentId: studentId, status: 'present' });
    }

    setAllClasses(updatedClasses);
    setClassData(targetClass);

    setSubmittingStudentId(null);
    setSubmittedStudentId(studentId);
    toast({
      title: 'Sucesso!',
      description: 'Sua presença foi registrada.',
    });
  };

  const getInitials = (name: string) => {
    if (!name) return '';
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .substring(0, 2)
      .toUpperCase();
  };


  if (loading) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-background px-4">
        <div className="w-full max-w-md space-y-4">
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-6 w-1/2" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
        </div>
      </div>
    );
  }

  if (error || !classData) {
     return (
      <div className="flex min-h-screen w-full items-center justify-center bg-background px-4">
        <Card className="w-full max-w-md">
          <CardHeader>
             <CardTitle className="text-destructive">Erro</CardTitle>
          </CardHeader>
          <CardContent>
            <p>{error || 'Não foi possível carregar os dados da turma.'}</p>
            <Button onClick={() => router.push('/')} className="mt-4 w-full">Voltar</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-background px-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="mb-4 inline-block rounded-lg bg-primary p-3 text-primary-foreground">
            <Logo className="h-10 w-10 text-white" />
          </div>
          <h1 className="font-headline text-3xl font-bold tracking-tight text-primary">
            Registro de Presença
          </h1>
          <p className="mt-1 text-lg text-muted-foreground">
            {classData.name}
          </p>
           <p className="text-md text-muted-foreground">
            Data: {new Date(date.replace(/-/g, '/')).toLocaleDateString('pt-BR')}
          </p>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Confirmar Presença</CardTitle>
            <CardDescription>
               {submittedStudentId 
                ? 'Sua presença foi registrada com sucesso!'
                : 'Clique no seu nome para registrar sua presença.'
              }
            </CardDescription>
          </CardHeader>
          <CardContent>
            {submittedStudentId ? (
               <Alert variant="default" className="border-green-500 bg-green-50 text-green-700">
                  <CheckCircle className="h-4 w-4 !text-green-700" />
                  <AlertTitle>Presença Confirmada!</AlertTitle>
                  <AlertDescription>
                    Obrigado! Você já pode fechar esta página.
                  </AlertDescription>
                </Alert>
            ) : (
            <div className="space-y-2">
                {classData.students.map((student) => {
                  const isSubmitting = submittingStudentId === student.id;
                  return (
                    <Button
                      key={student.id}
                      variant="outline"
                      size="lg"
                      className="h-14 w-full justify-start text-base"
                      onClick={() => handleCheckIn(student.id)}
                      disabled={!!submittingStudentId}
                    >
                      {isSubmitting ? (
                        <Loader2 className="mr-4 h-5 w-5 animate-spin" />
                      ) : (
                        <Avatar className="mr-4 h-9 w-9">
                           <AvatarImage src={student.avatar} alt={student.name} data-ai-hint="person face" />
                           <AvatarFallback>{getInitials(student.name)}</AvatarFallback>
                        </Avatar>
                      )}
                      <span>{student.name}</span>
                    </Button>
                  );
                })}
            </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
