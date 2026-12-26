'use client';

import { useState } from 'react';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ClassData } from '@/lib/types';
import {
  MoreVertical,
  Pencil,
  Trash2,
  CheckCircle2,
  Archive,
  ArrowRight,
} from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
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
import { EditClassDialog } from './edit-class-dialog';
import { cn } from '@/lib/utils';

type ClassCardProps = {
  classInfo: ClassData;
  onEditClass: (updatedClass: ClassData) => void;
  onDeleteClass: (classId: string) => void;
  isManagedByAdmin: boolean;
};

export function ClassCard({
  classInfo,
  onEditClass,
  onDeleteClass,
  isManagedByAdmin,
}: ClassCardProps) {
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const parseDate = (dateString: string) => {
    return new Date(dateString.replace(/-/g, '/'));
  };

  const formattedStartDate = classInfo.startDate
    ? format(parseDate(classInfo.startDate), 'dd/MM/yyyy', { locale: ptBR })
    : 'N/A';
  const formattedEndDate = classInfo.endDate
    ? format(parseDate(classInfo.endDate), 'dd/MM/yyyy', { locale: ptBR })
    : 'N/A';

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const isInactive = classInfo.endDate
    ? parseDate(classInfo.endDate) < today
    : false;

  const handleSaveEdit = (updatedClass: ClassData) => {
    onEditClass(updatedClass);
    setIsEditDialogOpen(false);
  };

  const handleDeleteConfirm = () => {
    onDeleteClass(classInfo.id);
    setIsDeleteDialogOpen(false);
  };

  const subjects = classInfo.subjects || [];

  return (
    <>
      <Card className="flex flex-col justify-between transition-colors hover:border-foreground/20 group">
        <CardHeader className="pb-4 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className="truncate">
                  {classInfo.schoolName || 'Ambiente Privado'}
                </span>
                <span aria-hidden="true">·</span>
                <span
                  className={cn(
                    'inline-flex items-center gap-1 font-medium shrink-0',
                    isInactive
                      ? 'text-muted-foreground'
                      : 'text-emerald-600 dark:text-emerald-400'
                  )}
                >
                  {isInactive ? (
                    <Archive className="h-3 w-3" />
                  ) : (
                    <CheckCircle2 className="h-3 w-3" />
                  )}
                  {isInactive ? 'Encerrada' : 'Ativa'}
                </span>
              </div>
              <CardTitle className="text-lg font-bold text-foreground leading-snug">
                {classInfo.name}
              </CardTitle>
            </div>

            {isManagedByAdmin && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 shrink-0 text-muted-foreground hover:text-foreground"
                    aria-label={`Opções da turma ${classInfo.name}`}
                  >
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="rounded-xl">
                  <DropdownMenuItem
                    onSelect={() => setIsEditDialogOpen(true)}
                    className="cursor-pointer"
                  >
                    <Pencil className="mr-2 h-4 w-4" />
                    <span>Editar turma</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onSelect={() => setIsDeleteDialogOpen(true)}
                    className="text-destructive focus:bg-destructive/10 focus:text-destructive cursor-pointer"
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    <span>Excluir turma</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>

          <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
            {subjects.length > 0 ? subjects.join(' · ') : 'Disciplina geral'}
          </p>
        </CardHeader>

        <CardContent className="pb-5">
          <div className="grid grid-cols-2 gap-3 border-t border-border pt-4">
            <div>
              <p className="text-[11px] text-muted-foreground">Alunos</p>
              <p className="mt-0.5 font-mono text-base font-semibold tabular-nums text-foreground">
                {classInfo.students.length}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-muted-foreground">Conteúdos</p>
              <p className="mt-0.5 font-mono text-base font-semibold tabular-nums text-foreground">
                {classInfo.contents.length}
              </p>
            </div>
          </div>
          <p className="mt-3 text-xs text-muted-foreground tabular-nums">
            Período: {formattedStartDate} — {formattedEndDate}
          </p>
        </CardContent>

        <CardFooter className="pt-0">
          <Button
            asChild
            variant="outline"
            className="w-full justify-between h-10 rounded-lg border-border font-medium text-sm hover:border-accent hover:bg-accent hover:text-accent-foreground transition-colors"
          >
            <Link href={`/dashboard/classes/${classInfo.id}`}>
              <span>Gerenciar turma</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </Button>
        </CardFooter>
      </Card>

      <EditClassDialog
        isOpen={isEditDialogOpen}
        onOpenChange={setIsEditDialogOpen}
        classData={classInfo}
        onSave={handleSaveEdit}
      />

      <AlertDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
      >
        <AlertDialogContent className="rounded-xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir turma?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita. A turma &ldquo;{classInfo.name}
              &rdquo; e todos os seus registros serão removidos permanentemente.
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
