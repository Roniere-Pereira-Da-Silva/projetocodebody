'use client';

import type { Aula } from '@/lib/types';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { GripVertical, Pencil, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
  } from '@/components/ui/alert-dialog';

type AulaCardProps = {
  aula: Aula;
  onEdit: () => void;
  onDelete: () => void;
};

export function AulaCard({ aula, onEdit, onDelete }: AulaCardProps) {
  return (
    <Card
      className={cn(
        'flex items-center p-3 transition-shadow hover:shadow-md',
        aula.tipo === 'fast' ? 'bg-background' : 'bg-muted/50'
      )}
    >
      <GripVertical className="h-5 w-5 cursor-move text-muted-foreground" />
      <div className="ml-2 flex-1">
        <p className="font-medium">{aula.titulo}</p>
        {aula.observacoes && (
          <p className="text-xs text-muted-foreground">{aula.observacoes}</p>
        )}
      </div>
      <div className="flex items-center gap-1">
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onEdit}>
          <Pencil className="h-4 w-4" />
        </Button>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive">
              <Trash2 className="h-4 w-4" />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Tem certeza?</AlertDialogTitle>
              <AlertDialogDescription>
                Esta ação excluirá permanentemente a aula "{aula.titulo}".
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                onClick={onDelete}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Excluir
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </Card>
  );
}
