'use client';

import { useState } from 'react';
import useLocalStorage from '@/hooks/use-local-storage';
import { mockCourses } from '@/lib/data';
import type { Curso } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Plus, MoreVertical, Pencil, Trash2, ArrowRight } from 'lucide-react';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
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
import { useToast } from '@/hooks/use-toast';
import { AddCourseDialog } from '@/components/course-structure/add-course-dialog';
import Link from 'next/link';

export default function CourseStructurePage() {
  const [courses, setCourses] = useLocalStorage<Curso[]>('courses', mockCourses);
  const [isCourseDialogOpen, setIsCourseDialogOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Curso | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [courseToDelete, setCourseToDelete] = useState<Curso | null>(null);

  const { toast } = useToast();

  const openCourseDialog = (course: Curso | null = null) => {
    setEditingCourse(course);
    setIsCourseDialogOpen(true);
  };

  const handleSaveCourse = (
    courseData: Omit<Curso, 'id' | 'dias'> | Curso
  ) => {
    if ('id' in courseData) {
      setCourses((prev) =>
        prev.map((c) => (c.id === courseData.id ? courseData : c))
      );
      toast({
        title: 'Curso atualizado',
        description: `"${courseData.titulo}" foi salvo.`,
      });
    } else {
      const newCourse: Curso = {
        id: `curso-${Date.now()}`,
        ...courseData,
        dias: [],
      };
      setCourses((prev) => [...prev, newCourse]);
      toast({
        title: 'Curso adicionado',
        description: `"${newCourse.titulo}" foi criado.`,
      });
    }
  };

  const openDeleteDialog = (course: Curso) => {
    setCourseToDelete(course);
    setIsDeleteDialogOpen(true);
  };

  const handleDeleteCourse = () => {
    if (!courseToDelete) return;
    setCourses((prev) => prev.filter((c) => c.id !== courseToDelete.id));
    toast({
      title: 'Curso excluído',
      description: `"${courseToDelete.titulo}" foi removido.`,
      variant: 'destructive',
    });
    setIsDeleteDialogOpen(false);
    setCourseToDelete(null);
  };

  return (
    <>
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 md:px-8 md:py-8 space-y-8">
        <header className="flex flex-col items-start gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-border pb-6">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">
              Pedagógico · Trilhas de Ensino
            </p>
            <h1 className="font-headline text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Estrutura Curricular
            </h1>
            <p className="text-sm text-muted-foreground max-w-2xl">
              Organize cursos e planeje sequências didáticas nas metodologias
              Fast Lane e Slow Lane.
            </p>
          </div>
          <Button
            onClick={() => openCourseDialog()}
            className="bg-accent text-accent-foreground hover:bg-accent/90 shrink-0"
          >
            <Plus className="mr-1.5 h-4 w-4" />
            <span>Novo curso</span>
          </Button>
        </header>

        {courses.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((course, index) => (
              <Card
                key={course.id}
                className="flex flex-col justify-between transition-colors hover:border-foreground/20 group"
              >
                <CardHeader className="pb-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">
                      {String(index + 1).padStart(2, '0')} · {course.dias.length}{' '}
                      {course.dias.length === 1 ? 'encontro' : 'encontros'}
                    </span>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 -mt-1.5 -mr-2 text-muted-foreground hover:text-foreground"
                          aria-label={`Opções de ${course.titulo}`}
                        >
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="rounded-xl">
                        <DropdownMenuItem
                          onSelect={() => openCourseDialog(course)}
                          className="cursor-pointer"
                        >
                          <Pencil className="mr-2 h-4 w-4" /> Editar
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onSelect={() => openDeleteDialog(course)}
                          className="text-destructive focus:text-destructive cursor-pointer"
                        >
                          <Trash2 className="mr-2 h-4 w-4" /> Excluir
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                  <CardTitle className="text-lg font-bold text-foreground leading-snug">
                    {course.titulo}
                  </CardTitle>
                  <CardDescription className="line-clamp-2 leading-relaxed">
                    {course.descricao}
                  </CardDescription>
                </CardHeader>
                <CardFooter className="pt-0">
                  <Button
                    asChild
                    variant="outline"
                    className="w-full justify-between hover:border-accent hover:bg-accent hover:text-accent-foreground transition-colors"
                  >
                    <Link href={`/dashboard/course-structure/${course.id}`}>
                      <span>Ver estrutura</span>
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        ) : (
          <div className="py-20 text-center border border-dashed border-border rounded-xl bg-card/50">
            <h2 className="font-headline text-lg font-semibold text-foreground">
              Nenhum curso cadastrado
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Clique em &ldquo;Novo curso&rdquo; para criar sua primeira trilha.
            </p>
          </div>
        )}
      </div>

      <AddCourseDialog
        isOpen={isCourseDialogOpen}
        onOpenChange={setIsCourseDialogOpen}
        course={editingCourse}
        onSave={handleSaveCourse}
      />

      <AlertDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
      >
        <AlertDialogContent className="rounded-xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir curso?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação excluirá permanentemente o curso &ldquo;
              {courseToDelete?.titulo}&rdquo; e todos os seus dias e aulas.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteCourse}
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
