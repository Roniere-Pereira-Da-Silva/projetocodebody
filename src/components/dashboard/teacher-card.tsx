'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import type { ClassData, User } from '@/lib/types';
import { MoreVertical, Pencil, Trash2, ArrowRight } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';

type TeacherCardProps = {
  teacher: User;
  classes: ClassData[];
  onEditTeacher: () => void;
  onDeleteTeacher: () => void;
};

export function TeacherCard({
  teacher,
  classes,
  onEditTeacher,
  onDeleteTeacher,
}: TeacherCardProps) {
  const totalStudents = classes.reduce(
    (sum, cls) => sum + (cls.students?.length || 0),
    0
  );

  return (
    <Card className="flex flex-col justify-between transition-colors hover:border-foreground/20 group">
      <CardHeader className="pb-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-1 items-center gap-3.5 min-w-0">
            <Avatar className="h-11 w-11 shrink-0 border border-border">
              <AvatarImage src={teacher.avatar} alt={teacher.name} />
              <AvatarFallback className="bg-muted text-sm font-semibold">
                {teacher.name.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <CardTitle className="truncate text-base font-bold text-foreground">
                {teacher.name}
              </CardTitle>
              <CardDescription className="truncate text-xs">
                {teacher.email}
              </CardDescription>
            </div>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 shrink-0 text-muted-foreground hover:text-foreground"
                aria-label={`Opções de ${teacher.name}`}
              >
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="rounded-xl">
              <DropdownMenuItem
                onSelect={onEditTeacher}
                className="cursor-pointer"
              >
                <Pencil className="mr-2 h-4 w-4" />
                <span>Editar docente</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onSelect={onDeleteTeacher}
                className="text-destructive focus:bg-destructive/10 focus:text-destructive cursor-pointer"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                <span>Remover docente</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>

      <CardContent className="pb-5">
        <p className="text-xs text-muted-foreground mb-3">
          {teacher.discipline || 'Docente da unidade'}
        </p>
        <div className="grid grid-cols-2 gap-3 border-t border-border pt-3.5">
          <div>
            <p className="text-[11px] text-muted-foreground">Turmas</p>
            <p className="mt-0.5 font-mono text-base font-semibold tabular-nums text-foreground">
              {classes.length}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-muted-foreground">Alunos</p>
            <p className="mt-0.5 font-mono text-base font-semibold tabular-nums text-foreground">
              {totalStudents}
            </p>
          </div>
        </div>
      </CardContent>

      <CardFooter className="pt-0">
        <Button
          asChild
          variant="outline"
          className="w-full justify-between h-10 rounded-lg border-border font-medium text-sm hover:border-accent hover:bg-accent hover:text-accent-foreground transition-colors"
        >
          <Link href={`/dashboard/teacher/${teacher.id}`}>
            <span>Ver turmas</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
