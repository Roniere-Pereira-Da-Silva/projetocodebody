'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter, notFound } from 'next/navigation';
import useLocalStorage from '@/hooks/use-local-storage';
import { mockCourses } from '@/lib/data';
import type { Curso, Dia } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Plus } from 'lucide-react';
import Link from 'next/link';
import { CourseDay } from '@/components/course-structure/course-day';

export default function CourseDetailPage() {
  const params = useParams<{ id: string }>();
  const [courses, setCourses] = useLocalStorage<Curso[]>('courses', mockCourses);
  const [course, setCourse] = useState<Curso | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const foundCourse = courses.find(c => c.id === params.id);
    if (foundCourse) {
      setCourse(foundCourse);
    }
    setLoading(false);
  }, [params.id, courses]);

  const updateCourse = (updatedCourse: Curso) => {
    setCourses(prevCourses =>
      prevCourses.map(c => (c.id === updatedCourse.id ? updatedCourse : c))
    );
    setCourse(updatedCourse);
  };

  const handleAddDay = () => {
    if (!course) return;
    const newDay: Dia = {
      id: `dia-${Date.now()}`,
      numero: (course.dias[course.dias.length - 1]?.numero || 0) + 1,
      titulo: `Novo Dia ${course.dias.length + 1}`,
      aulas: [],
    };
    const updatedCourse = { ...course, dias: [...course.dias, newDay] };
    updateCourse(updatedCourse);
  };

  const handleUpdateDay = (updatedDay: Dia) => {
    if (!course) return;
    const updatedCourse = {
      ...course,
      dias: course.dias.map(d => (d.id === updatedDay.id ? updatedDay : d)),
    };
    updateCourse(updatedCourse);
  };

  const handleDeleteDay = (dayId: string) => {
    if (!course) return;
    const updatedCourse = {
      ...course,
      dias: course.dias.filter(d => d.id !== dayId),
    };
    updateCourse(updatedCourse);
  };

  if (loading) {
    return (
      <div className="container mx-auto p-4 sm:p-6 md:p-8">
        <Skeleton className="h-10 w-48 mb-4" />
        <Skeleton className="h-12 w-80 mb-2" />
        <Skeleton className="h-8 w-96 mb-8" />
        <div className="space-y-6">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  if (!course) {
    if (!loading) notFound();
    return null;
  }

  return (
    <div className="container mx-auto p-4 sm:p-6 md:p-8">
      <div className="mb-4">
        <Button asChild variant="ghost">
          <Link href="/dashboard/course-structure">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Voltar para Cursos
          </Link>
        </Button>
      </div>

      <header className="mb-8">
        <h1 className="font-headline text-4xl font-bold text-primary">{course.titulo}</h1>
        <p className="mt-2 text-lg text-muted-foreground">{course.descricao}</p>
      </header>
      
      <div className="mb-8">
        <Button onClick={handleAddDay}>
          <Plus className="mr-2 h-4 w-4" />
          Adicionar Dia de Aula
        </Button>
      </div>

      <div className="space-y-6">
        {course.dias.length > 0 ? (
            course.dias.map(dia => (
                <CourseDay 
                    key={dia.id}
                    day={dia}
                    onUpdateDay={handleUpdateDay}
                    onDeleteDay={handleDeleteDay}
                />
            ))
        ) : (
            <div className="text-center py-16 border-2 border-dashed rounded-lg">
                <h2 className="text-xl font-semibold">Este curso ainda não tem dias de aula.</h2>
                <p className="text-muted-foreground mt-2">Comece adicionando o primeiro dia de aula.</p>
            </div>
        )}
      </div>
    </div>
  );
}
